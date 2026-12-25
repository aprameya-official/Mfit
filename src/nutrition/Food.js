import React, { useState, useRef, useEffect } from 'react';
import { View, Pressable, ScrollView, Image, Platform, ActivityIndicator, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Picker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { Page, Button, Label, line, Reveal } from '../training/ui';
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
import foods, { loadCustomFoods } from '../data/foodDatabase';
import { useLocalKey } from '../context/local';
import { useFoodAI } from './recognition';
import { estimateMeal } from '../services/geminiService';
import Voice from './Voice';
const staples = [
  ['Chapati', '1 piece', 40, 110, 3.5, 20, 1.8, ['roti', 'rotis', 'chapatis']],
  ['Paneer Tikka', '1 serving', 150, 350, 20, 10, 25, []],
  ['Basmati Rice', '1 cup', 150, 195, 4, 42, 0.5, ['rice', 'cooked rice']],
  ['Paneer Tikka Masala', '1 bowl', 200, 390, 14, 36, 22, []],
  ['Boiled egg', '1 egg', 50, 78, 6, 1, 5, ['egg', 'eggs']],
  ['Banana', '1 medium', 118, 105, 1.3, 27, 0.4, []],
  ['Dal', '1 bowl', 180, 190, 11, 30, 3, ['dal fry']],
  ['Idli', '1 piece', 40, 58, 2, 12, 0.4, []],
  ['Dosa', '1 piece', 100, 168, 4, 29, 4, []],
  ['Poha', '1 bowl', 150, 195, 4, 36, 4, []],
  ['Curd', '1 cup', 150, 92, 5, 7, 5, ['yogurt']],
].map(([name, servingSize, grams, calories, protein, carbs, fat, aliases]) => ({
  name,
  servingSize,
  grams,
  calories,
  protein,
  carbs,
  fat,
  aliases,
}));
const base = [...staples, ...foods.map((f) => ({ ...f, grams: 100, servingSize: '100 g' }))];
function useLibrary() {
  const { logs, options } = useDiary(),
    key = useLocalKey('customFoods'),
    [legacy, load] = useState([]);
  useEffect(() => {
    loadCustomFoods(key).then((arr) =>
      load(arr.map((f) => ({ ...f, grams: 100, servingSize: '100 g' }))),
    );
  }, [key]);
  const custom = [...(options.foods || []), ...legacy];
  const recent = Object.keys(logs)
    .sort()
    .reverse()
    .flatMap((d) => [...logs[d]].reverse())
    .slice(0, 80)
    .map(clean);
  return {
    All: [...recent, ...custom, ...base],
    'My foods': custom,
    'My meals': options.meals || [],
    'Saved foods': options.saved || [],
  };
}
function matching(items, q) {
  const term = q.trim().toLowerCase(),
    seen = new Set();
  return items.filter((f) => {
    const key = f.name + f.servingSize + f.calories;
    if (seen.has(key)) return false;
    seen.add(key);
    return [f.name, f.brand, ...(f.aliases || [])].join(' ').toLowerCase().includes(term);
  });
}
const defaultSlot = () => {
  const h = new Date().getHours();
  return h < 11 ? 'breakfast' : h < 15 ? 'lunch' : h < 18 ? 'snack' : 'dinner';
};
const timeNow = () => new Date().toTimeString().slice(0, 5);
export function LogFood({ navigation: n, route }) {
  const ai = useFoodAI();
  const { date = dayKey(), tab = 'All', mealSlot = defaultSlot() } = route.params || {};
  const { logFood, removeFood, t } = useDiary(),
    lib = useLibrary();
  const [section, choose] = useState(tab),
    [q, type] = useState(''),
    [last, added] = useState(null),
    [voice, talk] = useState(false),
    [busy, setBusy] = useState(false),
    [error, fail] = useState('');
  const results = matching(lib[section] || lib.All, q);
  function open(item, extra) {
    n.navigate('FoodDetail', { date, item, mealSlot, ...extra });
  }
  async function describe(online) {
    fail('');
    setBusy(true);
    try {
      if (online) return open(await estimateMeal(q));
      const ingredients = ingredientList(q, [...lib['My foods'], ...base]);
      if (!ingredients.length)
        return fail('Try “2 chapatis and rice”, search a single food, or enter it manually.');
      open({ name: q.trim(), ingredients, ...amounts(ingredients) });
    } catch {
      fail('No estimate available. Try search or manual entry.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page
      title="Log food"
      back={() => n.goBack()}
      trailing={
        <Button
          label="Scan a barcode"
          icon="barcode-outline"
          onPress={() => n.navigate('MealScan', { date, mode: 'Barcode' })}
        />
      }
      footer={
        <View style={{ gap: 9 }}>
          {last && (
            <View style={line}>
              <Label bold style={{ flex: 1 }} numberOfLines={1}>
                Logged · {last.name}
              </Label>
              <Button onPress={() => open(last, { edit: true })}>View</Button>
              <Button
                onPress={() => {
                  removeFood(last.id, date);
                  added(null);
                }}
              >
                Undo
              </Button>
            </View>
          )}
          {section === 'My meals' || section === 'My foods' ? (
            <Button
              primary
              onPress={() => open({}, { kind: section === 'My meals' ? 'meals' : 'foods' })}
            >
              {section === 'My meals' ? 'Create meal' : 'Add food'}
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
          )}
        </View>
      }
    >
      <Tabs
        items={Object.keys(lib)}
        active={section}
        select={(v) => {
          choose(v);
          type('');
          fail('');
        }}
      />
      <Field
        placeholder="Describe what you ate"
        value={q}
        onChange={(v) => {
          type(v);
          fail('');
        }}
      />
      {voice && (
        <Voice
          close={() => talk(false)}
          accept={(v) => {
            type(v);
            choose('All');
            talk(false);
          }}
        />
      )}
      {busy && <ActivityIndicator color={t.primary} />}
      {!!q.trim() && section === 'All' && (
        <View style={line}>
          <Button disabled={busy} active icon="sparkles-outline" onPress={() => describe(false)}>
            Build from text
          </Button>
          {ai.available && (
            <Button disabled={busy} onPress={() => ai.request(() => describe(true))}>
              Ask AI
            </Button>
          )}
        </View>
      )}
      {!!error && <Label color={t.error}>{error}</Label>}
      <Label bold size={18}>
        {section === 'All' ? (q ? 'Food database' : 'Recent & suggested') : section}
      </Label>
      {!results.length && (
        <Card>
          <Label muted>
            {q
              ? 'No match. Try a shorter name.'
              : section === 'Saved foods'
                ? 'Open a food and tap the bookmark to save it.'
                : 'Build your collection using the button below.'}
          </Label>
        </Card>
      )}
      {results.map((f, i) => (
        <Card key={i} style={{ ...line, padding: 12 }}>
          <Pressable
            style={{ flex: 1, gap: 5, padding: 4 }}
            accessibilityRole="button"
            onPress={() =>
              open(clean(f), {
                kind:
                  section === 'My meals'
                    ? 'meals'
                    : section === 'My foods' && f.key
                      ? 'foods'
                      : undefined,
              })
            }
          >
            <Label bold>{f.name}</Label>
            <Label muted size={12}>
              {Math.round(f.calories)} kcal · {f.brand ? f.brand + ' · ' : ''}
              {f.servingSize || '1 serving'}
            </Label>
          </Pressable>
          <Button
            icon="add"
            label={'Log ' + f.name}
            onPress={() => added(logFood({ ...clean(f), date, mealSlot, time: timeNow() }))}
          />
        </Card>
      ))}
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
    kind,
    mealSlot = defaultSlot(),
  } = route.params || {};
  const { t, options, configure, editFood, logFood, removeFood } = useDiary(),
    lib = useLibrary();
  const [food, change] = useState({ mealSlot, time: timeNow(), ...item }),
    [qty, count] = useState(String(item.quantity || 1)),
    [measure, select] = useState('Serving');
  const [panel, show] = useState(''),
    [q, type] = useState(''),
    [idx, choose] = useState(-1),
    [amount, set] = useState(''),
    [expanded, expand] = useState(false),
    [error, fail] = useState(''),
    [busy, load] = useState(false);
  const saving = useRef(false);
  const multiplier = (m) => (m === 'Serving' ? 1 : food.grams / (m === 'Oz' ? 28.349523 : 1));
  const portionCount = num(qty) / multiplier(measure),
    current = portion(food, portionCount);
  const ingredients = food.ingredients || [],
    saved = options.saved || [],
    marked = saved.some((x) => x.name === food.name);
  const valid =
    food.name?.trim() &&
    portionCount > 0 &&
    portionCount <= 1000 &&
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
    const data = { ...current, name: food.name.trim(), quantity: round(portionCount) };
    if (kind) {
      const key = food.key || String(Date.now());
      configure((o) => ({
        [kind]: [{ ...clean(data), key }, ...(o[kind] || []).filter((x) => x.key !== key)],
      }));
    } else if (edit) editFood(date, item.id, data);
    else logFood({ ...clean(data), photo: food.photo, time: food.time, date });
    n.goBack();
  }
  function apply(list) {
    change({
      ...food,
      ingredients: list,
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
      change({ ...food, ...result, quantity: 1, grams: 0 });
      count('1');
      select('Serving');
      close();
    } catch {
      fail('No estimate returned. Edit individual ingredients instead.');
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
                saved: marked ? saved.filter((x) => x.name !== food.name) : [clean(current), ...saved],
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
            {kind ? 'Save' : edit ? 'Done' : 'Log'}
          </Button>
        </View>
      }
    >
      {food.photo && (
        <Image source={{ uri: food.photo }} style={{ height: 185, borderRadius: 24, width: '100%' }} />
      )}
      <Field
        label={kind === 'meals' ? 'Meal name' : 'Food name'}
        value={food.name}
        placeholder="Tap to name"
        onChange={(name) => change({ ...food, name })}
      />
      {kind === 'foods' && (
        <>
          {field('brand', 'Brand')}
          {field('servingSize', 'Serving size')}
          {field('grams', 'Grams per serving', true)}
          {field('container', 'Servings per container', true)}
        </>
      )}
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
      <Card>
        {!!food.source && <Label muted>{food.source} · Check values before saving</Label>}
        <Label muted>
          {food.brand ? food.brand + ' · ' : ''}
          {food.servingSize || '1 serving'}
        </Label>
        {!!num(food.grams) && (
          <Tabs
            items={['Serving', 'Grams', 'Oz']}
            active={measure}
            select={(key) => {
              count(String(round(portionCount * multiplier(key))));
              select(key);
            }}
          />
        )}
        <View style={line}>
          <Button
            icon="remove"
            label="Decrease portion"
            onPress={() => count(String(Math.max(0.5, num(qty) - 0.5)))}
          />
          <Field
            number
            style={{ flex: 1 }}
            label={measure === 'Serving' ? 'Servings' : measure}
            value={qty}
            onChange={count}
          />
          <Button icon="add" label="Increase portion" onPress={() => count(String(num(qty) + 0.5))} />
        </View>
        <Label size={30} bold>
          {Math.round(current.calories)} kcal
        </Label>
        <View style={line}>
          {macros.slice(1).map((k) => (
            <View key={k} style={{ flex: 1, gap: 5 }}>
              <Label muted>{title(k)}</Label>
              <Label bold size={18}>
                {round(current[k])}g
              </Label>
            </View>
          ))}
        </View>
      </Card>
      {!ingredients.length && (
        <>
          <Label bold>Nutrition for {food.quantity || 1} serving(s)</Label>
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
          <Label bold>{f.name}</Label>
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
        <Label onPress={() => Linking.openURL('https://world.openfoodfacts.org/')} color={t.primary}>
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
              {food.photo && (
                <Link
                  name="Remove photo"
                  onPress={() => {
                    change({ ...food, photo: null });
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
                  logFood({ ...clean(current), date: q, time: timeNow() });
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
              {matching(lib.All, q)
                .filter((f) => !f.ingredients?.length)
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
