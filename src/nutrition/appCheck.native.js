// App Attest and Play Integrity require a signed app, not Expo Go.
let check;
export function nativeAppCheck() {
  if (check) return check;
  const { getApp } = require('@react-native-firebase/app');
  const {
    initializeAppCheck,
    ReactNativeFirebaseAppCheckProvider,
  } = require('@react-native-firebase/app-check');
  const provider = new ReactNativeFirebaseAppCheckProvider();
  provider.configure({ android: { provider: 'playIntegrity' }, apple: { provider: 'appAttest' } });
  check = initializeAppCheck(getApp(), { provider, isTokenAutoRefreshEnabled: true });
  return check;
}
export async function appCheckHeaders() {
  const { getToken } = require('@react-native-firebase/app-check');
  const { token } = await getToken(nativeAppCheck());
  if (!token) throw Error('Unable to verify this device.');
  return { 'X-Firebase-AppCheck': token };
}
