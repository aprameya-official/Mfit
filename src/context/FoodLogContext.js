import { dayKey } from '../utils/training';
import { useLocalKey } from './local';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { diaryStorage } from '../nutrition/storage';
import { amounts } from '../nutrition/model';
import * as Haptics from 'expo-haptics';

const FoodLogContext = createContext();

export function FoodLogProvider({ children }) {
  const STORAGE_KEY = useLocalKey('@food_logs');
  const WATER_STORAGE_KEY = useLocalKey('@water_logs');
  const WEIGHT_STORAGE_KEY = useLocalKey('@weight_logs');

  const [logs, setLogs] = useState({}); // { "2026-03-04": [ { id, mealSlot, name, calories, ... } ] }
  const [waterLogs, setWaterLogs] = useState({}); // { "2026-03-04": 1.5 } -> Liters
  const [weightLogs, setWeightLogs] = useState({}); // { "2026-03-04": 72.5 } -> kg

  const NUTRITION = useLocalKey('nutrition-v1');
  const storage = React.useMemo(() => diaryStorage(AsyncStorage, NUTRITION), [NUTRITION]);
  const [options, setOptions] = useState({});
  const [storageError, fail] = useState(false);
  const configure = useCallback(
    (change) =>
      setOptions((prev) => ({
        ...prev,
        ...(typeof change === 'function' ? change(prev) : change),
      })),
    [],
  );
  const [ready, setReady] = useState(false);
  useEffect(() => {
    (async () => {
      try {
        const [food, water, weights, settings] = await storage.load([
          STORAGE_KEY,
          WATER_STORAGE_KEY,
          WEIGHT_STORAGE_KEY,
          NUTRITION,
        ]);
        setLogs(food);
        setWaterLogs(water);
        setWeightLogs(weights);
        setOptions(settings);
      } catch (e) {
        fail(true);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  // Avoid writing back empty state on a failed read. Serialize writes across rapid edits.
  const queue = React.useRef(Promise.resolve());
  const modified = React.useRef(false);
  useEffect(() => {
    if (!ready || storageError) return;
    if (!modified.current) {
      modified.current = true;
      return;
    }
    const data = [
      [STORAGE_KEY, logs],
      [WATER_STORAGE_KEY, waterLogs],
      [WEIGHT_STORAGE_KEY, weightLogs],
      [NUTRITION, options],
    ];
    queue.current = queue.current.then(() => storage.save(data)).catch(() => fail(true));
  }, [ready, logs, waterLogs, weightLogs, options, storageError]);
  function editFood(date, id, patch) {
    setLogs((prev) => ({
      ...prev,
      [date]: (prev[date] || []).map((f) => (f.id === id ? { ...f, ...patch, id, date } : f)),
    }));
  }
  function removeWeight(date) {
    setWeightLogs((prev) => {
      const updated = { ...prev };
      delete updated[date];
      return updated;
    });
  }
  const logFood = useCallback((entry) => {
    const date = entry.date || dayKey(new Date());
    const newEntry = {
      ...entry,
      created: Date.now(),
      id:
        entry.flowSlot != null
          ? date + '-slot-' + entry.flowSlot
          : Date.now().toString() + Math.random().toString(36).slice(2, 6),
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
    setLogs((prev) => {
      const dayLogs = [
        ...(prev[date] || []).filter(
          (f) => entry.flowSlot == null || f.flowSlot !== entry.flowSlot,
        ),
        newEntry,
      ];
      const updated = { ...prev, [date]: dayLogs };

      return updated;
    });
    return newEntry;
  }, []);

  const logWater = useCallback((amountLiters = 0.25, date = dayKey(new Date())) => {
    setWaterLogs((prev) => {
      const currentAmount = prev[date] || 0;
      const updatedAmount = Math.max(0, Math.round((currentAmount + amountLiters) * 1000) / 1000);
      const updated = { ...prev, [date]: updatedAmount };

      return updated;
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const logWeight = useCallback((kg, date = dayKey(new Date())) => {
    setWeightLogs((prev) => {
      const updated = { ...prev, [date]: kg };

      return updated;
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const getWeightForDate = useCallback(
    (date) => {
      return weightLogs[date] || null;
    },
    [weightLogs],
  );

  const getWeightHistory = useCallback(() => {
    return Object.entries(weightLogs)
      .map(([date, kg]) => ({ date, kg: parseFloat(kg) }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [weightLogs]);

  const getLatestWeight = useCallback(
    (fallback) => {
      const history = getWeightHistory();
      if (history.length > 0) {
        return history[history.length - 1].kg;
      }
      return parseFloat(fallback) || 0;
    },
    [getWeightHistory],
  );

  const removeFood = useCallback((id, date) => {
    setLogs((prev) => {
      const dayLogs = (prev[date] || []).filter((f) => f.id !== id);
      const updated = { ...prev, [date]: dayLogs };

      return updated;
    });
  }, []);

  const swapFood = useCallback((id, date, newEntry) => {
    setLogs((prev) => {
      const dayLogs = (prev[date] || []).map((f) => {
        if (f.id === id) {
          return {
            ...newEntry,
            id,
            date,
            flowId: f.flowId,
            flowSlot: f.flowSlot,
            flowMeal:
              f.flowSlot != null
                ? {
                    ...f.flowMeal,
                    name: newEntry.name,
                    k: newEntry.calories,
                    p: newEntry.protein,
                    c: newEntry.carbs,
                    f: newEntry.fat,
                    qty: 1,
                  }
                : undefined,
            created: f.created,
            mealSlot: newEntry.mealSlot || f.mealSlot,
            time: newEntry.time || f.time,
          };
        }
        return f;
      });
      const updated = { ...prev, [date]: dayLogs };

      return updated;
    });
  }, []);

  const getFoodForDate = useCallback(
    (date) => {
      return logs[date] || [];
    },
    [logs],
  );

  const getWaterForDate = useCallback(
    (date) => {
      return waterLogs[date] || 0;
    },
    [waterLogs],
  );

  const getDailyTotals = useCallback((date) => amounts(logs[date] || []), [logs]);
  return (
    <FoodLogContext.Provider
      value={{
        logs,
        options,
        receive: (next) => {
          setLogs(next.logs);
          setWaterLogs(next.waterLogs);
          setWeightLogs(next.weightLogs);
          setOptions(next.options);
        },
        configure,
        editFood,
        removeWeight,
        storageError,
        mergeLocal: (copy, original) => {
          setLogs((prev) => (prev === original.logs ? copy.logs : prev));
          setWaterLogs((prev) => (prev === original.waterLogs ? copy.waterLogs : prev));
          setWeightLogs((prev) => (prev === original.weightLogs ? copy.weightLogs : prev));
        },
        waterLogs,
        weightLogs,
        logFood,
        logWater,
        logWeight,
        removeFood,
        swapFood,
        getFoodForDate,
        getWaterForDate,
        getWeightForDate,
        getWeightHistory,
        getLatestWeight,
        getDailyTotals,
      }}
    >
      {ready && children}
    </FoodLogContext.Provider>
  );
}

export function useFoodLog() {
  const context = useContext(FoodLogContext);
  if (!context) throw new Error('useFoodLog must be used within FoodLogProvider');
  return context;
}
