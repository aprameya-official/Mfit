import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DarkColors, LightColors } from '../theme/colors';

const THEME_KEY = '@mfit_theme_mode';

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const [appearance, change] = useState('dark');
  const system = useColorScheme();
  const isDarkMode = appearance === 'system' ? system === 'dark' : appearance === 'dark';
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(THEME_KEY);
        if (saved !== null) {
          change(saved);
        }
      } catch (e) {
        console.warn('[ThemeContext] Failed to load theme:', e);
      } finally {
        setIsLoaded(true);
      }
    })();
  }, []);

  function setAppearance(value) {
    change(value);
    AsyncStorage.setItem(THEME_KEY, value).catch(() => {});
  }
  const toggleTheme = () => setAppearance(isDarkMode ? 'light' : 'dark');
  const theme = isDarkMode ? DarkColors : LightColors;

  if (!isLoaded) return null;

  return (
    <ThemeContext.Provider value={{ theme, isDarkMode, toggleTheme, appearance, setAppearance }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
}
