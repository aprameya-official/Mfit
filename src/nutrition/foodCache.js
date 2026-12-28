// Account-scoped, bounded index. Never copy a camera image or diary identifiers here.
const keyOf = (value) =>
  String(value ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
const version = 1;
const queues = new Map();
const defaults = () => require('@react-native-async-storage/async-storage').default;
const fields = [
  'needsReview',
  'market',
  'marketId',
  'unitOnly',
  'name',
  'brand',
  'barcode',
  'catalogId',
  'imageKey',
  'photoSubject',
  'unit',
  'grams',
  'portion',
  'servingSize',
  'servings',
  'per100',
  'quantity',
  'calories',
  'protein',
  'carbs',
  'fat',
  'fiber',
  'sugar',
  'sodium',
  'source',
  'estimated',
  'aiEstimate',
  'pack',
  'reference',
  'ingredients',
  'aliases',
  'scanKey',
];
function valid(food) {
  return (
    typeof food?.name === 'string' &&
    food.name.trim() &&
    ['calories', 'protein', 'carbs', 'fat'].every((k) => Number.isFinite(food[k]) && food[k] >= 0)
  );
}
async function deviceFoods(namespace, store) {
  try {
    const data = JSON.parse(await store.getItem(namespace));
    return data?.version === version && Array.isArray(data.entries)
      ? data.entries.filter(
          (f) =>
            valid(f) &&
            (!f.savedAt || f.savedAt > Date.now() - (f.barcode && !f.scanKey ? 7 : 30) * 86400000),
        )
      : [];
  } catch {
    return [];
  }
}
async function cachedFoods(namespace, store) {
  const rows = await deviceFoods(namespace, store || defaults());
  if (store) return rows;
  // Keep offline search responsive even when Firestore has no connection.
  let timer;
  try {
    const remote = await Promise.race([
      require('./privateIndex').loadIndex(namespace),
      new Promise((resolve) => {
        timer = setTimeout(() => resolve([]), 2100);
      }),
    ]);
    const unique = new Map();
    for (const row of [...rows, ...remote.filter(valid)]) {
      if (!unique.has(row.lookupId) || row.savedAt > unique.get(row.lookupId).savedAt)
        unique.set(row.lookupId, row);
    }
    return [...unique.values()];
  } catch {
    return rows;
  } finally {
    clearTimeout(timer);
  }
}
function cacheFood(namespace, item, query = '', store) {
  const local = store || defaults();
  if (!namespace || !valid(item)) return Promise.resolve(false);
  const write = async () => {
    const items = await deviceFoods(namespace, local);
    const id =
      item.scanKey ||
      (item.marketId
        ? 'market:' + item.marketId
        : item.barcode
          ? 'code:' + (item.market || '') + '|' + String(item.barcode).padStart(14, '0')
          : 'food:' +
            (item.market || '') +
            '|' +
            keyOf(item.brand) +
            '|' +
            keyOf(item.name) +
            '|' +
            (item.unit || 'g'));
    const existing = items.find((f) => f.lookupId === id);
    const record = { lookupId: id, savedAt: Date.now() };
    for (const field of fields) if (item[field] != null) record[field] = item[field];
    const uri = item.photo || item.imageUrl;
    if (/^https:\/\/(?:images|static)\.openfoodfacts\.org\//.test(uri)) record.photo = uri;
    const aliases = [...(existing?.aliases || []), ...(item.aliases || [])];
    if (typeof query === 'string' && query.trim() && !/^\d+$/.test(query.trim()))
      aliases.push(query.trim());
    record.aliases = [...new Set(aliases)].slice(-10);
    // Ingredients can be nested. Keep the cache free of image data at every depth.
    const safe = JSON.parse(
      JSON.stringify(record, (key, value) =>
        typeof value === 'string' && /^(data:|blob:|file:|content:)/.test(value) ? undefined : value,
      ),
    );
    if (JSON.stringify(safe).length > 24000) return false;
    const entries = [safe, ...items.filter((f) => f.lookupId !== id)].slice(0, 400);
    let size = 0;
    for (let i = 0; i < entries.length; i++) {
      size += JSON.stringify(entries[i]).length;
      if (size > 450000) {
        entries.length = i;
        break;
      }
    }
    await local.setItem(namespace, JSON.stringify({ version, entries }));
    if (!store)
      require('./privateIndex')
        .saveIndex(namespace, safe)
        .catch(() => console.warn('Food saved locally. Cloud index unavailable.'));
    return true;
  };
  const pending = (queues.get(namespace) || Promise.resolve()).then(write).catch(() => false);
  queues.set(namespace, pending);
  pending.finally(() => {
    if (queues.get(namespace) === pending) queues.delete(namespace);
  });
  return pending;
}
async function findCachedFood(namespace, query, store, market) {
  await queues.get(namespace);
  const key = keyOf(query);
  if (!key) return undefined;
  const entries = await cachedFoods(namespace, store);
  return entries.find((e) => {
    if (market && e.market !== market && (e.market || e.barcode || e.marketId)) return false;
    if (/^\d{8,14}$/.test(key))
      return !!e.barcode && String(e.barcode).padStart(14, '0') === key.padStart(14, '0');
    if (key.startsWith('scan:')) return e.scanKey === key;
    return [e.name, (e.brand || '') + ' ' + e.name, ...(e.aliases || [])].some((s) => keyOf(s) === key);
  });
}
module.exports = { cacheFood, cachedFoods, findCachedFood };
