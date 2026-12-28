const { nutrients, num, portion, round } = require('./model');
const { nutrition } = require('../../backend/product');

// Keep non-Latin scripts and numbers. Brand spelling, preparation, and pack size matter.
function normalize(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[\s,.:;()·/\\_+-]+/g, ' ')
    .trim();
}
function queryParts(value) {
  const raw = value.trim();
  const match = raw.match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|grams?|ml|l|oz)\s+(?:of\s+)?(.+)$/i);
  if (!match || !num(match[1].replace(',', '.'))) return { term: raw };
  const unit = match[2].toLowerCase();
  return {
    term: match[3].trim(),
    amount: num(match[1].replace(',', '.')) * ({ kg: 1000, l: 1000, oz: 28.349523 }[unit] || 1),
    unit: ['l', 'ml'].includes(unit) ? 'ml' : 'g',
  };
}
const terms = new WeakMap();
function indexFood(item) {
  if (terms.has(item)) return terms.get(item);
  const name = normalize(item.name);
  const brand = normalize(item.brand);
  const full = name.startsWith(brand + ' ') ? name : [brand, name].filter(Boolean).join(' ');
  const aliases = Array.isArray(item.aliases) ? item.aliases.map(normalize).filter(Boolean) : [];
  const value = {
    name,
    full,
    aliases,
    all: [full, ...aliases].join(' '),
    code: String(item.barcode || ''),
  };
  terms.set(item, value);
  return value;
}

function identity(item) {
  const { full, code } = indexFood(item);
  return (
    code ||
    item.marketId ||
    (item.catalogId != null ? 'catalog:' + item.catalogId : '') ||
    [full, item.unit || 'g', item.servingSize, item.grams, item.per100?.calories ?? item.calories].join(
      '|',
    )
  );
}

// Stable ordering preserves personal recents ahead of bulk imports for equally good results.
function findFoods(items, term, limit = 32) {
  const q = normalize(term),
    parts = q.split(' '),
    buckets = [[], [], [], []],
    seen = new Set();
  const barcode = /^\d{8,14}$/.test(q);
  let count = 0;
  for (const item of items) {
    if (!item?.name) continue;
    const { name, full, aliases, all, code } = indexFood(item);
    if (barcode && (!code || q.padStart(14, '0') !== code.padStart(14, '0'))) continue;
    let rank = 0;
    if (!barcode && q && q !== code && q !== name && q !== full && !aliases.includes(q)) {
      if (name.startsWith(q) || full.startsWith(q)) rank = 1;
      else if (all.includes(q)) rank = 2;
      else if (parts.length > 1 && parts.every((word) => all.includes(word))) rank = 3;
      else continue;
    }
    const key = identity(item);
    if (seen.has(key)) continue;
    seen.add(key);
    count++;
    if (buckets[rank].length < limit) buckets[rank].push(item);
  }
  return { items: buckets.flat().slice(0, limit), count, exact: !!q && buckets[0].length > 0 };
}

function toSearchFood(result) {
  if (
    !result ||
    typeof result.name !== 'string' ||
    !result.name.trim() ||
    !['g', 'ml'].includes(result.unit) ||
    result.quantity !== 100 ||
    !nutrition(result, result.unit)
  )
    return null;
  const unit = result.unit;
  const per100 = Object.fromEntries(
    nutrients.filter((k) => Number.isFinite(result[k]) && result[k] >= 0).map((k) => [k, result[k]]),
  );
  const servings = (Array.isArray(result.servings) ? result.servings : [])
    .filter(
      (s) => typeof s?.label === 'string' && s.label.trim() && num(s.amount) > 0 && s.amount <= 10000,
    )
    .slice(0, 10)
    .map((s) => ({ label: s.label.trim().slice(0, 60), amount: Number(s.amount) }));
  const estimated = !!result.estimated || result.source === 'AI estimate';
  // Never invent a product image or follow model-generated image URLs.
  const photo =
    !estimated && /^https:\/\/(?:images|static)\.openfoodfacts\.org\//i.test(result.imageUrl)
      ? result.imageUrl
      : '';
  return {
    name: result.name.trim(),
    brand: String(result.brand || ''),
    barcode: String(result.barcode || ''),
    grams: 100,
    quantity: 1,
    unit,
    servingSize: '100 ' + unit,
    per100,
    ...per100,
    servings,
    portion:
      num(result.portion) && result.portion <= 10000
        ? Number(result.portion)
        : servings[0]?.amount || 100,
    source: estimated ? 'AI estimate' : result.source,
    estimated,
    ...(photo ? { photo } : {}),
  };
}

function quantityMultiplier(food, measure) {
  const grams = num(food.grams);
  if (measure === 'Serving') return grams && num(food.portion) ? grams / num(food.portion) : 1;
  return grams / (measure === 'oz' ? 28.349523 : 1);
}
const basisUnit = (food) => (food.unit === 'ml' ? 'ml' : 'g');
function suggestedQuantity(food, requested) {
  const reference = num(food.grams);
  if (reference && requested?.unit === basisUnit(food) && requested.amount > 0)
    return requested.amount / reference;
  if (num(food.quantity) && (food.amount || food.quantity !== 1)) return num(food.quantity);
  return reference && num(food.portion) ? num(food.portion) / reference : 1;
}
function measuredFood(food, quantity) {
  const current = portion(food, quantity);
  if (!num(food.grams)) return current;
  const amount = quantity * num(food.grams);
  // Recalculate from the original values when reopening a saved fraction of a serving.
  if (food.per100 && !food.ingredients?.length) {
    for (const k of nutrients)
      if (Number.isFinite(food.per100[k])) current[k] = round((food.per100[k] * amount) / 100);
  }
  return { ...current, amount: round(amount), amountUnit: basisUnit(food) };
}
function servingChoices(food) {
  const choices = [],
    seen = new Set();
  function add(label, amount) {
    if (!num(amount) || amount > 10000 || seen.has(round(amount))) return;
    seen.add(round(amount));
    choices.push({ label, amount: Number(amount) });
  }
  if (Array.isArray(food.servings)) {
    for (const entry of food.servings) if (entry?.label) add(entry.label, entry.amount);
  }
  if (num(food.portion) && food.portion !== food.grams) add('Serving', food.portion);
  if (num(food.container) && num(food.grams)) add('Full pack', food.grams * food.container);
  if (num(food.grams)) add(food.servingSize || 'Serving', food.grams);
  return choices;
}
module.exports = {
  findFoods,
  normalize,
  queryParts,
  identity,
  toSearchFood,
  measuredFood,
  servingChoices,
  suggestedQuantity,
  basisUnit,
  quantityMultiplier,
};
