import { useAuth } from './AuthContext';
import { useLocalKey } from './local';
import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc, setDoc } from 'firebase/firestore';

import { auth, db } from '../config/firebase';

const OnboardingContext = createContext(null);

/**
 * Recursively replaces all undefined values with null for Firestore compatibility.
 */
function sanitizeForFirestore(obj) {
  if (obj === undefined) return null;
  if (obj === null || typeof obj !== 'object') return obj;

  if (Array.isArray(obj)) {
    return obj.map(sanitizeForFirestore);
  }

  const sanitized = {};
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      sanitized[key] = sanitizeForFirestore(obj[key]);
    }
  }
  return sanitized;
}

const DEFAULT_PREFS = {
  gender: null,
  experience: null,
  frequency: null,
  goal: null,
  location: null,
  focusAreas: [],
  age: 25,
  height: 170,
  weight: 70,
  goalWeight: 70,
  diet: 'any',
  allergies: ['none'],
  workoutDays: 4,
  workoutDuration: 'standard',
  planType: 'ai', // 'ai' or 'custom'
  country: 'United States', // Default country
  regionalDiet: false, // Whether to include regional food
  generatedPlan: null,
  generatedPlanDate: null,
  dailyPlan: null, // Today's AI-generated workout + meals
  dailyPlanDate: null, // ISO date string for cache invalidation
  lastOnboardingScreen: 'OnboardingGender', // Track exactly where the user is
};

export function OnboardingProvider({ children }) {
  const STORAGE_KEY = useLocalKey('@user_prefs');

  const [prefs, setPrefs] = useState({ ...DEFAULT_PREFS });
  const [isLoaded, setIsLoaded] = useState(false);

  const { currentUser } = useAuth();
  const uid = currentUser?.guest ? null : currentUser?.uid;
  useEffect(() => {
    let live = true;
    (async () => {
      let data = {};
      try {
        const local = await AsyncStorage.getItem(STORAGE_KEY);
        if (local) data = JSON.parse(local);
        else if (uid) {
          const remote = (await getDoc(doc(db, 'users', uid))).data() || {};
          // Device visibility must always be chosen locally.
          const {
            diaryCopy,
            challengeIds,
            watch,
            widget,
            reminderDays,
            reminderHour,
            reminderMinute,
            ...shared
          } = remote;
          data = remote.preferences ? JSON.parse(remote.preferences) : shared;
        }
      } catch {
        console.warn('Could not load preferences');
      }
      if (live) {
        setPrefs({ ...DEFAULT_PREFS, ...data });
        setIsLoaded(true);
      }
    })();
    return () => {
      live = false;
    };
  }, []);
  const changed = React.useRef(false);
  useEffect(() => {
    if (!changed.current || !isLoaded) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(prefs)).catch(() =>
      console.warn('Cannot save preferences'),
    );
    if (uid && auth.currentUser?.uid === uid) {
      const { watch, widget, reminderDays, onboardingCompleted, reminderHour, reminderMinute, ...data } =
        prefs;
      setDoc(
        doc(db, 'users', uid),
        { preferences: JSON.stringify(sanitizeForFirestore(data)) },
        { merge: true },
      ).catch(() => console.warn('Cannot sync preferences'));
    }
  }, [prefs, isLoaded]);
  const updatePrefs = useCallback((updates) => {
    changed.current = true;
    setPrefs((prev) => ({ ...prev, ...updates }));
  }, []);

  const resetPrefs = useCallback(() => {
    setPrefs({ ...DEFAULT_PREFS });
    AsyncStorage.removeItem(STORAGE_KEY);
  }, []);

  return (
    <OnboardingContext.Provider value={{ prefs, updatePrefs, resetPrefs, isLoaded }}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const ctx = useContext(OnboardingContext);
  if (!ctx) throw new Error('useOnboarding must be used within OnboardingProvider');
  return ctx;
}
