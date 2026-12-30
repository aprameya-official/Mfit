import React, { useState } from 'react';
import { View } from 'react-native';
import { Card, useDiary } from '../nutrition/ui';
import { Button, Label, line } from '../training/ui';
import { asFood, meal, slots } from './records';

export function SharedMenu({ date }) {
  const { prefs, updatePrefs, logFood, logs, options } = useDiary();
  const [swap, pick] = useState(null);
  const schedule = prefs.schedule,
    day = schedule?.[date],
    menu = day?.meals;
  if (!menu || !Object.keys(menu).length) return null;
  const choices = [
    ...Object.values(schedule)
      .flatMap((d) => Object.values(d.meals || {}))
      .filter((m) => !m.empty)
      .map((m) => asFood(m, 0)),
    ...(options.meals || []),
    ...(options.foods || []),
  ];
  const alternatives = [
    ...new Map(
      choices.filter((f) => f?.name && f.name !== menu[swap]?.name).map((f) => [f.name, f]),
    ).values(),
  ].slice(0, 10);
  function replace(f) {
    const next = { ...meal(f, +swap), time: menu[swap].time };
    updatePrefs({
      schedule: { ...schedule, [date]: { ...day, meals: { ...menu, [swap]: next } } },
    });
    pick(null);
  }
  return (
    <Card>
      <Label bold size={19}>
        Planned meals
      </Label>
      <Label muted>Log a portion to count it in your diary.</Label>
      {Object.entries(menu)
        .filter(([, m]) => !m.empty)
        .sort((a, b) => a[1].time.localeCompare(b[1].time))
        .map(([i, m]) => {
          const entry = asFood(m, +i),
            done = logs[date]?.some((f) => f.flowSlot === +i);
          return (
            <View key={i} style={{ gap: 6 }}>
              <Label muted size={12}>
                {slots[i].toUpperCase()} · {m.time}
              </Label>
              <View style={line}>
                <View style={{ flex: 1 }}>
                  <Label bold>{entry.name}</Label>
                  <Label muted>{entry.calories} kcal</Label>
                </View>
                <Button
                  label={'Swap ' + slots[i]}
                  icon="swap-horizontal"
                  onPress={() => pick(i === swap ? null : i)}
                />
                <Button
                  disabled={done}
                  onPress={() => logFood({ ...entry, date, flowId: 'slot' + i })}
                >
                  {done ? 'Logged' : 'Log'}
                </Button>
              </View>
              {swap === i && (
                <View style={{ gap: 6 }}>
                  <Label muted>
                    Choose from your plan or saved foods. Check ingredients before swapping.
                  </Label>
                  {alternatives.map((f) => (
                    <Button key={f.name} onPress={() => replace(f)}>
                      {f.name} · {Math.round(f.calories)} kcal
                    </Button>
                  ))}
                  <Button onPress={() => pick(null)}>Cancel</Button>
                </View>
              )}
            </View>
          );
        })}
    </Card>
  );
}
