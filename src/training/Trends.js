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
  const [metric, change] = useState('Volume'),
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
      value: Math.round(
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
    <Page title="Progress" trailing={<Button onPress={() => n.navigate('Stats')}>All stats</Button>}>
      <View style={line}>
        {[
          [logs.length, 'Workouts'],
          [calculateStreak().dailyStreak, 'Day streak'],
          [Math.round(logs.reduce((a, l) => a + l.durationMin, 0)), 'Minutes'],
        ].map(([v, k]) => (
          <View
            key={k}
            style={{ flex: 1, backgroundColor: t.surface, padding: 14, gap: 6, borderRadius: 18 }}
          >
            <Label bold size={22}>
              {v}
            </Label>
            <Label muted size={11}>
              {k}
            </Label>
          </View>
        ))}
      </View>
      <View style={{ backgroundColor: t.surface, borderRadius: 22, padding: 16, gap: 12 }}>
        <Label muted size={12}>
          LAST 7 DAYS
        </Label>
        <Label bold size={30}>
          {weeks.at(-1).value.toLocaleString()} {metric === 'Volume' ? 'kg' : metric.toLowerCase()}
        </Label>
        <View style={{ ...line, alignItems: 'flex-end' }}>
          {weeks.map((w, i) => (
            <Reveal key={metric + i} delay={i * 40} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
              <Label size={10} numberOfLines={1}>
                {w.value}
              </Label>
              <View
                style={{
                  height: Math.max(3, (100 * w.value) / max),
                  width: '65%',
                  borderRadius: 5,
                  backgroundColor: w.value ? (i === 5 ? t.primary : '#9b8dff') : t.glassLight,
                }}
              />
              <Label size={10} muted>
                {w.start.slice(5)}
              </Label>
            </Reveal>
          ))}
        </View>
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
      <Button icon="body" onPress={() => n.navigate('Recovery')}>
        Muscle recovery & distribution
      </Button>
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
                width: (m.count / Math.max(1, ...[...muscles.values()].map((x) => x.count))) * 100 + '%',
                height: 5,
                backgroundColor: t.primary,
                borderRadius: 5,
              }}
            />
          </View>
        </View>
      ))}
      {!names.size && <Button onPress={() => n.navigate('Home')}>Log a workout to see trends</Button>}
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
        <View key={l.id} style={{ backgroundColor: t.surface, padding: 14, borderRadius: 18, gap: 10 }}>
          <Pressable onPress={() => toggle(expanded === l.id ? null : l.id)}>
            <Label bold>
              {l.workoutName} {expanded === l.id ? '−' : '+'}
            </Label>
            <Label muted size={12}>
              {l.date} · {l.durationMin} min · {l.weightLifted} kg
            </Label>
          </Pressable>
          {expanded === l.id && (
            <>
              <Button icon="share-outline" onPress={() => n.navigate('ConnectedDevices', { id: l.id })}>
                Export workout
              </Button>
              {l.exercisesList?.map((e, i) => (
                <View key={i}>
                  <Label>{e.name}</Label>
                  <Label muted>
                    {e.sets
                      ?.map?.((r) =>
                        [r.kind, r.seconds ? r.seconds + 's' : r.reps + ' × ' + r.weight + 'kg'].join(
                          ' ',
                        ),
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
    </Page>
  );
}
