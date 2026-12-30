import { publishGroups } from '../nutrition/community';
import { clearProfile } from './clearProfile';
import React, { createContext, useState, useEffect, useContext } from 'react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from 'firebase/auth';
import { collection, doc, deleteDoc, getDoc, getDocsFromServer, limit, query, setDoc, writeBatch } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, db } from '../config/firebase';

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [loading, setLoading] = useState(true);

  const registration = React.useRef(null);
  useEffect(() => {
    if (!auth) {
      setLoading(false);
      return;
    }
    let token = 0;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const request = ++token;
      setLoading(true);
      let complete = false;
      const key = '@mfit/' + user?.uid + '/complete';
      if (user) {
        if (registration.current) await registration.current.catch(() => {});
        if (request !== token) return;
        try {
          complete = (await AsyncStorage.getItem(key)) === 'true';
          if (!complete)
            complete = (await getDoc(doc(db, 'users', user.uid))).data()?.onboardingCompleted === true;
          // An existing Flow plan already has its own onboarding choices.
          if (!complete && user.emailVerified) {
            const plan = await getDoc(doc(db, 'users', user.uid, 'plannerRecords', 'cfg_time'));
            if (plan.exists()) {
              complete = true;
              await AsyncStorage.setItem(key, 'true');
            }
          }
        } catch (e) {
          console.warn('Using local onboarding status');
        }
      }
      if (request !== token) return;
      setCurrentUser(user);
      setHasCompletedOnboarding(complete);
      setLoading(false);
    });
    return () => {
      token++;
      unsubscribe();
    };
  }, []);
  const guest = (setup = false) => {
    setHasCompletedOnboarding(!setup);
    setCurrentUser({ uid: 'local-guest', guest: true, displayName: 'Guest' });
  };
  const signup = async (email, password, fullName, country) => {
    const create = async () => {
      const res = await createUserWithEmailAndPassword(auth, email, password);
      const user = res.user;
      sendEmailVerification(user).catch(() => console.warn('Verification email unavailable'));
      // Keep the Firebase User instance intact and seed only this account's preferences.
      await Promise.allSettled([
        updateProfile(user, { displayName: fullName }),
        AsyncStorage.setItem('@mfit/' + user.uid + '/@user_prefs', JSON.stringify({ country })),
      ]);
      setDoc(doc(db, 'users', user.uid), { country }, { merge: true }).catch(() =>
        console.warn('Country sync pending'),
      );
      return res;
    };
    registration.current = create();
    try {
      return await registration.current;
    } finally {
      registration.current = null;
    }
  };

  const login = (email, password) => {
    return signInWithEmailAndPassword(auth, email, password);
  };

  const logout = async () => {
    try {
      if (currentUser?.guest) {
        setCurrentUser(null);
        setHasCompletedOnboarding(false);
        return;
      }
      await signOut(auth);
      setHasCompletedOnboarding(false);
      setCurrentUser(null);
    } catch (error) {
      console.error('Error logging out:', error);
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
        console.error('Re-authentication failed:', reauthError);
        throw reauthError; // Catch this in ProfileScreen to show "Incorrect Password"
      }
    }

    const uid = auth.currentUser.uid;

    // Keep access available for retry if profile removal fails.
    await publishGroups(db, uid, []);
    require('../sync/AccountSync').stopSync(uid);
    if (process.env.EXPO_PUBLIC_MFIT_PLANNER_URL) await deleteDoc(doc(db, 'foodLookupCache', uid));
    await deleteDoc(doc(db, 'personalFoodIndexes', uid));
    // Firestore does not cascade parent deletion to private planner documents.
    if (auth.currentUser.emailVerified) {
      const records = collection(db, 'users', uid, 'plannerRecords');
      while (true) {
        const page = await getDocsFromServer(query(records, limit(350)));
        if (page.empty) break;
        const batch = writeBatch(db);
        page.forEach(record => batch.delete(record.ref));
        await batch.commit();
      }
    }
    await deleteDoc(doc(db, 'users', uid));
    try {
      await deleteUser(auth.currentUser);

      // 3. Clear all local data ONLY IF auth delete succeeds
      try {
        await clearProfile(uid);
      } catch (storageError) {
        console.warn('Could not clear local storage:', storageError.message);
      }

      setHasCompletedOnboarding(false);
      setCurrentUser(null);
    } catch (authError) {
      console.error('Error deleting auth account:', authError);
      throw authError; // Rethrow so the UI can handle requires-recent-login etc.
    }
  };

  const completeOnboarding = async () => {
    if (currentUser?.guest) {
      setHasCompletedOnboarding(true);
      return;
    }
    try {
      await AsyncStorage.setItem('@mfit/' + currentUser.uid + '/complete', 'true');
      if (auth.currentUser) {
        setDoc(
          doc(db, 'users', auth.currentUser.uid),
          { onboardingCompleted: true },
          { merge: true },
        ).catch(() => console.warn('Onboarding sync pending'));
      }
      setHasCompletedOnboarding(true);
    } catch (e) {
      console.error('Error saving onboarding status to AsyncStorage', e);
    }
  };

  const value = {
    currentUser,
    hasCompletedOnboarding,
    guest,
    login,
    signup,
    logout,
    deleteUserAccount,
    completeOnboarding,
  };

  return <AuthContext.Provider value={value}>{!loading && children}</AuthContext.Provider>;
};
