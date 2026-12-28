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
async function cachedFoods(namespace, store = defaults()) {
  try {
    const data = JSON.parse(await store.getItem(namespace));
    return data?.version === version && Array.isArray(data.entries) ? data.entries.filter(valid) : [];
  } catch {
    return [];
  }
}
function cacheFood(namespace, item, query = '', store = defaults()) {
  if (!namespace || !valid(item)) return Promise.resolve(false);
  const write = async () => {
    const items = await cachedFoods(namespace, store);
    const id =
      item.scanKey ||
      (item.barcode
        ? 'code:' + String(item.barcode).padStart(14, '0')
        : 'food:' + keyOf(item.brand) + '|' + keyOf(item.name) + '|' + (item.unit || 'g'));
    const existing = items.find((f) => f.lookupId === id);
    const record = { lookupId: id };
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
    await store.setItem(namespace, JSON.stringify({ version, entries }));
    return true;
  };
  const pending = (queues.get(namespace) || Promise.resolve()).then(write).catch(() => false);
  queues.set(namespace, pending);
  pending.finally(() => {
    if (queues.get(namespace) === pending) queues.delete(namespace);
  });
  return pending;
}
async function findCachedFood(namespace, query, store = defaults()) {
  await queues.get(namespace);
  const key = keyOf(query);
  if (!key) return undefined;
  const entries = await cachedFoods(namespace, store);
  return entries.find((e) => {
    if (/^\d{8,14}$/.test(key))
      return !!e.barcode && String(e.barcode).padStart(14, '0') === key.padStart(14, '0');
    if (key.startsWith('scan:')) return e.scanKey === key;
    return [e.name, (e.brand || '') + ' ' + e.name, ...(e.aliases || [])].some((s) => keyOf(s) === key);
  });
}
module.exports = { cacheFood, cachedFoods, findCachedFood };
