const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
if (!config.resolver.sourceExts.includes('cjs')) config.resolver.sourceExts.push('cjs');

// RNFirebase AI requests an extensionless v4 subpath. Resolve the published entry.
const resolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, name, platform) => {
  if (name === 'web-streams-polyfill/dist/ponyfill') name = 'web-streams-polyfill';
  return (resolve || context.resolveRequest)(context, name, platform);
};

module.exports = config;
