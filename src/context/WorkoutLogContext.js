import { mergeWorkouts } from '../utils/mergeLogs';
import { dayKey } from '../utils/training';
import { useLocalKey } from './local';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const WorkoutLogContext = createContext();

export function WorkoutLogProvider({ children }) {
  const STORAGE_KEY = useLocalKey('@workout_logs');

  const version = React.useRef(null);
  const [live, setLive] = useState(null);
  const [logs, setLogs] = useState([]);

  version.current = logs;
  // Load logs from AsyncStorage on mount
  const [storageError, fail] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) setLogs(JSON.parse(raw));
      } catch (e) {
        fail(true);
        console.warn('WorkoutLogContext: failed to load logs', e);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  // Persist logs whenever they change
  const persist = useCallback(async (newLogs) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newLogs));
    } catch (e) {
      console.warn('WorkoutLogContext: failed to save logs', e);
    }
  }, []);

  const logWorkout = useCallback(
    async (entry) => {
      const newEntry = {
        id: new Date().toISOString(),
        date: dayKey(new Date()),
        workoutName: entry.workoutName || 'Workout',
        durationMin: entry.durationMin || 0,
        caloriesBurned: entry.caloriesBurned || 0,
        exercises: entry.exercises || 0,
        reps: entry.reps || 0,
        weightLifted: entry.weightLifted || 0,
        muscleGroups: entry.muscleGroups || [],
        ...entry,
      };
      const updated = logs.some((l) => l.id === newEntry.id)
        ? logs.map((l) => (l.id === newEntry.id ? newEntry : l))
        : [newEntry, ...logs];
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      setLogs(updated);
      return newEntry;
    },
    [logs, persist],
  );

  const clearLogs = useCallback(async () => {
    setLogs([]);
    await AsyncStorage.removeItem(STORAGE_KEY);
  }, []);

  // ─── Helper: filter logs by date range ───
  const getLogsInRange = useCallback(
    (startDate, endDate) => {
      return logs.filter((l) => l.date >= startDate && l.date <= endDate);
    },
    [logs],
  );

  // ─── Helper: get week boundaries ───
  const getWeekRange = useCallback((refDate) => {
    const d = new Date(refDate);
    const day = d.getDay();
    const diff = day === 0 ? 6 : day - 1; // Monday as start
    const monday = new Date(d);
    monday.setDate(d.getDate() - diff);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    return {
      start: dayKey(monday),
      end: dayKey(sunday),
    };
  }, []);

  const getLogsForWeek = useCallback(
    (refDate) => {
      const { start, end } = getWeekRange(refDate);
      return getLogsInRange(start, end);
    },
    [getWeekRange, getLogsInRange],
  );

  const getLogsForMonth = useCallback(
    (refDate) => {
      const d = new Date(refDate);
      const start = dayKey(new Date(d.getFullYear(), d.getMonth(), 1));
      const end = dayKey(new Date(d.getFullYear(), d.getMonth() + 1, 0));
      return getLogsInRange(start, end);
    },
    [getLogsInRange],
  );

  const getLogsForYear = useCallback(
    (refDate) => {
      const d = new Date(refDate);
      const start = `${d.getFullYear()}-01-01`;
      const end = `${d.getFullYear()}-12-31`;
      return getLogsInRange(start, end);
    },
    [getLogsInRange],
  );

  // ─── Streak calculations ───
  const calculateStreak = useCallback(() => {
    if (logs.length === 0) return { dailyStreak: 0, weekStreak: 0 };

    // Get unique workout dates sorted descending
    const uniqueDates = [...new Set(logs.map((l) => l.date))].sort().reverse();

    // Daily streak: consecutive days ending today or yesterday
    let dailyStreak = 0;
    const today = dayKey(new Date());
    const yesterday = dayKey(new Date(new Date().setDate(new Date().getDate() - 1)));

    if (uniqueDates[0] === today || uniqueDates[0] === yesterday) {
      let checkDate = new Date(uniqueDates[0] + 'T12:00:00');
      for (const date of uniqueDates) {
        const d = new Date(date);
        const expected = dayKey(checkDate);
        if (date === expected) {
          dailyStreak++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          break;
        }
      }
    }

    // Week streak: consecutive weeks with at least one workout
    let weekStreak = 0;
    const currentWeek = getWeekRange(new Date());
    let checkWeekStart = new Date(currentWeek.start + 'T12:00:00');

    // Check if current or previous week has workouts
    const currentWeekLogs = getLogsInRange(currentWeek.start, currentWeek.end);
    const prevWeek = getWeekRange(new Date(checkWeekStart.getTime() - 86400000));
    const prevWeekLogs = getLogsInRange(prevWeek.start, prevWeek.end);

    if (currentWeekLogs.length === 0 && prevWeekLogs.length === 0) {
      return { dailyStreak, weekStreak: 0 };
    }

    if (currentWeekLogs.length === 0) {
      checkWeekStart = new Date(prevWeek.start + 'T12:00:00');
    }

    while (true) {
      const range = getWeekRange(checkWeekStart);
      const weekLogs = getLogsInRange(range.start, range.end);
      if (weekLogs.length > 0) {
        weekStreak++;
        checkWeekStart.setDate(checkWeekStart.getDate() - 7);
      } else {
        break;
      }
    }

    return { dailyStreak, weekStreak };
  }, [logs, getWeekRange, getLogsInRange]);

  // ─── Aggregate stats ───
  const getStats = useCallback((filteredLogs) => {
    return {
      workouts: filteredLogs.length,
      exercises: filteredLogs.reduce((s, l) => s + (l.exercises || 0), 0),
      minutes: filteredLogs.reduce((s, l) => s + (l.durationMin || 0), 0),
      calories: filteredLogs.reduce((s, l) => s + (l.caloriesBurned || 0), 0),
      reps: filteredLogs.reduce((s, l) => s + (l.reps || 0), 0),
      weightLifted: filteredLogs.reduce((s, l) => s + (l.weightLifted || 0), 0),
    };
  }, []);

  // ─── Muscle group frequency ───
  const getMuscleFrequency = useCallback((filteredLogs) => {
    const freq = {};
    filteredLogs.forEach((l) => {
      let foundFromExercises = false;
      if (l.exercisesList && Array.isArray(l.exercisesList) && l.exercisesList.length > 0) {
        l.exercisesList.forEach((ex) => {
          const m = (ex.muscleGroup || ex.muscle_group || ex.details?.primaryMuscle || '')
            .toLowerCase()
            .trim();
          if (m) {
            freq[m] = (freq[m] || 0) + 1;
            foundFromExercises = true;
          }
        });
      }
      // Always fall back to muscleGroups if no exercise-level data was found
      if (!foundFromExercises && l.muscleGroups && Array.isArray(l.muscleGroups)) {
        l.muscleGroups.forEach((m) => {
          const key = m.toLowerCase().trim();
          if (key) freq[key] = (freq[key] || 0) + 1;
        });
      }
    });
    const total = Object.values(freq).reduce((s, v) => s + v, 0) || 1;
    return Object.entries(freq)
      .map(([name, count]) => ({ name, count, pct: Math.round((count / total) * 100) }))
      .sort((a, b) => b.count - a.count);
  }, []);

  return (
    <WorkoutLogContext.Provider
      value={{
        logs,
        storageError,
        receive: (next) => {
          setLogs(next);
          persist(next);
        },
        live,
        setLive,
        logWorkout,
        restoreWorkouts: async (next, original) => {
          if (original !== version.current) throw Error('Workout changed');
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          setLogs((prev) => (prev === original ? next : prev));
        },
        importGuest: async () => {
          const raw = await AsyncStorage.getItem('@mfit/local-guest/@workout_logs');
          const merged = mergeWorkouts(logs, JSON.parse(raw) || []);
          if (merged.length > logs.length) {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
            setLogs(merged);
          }
          return merged.length - logs.length;
        },
        removeWorkout: (id) => {
          const next = logs.filter((l) => l.id !== id);
          setLogs(next);
          persist(next);
        },
        clearLogs,
        getLogsForWeek,
        getLogsForMonth,
        getLogsForYear,
        getLogsInRange,
        getWeekRange,
        calculateStreak,
        getStats,
        getMuscleFrequency,
      }}
    >
      {ready && children}
    </WorkoutLogContext.Provider>
  );
}

export function useWorkoutLog() {
  const ctx = useContext(WorkoutLogContext);
  if (!ctx) throw new Error('useWorkoutLog must be used inside WorkoutLogProvider');
  return ctx;
}
