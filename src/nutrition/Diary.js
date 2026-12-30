import { SharedMenu } from '../sync/SharedMenu';
import { MealPhoto, hasMealPhoto } from './MealCard';
import { useWords } from '../training/language';
import { LinearGradient } from 'expo-linear-gradient';
import { displayText } from './dedupe';
import React, { useState, useEffect, useRef } from 'react';
import { View, Pressable, ScrollView, Image, Animated, AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Page, Button, Label, line, Reveal, useMotion } from '../training/ui';
import Sheet from '../training/Sheet';
import { dayKey, offset } from '../utils/training';
import { unit, title, num, round } from './model';
import { Card, Field, Link, Ring, dateLabel, useDiary, share } from './ui';
import { apple } from '../services/companion';
const tiles = [
  ['protein', '#FF7488', 'fitness'],
  ['carbs', '#FEB152', 'leaf'],
  ['fat', '#6EAAFF', 'water'],
  ['fiber', '#BB8BFF', 'flower'],
  ['sugar', '#FD92B6', 'cube'],
  ['sodium', '#EABF51', 'flask'],
];
function Flurries() {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(
      Animated.timing(value, { toValue: 1, duration: 9500, useNativeDriver: false }),
    );
    a.start();
    return () => a.stop();
  }, []);
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 420, overflow: 'hidden' }}
    >
      {Array.from({ length: 22 }, (_, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            opacity: 0.16,
            left: ((i * 31) % 99) + '%',
            transform: [
              {
                translateY: Animated.modulo(Animated.add(value, i / 22), 1).interpolate({
                  inputRange: [0, 1],
                  outputRange: [-20, 420],
                }),
              },
            ],
          }}
        >
          <Ionicons name="snow" color="#96C5F8" size={8 + (i % 9)} />
        </Animated.View>
      ))}
    </View>
  );
}
export default function Diary({ navigation: n, route }) {
  const tr = useWords();
  const {
    t,
    options,
    configure,
    targets,
    day,
    logs,
    waterLogs,
    logWater,

    stats,
    storageError,
  } = useDiary();
  const [today, now] = useState(dayKey),
    [selected, pick] = useState(null),
    [week, move] = useState(0),
    [page, slide] = useState(0),
    [width, measure] = useState(0);
  const [panel, show] = useState(null),
    [amount, set] = useState(''),
    [activity, edit] = useState({}),
    [badge, award] = useState(null),
    [alertScore, notice] = useState(false);
  const date = selected || today,
    d = day(date),
    items = logs[date] || [],
    water = Math.round((waterLogs[date] || 0) * 1000),
    a = options.activity?.[date] || {};
  const consumed = !!options.consumed || !d.base;
  const scroll = useRef(null),
    focused = useIsFocused(),
    motion = useMotion();
  const close = () => show(null);
  const nav = (path, params) => {
    close();
    n.navigate(path, { date, ...params });
  };
  useEffect(() => {
    const refresh = () => now(dayKey());
    const id = setInterval(refresh, 30000);
    const sub = AppState.addEventListener('change', refresh);
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, []);
  useEffect(() => {
    if (!focused || !options.readHealth || !apple?.dailyHealth) return;
    let live = true;
    async function refresh() {
      try {
        const start = new Date(date + 'T00:00:00').getTime();
        const data = await apple.dailyHealth(
          start,
          new Date(offset(date, 1) + 'T00:00:00').getTime(),
        );
        if (live)
          configure((o) => ({
            activity: { ...o.activity, [date]: { ...o.activity?.[date], ...data } },
          }));
      } catch {}
    }
    refresh();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') refresh();
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, [focused, date, options.readHealth]);
  useEffect(() => {
    if (!focused || panel || badge) return;
    const earned = stats.earned.filter((b) => !options.seen?.includes(b.name));
    if (!earned.length) return;
    configure((o) => ({ seen: [...(o.seen || []), ...earned.map((b) => b.name)] }));
    if (options.celebrate !== false) award(earned[0]);
  }, [stats.earned.length, panel, focused, badge]);
  useEffect(() => {
    if (!focused || !options.alerts || d.score === null || options.lastScore?.[date] === d.score)
      return;
    configure((o) => ({ lastScore: { ...o.lastScore, [date]: d.score } }));
    notice(true);
  }, [date, d.score, focused, options.alerts]);
  useEffect(() => {
    if (alertScore) {
      const id = setTimeout(() => notice(false), 4500);
      return () => clearTimeout(id);
    }
  }, [alertScore]);
  const profile = options.profile || {};
  const shortcut = profile.coach
    ? ['Share a report with your coach', 'FoodProgress']
    : {
        'Meal ideas': ['Browse meal ideas', 'MealPlan'],
        'Busy schedule': ['Plan meals ahead', 'MealPlan'],
        'Finding support': ['Join a group', 'Groups'],
        Consistency: ['Review your streak', 'Milestones'],
        'Eating habits': ['Review your week', 'FoodProgress'],
      }[profile.obstacle];
  function activitySheet() {
    edit({ steps: String(a.steps || ''), extra: String(a.extra || '') });
    show('Daily activity');
  }
  function tile([k, color, icon]) {
    const goal = d.targets[k],
      left = !consumed && goal,
      v = round(left ? Math.abs(goal - d.total[k]) : d.total[k]);
    return (
      <Card
        key={k}
        label={title(k) + ' details'}
        onPress={() => show('Daily score')}
        style={{ flex: 1, padding: 11, gap: 5 }}
      >
        <Label bold size={18} numberOfLines={1} adjustsFontSizeToFit>
          {v}
          {unit(k)}
        </Label>
        <Label muted size={11}>
          {title(k)}
          {left ? (d.total[k] > goal ? ' over' : ' left') : ''}
        </Label>
        <View style={{ alignSelf: 'center', marginVertical: 6 }}>
          <Ring {...{ color, icon }} value={d.total[k]} target={goal} />
        </View>
      </Card>
    );
  }
  const add = () => show('Log something');
  return (
    <Page
      title="Nutrition"
      brand={false}
      back={route.name === 'Diet' ? () => n.goBack() : undefined}
      trailing={
        <View style={{ ...line, gap: 6 }}>
          <Button label="Daily score" icon="pulse-outline" onPress={() => show('Daily score')} />
          <Button label="Milestones" icon="flame" active onPress={() => nav('Milestones')}>
            {String(stats.streak)}
          </Button>
          <Button
            label="Nutrition settings"
            icon="options-outline"
            onPress={() => nav('FoodSettings')}
          />
        </View>
      }
      footer={
        <View style={line}>
          <Button
            icon="stats-chart-outline"
            label="Nutrition progress"
            onPress={() => nav('FoodProgress')}
          />
          <Button primary style={{ flex: 1 }} icon="add" onPress={add}>
            Log food
          </Button>
          <Button icon="scan-outline" label="Scan food" onPress={() => nav('MealScan')} />
        </View>
      }
    >
      {storageError && (
        <Label color={t.error}>
          Device storage unavailable. Changes may be lost when the app closes.
        </Label>
      )}
      <View style={{ ...line, justifyContent: 'space-between' }}>
        <Pressable
          accessibilityLabel="Previous seven days"
          hitSlop={10}
          onPress={() => {
            move(week + 1);
            pick(offset(date, -7));
          }}
        >
          <Ionicons name="chevron-back" color={t.textSecondary} size={18} />
        </Pressable>
        <Pressable
          onPress={() => {
            move(0);
            pick(null);
          }}
        >
          <Label muted bold size={12}>
            {week
              ? dateLabel(offset(today, -week * 7 - 6)) +
                ' – ' +
                dateLabel(offset(today, -week * 7)) +
                ' · Today'
              : date === today
                ? 'Today · ' + dateLabel(date)
                : dateLabel(date) + ' · Today'}
          </Label>
        </Pressable>
        <Pressable
          accessibilityLabel="Next seven days"
          hitSlop={10}
          onPress={() => {
            move(week - 1);
            pick(offset(date, 7));
          }}
        >
          <Ionicons name="chevron-forward" color={t.textSecondary} size={18} />
        </Pressable>
      </View>
      <View style={{ ...line, gap: 3 }}>
        {Array.from({ length: 7 }, (_, i) => {
          const key = offset(today, i - 6 - 7 * week),
            active = date === key,
            info = day(key),
            gap = Math.abs(info.left),
            empty = !logs[key]?.length;
          const color = empty
            ? t.borderLight
            : !info.base
              ? t.accent
              : gap <= 100
                ? t.primary
                : gap <= 200
                  ? t.warning
                  : t.error;
          return (
            <Pressable
              key={key}
              accessibilityLabel={'Diary ' + key}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => pick(key === today ? null : key)}
              style={{
                flex: 1,
                alignItems: 'center',
                paddingVertical: 8,
                borderRadius: 24,
                gap: 7,
                backgroundColor: active ? t.surfaceLight : 'transparent',
              }}
            >
              <Label size={11} muted>
                {new Date(key + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' })}
              </Label>
              <View
                style={{
                  height: 32,
                  width: 32,
                  borderRadius: 18,
                  borderColor: color,
                  borderWidth: 1.7,
                  borderStyle: empty ? 'dashed' : 'solid',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Label size={13} bold>
                  {Number(key.slice(-2))}
                </Label>
              </View>
            </Pressable>
          );
        })}
      </View>
      {alertScore && (
        <Label bold color={t.primary}>
          Daily score · {d.score} / 100
        </Label>
      )}
      <View onLayout={(e) => measure(e.nativeEvent.layout.width)}>
        {!!width && (
          <ScrollView
            ref={scroll}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={(e) =>
              slide(Math.max(0, Math.min(2, Math.round(e.nativeEvent.contentOffset.x / width))))
            }
            scrollEventThrottle={60}
          >
            <View style={{ width, gap: 10 }}>
              <Card
                onPress={() => show('Calorie display')}
                label="Calorie display"
                style={{ padding: 0, overflow: 'hidden', gap: 0, borderColor: t.primary + '26' }}
              >
                <LinearGradient
                  colors={t.gradient.green}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{ ...line, padding: 20, minHeight: 144 }}
                >
                  <View style={{ flex: 1, gap: 5 }}>
                    <Label size={36} bold numberOfLines={1} adjustsFontSizeToFit>
                      {consumed ? Math.round(d.total.calories) : Math.abs(d.left)}
                      <Label muted size={15}>
                        {d.base ? ' / ' + d.targets.calories : ''}
                      </Label>
                    </Label>
                    <Label bold>
                      {tr(
                        consumed
                          ? 'Calories eaten'
                          : d.left < 0
                            ? 'Calories over'
                            : 'Calories left',
                      )}{' '}
                      ⌄
                    </Label>
                    <Label muted size={11}>
                      {!d.base
                        ? tr('Set a daily goal')
                        : '+' + d.extra + ' active  ·  +' + d.carry + ' rollover'}
                    </Label>
                  </View>
                  <Ring
                    size={98}
                    icon="flame"
                    value={d.total.calories}
                    target={d.targets.calories}
                  />
                </LinearGradient>
              </Card>
              <View style={{ ...line, gap: 8 }}>{tiles.slice(0, 3).map(tile)}</View>
            </View>
            <View style={{ width, gap: 10 }}>
              <View style={{ ...line, gap: 8 }}>{tiles.slice(3).map(tile)}</View>
              <Card
                onPress={() => show('Daily score')}
                style={{ flex: 1, justifyContent: 'center' }}
              >
                <Label bold size={19}>
                  Daily score {d.score === null ? '—' : d.score + ' / 100'}
                </Label>
                <Label muted>
                  {d.score === null
                    ? 'Set a goal and log a meal to see your score.'
                    : 'See how your logged calories and macros compare with your goals.'}
                </Label>
              </Card>
            </View>
            <View style={{ width, gap: 10 }}>
              <View style={{ ...line, alignItems: 'stretch', flex: 1 }}>
                <Card onPress={activitySheet} style={{ flex: 1 }}>
                  <Label muted>Steps</Label>
                  <Label bold size={22}>
                    {a.steps || 0}
                  </Label>
                  <Ring
                    size={72}
                    value={a.steps || 0}
                    target={options.steps || 10000}
                    icon="walk"
                  />
                </Card>
                <Card onPress={activitySheet} style={{ flex: 1 }}>
                  <Label muted>Active calories</Label>
                  <Label bold size={22}>
                    {d.burned} kcal
                  </Label>
                  <Label muted size={12}>
                    Workouts and other activity
                  </Label>
                  <Ionicons name="pulse" size={34} color={t.warning} />
                </Card>
              </View>
              <Card onPress={() => show('Log water')} style={line}>
                <Ionicons name="water" size={24} color="#65B7FF" />
                <Label bold style={{ flex: 1 }}>
                  {water} ml
                </Label>
                <Label bold color={t.primary}>
                  Log water +
                </Label>
              </Card>
            </View>
          </ScrollView>
        )}
        <View style={{ ...line, justifyContent: 'center', gap: 7, height: 30 }}>
          {['Calories', 'Nutrients', 'Activity'].map((name, i) => (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={'Show ' + name}
              hitSlop={7}
              onPress={() => scroll.current.scrollTo({ x: width * i, animated: !!motion })}
              style={{
                height: 6,
                borderRadius: 4,
                width: i === page ? 21 : 9,
                backgroundColor: i === page ? t.primary : t.borderLight,
              }}
            />
          ))}
        </View>
      </View>
      <SharedMenu
        key={date}
        date={date}
        select={(key) => {
          const days = (Date.parse(today) - Date.parse(key)) / 86400000;
          move(Math.floor(days / 7));
          pick(key === today ? null : key);
        }}
      />
      {!d.base && (
        <Button active icon="sparkles-outline" onPress={() => nav('FuelSetup')}>
          Set up my nutrition goals
        </Button>
      )}
      <View style={line}>
        <Label bold size={20} style={{ flex: 1 }}>
          {tr('Recently logged')}
        </Label>
        <Button label="Log water" icon="water-outline" onPress={() => show('Log water')} />
        <Button
          icon={options.grid ? 'list' : 'grid-outline'}
          label="Change layout"
          onPress={() => configure({ grid: !options.grid })}
        />
      </View>
      {!items.length && !water && (
        <Card onPress={add} style={{ alignItems: 'center', paddingVertical: 24 }}>
          <Ionicons name="restaurant-outline" color={t.primary} size={29} />
          <Label muted>Tap + to log your first meal</Label>
        </Card>
      )}
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
        {[...items].reverse().map((f) => (
          <Card
            key={f.id}
            label={'Edit ' + displayText(f.name)}
            style={{ width: options.grid ? '48%' : '100%', padding: 14, gap: 5 }}
            onPress={() => nav('FoodDetail', { item: f, edit: true })}
          >
            {hasMealPhoto(f) && (
              <MealPhoto item={f} style={{ height: 102, width: '100%', borderRadius: 14 }} />
            )}
            <View style={line}>
              <Label bold size={16} style={{ flex: 1 }}>
                {displayText(f.name)}
              </Label>
              {!options.grid && (
                <Label size={11} muted>
                  {f.time || f.mealSlot}
                </Label>
              )}
            </View>
            <Label muted size={12}>
              {[
                f.brand && !f.name.includes(f.brand) ? displayText(f.brand) : null,
                f.amount && f.amountUnit
                  ? f.amount + ' ' + f.amountUnit
                  : (f.quantity || 1) + ' × ' + (f.servingSize || 'serving'),
                f.estimated || f.aiEstimate ? 'Estimate' : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Label>
            <Label bold>{Math.round(f.calories)} kcal</Label>
            <Label muted size={12}>
              P {round(f.protein)}g C {round(f.carbs)}g F {round(f.fat)}g
            </Label>
          </Card>
        ))}
        {!!water && (
          <Card style={{ width: '100%', ...line }} onPress={() => show('Log water')}>
            <Ionicons color="#65B7FF" name="water" size={24} />
            <Label bold>Water · {water} ml</Label>
          </Card>
        )}
      </View>
      {shortcut && (
        <Link
          icon="sparkles-outline"
          name={shortcut[0]}
          sub={profile.motivation}
          onPress={() => nav(shortcut[1])}
        />
      )}
      {shortcut?.[1] !== 'Groups' && (
        <Link
          name="Groups"
          icon="people-outline"
          sub="Find a challenge or invite a friend"
          onPress={() => nav('Groups')}
        />
      )}
      {shortcut?.[1] !== 'MealPlan' && (
        <Link name="Meal planner" icon="calendar-outline" onPress={() => nav('MealPlan')} />
      )}
      {!!options.snow && motion && <Flurries />}
      {panel && (
        <Sheet title={tr(panel)} close={close}>
          {panel === 'Log something' && (
            <>
              <View style={{ ...line, flexWrap: 'wrap' }}>
                {[
                  ['Food database', 'search', 'LogFood'],
                  ['Saved foods', 'bookmark-outline', 'LogFood'],
                  ['Scan food', 'scan-outline', 'MealScan'],
                  ['Log exercise', 'barbell', 'FastWorkout'],
                ].map(([name, icon, path]) => (
                  <Button
                    key={name}
                    style={{ width: '48%', height: 90, paddingHorizontal: 6 }}
                    icon={icon}
                    onPress={() => nav(path, { tab: name === 'Saved foods' ? name : 'All' })}
                  >
                    {name}
                  </Button>
                ))}
              </View>
              <Link name="Water" icon="water-outline" onPress={() => show('Log water')} />
              <Link name="Steps & active calories" icon="walk" onPress={activitySheet} />
              <Link
                name="Weight"
                icon="scale"
                onPress={() => nav('FoodProgress', { weigh: true })}
              />
            </>
          )}
          {panel === 'Calorie display' && (
            <>
              {['Calories left', 'Calories eaten'].map((name, i) => (
                <Button
                  key={name}
                  active={consumed === !!i}
                  disabled={!i && !d.base}
                  onPress={() => {
                    configure({ consumed: !!i });
                    close();
                  }}
                >
                  {name}
                </Button>
              ))}
              <Link name="Edit nutrition goals" onPress={() => nav('Targets')} />
            </>
          )}
          {panel === 'Daily score' && (
            <>
              <Label bold size={26}>
                {d.score === null ? 'Waiting for more data' : d.score + ' / 100'}
              </Label>
              {tiles.map(([k]) => (
                <Label key={k}>
                  {title(k)} · {round(d.total[k])} {unit(k)} {targets[k] ? ' / ' + targets[k] : ''}
                </Label>
              ))}
              <Label muted>
                Average closeness to your calorie and macro goals. Appears after logging 500 kcal or
                a quarter of your calorie goal, whichever comes first. This measures logging against
                targets, not health.
              </Label>
              <Button onPress={() => nav('Targets')}>Edit nutrition goals</Button>
            </>
          )}
          {panel === 'Log water' && (
            <>
              <Field number label="Water (ml)" value={amount} onChange={set} />
              <View style={line}>
                {[250, 500, 750].map((v) => (
                  <Button
                    key={v}
                    style={{ flex: 1, paddingHorizontal: 3 }}
                    onPress={() => set(String(num(amount) + v))}
                  >
                    {'+' + v + ' ml'}
                  </Button>
                ))}
              </View>
              <Button
                primary
                disabled={!num(amount) || num(amount) > 10000}
                onPress={() => {
                  logWater(num(amount) / 1000, date);
                  set('');
                  close();
                }}
              >
                Log water
              </Button>
              {!!water && (
                <Button
                  disabled={!num(amount) || num(amount) > water}
                  onPress={() => {
                    logWater(-num(amount) / 1000, date);
                    set('');
                    close();
                  }}
                >
                  Subtract amount
                </Button>
              )}
            </>
          )}
          {panel === 'Daily activity' && (
            <>
              <Field
                label="Steps"
                number
                value={activity.steps}
                onChange={(steps) => edit({ ...activity, steps })}
              />
              <Field
                label="Additional active kcal"
                number
                value={activity.extra}
                onChange={(extra) => edit({ ...activity, extra })}
              />
              <Label muted>
                Enter only activity outside your logged workouts. When Health is linked, MFIT uses
                the higher of Health active energy and your manual total.
              </Label>
              <Button
                primary
                disabled={num(activity.extra) > 20000 || num(activity.steps) > 200000}
                onPress={() => {
                  configure({
                    activity: {
                      ...options.activity,
                      [date]: {
                        ...a,
                        steps: Math.round(num(activity.steps)),
                        extra: num(activity.extra),
                      },
                    },
                  });
                  close();
                }}
              >
                Save activity
              </Button>
            </>
          )}
        </Sheet>
      )}
      {badge && (
        <Sheet title="Badge unlocked" close={() => award(null)}>
          <Reveal style={{ alignItems: 'center', gap: 16, padding: 24 }}>
            <Ring icon={badge.icon} value={1} target={1} size={125} />
            <Label bold size={24}>
              {badge.name}
            </Label>
          </Reveal>
          <Button onPress={() => share('I earned a badge in MFIT · ' + badge.name)}>
            Share badge
          </Button>
          <Button
            primary
            onPress={() => {
              award(null);
              nav('Milestones');
            }}
          >
            View all badges
          </Button>
        </Sheet>
      )}
    </Page>
  );
}