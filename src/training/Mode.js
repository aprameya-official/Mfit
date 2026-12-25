import React from 'react';
import { View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { line, Label } from './ui';
import Sheet from './Sheet';
export default function Mode({ n, close, current }) {
  const { theme: t } = useTheme();
  return (
    <Sheet title="Select your mode" close={() => close()}>
      {[
        ['Dashboard', 'MFIT workout plan', 'Follow your weekly rotation', 'barbell'],
        ['Workout', 'Custom workouts', 'Build and organize your own workouts', 'folder-open-outline'],
        ['FastWorkout', 'Fast workout', 'Create a session for today', 'flash-outline'],
      ].map(([path, title, sub, icon]) => (
        <Pressable
          accessibilityRole="button"
          key={title}
          onPress={() => {
            close();
            if (path === current) return;
            if (path === 'Dashboard') {
              n.popToTop();
              n.navigate('Dashboard', { screen: 'Home' });
            } else if (current === 'Dashboard') n.navigate(path);
            else n.replace(path);
          }}
          style={{
            ...line,
            backgroundColor: t.surface,
            padding: 18,
            borderRadius: 21,
            minHeight: 102,
          }}
        >
          <View style={{ flex: 1, gap: 5 }}>
            <Ionicons name={icon} size={22} color={t.primary} />
            <Label size={16} bold>
              {title}
            </Label>
            <Label muted size={13}>
              {sub}
            </Label>
          </View>
          <Ionicons
            name={path !== current ? 'radio-button-off' : 'radio-button-on'}
            size={23}
            color={path !== current ? t.textSecondary : t.primary}
          />
        </Pressable>
      ))}
    </Sheet>
  );
}
