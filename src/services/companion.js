import { useFoodLog } from '../context/FoodLogContext';
import { budget } from '../nutrition/model';
import { dayKey } from '../utils/training';
import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { useEffect } from 'react';
import { useOnboarding } from '../context/OnboardingContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { snapshot } from '../utils/companion';
export const apple = Platform.OS === 'ios' ? requireOptionalNativeModule('MfitCompanion') : null;

export function useCompanion() {
  const { prefs } = useOnboarding();
  const { logs, live } = useWorkoutLog();
  const food = useFoodLog();
  const today = dayKey();
  const current = budget(
    today,
    prefs.nutritionTargets || prefs.generatedPlan?.dailyTargets || {},
    food.options,
    food.logs,
    logs,
  );
  const liveNutrition = food.options.live;
  const { calories, protein, carbs, fat } = current.total;
  useEffect(() => {
    if (!apple?.liveNutrition) return;
    let active = true;
    apple
      .liveNutrition(
        liveNutrition ? Math.round(calories) + ' kcal logged' : '',
        'P ' + Math.round(protein) + 'g · C ' + Math.round(carbs) + 'g · F ' + Math.round(fat) + 'g',
        false,
      )
      .then((enabled) => {
        if (active && !enabled && liveNutrition) food.configure({ live: false });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [liveNutrition, calories, protein, carbs, fat]);
  const text = food.options.widget
    ? JSON.stringify({
        date: today,
        title: current.base
          ? Math.abs(current.left) + (current.left < 0 ? ' kcal over' : ' kcal left')
          : Math.round(current.total.calories) + ' kcal logged',
        detail:
          'P ' +
          Math.round(current.total.protein) +
          'g · C ' +
          Math.round(current.total.carbs) +
          'g · F ' +
          Math.round(current.total.fat) +
          'g',
      })
    : '';
  useEffect(() => {
    apple?.publishFood?.(text).catch(() => {});
  }, [text]);
  const { widget, watch } = apple ? snapshot(prefs, logs, live) : {};
  useEffect(() => {
    apple?.publish(widget, watch).catch(() => console.warn('Could not refresh device snapshot'));
  }, [widget, watch]);
  useEffect(
    () => () => {
      apple?.liveNutrition?.('', '', false).catch(() => {});
      apple?.publishFood?.('').catch(() => {});
      apple?.publish('', '').catch(() => {});
    },
    [],
  );
}
