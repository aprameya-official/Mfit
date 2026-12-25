import { useWords } from '../training/language';
import React, { useEffect, useState } from 'react';
import {
  View,
  Pressable,
  TextInput,
  ScrollView,
  Switch,
  Animated,
  Share,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Label, line, Button, useMotion } from '../training/ui';
import { useTheme } from '../context/ThemeContext';
import { useFoodLog } from '../context/FoodLogContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { useOnboarding } from '../context/OnboardingContext';
import { CircularProgress } from '../components/Buttons';
import { budget, milestones } from './model';
import { dayKey } from '../utils/training';
export function useDiary() {
  const food = useFoodLog(),
    { logs: workouts } = useWorkoutLog(),
    { prefs, updatePrefs } = useOnboarding(),
    { theme: t } = useTheme();
  const options = food.options,
    targets = prefs.nutritionTargets || prefs.generatedPlan?.dailyTargets || {};
  const stats = React.useMemo(
    () => milestones(food.logs, food.waterLogs, food.weightLogs, { ...options, targets }, workouts),
    [
      food.logs,
      food.waterLogs,
      food.weightLogs,
      options,
      prefs.nutritionTargets,
      prefs.generatedPlan,
      workouts,
      dayKey(),
    ],
  );
  return {
    ...food,
    prefs,
    updatePrefs,
    t,
    workouts,
    targets,
    stats,
    day: (d) => budget(d, targets, options, food.logs, workouts),
  };
}
export function Card({ children, onPress, style, label }) {
  const { theme: t } = useTheme();
  const box = {
    borderWidth: 1,
    borderColor: t.isDarkMode ? '#ffffff07' : t.border,
    backgroundColor: t.surface,
    borderRadius: 23,
    padding: 17,
    gap: 11,
    ...style,
  };
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [box, { opacity: pressed ? 0.78 : 1 }]}
    >
      {children}
    </Pressable>
  ) : (
    <View style={box}>{children}</View>
  );
}
export function Field({ label, value, onChange, number = false, placeholder, style, ...props }) {
  const { theme: t } = useTheme();
  return (
    <View style={{ gap: 6, ...style }}>
      {!!label && (
        <Label muted size={12}>
          {label}
        </Label>
      )}
      <TextInput
        {...props}
        style={{
          color: t.textPrimary,
          backgroundColor: t.glassLight,
          borderRadius: 15,
          fontSize: 16,
          fontFamily: 'Manrope_600SemiBold',
          paddingHorizontal: 14,
          height: 49,
          minWidth: 0,
        }}
        accessibilityLabel={label || placeholder}
        value={String(value ?? '')}
        placeholder={placeholder}
        placeholderTextColor={t.textSecondary}
        maxLength={number ? 8 : 120}
        keyboardType={number ? 'decimal-pad' : 'default'}
        onChangeText={(s) => {
          const v = number ? s.replace(',', '.') : s;
          if (!number || /^\d*\.?\d*$/.test(v)) onChange(v);
        }}
      />
    </View>
  );
}
export function Tabs({ items, active, select, scroll = false }) {
  const buttons = items.map((x) => (
    <Button
      key={x}
      style={{ flex: scroll ? undefined : 1, paddingHorizontal: scroll ? 13 : 3 }}
      active={x === active}
      onPress={() => select(x)}
    >
      {x}
    </Button>
  ));
  return scroll ? (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {buttons}
      </ScrollView>
    </View>
  ) : (
    <View style={{ ...line, gap: 5 }}>{buttons}</View>
  );
}
export function Link({ name, icon = 'chevron-forward', onPress, sub, checked }) {
  const tr = useWords();
  const { theme: t } = useTheme();
  return (
    <Pressable
      accessibilityRole={checked === undefined ? 'button' : 'switch'}
      accessibilityState={checked === undefined ? {} : { checked }}
      style={{ ...line, minHeight: 46 }}
      onPress={onPress}
    >
      <Ionicons name={icon} size={20} color={t.primary} />
      <View style={{ flex: 1, gap: 3 }}>
        <Label bold>{tr(name)}</Label>
        {!!sub && (
          <Label muted size={12}>
            {sub}
          </Label>
        )}
      </View>
      {checked === undefined ? (
        <Ionicons name="chevron-forward" color={t.textSecondary} size={17} />
      ) : (
        <View pointerEvents="none">
          <Switch value={checked} trackColor={{ true: t.primary }} />
        </View>
      )}
    </Pressable>
  );
}
export function Ring({ size = 52, color, value, target, icon, children }) {
  const { theme: t } = useTheme(),
    motion = useMotion(),
    [fraction, set] = useState(0),
    ratio = Math.min(1, target ? value / target : 0);
  useEffect(() => {
    if (!motion) return;
    const anim = new Animated.Value(0);
    anim.addListener(({ value }) => set(value));
    const a = Animated.timing(anim, { toValue: ratio, duration: 580, useNativeDriver: false });
    a.start();
    return () => {
      a.stop();
      anim.removeAllListeners();
    };
  }, [ratio, motion]);
  return (
    <CircularProgress
      size={size}
      strokeWidth={size > 70 ? 8 : 5}
      color={color || t.primary}
      trackColor={t.glassLight}
      progress={motion ? fraction : ratio}
    >
      {children || <Ionicons name={icon} size={size * 0.4} color={color || t.primary} />}
    </CircularProgress>
  );
}
export function dateLabel(d) {
  return new Date(d + 'T12:00:00').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
export async function share(text) {
  try {
    if (Platform.OS !== 'web') await Share.share({ message: text });
    else if (navigator.share) await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      window.alert('Copied to clipboard');
    }
  } catch (e) {
    if (e.name !== 'AbortError')
      Platform.OS === 'web' ? window.alert('Could not share') : Alert.alert('Could not share');
  }
}
