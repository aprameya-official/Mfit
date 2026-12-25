// Load the native SDK only for a deliberate scan. Expo Go has no attestation modules.
let model;
export function foodModel(settings) {
  if (model) return model;
  const { getApp } = require('@react-native-firebase/app');
  const { getAI, GoogleAIBackend, getGenerativeModel } = require('@react-native-firebase/ai');
  const {
    initializeAppCheck,
    ReactNativeFirebaseAppCheckProvider,
  } = require('@react-native-firebase/app-check');
  const provider = new ReactNativeFirebaseAppCheckProvider();
  provider.configure({ android: { provider: 'playIntegrity' }, apple: { provider: 'appAttest' } });
  const app = getApp();
  initializeAppCheck(app, { provider, isTokenAutoRefreshEnabled: true });
  const ai = getAI(app, { backend: new GoogleAIBackend(), useLimitedUseAppCheckTokens: true });
  model = getGenerativeModel(ai, settings, { timeout: 45000 });
  return model;
}
