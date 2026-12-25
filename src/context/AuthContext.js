import React, { createContext, useState, useEffect, useContext } from 'react';
import {
    onAuthStateChanged,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    updateProfile,
    deleteUser,
    EmailAuthProvider,
    reauthenticateWithCredential
} from 'firebase/auth';
import { doc, deleteDoc, getDoc, setDoc } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, db } from '../config/firebase';

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [currentUser, setCurrentUser] = useState(null);
    const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkOnboardingStatus = async () => {
            try {
                const value = await AsyncStorage.getItem('@has_completed_onboarding');
                if (value !== null) {
                    setHasCompletedOnboarding(value === 'true');
                }
            } catch (e) {
                console.error("Error reading onboarding status from AsyncStorage", e);
            }
        };

        checkOnboardingStatus();

        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            setCurrentUser(user);

            if (user) {
                try {
                    const docSnap = await getDoc(doc(db, 'users', user.uid));
                    if (docSnap.exists() && docSnap.data().onboardingCompleted === true) {
                        setHasCompletedOnboarding(true);
                        await AsyncStorage.setItem('@has_completed_onboarding', 'true');
                    } else {
                        setHasCompletedOnboarding(false);
                        await AsyncStorage.removeItem('@has_completed_onboarding');
                    }
                } catch (e) {
                    console.error("Error fetching user doc for onboarding status:", e);
                }
            }

            setLoading(false);
        });

        return unsubscribe;
    }, []);

    const signup = async (email, password, fullName) => {
        const res = await createUserWithEmailAndPassword(auth, email, password);
        if (res.user && fullName) {
            await updateProfile(res.user, { displayName: fullName });
            // Manually refresh the local user state to reflect displayName change
            setCurrentUser({ ...res.user, displayName: fullName });
        }
        return res;
    };

    const login = (email, password) => {
        return signInWithEmailAndPassword(auth, email, password);
    };

    const logout = async () => {
        try {
            await AsyncStorage.multiRemove([
                '@has_completed_onboarding',
                '@user_prefs',
                '@food_logs',
                '@workout_logs'
            ]);
            await signOut(auth);
            setHasCompletedOnboarding(false);
            setCurrentUser(null);
        } catch (error) {
            console.error("Error logging out:", error);
        }
    };

    const deleteUserAccount = async (password) => {
        if (!auth.currentUser) return;

        // Ensure recent login by reauthenticating the user with their password
        if (password && auth.currentUser.email) {
            try {
                const credential = EmailAuthProvider.credential(auth.currentUser.email, password);
                await reauthenticateWithCredential(auth.currentUser, credential);
            } catch (reauthError) {
                console.error("Re-authentication failed:", reauthError);
                throw reauthError; // Catch this in ProfileScreen to show "Incorrect Password"
            }
        }

        const uid = auth.currentUser.uid;

        // 1. Try to delete user data from Firestore (non-blocking)
        try {
            await deleteDoc(doc(db, 'users', uid));
        } catch (firestoreError) {
            console.warn("Could not delete Firestore doc (may not exist or permission denied):", firestoreError.message);
            // Continue anyway — the critical step is deleting the auth account
        }

        // 2. Delete user from Firebase Auth (this is the critical step, do it first before wiping local state so we don't break the app if it fails)
        try {
            await deleteUser(auth.currentUser);

            // 3. Clear all local data ONLY IF auth delete succeeds
            try {
                await AsyncStorage.multiRemove([
                    '@has_completed_onboarding',
                    '@user_prefs',
                    '@food_logs',
                    '@workout_logs'
                ]);
            } catch (storageError) {
                console.warn("Could not clear local storage:", storageError.message);
            }

            setHasCompletedOnboarding(false);
            setCurrentUser(null);
        } catch (authError) {
            console.error("Error deleting auth account:", authError);
            throw authError; // Rethrow so the UI can handle requires-recent-login etc.
        }
    };

    const completeOnboarding = async () => {
        try {
            await AsyncStorage.setItem('@has_completed_onboarding', 'true');
            if (auth.currentUser) {
                await setDoc(doc(db, 'users', auth.currentUser.uid), { onboardingCompleted: true }, { merge: true });
            }
            setHasCompletedOnboarding(true);
        } catch (e) {
            console.error("Error saving onboarding status to AsyncStorage", e);
        }
    };

    const value = {
        currentUser,
        hasCompletedOnboarding,
        login,
        signup,
        logout,
        deleteUserAccount,
        completeOnboarding,
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
