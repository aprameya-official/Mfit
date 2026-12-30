import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';

export default function PlanCard({ children, style, selected = false }) {
  const { theme: t } = useTheme();
  return (
    <LinearGradient
      colors={t.gradient.card}
      start={{ x: 0.1, y: 0 }}
      end={{ x: 0.9, y: 1 }}
      style={[
        {
          borderWidth: 1,
          borderColor: selected ? t.primary : t.border,
          borderRadius: 22,
          padding: 12,
          gap: 10,
          boxShadow: t.isDarkMode ? '0 4px 10px rgba(0,0,0,.16)' : '0 4px 12px rgba(13,57,53,.06)',
        },
        style,
      ]}
    >
      {children}
    </LinearGradient>
  );
}
