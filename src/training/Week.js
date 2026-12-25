import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { Label, Button, line } from './ui';
import { offset, dayKey, record } from '../utils/training';

function format(date, opts) {
  return new Date(date + 'T12:00:00').toLocaleDateString('en-GB', opts);
}
export default function Week({ n }) {
  const { theme: t } = useTheme(),
    { logs } = useWorkoutLog();
  const [weeks, move] = useState(0),
    [show, expand] = useState(false);
  const today = dayKey(),
    end = offset(today, -7 * weeks),
    start = offset(end, -6);
  const dates = Array.from({ length: 7 }, (_, i) => offset(start, i));
  const period = logs.filter((l) => dates.includes(l.date)),
    previous = logs.filter((l) => l.date < start);
  const entries = new Set(period.flatMap((l) => l.exercisesList?.map((e) => e.name) || []));
  const records = [...entries].filter((name) => record(period, name) > record(previous, name));
  const label = (d) => format(d, { day: 'numeric', month: 'short' });
  return (
    <>
      <View style={{ gap: 13 }}>
        <View style={{ ...line, justifyContent: 'space-between' }}>
          <Button icon="chevron-back" label="Previous week" onPress={() => move(weeks + 1)} />
          <Label bold>
            {label(start)} – {label(end)}
          </Label>
          <Button
            icon="chevron-forward"
            label="Next week"
            disabled={!weeks}
            onPress={() => move(weeks - 1)}
          />
        </View>
        <View style={{ ...line, gap: 2 }}>
          {dates.map((date) => {
            const logged = period.some((l) => l.date === date);
            return (
              <Pressable
                key={date}
                accessibilityLabel={'View ' + date}
                accessibilityRole="button"
                onPress={() => n.navigate('Journal', { date })}
                style={{ flex: 1, alignItems: 'center', gap: 9 }}
              >
                <Label muted size={10} bold>
                  {format(date, { weekday: 'short' }).slice(0, 2).toUpperCase()}
                </Label>
                <View
                  style={{
                    width: 36,
                    height: 36,
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderRadius: 20,
                    borderColor: date === today || logged ? t.primary : t.borderLight,
                    borderWidth: 1,
                    backgroundColor: logged ? t.primary : 'transparent',
                  }}
                >
                  <Label bold size={12} color={logged ? t.onPrimary : t.textPrimary}>
                    {Number(date.slice(-2))}
                  </Label>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
      <Pressable
        onPress={() => expand(!show)}
        accessibilityRole="button"
        style={{ ...line, backgroundColor: t.surface, borderRadius: 19, padding: 16 }}
      >
        <Ionicons name="trophy" size={25} color={t.warning} />
        <View style={{ flex: 1, gap: 4 }}>
          <Label bold color={t.primary}>
            {records.length} personal {records.length === 1 ? 'record' : 'records'}
          </Label>
          <Label muted size={12}>
            {period.length} workouts this week
          </Label>
        </View>
        <Ionicons name={show ? 'chevron-up' : 'chevron-forward'} color={t.textSecondary} size={18} />
      </Pressable>
      {show && (
        <View style={{ gap: 8 }}>
          {records.length ? (
            records.map((name) => (
              <Pressable key={name} onPress={() => n.navigate('ExerciseDetail', { exercise: { name } })}>
                <Label>
                  {name} · {record(period, name)} kg
                </Label>
              </Pressable>
            ))
          ) : (
            <Label muted>Your new best weights will appear here.</Label>
          )}
        </View>
      )}
    </>
  );
}
