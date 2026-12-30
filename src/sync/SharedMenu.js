import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { useDiary } from '../nutrition/ui';
import { MealPhoto, MealCard, DayCard } from '../nutrition/MealCard';
import { Button, Label, line } from '../training/ui';
import Sheet from '../training/Sheet';
import { asFood, meal } from './records';
import { offset } from '../utils/training';

function entries(day) {
  return Object.entries(day?.meals || {})
    .filter(([, m]) => m && !m.empty)
    .map(([i, m]) => asFood(m, +i))
    .sort((a, b) => a.time.localeCompare(b.time));
}
function Week({ date, schedule, select, close }) {
  const [start, set] = useState(() =>
    offset(date, -((new Date(date + 'T12:00:00').getDay() + 6) % 7)),
  );
  const label = (d) =>
    new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return (
    <Sheet title="Weekly meals" close={close}>
      <View style={{ ...line, justifyContent: 'space-between' }}>
        <Button
          label="Previous meal week"
          icon="chevron-back"
          onPress={() => set(offset(start, -7))}
        />
        <Label bold size={17}>
          {label(start) + ' – ' + label(offset(start, 6))}
        </Label>
        <Button
          label="Next meal week"
          icon="chevron-forward"
          onPress={() => set(offset(start, 7))}
        />
      </View>
      {Array.from({ length: 7 }, (_, i) => {
        const key = offset(start, i);
        return (
          <DayCard
            key={key}
            date={key}
            meals={entries(schedule[key])}
            selected={key === date}
            onPress={() => {
              select(key);
              close();
            }}
          />
        );
      })}
    </Sheet>
  );
}

export function SharedMenu({ date, select }) {
  const { prefs, updatePrefs, logFood, logs, options } = useDiary();
  const [swap, pick] = useState(null),
    [week, open] = useState(false);
  const schedule = prefs.schedule || {},
    day = schedule[date],
    menu = day?.meals;
  if (!Object.values(schedule).some((d) => Object.keys(d.meals || {}).length)) return null;
  const planned = entries(day);
  const choices =
    swap == null
      ? []
      : [
          ...Object.values(schedule).flatMap(entries),
          ...(options.meals || []),
          ...(options.foods || []),
        ];
  const alternatives = [
    ...new Map(
      choices.filter((f) => f?.name && f.name !== menu?.[swap]?.name).map((f) => [f.name, f]),
    ).values(),
  ].slice(0, 10);
  function replace(f) {
    const next = { ...meal(f, swap), time: menu[swap].time };
    updatePrefs({
      schedule: { ...schedule, [date]: { ...day, meals: { ...menu, [swap]: next } } },
    });
    pick(null);
  }
  return (
    <View style={{ gap: 11 }}>
      <View style={line}>
        <Label bold size={19} style={{ flex: 1 }}>
          Planned meals
        </Label>
        <Button icon="calendar-outline" onPress={() => open(true)}>
          Week
        </Button>
      </View>
      {!planned.length && <Label muted>No meals planned for this day.</Label>}
      {planned.map((entry) => {
        const i = entry.flowSlot,
          done = logs[date]?.some((f) => f.flowSlot === i);
        return (
          <MealCard
            key={i}
            food={entry}
            logged={done}
            swapping={swap === i}
            swap={() => pick(swap === i ? null : i)}
            log={() => logFood({ ...entry, date, flowId: 'slot' + i })}
          >
            {swap === i && (
              <>
                <Label muted>
                  Choose from your plan or saved foods. Check ingredients before swapping.
                </Label>
                {done && <Label muted>Swapping keeps your logged portion unchanged.</Label>}
                {!alternatives.length && <Label muted>No other meals available yet.</Label>}
                {alternatives.map((f) => (
                  <Pressable
                    key={f.name}
                    accessibilityRole="button"
                    onPress={() => replace(f)}
                    style={line}
                  >
                    <MealPhoto item={f} size={46} />
                    <Label style={{ flex: 1 }} bold>
                      {f.name + ' · ' + Math.round(f.calories) + ' kcal'}
                    </Label>
                  </Pressable>
                ))}
                <Button onPress={() => pick(null)}>Cancel</Button>
              </>
            )}
          </MealCard>
        );
      })}
      {week && <Week date={date} schedule={schedule} select={select} close={() => open(false)} />}
    </View>
  );
}
