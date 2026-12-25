import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebase';

const STORAGE_KEY = '@workout_logs';
const WorkoutLogContext = createContext();

export function WorkoutLogProvider({ children }) {
    const [logs, setLogs] = useState([]);

    // Load logs from AsyncStorage on mount
    useEffect(() => {
        (async () => {
            try {
                const raw = await AsyncStorage.getItem(STORAGE_KEY);
                if (raw) setLogs(JSON.parse(raw));
            } catch (e) {
                console.warn('WorkoutLogContext: failed to load logs', e);
            }
        })();

        // Listen for auth changes to clear state on logout
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (!user) {
                setLogs([]); // Clear in-memory logs
            }
        });

        return unsubscribe;
    }, []);

    // Persist logs whenever they change
    const persist = useCallback(async (newLogs) => {
        try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newLogs));
        } catch (e) {
            console.warn('WorkoutLogContext: failed to save logs', e);
        }
    }, []);

    const logWorkout = useCallback((entry) => {
        const newEntry = {
            id: new Date().toISOString(),
            date: new Date().toISOString().split('T')[0],
            workoutName: entry.workoutName || 'Workout',
            durationMin: entry.durationMin || 0,
            caloriesBurned: entry.caloriesBurned || 0,
            exercises: entry.exercises || 0,
            reps: entry.reps || 0,
            weightLifted: entry.weightLifted || 0,
            muscleGroups: entry.muscleGroups || [],
            ...entry,
        };
        const updated = [newEntry, ...logs];
        setLogs(updated);
        persist(updated);
        return newEntry;
    }, [logs, persist]);

    const clearLogs = useCallback(async () => {
        setLogs([]);
        await AsyncStorage.removeItem(STORAGE_KEY);
    }, []);

    // ─── Helper: filter logs by date range ───
    const getLogsInRange = useCallback((startDate, endDate) => {
        return logs.filter(l => l.date >= startDate && l.date <= endDate);
    }, [logs]);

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
            start: monday.toISOString().split('T')[0],
            end: sunday.toISOString().split('T')[0],
        };
    }, []);

    const getLogsForWeek = useCallback((refDate) => {
        const { start, end } = getWeekRange(refDate);
        return getLogsInRange(start, end);
    }, [getWeekRange, getLogsInRange]);

    const getLogsForMonth = useCallback((refDate) => {
        const d = new Date(refDate);
        const start = new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0];
        const end = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0];
        return getLogsInRange(start, end);
    }, [getLogsInRange]);

    const getLogsForYear = useCallback((refDate) => {
        const d = new Date(refDate);
        const start = `${d.getFullYear()}-01-01`;
        const end = `${d.getFullYear()}-12-31`;
        return getLogsInRange(start, end);
    }, [getLogsInRange]);

    // ─── Streak calculations ───
    const calculateStreak = useCallback(() => {
        if (logs.length === 0) return { dailyStreak: 0, weekStreak: 0 };

        // Get unique workout dates sorted descending
        const uniqueDates = [...new Set(logs.map(l => l.date))].sort().reverse();

        // Daily streak: consecutive days ending today or yesterday
        let dailyStreak = 0;
        const today = new Date().toISOString().split('T')[0];
        const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

        if (uniqueDates[0] === today || uniqueDates[0] === yesterday) {
            let checkDate = new Date(uniqueDates[0]);
            for (const date of uniqueDates) {
                const d = new Date(date);
                const expected = checkDate.toISOString().split('T')[0];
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
        let checkWeekStart = new Date(currentWeek.start);

        // Check if current or previous week has workouts
        const currentWeekLogs = getLogsInRange(currentWeek.start, currentWeek.end);
        const prevWeek = getWeekRange(new Date(checkWeekStart.getTime() - 86400000));
        const prevWeekLogs = getLogsInRange(prevWeek.start, prevWeek.end);

        if (currentWeekLogs.length === 0 && prevWeekLogs.length === 0) {
            return { dailyStreak, weekStreak: 0 };
        }

        if (currentWeekLogs.length === 0) {
            checkWeekStart = new Date(prevWeek.start);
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
        filteredLogs.forEach(l => {
            let foundFromExercises = false;
            if (l.exercisesList && Array.isArray(l.exercisesList) && l.exercisesList.length > 0) {
                l.exercisesList.forEach(ex => {
                    const m = (ex.muscleGroup || ex.muscle_group || ex.details?.primaryMuscle || '').toLowerCase().trim();
                    if (m) {
                        freq[m] = (freq[m] || 0) + 1;
                        foundFromExercises = true;
                    }
                });
            }
            // Always fall back to muscleGroups if no exercise-level data was found
            if (!foundFromExercises && l.muscleGroups && Array.isArray(l.muscleGroups)) {
                l.muscleGroups.forEach(m => {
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
        <WorkoutLogContext.Provider value={{
            logs,
            logWorkout,
            clearLogs,
            getLogsForWeek,
            getLogsForMonth,
            getLogsForYear,
            getLogsInRange,
            getWeekRange,
            calculateStreak,
            getStats,
            getMuscleFrequency,
        }}>
            {children}
        </WorkoutLogContext.Provider>
    );
}

export function useWorkoutLog() {
    const ctx = useContext(WorkoutLogContext);
    if (!ctx) throw new Error('useWorkoutLog must be used inside WorkoutLogProvider');
    return ctx;
}
