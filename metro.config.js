const { getDefaultConfig } = require('expo/metro-config');
const path = require('node:path');
const config = getDefaultConfig(__dirname);
if (!config.resolver.sourceExts.includes('cjs')) config.resolver.sourceExts.push('cjs');

// RNFirebase AI requests an extensionless v4 subpath. Resolve the published entry.
const resolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, name, platform) => {
  if (name === 'web-streams-polyfill/dist/ponyfill') name = 'web-streams-polyfill';
  return (resolve || context.resolveRequest)(context, name, platform);
};

// SDK 54's dev server reads eventsQueue. The patched Metro 0.83.8 watcher
// supplies maps instead. Preserve both formats until the next SDK upgrade.
const enhance = config.server.enhanceMiddleware;
config.server.enhanceMiddleware = (middleware, server) => {
  const watcher = server.getBundler().getBundler().getWatcher();
  watcher.prependListener('change', (event) => {
    if (event.eventsQueue || !event.changes) return;
    event.eventsQueue = [];
    for (const [type, files] of [
      ['add', event.changes.addedFiles],
      ['change', event.changes.modifiedFiles],
      ['delete', event.changes.removedFiles],
    ]) {
      for (const [name, metadata] of files) {
        event.eventsQueue.push({ type, filePath: path.join(event.rootDir, name), metadata });
      }
    }
  });
  return enhance ? enhance(middleware, server) : middleware;
};
module.exports = config;
