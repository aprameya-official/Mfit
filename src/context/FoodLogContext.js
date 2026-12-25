import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebase';
import * as Haptics from 'expo-haptics';

const STORAGE_KEY = '@food_logs';
const WATER_STORAGE_KEY = '@water_logs';
const WEIGHT_STORAGE_KEY = '@weight_logs';
const FoodLogContext = createContext();

export function FoodLogProvider({ children }) {
    const [logs, setLogs] = useState({}); // { "2026-03-04": [ { id, mealSlot, name, calories, ... } ] }
    const [waterLogs, setWaterLogs] = useState({}); // { "2026-03-04": 1.5 } -> Liters
    const [weightLogs, setWeightLogs] = useState({}); // { "2026-03-04": 72.5 } -> kg

    useEffect(() => {
        (async () => {
            try {
                const rawFood = await AsyncStorage.getItem(STORAGE_KEY);
                const rawWater = await AsyncStorage.getItem(WATER_STORAGE_KEY);
                const rawWeight = await AsyncStorage.getItem(WEIGHT_STORAGE_KEY);
                if (rawFood) setLogs(JSON.parse(rawFood));
                if (rawWater) setWaterLogs(JSON.parse(rawWater));
                if (rawWeight) setWeightLogs(JSON.parse(rawWeight));
            } catch (e) {
                console.warn('FoodLogContext: failed to load', e);
            }
        })();

        // Listen for auth changes to clear state on logout
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (!user) {
                setLogs({}); // Clear in-memory logs
                setWaterLogs({});
                setWeightLogs({});
            }
        });

        return unsubscribe;
    }, []);

    const persist = useCallback(async (newLogs) => {
        try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newLogs));
        } catch (e) {
            console.warn('FoodLogContext: failed to save', e);
        }
    }, []);

    const persistWater = useCallback(async (newWaterLogs) => {
        try {
            await AsyncStorage.setItem(WATER_STORAGE_KEY, JSON.stringify(newWaterLogs));
        } catch (e) {
            console.warn('FoodLogContext: failed to save water logs', e);
        }
    }, []);

    const persistWeight = useCallback(async (newWeightLogs) => {
        try {
            await AsyncStorage.setItem(WEIGHT_STORAGE_KEY, JSON.stringify(newWeightLogs));
        } catch (e) {
            console.warn('FoodLogContext: failed to save weight logs', e);
        }
    }, []);

    const logFood = useCallback((entry) => {
        const date = entry.date || new Date().toISOString().split('T')[0];
        const newEntry = {
            id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
            date,
            mealSlot: entry.mealSlot || 'snack',
            name: entry.name || 'Food',
            calories: entry.calories || 0,
            protein: entry.protein || 0,
            carbs: entry.carbs || 0,
            fat: entry.fat || 0,
            fiber: entry.fiber || 0,
            sugar: entry.sugar || 0,
            sodium: entry.sodium || 0,
            calcium: entry.calcium || 0,
            vitaminD: entry.vitaminD || 0,
            vitaminC: entry.vitaminC || 0,
            iron: entry.iron || 0,
            potassium: entry.potassium || 0,
            magnesium: entry.magnesium || 0,
            zinc: entry.zinc || 0,
            servingSize: entry.servingSize || '1 serving',
            isAISuggested: entry.isAISuggested || false,
        };
        setLogs(prev => {
            const dayLogs = [...(prev[date] || []), newEntry];
            const updated = { ...prev, [date]: dayLogs };
            persist(updated);
            return updated;
        });
        return newEntry;
    }, [persist]);

    const logWater = useCallback((amountLiters = 0.25, date = new Date().toISOString().split('T')[0]) => {
        setWaterLogs(prev => {
            const currentAmount = prev[date] || 0;
            const updatedAmount = currentAmount + amountLiters;
            const updated = { ...prev, [date]: updatedAmount };
            persistWater(updated);
            return updated;
        });
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }, [persistWater]);

    const logWeight = useCallback((kg, date = new Date().toISOString().split('T')[0]) => {
        setWeightLogs(prev => {
            const updated = { ...prev, [date]: kg };
            persistWeight(updated);
            return updated;
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, [persistWeight]);

    const getWeightForDate = useCallback((date) => {
        return weightLogs[date] || null;
    }, [weightLogs]);

    const getWeightHistory = useCallback(() => {
        return Object.entries(weightLogs)
            .map(([date, kg]) => ({ date, kg: parseFloat(kg) }))
            .sort((a, b) => a.date.localeCompare(b.date));
    }, [weightLogs]);

    const getLatestWeight = useCallback((fallback) => {
        const history = getWeightHistory();
        if (history.length > 0) {
            return history[history.length - 1].kg;
        }
        return parseFloat(fallback) || 0;
    }, [getWeightHistory]);

    const removeFood = useCallback((id, date) => {
        setLogs(prev => {
            const dayLogs = (prev[date] || []).filter(f => f.id !== id);
            const updated = { ...prev, [date]: dayLogs };
            persist(updated);
            return updated;
        });
    }, [persist]);

    const swapFood = useCallback((id, date, newEntry) => {
        setLogs(prev => {
            const dayLogs = (prev[date] || []).map(f => {
                if (f.id === id) {
                    return {
                        ...f,
                        name: newEntry.name,
                        calories: newEntry.calories,
                        protein: newEntry.protein || 0,
                        carbs: newEntry.carbs || 0,
                        fat: newEntry.fat || 0,
                        fiber: newEntry.fiber || 0,
                        sugar: newEntry.sugar || 0,
                        sodium: newEntry.sodium || 0,
                        calcium: newEntry.calcium || 0,
                        vitaminD: newEntry.vitaminD || 0,
                        vitaminC: newEntry.vitaminC || 0,
                        iron: newEntry.iron || 0,
                        potassium: newEntry.potassium || 0,
                        magnesium: newEntry.magnesium || 0,
                        zinc: newEntry.zinc || 0,
                        servingSize: newEntry.servingSize || f.servingSize,
                        isAISuggested: false,
                    };
                }
                return f;
            });
            const updated = { ...prev, [date]: dayLogs };
            persist(updated);
            return updated;
        });
    }, [persist]);

    const getFoodForDate = useCallback((date) => {
        return logs[date] || [];
    }, [logs]);

    const getWaterForDate = useCallback((date) => {
        return waterLogs[date] || 0;
    }, [waterLogs]);

    const getDailyTotals = useCallback((date) => {
        const dayLogs = logs[date] || [];
        return dayLogs.reduce((acc, f) => ({
            calories: acc.calories + (f.calories || 0),
            protein: acc.protein + (f.protein || 0),
            carbs: acc.carbs + (f.carbs || 0),
            fat: acc.fat + (f.fat || 0),
            fiber: acc.fiber + (f.fiber || 0),
            sugar: acc.sugar + (f.sugar || 0),
            sodium: acc.sodium + (f.sodium || 0),
            calcium: acc.calcium + (f.calcium || 0),
            vitaminD: acc.vitaminD + (f.vitaminD || 0),
            vitaminC: acc.vitaminC + (f.vitaminC || 0),
            iron: acc.iron + (f.iron || 0),
            potassium: acc.potassium + (f.potassium || 0),
            magnesium: acc.magnesium + (f.magnesium || 0),
            zinc: acc.zinc + (f.zinc || 0),
        }), {
            calories: 0, protein: 0, carbs: 0, fat: 0,
            fiber: 0, sugar: 0, sodium: 0, calcium: 0, vitaminD: 0,
            vitaminC: 0, iron: 0, potassium: 0, magnesium: 0, zinc: 0
        });
    }, [logs]);

    return (
        <FoodLogContext.Provider value={{ 
            logs, waterLogs, weightLogs, 
            logFood, logWater, logWeight, 
            removeFood, swapFood, 
            getFoodForDate, getWaterForDate, 
            getWeightForDate, getWeightHistory, getLatestWeight,
            getDailyTotals 
        }}>
            {children}
        </FoodLogContext.Provider>
    );
}

export function useFoodLog() {
    const context = useContext(FoodLogContext);
    if (!context) throw new Error('useFoodLog must be used within FoodLogProvider');
    return context;
}
