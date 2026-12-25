import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '../config/firebase';

const OnboardingContext = createContext(null);
const STORAGE_KEY = '@user_prefs';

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
    dailyPlan: null,       // Today's AI-generated workout + meals
    dailyPlanDate: null,   // ISO date string for cache invalidation
    lastOnboardingScreen: 'OnboardingGender', // Track exactly where the user is
};

export function OnboardingProvider({ children }) {
    const [prefs, setPrefs] = useState({ ...DEFAULT_PREFS });
    const [isLoaded, setIsLoaded] = useState(false);

    // Load from storage / Firestore on mount
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            try {
                if (user) {
                    // Try to fetch from Firestore first
                    const docRef = doc(db, 'users', user.uid);
                    const docSnap = await getDoc(docRef);
                    if (docSnap.exists()) {
                        setPrefs({ ...DEFAULT_PREFS, ...docSnap.data() });
                        setIsLoaded(true);
                        return; // Data loaded from cloud
                    }
                }

                // Fallback to local storage (offline or no cloud doc yet)
                const saved = await AsyncStorage.getItem(STORAGE_KEY);
                if (saved) {
                    setPrefs(JSON.parse(saved));
                }
            } catch (e) {
                console.error('Failed to load prefs', e);
            } finally {
                setIsLoaded(true);
            }
        });

        return () => unsubscribe();
    }, []);

    // Save to storage / Firestore on change
    useEffect(() => {
        if (isLoaded) {
            // Save locally
            AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(prefs))
                .catch(e => console.error('Failed to save prefs locally', e));

            // Save to Firestore if logged in
            if (auth.currentUser) {
                const sanitized = sanitizeForFirestore(prefs);
                setDoc(doc(db, 'users', auth.currentUser.uid), sanitized, { merge: true })
                    .catch(e => console.error('Failed to save prefs to Firestore', e));
            }
        }
    }, [prefs, isLoaded]);

    const updatePrefs = useCallback((updates) => {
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
