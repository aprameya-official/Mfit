module.exports = ({ config }) => {
  if (process.env.APPLE_TEAM_ID) config.ios.appleTeamId = process.env.APPLE_TEAM_ID;
  if (process.env.EXPO_PUBLIC_APPLE_LOGIN === 'true') {
    config.ios.usesAppleSignIn = true;
    config.plugins.push('expo-apple-authentication');
  }
  if (
    require('node:fs').existsSync('./GoogleService-Info.plist') &&
    require('node:fs').existsSync('./google-services.json')
  ) {
    config.ios.googleServicesFile = './GoogleService-Info.plist';
    config.android.googleServicesFile = './google-services.json';
    config.ios.entitlements['com.apple.developer.devicecheck.appattest-environment'] = 'production';
    config.plugins.push('@react-native-firebase/app', '@react-native-firebase/app-check', [
      'expo-build-properties',
      { ios: { useFrameworks: 'static' } },
    ]);
  }
  const iosUrlScheme = process.env.EXPO_PUBLIC_GOOGLE_IOS_SCHEME;
  if (iosUrlScheme) config.plugins.push(['@react-native-google-signin/google-signin', { iosUrlScheme }]);
  return config;
};
