import Week from './Week';
import { Ionicons } from '@expo/vector-icons';
import { useOnboarding } from '../context/OnboardingContext';
import { confirmAction } from '../training/confirm';
import React, { useState } from 'react';
import { View, Pressable, Alert } from 'react-native';
import { Button, Label, Page, Reveal, line } from './ui';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { useTheme } from '../context/ThemeContext';
import { dayKey, offset, record } from '../utils/training';
export default function Trends({ navigation: n }) {
  const { logs, removeWorkout, calculateStreak } = useWorkoutLog(),
    { theme: t } = useTheme();
  const { prefs } = useOnboarding();
  const units = prefs.lb ? 'lb' : 'kg';
  const load = (value) => Math.round((Number(value) || 0) * (prefs.lb ? 2.20462262 : 1));
  const [metric, change] = useState('Volume'),
    [week, inspect] = useState(5),
    [expanded, toggle] = useState(null);
  const today = dayKey(),
    names = new Set(),
    muscles = new Map();
  for (const l of logs)
    for (const e of l.exercisesList || []) {
      if (!Array.isArray(e.sets)) continue;
      const sets = e.sets.filter((r) => r.kind !== 'Warm-up');
      if (!sets.length) continue;
      names.add(e.name);
      for (const muscle of e.targetMuscles?.length ? e.targetMuscles : [e.muscleGroup || 'Other']) {
        if (!muscles.has(muscle)) muscles.set(muscle, { date: l.date, count: 0 });
        if (l.date >= offset(today, -6)) muscles.get(muscle).count += sets.length;
      }
    }
  const weeks = Array.from({ length: 6 }, (_, i) => {
    const end = offset(today, 7 * (i - 5)),
      start = offset(end, -6);
    const sessions = logs.filter((l) => l.date >= start && l.date <= end);
    return {
      start,
      value: (metric === 'Volume' ? load : Math.round)(
        sessions.reduce(
          (s, l) =>
            s +
            Number(
              l[
                {
                  Volume: 'weightLifted',
                  Reps: 'reps',
                  Minutes: 'durationMin',
                  Calories: 'caloriesBurned',
                }[metric]
              ] || 0,
            ),
          0,
        ),
      ),
    };
  });
  const max = Math.max(1, ...weeks.map((w) => w.value));
  return (
    <Page
      title="Progress"
      trailing={
        <>
          <Button label="All stats" icon="stats-chart-outline" onPress={() => n.navigate('Stats')} />
          <Button label="Calendar" icon="calendar-outline" onPress={() => n.navigate('Journal')} />
        </>
      }
    >
      <Week n={n} />
      <Button icon="nutrition-outline" onPress={() => n.navigate('FoodProgress')}>
        Nutrition & weight
      </Button>
      <View style={line}>
        {[
          [logs.length, 'Workouts', 'barbell-outline', t.primary],
          [calculateStreak().dailyStreak, 'Day streak', 'flame-outline', t.warning],
          [Math.round(logs.reduce((a, l) => a + l.durationMin, 0)), 'Minutes', 'time-outline', t.accent],
        ].map(([v, k, icon, tint]) => (
          <View
            key={k}
            style={{ flex: 1, backgroundColor: t.surface, padding: 14, gap: 6, borderRadius: 18 }}
          >
            <Ionicons name={icon} color={tint} size={21} />
            <Label adjustsFontSizeToFit numberOfLines={1} bold size={22}>
              {v}
            </Label>
            <Label muted size={11}>
              {k}
            </Label>
          </View>
        ))}
      </View>
      <View style={{ gap: 4, backgroundColor: t.surface, borderRadius: 20, padding: 12 }}>
        {['Muscle recovery', 'Muscle distribution', 'Muscle targets'].map((title, i) => (
          <Pressable
            key={title}
            accessibilityRole="button"
            style={{ ...line, paddingHorizontal: 6, minHeight: 52 }}
            onPress={() => n.navigate('Recovery', { section: i })}
          >
            <Ionicons
              name={['body-outline', 'pie-chart-outline', 'locate-outline'][i]}
              size={20}
              color={t.primary}
            />
            <Label bold style={{ flex: 1 }}>
              {title}
            </Label>
            <Ionicons name="chevron-forward" size={16} color={t.textTertiary} />
          </Pressable>
        ))}
      </View>
      <Label size={19} bold>
        Weekly progress
      </Label>
      <View style={{ backgroundColor: t.surface, borderRadius: 22, padding: 16, gap: 12 }}>
        <View style={{ ...line, justifyContent: 'space-between' }}>
          <Label muted size={12}>
            {week === 5 ? 'Last 7 days' : weeks[week].start + ' – ' + offset(weeks[week].start, 6)}
          </Label>
          <Label size={12} bold color={t.primary}>
            {metric}
          </Label>
        </View>
        <Label bold size={30}>
          {weeks[week].value.toLocaleString()} {metric === 'Volume' ? units : metric.toLowerCase()}
        </Label>
        {logs.length === 0 ? (
          <View style={{ padding: 16, borderRadius: 16, backgroundColor: t.glass, gap: 10 }}>
            <Label bold size={17}>
              Your first week starts here
            </Label>
            <Label muted>
              Finish a workout to see six weeks of trends, personal records and muscle activity.
            </Label>
            <Button icon="arrow-forward" active onPress={() => n.navigate('Home')}>
              Go to my plan
            </Button>
          </View>
        ) : (
          <>
            <Label muted size={12}>
              Select a week to see its total
            </Label>
            <View style={{ ...line, alignItems: 'flex-end' }}>
              {weeks.map((w, i) => (
                <Reveal key={metric + i} delay={i * 40} style={{ flex: 1 }}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: week === i }}
                    accessibilityLabel={'Week of ' + w.start}
                    onPress={() => inspect(i)}
                    style={{ alignItems: 'center', gap: 6, minHeight: 142, justifyContent: 'flex-end' }}
                  >
                    <Label size={10} numberOfLines={1}>
                      {w.value}
                    </Label>
                    <View
                      style={{
                        height: Math.max(3, (100 * w.value) / max),
                        width: '65%',
                        borderRadius: 5,
                        backgroundColor: i === week ? t.primary : w.value ? t.accent : t.glassLight,
                      }}
                    />
                    <Label size={10} muted>
                      {w.start.slice(5)}
                    </Label>
                  </Pressable>
                </Reveal>
              ))}
            </View>
          </>
        )}
        <View style={{ ...line, gap: 4 }}>
          {['Volume', 'Reps', 'Minutes', 'Calories'].map((m) => (
            <Button
              key={m}
              style={{ flexGrow: 1, paddingHorizontal: 4 }}
              active={m === metric}
              onPress={() => change(m)}
            >
              {m}
            </Button>
          ))}
        </View>
      </View>
      <Button icon="sparkles-outline" onPress={() => n.navigate('Coach')}>
        Training review & coaching
      </Button>
      <Button icon="calendar-outline" onPress={() => n.navigate('Journal')}>
        Calendar & measurements
      </Button>

      {!!logs.length && (
        <>
          <Label size={19} bold>
            Muscle activity
          </Label>
          <Label muted>
            Working sets this week and last training date. Use how you feel to judge recovery.
          </Label>
          {[...muscles].map(([name, m]) => (
            <View key={name} style={{ gap: 7 }}>
              <View style={line}>
                <Label bold style={{ flex: 1, textTransform: 'capitalize' }}>
                  {name}
                </Label>
                <Label muted size={12}>
                  {m.count} {m.count === 1 ? 'set' : 'sets'} · {m.date}
                </Label>
              </View>
              <View style={{ height: 5, backgroundColor: t.surface, borderRadius: 5 }}>
                <View
                  style={{
                    width:
                      (m.count / Math.max(1, ...[...muscles.values()].map((x) => x.count))) * 100 + '%',
                    height: 5,
                    backgroundColor: t.primary,
                    borderRadius: 5,
                  }}
                />
              </View>
            </View>
          ))}
          {!names.size && (
            <Button onPress={() => n.navigate('Home')}>Log a workout to see trends</Button>
          )}
          <Label size={19} bold>
            Personal records
          </Label>
          {[...names].map((name) => (
            <Pressable
              key={name}
              style={{ ...line, minHeight: 44 }}
              onPress={() => n.navigate('ExerciseDetail', { exercise: { name } })}
            >
              <Label style={{ flex: 1 }}>{name}</Label>
              <Label bold color={t.primary}>
                {record(logs, name) ? record(logs, name) + ' kg' : 'Bodyweight'} ›
              </Label>
            </Pressable>
          ))}
          <Label size={19} bold>
            History
          </Label>
          {logs.map((l) => (
            <View
              key={l.id}
              style={{ backgroundColor: t.surface, padding: 14, borderRadius: 18, gap: 10 }}
            >
              <Pressable onPress={() => toggle(expanded === l.id ? null : l.id)}>
                <Label bold>
                  {l.workoutName} {expanded === l.id ? '−' : '+'}
                </Label>
                <Label muted size={12}>
                  {l.date} · {l.durationMin} min · {load(l.weightLifted)} {units}
                </Label>
              </Pressable>
              {expanded === l.id && (
                <>
                  <Button
                    icon="share-outline"
                    onPress={() => n.navigate('ConnectedDevices', { id: l.id })}
                  >
                    Export workout
                  </Button>
                  {l.exercisesList?.map((e, i) => (
                    <View key={i}>
                      <Label>{e.name}</Label>
                      <Label muted>
                        {e.sets
                          ?.map?.((r) =>
                            [
                              r.kind,
                              r.seconds
                                ? r.seconds + 's'
                                : r.reps +
                                  ' × ' +
                                  Number(
                                    ((Number(r.weight) || 0) * (prefs.lb ? 2.20462262 : 1)).toFixed(2),
                                  ) +
                                  units,
                            ].join(' '),
                          )
                          .join(' · ')}
                      </Label>
                      {!!e.note && <Label>{e.note}</Label>}
                    </View>
                  ))}
                  <Button
                    onPress={() =>
                      confirmAction('Remove this workout?', l.workoutName, [
                        { text: 'Cancel' },
                        { text: 'Remove', style: 'destructive', onPress: () => removeWorkout(l.id) },
                      ])
                    }
                  >
                    Delete workout
                  </Button>
                </>
              )}
            </View>
          ))}
        </>
      )}
    </Page>
  );
}
