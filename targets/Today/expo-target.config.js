module.exports = (config) => ({
  entitlements: {
    'com.apple.security.application-groups':
      config.ios.entitlements['com.apple.security.application-groups'],
  },
  type: 'widget',
  name: 'MfitToday',
  displayName: 'MFIT Today',
  bundleIdentifier: '.today',
  deploymentTarget: '17.0',
  frameworks: ['SwiftUI', 'WidgetKit'],
});
