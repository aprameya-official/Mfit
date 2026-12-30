import React, { useState } from 'react';
import { View } from 'react-native';
import { Button, Label, line } from '../training/ui';
import PlanCard from './PlanCard';
import { MovementCards } from '../training/MovementCards';
import { DayCard, MealCard } from '../nutrition/MealCard';
import { dayKey, offset } from '../utils/training';
import { meal, slots } from '../sync/records';
import { useTheme } from '../context/ThemeContext';

export default function PlanPreview({ plan, guide }) {
  const { theme: t } = useTheme();
  const [selected, set] = useState(null);
  const workouts = plan.workoutPlan || [],
    food = plan.mealPlan || {};
  const days = Array.from(
    { length: Math.max(workouts.length, food.days?.length || 0, food.meals?.length ? 7 : 0) },
    (_, i) => {
      const date = offset(dayKey(), i),
        workout = workouts[i];
      const meals = (food.days?.[i]?.meals || food.meals || [])
        .map((m, j) => {
          const mealSlot = String(m.mealSlot || m.meal || slots[j] || 'snack').toLowerCase();
          return { ...m, mealSlot, time: meal(m, Math.max(0, slots.indexOf(mealSlot))).time };
        })
        .sort((a, b) => a.time.localeCompare(b.time));
      return { workout, meals, date };
    },
  );
  const current = days[selected];
  const targets = plan.dailyTargets || {};
  const energy = targets.calories ?? food.dailyCalories ?? plan.summary?.estimatedDailyCalories;
  const macros = ['protein', 'carbs', 'fat']
    .filter((key) => targets[key] != null)
    .map((key) => targets[key] + ' g ' + key);
  const schedule = [
    plan.summary?.workoutsPerWeek && plan.summary.workoutsPerWeek + ' workouts/week',
    plan.summary?.avgDurationMinutes && plan.summary.avgDurationMinutes + ' min each',
  ]
    .filter(Boolean)
    .join(' · ');
  if (!current)
    return (
      <View style={{ gap: 11 }}>
        {!!(energy || macros.length || schedule) && (
          <PlanCard>
            {!!schedule && <Label bold>{schedule}</Label>}
            {!!energy && (
              <Label bold size={18} color={t.primary}>
                {energy} kcal/day
              </Label>
            )}
            {!!macros.length && (
              <Label muted size={13}>
                {macros.join(' · ')}
              </Label>
            )}
          </PlanCard>
        )}
        {days.map((d, i) => (
          <DayCard key={d.date} {...d} onPress={() => set(i)} />
        ))}
      </View>
    );
  const { workout, meals, date } = current;
  return (
    <View style={{ gap: 12 }}>
      <View style={line}>
        <Button icon="chevron-back" onPress={() => set(null)}>
          Week
        </Button>
        <Label bold size={18}>
          {new Date(date + 'T12:00:00').toLocaleDateString('en-GB', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
          })}
        </Label>
      </View>
      {!!workout && (
        <>
          <Label size={20} bold>
            {workout.title}
          </Label>
          {!!workout.warmup && <Label muted>{workout.warmup}</Label>}
          <MovementCards exercises={workout.exercises || []} guide={guide} />
        </>
      )}
      {!!meals.length && (
        <>
          <View style={line}>
            <Label bold size={20} style={{ flex: 1 }}>
              Meals
            </Label>
            <Label bold color={t.primary}>
              {Math.round(meals.reduce((sum, m) => sum + Number(m.calories || 0), 0))} kcal
            </Label>
          </View>
          {meals.map((food, i) => (
            <MealCard key={i} food={food} />
          ))}
        </>
      )}
    </View>
  );
}
