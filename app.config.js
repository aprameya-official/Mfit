export default ({ config }) => {
  if (process.env.EXPO_PUBLIC_APPLE_LOGIN === 'true') {
    config.ios.usesAppleSignIn = true;
    config.plugins.push('expo-apple-authentication');
  }
  const iosUrlScheme = process.env.EXPO_PUBLIC_GOOGLE_IOS_SCHEME;
  if (iosUrlScheme) config.plugins.push(['@react-native-google-signin/google-signin', { iosUrlScheme }]);
  return config;
};
