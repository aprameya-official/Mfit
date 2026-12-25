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
  const { widget, watch } = apple ? snapshot(prefs, logs, live) : {};
  useEffect(() => {
    apple?.publish(widget, watch).catch(() => console.warn('Could not refresh device snapshot'));
  }, [widget, watch]);
  useEffect(
    () => () => {
      apple?.publish('', '').catch(() => {});
    },
    [],
  );
}
