import { Platform, TurboModuleRegistry } from 'react-native';
import {
  OAuthProvider,
  GoogleAuthProvider,
  signInWithCredential,
  reauthenticateWithCredential,
} from 'firebase/auth';
import { auth } from '../config/firebase';
import * as Apple from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';

export const googleEnabled =
  !!process.env.EXPO_PUBLIC_GOOGLE_WEB_ID &&
  (Platform.OS === 'web' ||
    (!!TurboModuleRegistry.get('RNGoogleSignin') &&
      (Platform.OS === 'android' ||
        !!(process.env.EXPO_PUBLIC_GOOGLE_IOS_ID && process.env.EXPO_PUBLIC_GOOGLE_IOS_SCHEME))));
export const appleEnabled = process.env.EXPO_PUBLIC_APPLE_LOGIN === 'true' && Platform.OS !== 'android';
export async function providerLogin(id, reauth = false) {
  const google = id === 'google.com';
  if (Platform.OS === 'web') {
    const { signInWithPopup, reauthenticateWithPopup } = require('firebase/auth');
    const provider = google ? new GoogleAuthProvider() : new OAuthProvider('apple.com');
    return reauth
      ? reauthenticateWithPopup(auth.currentUser, provider)
      : signInWithPopup(auth, provider);
  }
  let credential;
  if (google) {
    const { GoogleSignin } = require('@react-native-google-signin/google-signin');
    GoogleSignin.configure({
      webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_ID,
      iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_ID,
    });
    if (Platform.OS === 'android')
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const result = await GoogleSignin.signIn();
    if (!result.data?.idToken) throw Error('Sign-in canceled');
    credential = GoogleAuthProvider.credential(result.data.idToken);
  } else {
    const rawNonce = Crypto.randomUUID();
    const nonce = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
    const result = await Apple.signInAsync({
      nonce,
      requestedScopes: [Apple.AppleAuthenticationScope.EMAIL, Apple.AppleAuthenticationScope.FULL_NAME],
    });
    if (!result.identityToken) throw Error('Sign-in canceled');
    credential = new OAuthProvider('apple.com').credential({ idToken: result.identityToken, rawNonce });
  }
  return reauth
    ? reauthenticateWithCredential(auth.currentUser, credential)
    : signInWithCredential(auth, credential);
}
