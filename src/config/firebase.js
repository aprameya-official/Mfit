import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';
import { initializeApp, getApp, getApps } from 'firebase/app';
import { Platform } from 'react-native';
import { connectAuthEmulator, getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getStorage } from 'firebase/storage';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

const local = __DEV__ && process.env.EXPO_PUBLIC_MFIT_EMULATORS === 'true';
const config = local
  ? { projectId: 'demo-mfit', apiKey: 'demo-key', authDomain: 'demo-mfit.firebaseapp.com' }
  : firebaseConfig;
const existing = getApps().length > 0;
const app = !config.apiKey || !config.projectId ? null : existing ? getApp() : initializeApp(config);
// Public site key scoped to the two Firebase Hosting domains for this project.
const hosting =
  Platform.OS === 'web' &&
  typeof window !== 'undefined' &&
  ['mfit-aprameya-in.web.app', 'mfit-aprameya-in.firebaseapp.com'].includes(window.location.hostname);
// Request an assessment only when a protected feature is used. A rejected
// automated page-load assessment can otherwise throttle the first real scan.
let appCheck;
export function webAppCheck() {
  if (!app || local || !hosting || !window.isSecureContext) return null;
  if (!appCheck) {
    appCheck = initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider('6LdYwlAuAAAAALhKPgzWin3WF1cCdiyh7HmIvmw-'),
      isTokenAutoRefreshEnabled: false,
    });
  }
  return appCheck;
}
const auth = !app
  ? null
  : existing || Platform.OS === 'web'
    ? getAuth(app)
    : initializeAuth(app, { persistence: getReactNativePersistence(ReactNativeAsyncStorage) });
const db = app ? getFirestore(app) : null;
const storage = app && !local ? getStorage(app) : null;
if (local && !existing) {
  const host = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1';
  connectAuthEmulator(auth, 'http://' + host + ':9099', { disableWarnings: true });
  connectFirestoreEmulator(db, host, 8089);
  connectFunctionsEmulator(getFunctions(app), host, 5001);
}
export { app, auth, storage, db };
