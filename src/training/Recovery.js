import React, { useState } from 'react';
import { View, ScrollView, Pressable, TextInput } from 'react-native';
import Body from 'react-native-body-highlighter';
import Svg, { Polygon, Line } from 'react-native-svg';
import { Label, Page, Button, line, Reveal } from './ui';
import { useTheme } from '../context/ThemeContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { useOnboarding } from '../context/OnboardingContext';
import { dayKey, offset } from '../utils/training';
const regions = {
  Chest: ['chest', 'pectorals'],
  Shoulders: ['shoulders', 'deltoids', 'delts'],
  Back: ['back', 'upper-back', 'lower-back', 'trapezius', 'traps', 'lats', 'middle back', 'lower back'],
  Biceps: ['biceps'],
  Triceps: ['triceps'],
  Forearms: ['forearms', 'forearm'],
  Core: ['abs', 'core', 'abdominals', 'obliques'],
  Quads: ['quads', 'quadriceps', 'legs'],
  Glutes: ['gluteal', 'glutes'],
  Hamstrings: ['hamstrings', 'hamstring'],
  Calves: ['calves', 'soleus'],
  Adductors: ['adductors'],
};
const body = {
  Chest: 'chest',
  Shoulders: 'deltoids',
  Back: 'upper-back',
  Biceps: 'biceps',
  Triceps: 'triceps',
  Forearms: 'forearm',
  Core: 'abs',
  Quads: 'quadriceps',
  Glutes: 'gluteal',
  Hamstrings: 'hamstring',
  Calves: 'calves',
  Adductors: 'adductors',
};
const colors = ['#76e995', '#ffd26a', '#fc805e'];
const states = ['Ready', 'Recovering', 'Fatigued'];
const splits = {
  Push: ['Chest', 'Shoulders', 'Triceps'],
  Pull: ['Back', 'Biceps', 'Forearms'],
  Legs: ['Quads', 'Glutes', 'Hamstrings', 'Adductors', 'Calves'],
  Core: ['Core'],
};
export default function Recovery({ navigation: n, route }) {
  const [section, switchTo] = useState(route.params?.section ?? 0);
  const titles = ['Muscle recovery', 'Muscle distribution', 'Muscle targets'];
  const { logs } = useWorkoutLog(),
    { prefs, updatePrefs } = useOnboarding(),
    { theme: t } = useTheme();
  const [filter, select] = useState('All'),
    [range, change] = useState(7),
    [period, move] = useState(0),
    [metric, choose] = useState('Sets');
  const today = dayKey(),
    checks = prefs.recovery?.date === today ? prefs.recovery.values : {};
  const end = offset(today, -period * range),
    start = offset(end, 1 - range);
  const groups = Object.entries(regions).map(([name, keys]) => {
    let date = null,
      count = 0,
      weekly = 0;
    for (const l of logs)
      for (const ex of l.exercisesList || []) {
        const muscles = [ex.muscleGroup, ...(ex.targetMuscles || [])].filter(Boolean);
        if (!muscles.some((x) => keys.includes(String(x).toLowerCase()))) continue;
        const reps = Array.isArray(ex.sets) ? ex.sets.filter((r) => r.kind !== 'Warm-up').length : 0;
        if (!reps) continue;
        if (!date || date < l.date) date = l.date;
        if (l.date >= offset(today, -6) && l.date <= today) weekly += reps;
        if (l.date >= start && l.date <= end)
          count +=
            metric === 'Sets'
              ? reps
              : ex.sets
                  .filter((r) => r.kind !== 'Warm-up')
                  .reduce((sum, r) => sum + Number(r.weight || 0) * Number(r.reps || 0), 0);
      }
    return { name, weekly, count: Math.round(count * 10) / 10, date, status: checks[name] };
  });
  const shown = groups.filter((g) => filter === 'All' || states[g.status] === filter);
  const counts = Object.values(splits).map((names) =>
    groups.reduce((sum, g) => sum + (names.includes(g.name) ? g.count : 0), 0),
  );
  const diamond = (r) =>
    [
      [120, 110 - r[0]],
      [120 + r[1], 110],
      [120, 110 + r[2]],
      [120 - r[3], 110],
    ]
      .map((p) => p.join(','))
      .join(' ');
  return (
    <Page key={section} title={titles[section]} back={() => n.goBack()}>
      <View style={{ ...line, gap: 5 }}>
        {['Recovery', 'Distribution', 'Targets'].map((v, i) => (
          <Button
            key={i}
            active={i === section}
            style={{ flex: 1, paddingHorizontal: 2 }}
            onPress={() => switchTo(i)}
          >
            {v}
          </Button>
        ))}
      </View>
      {section === 0 && (
        <>
          <View style={{ ...line, paddingVertical: 10 }}>
            {states.map((s, i) => (
              <Pressable
                key={s}
                onPress={() => select(s)}
                style={{ flex: 1, alignItems: 'center', gap: 6 }}
              >
                <Label size={24} bold color={t.isDarkMode ? colors[i] : t.textPrimary}>
                  {groups.filter((g) => g.status === i).length}
                </Label>
                <Label muted size={12}>
                  {s}
                </Label>
              </Pressable>
            ))}
          </View>

          <Label muted>
            Check in for today. Tap a muscle below to cycle through how it feels. Unrated muscles stay
            gray.
          </Label>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 6 }}
          >
            {['All', ...states].map((k) => (
              <Button key={k} active={k === filter} onPress={() => select(k)}>
                {k}
              </Button>
            ))}
          </ScrollView>
          <Reveal
            key={filter}
            style={{ ...line, justifyContent: 'center', borderRadius: 24, backgroundColor: t.surface }}
          >
            {['front', 'back'].map((side) => (
              <Body
                key={side}
                side={side}
                gender={prefs.gender === 'female' ? 'female' : 'male'}
                data={shown
                  .filter((g) => g.status != null)
                  .map((g) => ({ slug: body[g.name], intensity: g.status + 1 }))}
                defaultFill="#37505a"
                colors={colors}
                scale={0.64}
              />
            ))}
          </Reveal>
          {!shown.length && <Label muted>No muscles marked {filter.toLowerCase()}.</Label>}
          {shown.map((g) => (
            <Pressable
              key={g.name}
              style={{ ...line, minHeight: 48 }}
              onPress={() =>
                updatePrefs({
                  recovery: {
                    date: today,
                    values: { ...checks, [g.name]: g.status === 2 ? null : (g.status ?? -1) + 1 },
                  },
                })
              }
            >
              <View style={{ flex: 1 }}>
                <Label bold>{g.name}</Label>
                <Label size={11} muted>
                  {g.date ? 'Last trained ' + g.date : 'No workouts yet'}
                </Label>
              </View>
              <Label color={colors[g.status] || t.textSecondary}>
                {states[g.status] || 'Check in  +'}
              </Label>
            </Pressable>
          ))}
        </>
      )}
      {section === 1 && (
        <>
          <View style={line}>
            {[7, 30, 365].map((r) => (
              <Button
                key={r}
                active={r === range}
                onPress={() => {
                  change(r);
                  move(0);
                }}
              >
                {{ 7: 'Week', 30: 'Month', 365: 'Year' }[r]}
              </Button>
            ))}
          </View>
          <View style={line}>
            <Button icon="chevron-back" label="Earlier period" onPress={() => move(period + 1)} />
            <Label style={{ flex: 1, textAlign: 'center' }} size={12}>
              {start} – {end}
            </Label>
            <Button
              icon="chevron-forward"
              label="Later period"
              disabled={!period}
              onPress={() => move(period - 1)}
            />
          </View>
          <View style={line}>
            {['Sets', 'Volume (kg)'].map((x) => (
              <Button key={x} active={metric === x} onPress={() => choose(x)}>
                {x}
              </Button>
            ))}
          </View>
          <Reveal
            key={range}
            style={{ backgroundColor: t.surface, borderRadius: 20, padding: 16, alignItems: 'center' }}
          >
            <Label bold>Push · {counts[0]}</Label>
            <View style={{ ...line, gap: 2 }}>
              <Label size={12}>Core {counts[3]}</Label>
              <Svg width={185} height={170} viewBox="0 0 240 220">
                {[25, 50, 75, 100].map((v) => (
                  <Polygon
                    key={v}
                    points={diamond([v, v, v, v])}
                    fill="transparent"
                    stroke={t.borderLight}
                    strokeWidth="2"
                  />
                ))}
                <Line x1="120" x2="120" y1="10" y2="210" stroke={t.borderLight} />
                <Line x1="20" x2="220" y1="110" y2="110" stroke={t.borderLight} />
                <Polygon
                  points={diamond(counts.map((v) => (v / Math.max(1, ...counts)) * 100))}
                  fill={t.primary + '44'}
                  stroke={t.primary}
                  strokeWidth="3"
                />
              </Svg>
              <Label size={12}>Pull {counts[1]}</Label>
            </View>
            <Label bold>Legs · {counts[2]}</Label>
          </Reveal>
          <Label muted>{metric} per muscle. A compound exercise can train more than one muscle.</Label>
          {groups.map((g) => (
            <View key={g.name} style={{ gap: 6 }}>
              <Label>
                {g.name} · {g.count}
              </Label>
              <View
                style={{
                  height: 6,
                  borderRadius: 3,
                  width: (g.count / Math.max(1, ...groups.map((x) => x.count))) * 100 + '%',
                  backgroundColor: t.primary,
                }}
              />
            </View>
          ))}
        </>
      )}
      {section === 2 && (
        <>
          <Label bold size={20}>
            Weekly muscle targets
          </Label>
          <Label muted>
            Set your own working set goals for the last 7 days. Leave blank to remove a target.
          </Label>
          {groups.map((g) => {
            const goal = prefs.muscleGoals?.[g.name] || '';
            return (
              <View key={g.name} style={{ gap: 5 }}>
                <View style={line}>
                  <Label bold style={{ flex: 1 }}>
                    {g.name}
                  </Label>
                  <Label muted>{g.weekly} /</Label>
                  <TextInput
                    accessibilityLabel={g.name + ' weekly sets'}
                    value={goal}
                    maxLength={3}
                    placeholder="—"
                    placeholderTextColor={t.textSecondary}
                    keyboardType="number-pad"
                    onChangeText={(v) =>
                      updatePrefs({
                        muscleGoals: {
                          ...prefs.muscleGoals,
                          [g.name]: v.replace(/[^0-9]/g, '').replace(/^0+/, ''),
                        },
                      })
                    }
                    style={{
                      width: 64,
                      height: 44,
                      borderRadius: 12,
                      backgroundColor: t.surface,
                      color: t.textPrimary,
                      textAlign: 'center',
                    }}
                  />
                </View>
                {!!goal && (
                  <View style={{ height: 5, borderRadius: 5, backgroundColor: t.surface }}>
                    <View
                      style={{
                        height: 5,
                        borderRadius: 5,
                        backgroundColor: t.primary,
                        width: Math.min(100, (g.weekly / Number(goal)) * 100) + '%',
                      }}
                    />
                  </View>
                )}
              </View>
            );
          })}
        </>
      )}
    </Page>
  );
}
