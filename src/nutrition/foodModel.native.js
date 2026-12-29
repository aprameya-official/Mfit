// Load the native SDK only for a deliberate scan. Expo Go has no attestation modules.
export function prepareAnalysis() {
  return require('./appCheck').appCheckHeaders();
}
export function generateFood(model, parts) {
  return model.generateContent(parts);
}
let model;
export function foodModel(settings) {
  if (model) return model;
  const { getApp } = require('@react-native-firebase/app');
  const { getAI, GoogleAIBackend, getGenerativeModel } = require('@react-native-firebase/ai');
  require('./appCheck').nativeAppCheck();
  const app = getApp();
  const ai = getAI(app, { backend: new GoogleAIBackend(), useLimitedUseAppCheckTokens: true });
  model = getGenerativeModel(ai, settings, { timeout: 45000 });
  return model;
}
