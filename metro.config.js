const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
if (!config.resolver.sourceExts.includes('cjs')) config.resolver.sourceExts.push('cjs');

// RNFirebase AI requests an extensionless v4 subpath. Resolve the published entry.
const resolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, name, platform) => {
  if (name === 'web-streams-polyfill/dist/ponyfill') name = 'web-streams-polyfill';
  return (resolve || context.resolveRequest)(context, name, platform);
};

// Metro can request the entire photo catalog for three platforms in the same tick.
// Bound concurrent cache file handles, including on warm multi-platform exports.
const slots = Array.from({ length: 128 }, () => Promise.resolve());
let nextSlot = 0;
function enqueue(operation) {
  const slot = nextSlot++ % slots.length;
  const result = slots[slot].then(operation);
  slots[slot] = result.then(() => {}, () => {});
  return result;
}
config.cacheStores = config.cacheStores.map((store) => ({
  get: (key) => enqueue(() => store.get(key)),
  set: (key, value) => enqueue(() => store.set(key, value)),
  clear: () => store.clear(),
}));

module.exports = config;
