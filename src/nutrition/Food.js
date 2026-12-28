import {countryCode} from '../utils/region';
import {displayFood} from './dedupe';
import Market from './Market';
import {marketQuery,marketSearch,combineResults} from './marketIndex';
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { View, Pressable, ActivityIndicator, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Picker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { Page, Button, Label, line } from '../training/ui';
import Sheet from '../training/Sheet';
import { confirmAction } from '../training/confirm';
import { dayKey, offset } from '../utils/training';
import {
  title,
  unit,
  macros,
  micros,
  num,
  round,
  clean,
  portion,
  amounts,
  ingredientList,
} from './model';
import { Card, Field, Link, Tabs, dateLabel, useDiary, share } from './ui';
import foods, { loadCustomFoods, FOOD_CATEGORIES } from '../data/foodDatabase';
import { useLocalKey } from '../context/local';
import { useFoodAI } from './recognition';
import { estimateMeal, aiAvailable, generateSmartSwaps } from '../services/geminiService';
import Voice from './Voice';
import { useFocusEffect } from '@react-navigation/native';
import { catalog } from './catalog';
import { cacheFood, cachedFoods } from './foodCache';
import FoodPhoto, { hasFoodPhoto } from './FoodPhoto';
import { lookupFood } from './searchClient';
import {
  findFoods,
  identity,
  queryParts,
  measuredFood,
  servingChoices,
  suggestedQuantity,
  basisUnit,
  quantityMultiplier,
} from './searchModel';
// Use the import's original serving basis for ingredientList, which interprets “2
// chapatis” as two pieces. Search and editing use the normalized catalog.
const raw = require('./catalogData.json');
const categories = new Map(foods.map((f) => [f.name, f.category]));
const primary = catalog
  .filter((f) => f.source === 'MFIT')
  .map((f) => ({
    ...f,
    category: categories.get(f.name),
  }))
  .sort((a, b) => Number(!!raw[b.catalogId].grams) - Number(!!raw[a.catalogId].grams));
const base = primary.map((f) => ({ ...f, ...raw[f.catalogId] }));
const library = [...primary, ...catalog.filter((f) => f.source !== 'MFIT')];

function useLibrary() {
  const { logs, options, prefs } = useDiary();
 const region=countryCode(prefs.country);
  const key = useLocalKey('customFoods');
  const namespace = useLocalKey('lookupFoods');
  const [loaded, load] = useState(null);
  useFocusEffect(
    React.useCallback(() => {
      let active = true;
      Promise.all([loadCustomFoods(key), cachedFoods(namespace)])
        .then(([legacy, found]) => {
          if (active)
            load({
              key,
              legacy: legacy.map((f) => ({ ...f, grams: 100, servingSize: '100 g' })),
              found,
            });
        })
        .catch(() => {
          if (active) load({ key, legacy: [], found: [] });
        });
      return () => {
        active = false;
      };
    }, [key, namespace]),
  );
  return useMemo(() => {
    const local = loaded?.key === key ? loaded : null;
    const custom = [...(options.foods || []), ...(local?.legacy || [])];
    const recent = Object.keys(logs)
      .sort()
      .reverse()
      .flatMap((d) => [...logs[d]].reverse())
      .slice(0, 80)
      .map(keepPhoto);
    const nearby=(item)=>!item.market||item.market===region;
    const stock=region==='IN'?library:library.filter(f=>!f.barcode&&!f.source?.startsWith('McDonald'));
    return {
      All: [...recent.filter(nearby), ...custom, ...(options.saved || []), ...(local?.found || []).filter(nearby), ...stock],
      'My foods': custom,
      'My meals': options.meals || [],
      'Saved foods': options.saved || [],
    };
  }, [key, loaded, logs, options,region]);
}
const defaultSlot = () => {
  const h = new Date().getHours();
  return h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 18 ? 'snack' : 'dinner';
};
const timeNow = () => new Date().toTimeString().slice(0, 5);
const keepPhoto = (item) => ({ ...clean(item), ...(item.photo ? { photo: item.photo } : {}) });
const reference = (food) =>
  food.amount ? food.amount + ' ' + food.amountUnit : food.servingSize || '1 serving';

export function LogFood({ navigation: n, route }) {
  const ai = useFoodAI();
  const {
    date = dayKey(),
    tab = 'All',
    mealSlot = defaultSlot(),
    aiSuggestions = [],
    swapId,
    swapFoodObj,
  } = route.params || {};
  const { t, prefs } = useDiary();
  const namespace = useLocalKey('lookupFoods');
  const lib = useLibrary();
  const [suggestions, setSuggestions] = useState(aiSuggestions);
  const [section, choose] = useState(suggestions.length ? 'Suggested' : tab);
  const [q, type] = useState('');
  const [voice, talk] = useState(false);
  const [limit, more] = useState(24);
  const [busy, setBusy] = useState(false);
  const [error, fail] = useState('');
  const [remote, setRemote] = useState(null);
  const [allowedUser, permit] = useState(null);
  const allowAI = allowedUser === namespace;
  const [category, filter] = useState('All');
  const request = useRef(null);
  const online = aiAvailable();
  const adult = !prefs.age || Number(prefs.age) >= 18;
  const canAI = adult && (online || ai.available);
  const region=countryCode(prefs.country)||"ZZ";
  const parsed = useMemo(() => queryParts(section==='All' && marketQuery(q,region).seller ? marketQuery(q,region).text : q), [q,section,region]);
  const code = /^[\d\s-]+$/.test(parsed.term);
  const items = useMemo(() => {
    if (section === 'Suggested') return suggestions;
    if (section === 'All' && category !== 'All') {
      const key = FOOD_CATEGORIES.find((item) => item.label === category)?.key;
      return lib.All.filter((item) => item.category === key);
    }
    return lib[section] || lib.All;
  }, [section, category, suggestions, lib]);
  const local = useMemo(() => findFoods(items, parsed.term, limit), [items, parsed, limit]);
  const directoryOnly=section==='All'&&!!marketQuery(q,region).seller&&!parsed.term;
  const [productLimit,expand] = useState(8);
  const [settled,settle] = useState('');
  useEffect(()=>{
    expand(8);
    const timer=setTimeout(()=>settle(q),220);
    return ()=>clearTimeout(timer);
  },[q,region]);
  const products=useMemo(()=>section==='All'&&category==='All'&&settled===q
    ? marketSearch(marketQuery(q,region).seller?q:parsed.term,productLimit+1,region)
    : [],[section,category,q,settled,parsed,region,productLimit]);
  const {shelf,list:results}=useMemo(()=>combineResults(products.slice(0,productLimit),
    directoryOnly?[]:[...(remote?.foods||[]),...local.items],region),[remote,local,products,region,directoryOnly,productLimit]);
  const canSearch = section === 'All' && category === 'All' && !!parsed.term && !local.exact;
  useEffect(() => {
    reset('');
    return () => request.current?.abort();
  }, [namespace]);
  function reset(value) {
    request.current?.abort();
    request.current = null;
    type(value);
    fail('');
    setBusy(false);
    setRemote(null);
    more(24);
  }
  function open(item, extra) {
    n.navigate('FoodDetail', {
      date,
      item,
      mealSlot,
      swapId,
      legacy: route.name === 'FoodSearch',
      ...extra,
    });
  }
  function selectFood(food, editing = false) {
    const suggested = section === 'Suggested';
    const kind = !editing
      ? undefined
      : section === 'My meals'
        ? 'meals'
        : section === 'My foods' && food.key
          ? 'foods'
          : undefined;
    const item = displayFood(keepPhoto(food));
    delete item.mealSlot;
    open(suggested ? { ...item, isAISuggested: true, source: 'AI estimate', estimated: true } : item, {
      kind,
      requested: parsed.amount ? parsed : undefined,
      searchTerm: remote?.foods.some(f=>identity(f)===identity(food)) ? parsed.term : undefined,
    });
  }
  async function search(useAI, exactCode) {
    if (request.current || (!canSearch&&!exactCode) || !n.isFocused()) return;
    const controller = new AbortController();
    request.current = controller;
    fail('');
    setBusy(true);
    const timer = setTimeout(() => {
      controller.abort();
      if (request.current === controller) {
        fail('Search timed out. Try again or enter the label manually.');
        request.current = null;
        setBusy(false);
      }
    }, 45000);
    try {
      const response = await lookupFood({
        query: exactCode||parsed.term,
        country: prefs.country,
        namespace,
        allowAI: useAI && canAI,
        signal: controller.signal,
      });
      if (controller.signal.aborted || !response) return;
      if(exactCode){
        const exact=response.foods.find(f=>f.barcode?.padStart(14,'0')===exactCode.padStart(14,'0')&&!f.needsReview);
        if(exact&&n.isFocused())return selectFood(exact);
        fail('No verified match. Scan the nutrition label or enter the values on the pack.');
        return;
      }
      setRemote(response);
      if (response.cacheFailed) fail('This result could not be saved for offline use.');
      else if (!response.foods.length && !(canAI && response.reason === 'needs_consent'))
        fail(
          response.reason === 'check_label' || code
            ? 'No matching product. Scan its nutrition label or enter the values on the pack.'
            : 'No reliable match. Try the exact product name or enter it manually.',
        );
    } catch (e) {
      if (!controller.signal.aborted)
        fail(
          e.code === 'food/attestation' || e.message?.startsWith('Please wait')
            ? e.message
            : 'No online result available. Try a clearer name, check your connection or enter the label.',
        );
    } finally {
      clearTimeout(timer);
      if (request.current === controller) {
        request.current = null;
        setBusy(false);
      }
    }
  }
  function submit() {
    if (!canSearch || busy) return;
    return search(allowAI && !code);
  }
  function describe() {
    const ingredients = ingredientList(q, [...lib['My foods'], ...base]);
    if (!ingredients.length)
      return fail('Try “2 chapatis and rice” or search one ingredient at a time.');
    open({ name: q.trim(), ingredients, ...amounts(ingredients) });
  }
  async function swaps() {
    setBusy(true);
    try {
      const foods = await generateSmartSwaps(swapFoodObj, prefs);
      if (!foods?.length) throw Error('No suggestions');
      setSuggestions(foods);
      choose('Suggested');
      reset('');
    } catch {
      fail('No suggestions available. Search for a replacement instead.');
    } finally {
      setBusy(false);
    }
  }
  const scan = (mode) => n.navigate('MealScan', { date, mealSlot, mode });
  return (
    <Page
      title={swapId ? 'Replace food' : 'Food search'}
      back={() => n.goBack()}
      trailing={
        !swapId && (
          <Button label="Scan a barcode" icon="barcode-outline" onPress={() => scan('Barcode')} />
        )
      }
      footer={
        !swapId && (section === 'My meals' || section === 'My foods') ? (
          <Button primary onPress={() => open({}, { kind: section === 'My meals' ? 'meals' : 'foods' })}>
            {section === 'My meals' ? 'Create meal' : 'Create food'}
          </Button>
        ) : (
          <View style={line}>
            <Button style={{ flex: 1 }} icon="create-outline" onPress={() => open({ name: q })}>
              Manual add
            </Button>
            <Button style={{ flex: 1 }} icon="mic-outline" onPress={() => talk(true)}>
              Voice log
            </Button>
          </View>
        )
      }
    >
      <View style={line}>
        <Field
          placeholder="Dish, brand or barcode"
          value={q}
          style={{ flex: 1 }}
          onChange={reset}
          returnKeyType="search"
          onSubmitEditing={submit}
        />
        {!!q && <Button label="Clear search" icon="close" onPress={() => reset('')} />}
      </View>
      <Tabs
        scroll
        items={[...(suggestions.length ? ['Suggested'] : []), ...Object.keys(lib)]}
        active={section}
        select={(v) => {
          choose(v);
          filter('All');
          reset('');
        }}
      />
      {section==='All' && category==='All' && <Market key={region} region={region} blank={!q.trim()} results={shelf} more={products.length>productLimit?()=>expand(productLimit+8):null} scan={!swapId ? scan : null} search={value=>{reset(value);if(/^\d{8,14}$/.test(value))search(false,value)}} select={selectFood} manual={name=>open({name})}/>}
      {route.name === 'FoodSearch' && section === 'All' && (
        <Tabs
          scroll
          items={FOOD_CATEGORIES.map((c) => c.label)}
          active={category}
          select={(v) => {
            filter(v);
            reset(q);
          }}
        />
      )}
      {voice && (
        <Voice
          close={() => talk(false)}
          accept={(v) => {
            choose('All');
            filter('All');
            reset(v);
            talk(false);
          }}
        />
      )}
      {canSearch && remote?.reason === 'needs_consent' && canAI && !allowAI ? (
        <Card>
          <Label bold size={17}>
            No exact match. Estimate this food?
          </Label>
          <Label muted>
            Google Gemini can estimate unlisted foods for the rest of this search session. Google may
            review submitted searches. Leave out personal details and check values before adding.
          </Label>
          <Button
            primary
            disabled={busy}
            onPress={() => {
              permit(namespace);
              search(true);
            }}
          >
            I’m 18 or older · Estimate with AI
          </Button>
          <Button onPress={() => scan('Food label')}>Scan a label instead</Button>
        </Card>
      ) : (
        canSearch && (
          <Card>
            <Label muted>
              {allowAI && canAI && !code
                ? 'Search databases first, then estimate with AI if needed.'
                : shelf.length ? 'Looking for another size or variant?' : 'No exact match here. Search beyond your library.'}
            </Label>
            <View style={line}>
              <Button active icon="search" style={{ flex: 1 }} disabled={busy} onPress={submit}>
                Search online
              </Button>
              {allowAI && <Button onPress={() => permit(null)}>Turn off AI</Button>}
            </View>
          </Card>
        )
      )}
      {online && adult && swapFoodObj && !suggestions.length && (
        <Button
          disabled={busy}
          icon="swap-horizontal"
          onPress={() =>
            confirmAction(
              'Suggest alternatives?',
              'Share this food, your meal preferences and allergies with the planner for suggestions.',
              [{ text: 'Cancel' }, { text: 'Suggest swaps', onPress: swaps }],
            )
          }
        >
          Suggest swaps
        </Button>
      )}
      {section === 'All' && !!q.trim() && !code && /\band\b|[,+]|^\d+\s+[a-z]/i.test(q) && (
        <Button disabled={busy} icon="list-outline" onPress={describe}>
          Build meal from text
        </Button>
      )}
      {busy && (
        <View style={line}>
          <ActivityIndicator color={t.primary} />
          <Label muted>Searching…</Label>
        </View>
      )}
      {!!error && <Label color={t.error}>{error}</Label>}
      {!!parsed.amount && (
        <Label muted>
          Requested {round(parsed.amount)} {parsed.unit}. Check the amount before adding.
        </Label>
      )}
      {(!directoryOnly||!shelf.length)&&(!shelf.length||results.length>0)&&<>
      <Label bold size={18}>
        {section === 'All'
          ? remote?.cached
            ? 'Saved matches'
            : q
              ? 'Food matches'
              : 'Recent & suggested'
          : section}
      </Label>
      {!results.length && !busy && (
        <Card>
          <Label muted>
            {q
              ? 'Try another name or use the nutrition label.'
              : section === 'Saved foods'
                ? 'Open a food and tap the bookmark to save it.'
                : 'Create a food or meal to see it here.'}
          </Label>
          {!swapId && !!q && (
            <Button icon="scan-outline" onPress={() => scan('Food label')}>
              Scan label
            </Button>
          )}
        </Card>
      )}
      {results.map((f, i) => {
        const amount = measuredFood(f, suggestedQuantity(f, parsed));
        return (
          <Card key={identity(f) + ':' + i} style={{ ...line, padding: 8, borderWidth:0, backgroundColor:"transparent" }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => selectFood(f)}
              accessibilityLabel={'Review ' + f.name}
              style={{ ...line, flex: 1 }}
            >
              {hasFoodPhoto(f) && (
                <FoodPhoto item={f} style={{ width: 66, height: 66, borderRadius: 19 }} />
              )}
              <View style={{ flex: 1, gap: 4 }}>
                <Label bold>{f.name}{f.pack&&!f.name.toLowerCase().replace(/\s/g,'').includes(String(f.pack)+f.unit)?' · '+f.pack+' '+f.unit:''}</Label>
                <Label muted size={12}>
                  {[
                    f.brand && !f.name.includes(f.brand) ? f.brand : null,
                    f.estimated ? 'Estimate' : null,

                    reference(amount),
                    f.barcode ? 'Code …' + String(f.barcode).slice(-5) : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Label>
                <Label muted size={12}>
                  Protein {round(amount.protein)} g · Carbs {round(amount.carbs)} g · Fat{' '}
                  {round(amount.fat)} g
                </Label>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <Label bold>{Math.round(amount.calories)} kcal</Label>
                <Ionicons name="chevron-forward" size={18} color={t.primary} />
              </View>
            </Pressable>
            {!swapId && (section === 'My meals' || (section === 'My foods' && f.key)) && (
              <Button
                label={'Edit ' + f.name}
                icon="create-outline"
                onPress={() => selectFood(f, true)}
              />
            )}
          </Card>
        );
      })}
      {local.count > limit && <Button onPress={() => more(limit + 24)}>Show more</Button>}
      {results.some((f) => f.source === 'Open Food Facts') && (
        <Label onPress={() => Linking.openURL('https://world.openfoodfacts.org/')} color={t.primary}>
          Open Food Facts · ODbL ↗
        </Label>
      )}
      </>}
    </Page>
  );
}
export async function compactPhoto(uri) {
  const result = await manipulateAsync(uri, [{ resize: { width: 420 } }], {
    format: SaveFormat.JPEG,
    compress: 0.48,
    base64: true,
  });
  return 'data:image/jpeg;base64,' + result.base64;
}
const facts = (f) => Math.round(f.calories || 0) + ' kcal · ' + (f.servingSize || '1 serving');
export function FoodDetail({ navigation: n, route }) {
  const ai = useFoodAI();
  const {
    item = {},
    date = dayKey(),
    edit = false,
    swapId,
    requested,
    searchTerm,
    kind,
    mealSlot = defaultSlot(),
  } = route.params || {};
  const namespace = useLocalKey('lookupFoods');
  const { t, prefs, options, configure, editFood, logFood, removeFood, swapFood } = useDiary(),
    lib = useLibrary();
  const [food, change] = useState({ mealSlot, time: timeNow(), ...item }),
    [qty, count] = useState(() => {
      const initial = edit || kind ? num(item.quantity) || 1 : suggestedQuantity(item, requested);
      return String(round(initial * (num(item.grams) || 1)));
    }),
    [measure, select] = useState(num(item.grams) ? basisUnit(item) : 'Serving');
  const [panel, show] = useState(''),
    [q, type] = useState(''),
    [idx, choose] = useState(-1),
    [amount, set] = useState(''),
    [expanded, expand] = useState(false),
    [error, fail] = useState(''),
    [busy, load] = useState(false);
  const saving = useRef(false);
  const multiplier = (m) => quantityMultiplier(food, m);
  const portionCount = num(qty) / multiplier(measure);
  const current = measuredFood(food, portionCount);
  const servingUnit = basisUnit(food);
  const choices = servingChoices(food);

  const adjustBy = measure === 'g' || measure === 'ml' ? 1 : 0.5;
  const ingredients = food.ingredients || [],
    saved = options.saved || [],
    marked = saved.some((x) => identity(x) === identity(food));
  const valid =
    !(food.barcode && food.needsReview) &&
    food.name?.trim() &&
    Number.isFinite(portionCount) &&
    portionCount > 0 &&
    portionCount <= 1000 &&
    (!num(food.grams) || current.amount > 0) &&
    Number.isFinite(current.calories) &&
    current.calories <= 50000 &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(food.time) &&
    (!kind || kind !== 'meals' || ingredients.length) &&
    (ingredients.length || String(food.calories ?? '').trim() !== '');
  const close = () => {
    show('');
    type('');
    fail('');
  };
  function save() {
    if (!valid || saving.current) return;
    saving.current = true;
    const data = { ...current, name: food.name.trim() };
    if (kind) {
      const key = food.key || String(Date.now());
      configure((o) => ({
        [kind]: [{ ...clean(data), key }, ...(o[kind] || []).filter((x) => x.key !== key)],
      }));
    } else {
      const entry = { ...keepPhoto(data), time: food.time, date };
      if (edit) editFood(date, item.id, data);
      else if (swapId) swapFood(swapId, date, entry);
      else logFood(entry);
      if (
        searchTerm ||
        data.barcode ||
        data.marketId ||
        data.estimated ||
        data.scanKey ||
        data.source === 'AI estimate' ||
        data.source?.startsWith('Label scan')
      ) {
        // Cache the reference serving, never the amount eaten today.
        cacheFood(namespace, measuredFood(food, 1), searchTerm);
      }
    }
    if ((swapId || route.params?.legacy) && !kind) n.pop(2);
    else n.goBack();
  }
  function apply(list) {
    change({
      ...food,
      ingredients: list,
      per100: null,
      servings: [],
      portion: null,
      unit: 'g',
      servingSize: '1 serving',
      ...amounts(list),
      quantity: 1,
      grams: list.reduce((s, x) => s + num(x.grams) * (x.quantity || 1), 0),
    });
    count('1');
    select('Serving');
    close();
  }
  function factor(k, value) {
    const ratio = Number(value) / num(food[k]);
    const adjust =
      options.autoMacros !== false && macros.includes(k) && ratio > 0 && Number.isFinite(ratio);
    change({
      ...food,
      per100: null,
      ...(adjust
        ? Object.fromEntries(macros.filter((v) => v !== k).map((v) => [v, round(num(food[v]) * ratio)]))
        : {}),
      [k]: value,
    });
  }
  async function fix(ai) {
    load(true);
    try {
      const list = ingredientList(q, [...lib['My foods'], ...base]);
      if (!ai && !list.length)
        return fail('Enter the corrected ingredients, for example “paneer tikka and rice”.');
      const result = ai
        ? await estimateMeal(
            'Correct this meal ' +
              food.name +
              ' (' +
              ingredients.map((x) => x.name).join(', ') +
              ') using this correction: ' +
              q,
          )
        : { ingredients: list, ...amounts(list) };
      const grams =
        result.grams ??
        (result.ingredients || []).reduce((total, x) => total + num(x.grams) * (x.quantity || 1), 0);
      change({
        ...food,
        ingredients: [],
        per100: null,
        servings: [],
        portion: null,
        servingSize: '1 serving',
        ...result,
        quantity: 1,
        grams,
      });
      count('1');
      select('Serving');
      close();
    } catch (error) {
      fail(error?.code === 'food/attestation' ? error.message : 'No estimate returned. Edit individual ingredients instead.');
    } finally {
      load(false);
    }
  }
  async function photo() {
    try {
      const r = await Picker.launchImageLibraryAsync({ mediaTypes: ['images'] });
      if (!r.canceled) change({ ...food, photo: await compactPhoto(r.assets[0].uri) });
      close();
    } catch {
      fail('Unable to attach the photo.');
    }
  }
  function discard() {
    close();
    confirmAction('Delete ' + food.name + '?', 'This entry will be removed.', [
      { text: 'Cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          if (kind) configure({ [kind]: (options[kind] || []).filter((x) => x.key !== food.key) });
          else removeFood(item.id, date);
          n.goBack();
        },
      },
    ]);
  }
  const foodName = (
    <Field
      label={kind === 'meals' ? 'Meal name' : 'Food name'}
      value={food.name}
      placeholder="Tap to name"
      onChange={(name) => change({ ...food, name })}
    />
  );
  const field = (k, label, number = false) => (
    <Field
      key={k}
      label={label}
      value={food[k]}
      number={number}
      onChange={(v) => change({ ...food, [k]: v })}
    />
  );
  return (
    <Page
      title={kind === 'meals' ? 'Meal builder' : kind ? 'My food' : 'Nutrition'}
      back={() => n.goBack()}
      trailing={
        <View style={line}>
          <Button
            label="Bookmark food"
            disabled={!valid}
            active={marked}
            icon={marked ? 'bookmark' : 'bookmark-outline'}
            onPress={() =>
              configure({
                saved: marked
                  ? saved.filter((x) => identity(x) !== identity(food))
                  : [clean(current), ...saved],
              })
            }
          />
          <Button label="Food actions" icon="ellipsis-horizontal" onPress={() => show('Food actions')} />
        </View>
      }
      footer={
        <View style={line}>
          {!kind && (
            <Button icon="sparkles" onPress={() => show('Fix result')}>
              Fix result
            </Button>
          )}
          <Button primary disabled={!valid || busy} style={{ flex: 1 }} onPress={save}>
            {kind ? 'Save' : edit ? 'Done' : swapId ? 'Replace' : 'Add food'}
          </Button>
        </View>
      }
    >
      <View style={{ ...line, gap: 16 }}>
        <View style={{ flex: 1, gap: 5 }}>
          {!!food.source && (
            <Label bold size={12} color={food.estimated ? t.warning : t.primary}>
              {food.estimated?'Estimate':food.barcode?'Packaged food':food.source}
            </Label>
          )}
          {food.sourceUrl?.startsWith?.('https://mcdindia.com/') && <Pressable accessibilityRole="link" onPress={()=>Linking.openURL(food.sourceUrl)}><Label size={12} bold color={t.primary}>View menu data ↗</Label></Pressable>}
          {!!food.name && (
            <Label bold size={21}>
              {food.name}
            </Label>
          )}
          {!!food.brand && !food.name?.includes(food.brand) && <Label muted>{food.brand}</Label>}
          <View style={{ ...line, gap: 6, flexWrap: 'wrap' }}>
            <Label size={32} bold>
              {Math.round(current.calories)}
            </Label>
            <Label muted bold>
              kcal
            </Label>
          </View>
          {countryCode(prefs.country)==='US'&&servingUnit==='g'&&!!current.amount&&<Label muted>{round(current.amount/28.349523)} oz</Label>}
          <Label muted>
            {current.amount ? current.amount + ' ' + servingUnit : round(portionCount) + ' serving(s)'}
          </Label>
        </View>
        {hasFoodPhoto(food) && (
          <FoodPhoto
            item={food}
            style={{
              width: '37%',
              aspectRatio: food.barcode ? 0.88 : 1,
              borderRadius: food.barcode ? 23 : 72,
            }}
          />
        )}
      </View>

      <View style={line}>
        {macros.slice(1).map((k) => (
          <View key={k} style={{ flex: 1, gap: 4 }}>
            <View style={{ ...line, gap: 6 }}>
              <View style={{ backgroundColor: t.macros[k], width: 8, height: 8, borderRadius: 4 }} />
              <Label muted size={13}>
                {title(k)}
              </Label>
            </View>
            <Label bold size={19}>
              {round(current[k])} g
            </Label>
          </View>
        ))}
      </View>
      {!food.source && foodName}
      {(kind === 'foods' || (!kind && !food.source && !ingredients.length)) && (
        <>
          {field('brand', 'Brand')}
          {field('servingSize', 'Serving size')}
          <Tabs
            items={['g', 'ml']}
            active={servingUnit}
            select={(next) => {
              change({ ...food, unit: next });
              if (measure !== 'Serving') select(next);
            }}
          />
          {field('grams', servingUnit === 'ml' ? 'Millilitres per serving' : 'Grams per serving', true)}
          {field('container', 'Servings per container', true)}
        </>
      )}
      <Card>
        {!!food.needsReview && (
          <Label bold color={t.error}>
            Check this listing. The calories and macros don’t line up. Verify the portion and values
            before adding.
          </Label>
        )}
        {!!food.estimated && (
          <Label muted>Estimated nutrition. Review the amount and ingredients before adding.</Label>
        )}
        {!!food.barcode && (
          <Label muted size={12}>
            Check the label · {food.barcode}
          </Label>
        )}
        {!!requested?.amount && (!num(food.grams) || requested.unit !== servingUnit) && (
          <Label color={t.error}>This entry uses a different unit. Choose the amount below.</Label>
        )}
        {!!num(food.grams) ? (
          <>
            <Label bold>Portion</Label>
            <View style={{ ...line, flexWrap: 'wrap' }}>
              {choices.map((choice) => {
                const label = choice.label
                  .toLowerCase()
                  .replace(/\s/g, '')
                  .includes(choice.amount + servingUnit)
                  ? choice.label
                  : choice.label + ' · ' + choice.amount + ' ' + servingUnit;
                return (
                  <Button
                    key={choice.amount}
                    active={current.amount === choice.amount}
                    onPress={() => {
                      select(servingUnit);
                      count(String(choice.amount));
                    }}
                  >
                    {label}
                  </Button>
                );
              })}
            </View>
            <Tabs
              scroll
              items={servingUnit === 'ml' ? ['ml', 'Serving'] : countryCode(prefs.country)==='US'?['oz','g','Serving']:['g', 'oz', 'Serving']}
              active={measure}
              select={(key) => {
                if (measure === key) return;
                count(String(Math.round(portionCount * multiplier(key) * 10000) / 10000));
                select(key);
              }}
            />
            {measure === 'Serving' && (
              <Label muted>
                1 serving = {food.portion || food.grams} {servingUnit}
              </Label>
            )}
          </>
        ) : (
          <Label muted>{food.servingSize || '1 serving'}</Label>
        )}
        <View style={line}>
          <Button
            icon="remove"
            label="Decrease portion"
            onPress={() => count(String(Math.max(adjustBy, round(num(qty) - adjustBy))))}
          />
          <Field
            number
            style={{ flex: 1 }}
            label={measure === 'Serving' ? 'Servings' : measure}
            value={qty}
            onChange={count}
          />
          <Button
            icon="add"
            label="Increase portion"
            onPress={() => count(String(round(num(qty) + adjustBy)))}
          />
        </View>
      </Card>
      {!kind && (
        <>
          <Tabs
            items={['breakfast', 'lunch', 'dinner', 'snack']}
            active={food.mealSlot}
            select={(mealSlot) => change({ ...food, mealSlot })}
          />
          <View style={line}>
            <Label muted style={{ flex: 1 }}>
              {dateLabel(date)}
            </Label>
            <Field
              label="Time (HH:MM)"
              value={food.time}
              onChange={(time) => change({ ...food, time })}
              style={{ width: 118 }}
            />
          </View>
        </>
      )}
      {!!food.source && foodName}
      {!hasFoodPhoto(food) && !kind && (
        <Link name="Attach a food photo" icon="image-outline" onPress={photo} />
      )}
      {!ingredients.length && (
        <>
          <Label bold>
            Nutrition for{' '}
            {num(food.grams)
              ? round(num(food.grams) * (food.quantity || 1)) + ' ' + servingUnit
              : (food.quantity || 1) + ' serving(s)'}
          </Label>
          <View style={{ ...line, flexWrap: 'wrap' }}>
            {[...macros, ...(expanded ? micros : [])].map((k) => (
              <Field
                number
                key={k}
                style={{ width: '48%' }}
                label={title(k) + ' (' + unit(k) + ')'}
                value={food[k]}
                onChange={(v) => factor(k, v)}
              />
            ))}
          </View>
        </>
      )}
      {num(current.sugar) > 12 && <Label muted>Sugar · {round(current.sugar)} g</Label>}
      {num(current.sodium) >= 400 && <Label muted>Sodium · {round(current.sodium)} mg</Label>}
      {(food.harmfulIngredients || []).map((warning, i) => (
        <Label key={i} muted>
          {warning}
        </Label>
      ))}
      <Link name="Other nutrition facts" icon="nutrition-outline" onPress={() => expand(!expanded)} />
      {expanded && (
        <Card>
          {micros.map((k) => (
            <Label key={k}>
              {title(k)} · {current[k]} {unit(k)}
            </Label>
          ))}
          <Label muted>Missing nutrient data counts as zero in totals.</Label>
        </Card>
      )}
      <View style={line}>
        <Label bold size={19} style={{ flex: 1 }}>
          Ingredients
        </Label>
        <Button icon="add" label="Add ingredient" onPress={() => show('Add ingredient')} />
      </View>
      {ingredients.map((f, i) => (
        <Card
          key={i}
          onPress={() => {
            choose(i);
            set(String(f.quantity || 1));
            show('Edit ingredient');
          }}
        >
          <Label bold>{f.name}{f.pack&&!f.name.toLowerCase().replace(/\s/g,'').includes(String(f.pack)+f.unit)?' · '+f.pack+' '+f.unit:''}</Label>
          <Label muted>
            {facts(current.ingredients[i])} × {round(current.ingredients[i].quantity || 1)}
          </Label>
        </Card>
      ))}
      {!ingredients.length && (
        <Label muted>Adding ingredients replaces the totals above with their sum.</Label>
      )}
      {food.source === 'AI estimate' && (
        <View style={line}>
          <Label style={{ flex: 1 }}>Was the estimate helpful?</Label>
          {['thumbs-up', 'thumbs-down'].map((icon) => (
            <Button
              key={icon}
              icon={icon}
              label={icon}
              active={food.feedback === icon}
              onPress={() => change({ ...food, feedback: icon })}
            />
          ))}
        </View>
      )}
      {food.source === 'Open Food Facts' && (
        <Label
          onPress={() =>
            Linking.openURL(
              'https://world.openfoodfacts.org/' +
                (food.barcode ? 'product/' + encodeURIComponent(food.barcode) : ''),
            )
          }
          color={t.primary}
        >
          Open Food Facts · ODbL ↗
        </Label>
      )}
      {panel !== '' && (
        <Sheet title={panel} close={close}>
          {panel === 'Food actions' && (
            <>
              {edit && (
                <Link
                  name="Copy to"
                  icon="copy-outline"
                  onPress={() => {
                    type(dayKey());
                    show('Copy to');
                  }}
                />
              )}
              <Link name="Add photo" icon="image-outline" onPress={photo} />
              {(food.photo || food.imageUrl) && (
                <Link
                  name="Remove photo"
                  onPress={() => {
                    change({ ...food, photo: null, imageUrl: null });
                    close();
                  }}
                />
              )}
              <Link
                name="Report food"
                sub="Share an issue report with the recipient you choose"
                onPress={() => share('MFIT food correction · ' + food.name + ' · ' + facts(current))}
              />
              {(edit || (kind && food.key)) && (
                <Link name="Delete" icon="trash-outline" onPress={discard} />
              )}
            </>
          )}
          {panel === 'Copy to' && (
            <>
              <Field label="Date (YYYY-MM-DD)" value={q} onChange={type} />
              <Button
                primary
                disabled={!valid || !/^\d{4}-\d\d-\d\d$/.test(q) || offset(q, 0) !== q || q > dayKey()}
                onPress={() => {
                  logFood({ ...keepPhoto(current), date: q, time: timeNow() });
                  close();
                  n.goBack();
                }}
              >
                Copy food
              </Button>
            </>
          )}
          {panel === 'Add ingredient' && (
            <>
              <Field placeholder="Search foods" value={q} onChange={type} />
              {findFoods(lib.All, q, 50)
                .items.filter((f) => !f.ingredients?.length)
                .slice(0, 40)
                .map((f, i) => (
                  <Link
                    key={i}
                    name={f.name}
                    sub={facts(f)}
                    icon="add-circle-outline"
                    onPress={() => apply([...ingredients, clean(f)])}
                  />
                ))}
            </>
          )}
          {panel === 'Edit ingredient' && (
            <>
              <Label bold>{ingredients[idx]?.name}</Label>
              <Field number label="Ingredient servings" value={amount} onChange={set} />
              <Button
                disabled={!num(amount) || num(amount) > 100}
                primary
                onPress={() =>
                  apply(ingredients.map((f, i) => (i === idx ? portion(f, num(amount)) : f)))
                }
              >
                Done
              </Button>
              <Button onPress={() => apply(ingredients.filter((_, i) => i !== idx))}>
                Remove ingredient
              </Button>
            </>
          )}
          {panel === 'Fix result' && (
            <>
              <Field placeholder="Corrected meal or ingredients" value={q} onChange={type} />
              <Label muted>Replace the full list with foods such as “2 chapatis and dal”.</Label>
              <Button primary disabled={!q.trim() || busy} onPress={() => fix(false)}>
                Update ingredients
              </Button>
              {ai.available && (
                <Button disabled={!q.trim() || busy} onPress={() => ai.request(() => fix(true))}>
                  Re-analyze with AI
                </Button>
              )}
              {busy && <ActivityIndicator color={t.primary} />}
            </>
          )}
          {!!error && <Label color={t.error}>{error}</Label>}
        </Sheet>
      )}
    </Page>
  );
}
