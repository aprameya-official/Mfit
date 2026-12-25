import React, { useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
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
export default function Recovery({ navigation: n }) {
  const { logs } = useWorkoutLog(),
    { prefs, updatePrefs } = useOnboarding(),
    { theme: t } = useTheme();
  const [filter, select] = useState('All'),
    [range, change] = useState(7);
  const today = dayKey(),
    checks = prefs.recovery?.date === today ? prefs.recovery.values : {};
  const groups = Object.entries(regions).map(([name, keys]) => {
    let date = null,
      count = 0;
    for (const l of logs)
      for (const ex of l.exercisesList || []) {
        const muscles = [ex.muscleGroup, ...(ex.targetMuscles || [])].filter(Boolean);
        if (!muscles.some((x) => keys.includes(String(x).toLowerCase()))) continue;
        const reps = Array.isArray(ex.sets) ? ex.sets.filter((r) => r.kind !== 'Warm-up').length : 0;
        if (!reps) continue;
        date = date || l.date;
        if (l.date >= offset(today, 1 - range)) count += reps;
      }
    return { name, count, date, status: checks[name] };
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
    <Page title="Muscle recovery" back={() => n.goBack()}>
      <Label muted>
        Check in for today. Tap a muscle below to cycle through how it feels. Unrated muscles stay gray.
      </Label>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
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
          <Label color={colors[g.status] || t.textSecondary}>{states[g.status] || 'Check in  +'}</Label>
        </Pressable>
      ))}
      <Label bold size={20}>
        Muscle distribution
      </Label>
      <View style={line}>
        {[7, 30, 365].map((r) => (
          <Button key={r} active={r === range} onPress={() => change(r)}>
            {r + ' days'}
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
      <Label muted>Working sets per muscle. A compound exercise can train more than one muscle.</Label>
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
    </Page>
  );
}
