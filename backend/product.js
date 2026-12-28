// Shared normalization for the mobile app and the authenticated planner. Keep this file runtime-independent.
const FIELDS = [
  'code',
  'product_name',
  'brands',
  'quantity',
  'product_quantity',
  'product_quantity_unit',
  'serving_size',
  'serving_quantity',
  'serving_quantity_unit',
  'nutriments',
  'image_front_url',
  'countries_tags',
  'countries',
].join(',');

function text(value, max) {
  if (typeof value !== 'string') return '';
  const clean = value.normalize('NFKC').replace(/\s+/gu, ' ').trim();
  return clean.length <= max && !/[\p{Cc}<>]/u.test(clean) ? clean : '';
}

function gtin(code) {
  if (typeof code !== 'string' || !/^(?:\d{8}|\d{12,14})$/.test(code) || /^0+$/.test(code))
    return false;
  return (
    [...code].reverse().reduce((sum, digit, i) => sum + Number(digit) * (i % 2 ? 3 : 1), 0) % 10 ===
    0
  );
}

function number(value) {
  if (typeof value === 'string' && /^\d+(?:[.,]\d+)?$/.test(value))
    value = Number(value.replace(',', '.'));
  return Number.isFinite(value) && value >= 0 ? value : NaN;
}
const round = (n) => Math.round(n * 1000) / 1000;

// Do not convert missing or mutually inconsistent macros to valid-looking zeroes.
function nutrition(input, unit) {
  if (!input || !['g', 'ml'].includes(unit)) return null;
  const [calories, protein, carbs, fat] = ['calories', 'protein', 'carbs', 'fat'].map((k) =>
    number(input[k]),
  );
  const limit = unit === 'ml' ? 145 : 102;
  if (
    ![calories, protein, carbs, fat].every(Number.isFinite) ||
    calories > 9 * limit ||
    protein + carbs + fat > limit
  )
    return null;
  const energy = 4 * (protein + carbs) + 9 * fat;
  // Allow for label rounding, fibre, polyols and regional carbohydrate definitions.
  if (
    Math.abs(calories - energy) > Math.max(24, energy * 0.32) ||
    (calories === 0 && energy > 5) ||
    (energy === 0 && calories > 5)
  )
    return null;
  const result = {
    calories: round(calories),
    protein: round(protein),
    carbs: round(carbs),
    fat: round(fat),
  };
  for (const [field, upper] of [
    ['fiber', limit],
    ['sugar', carbs + 1],
    ['sodium', 100000],
  ]) {
    const amount = number(input[field]);
    if (amount <= upper) result[field] = round(amount);
  }
  return result;
}

function measure(amount, unit, description) {
  let value = number(amount);
  let u = String(unit || '').toLowerCase();
  if (!value || !u) {
    const match = /(?:^|[\s(])(\d+(?:[.,]\d+)?)\s*(ml|cl|l|kg|g)\b/i.exec(description || '');
    if (!match || /\d\s*[x×]\s*\d/i.test(description)) return null;
    value = number(match[1]);
    u = match[2].toLowerCase();
  }
  const multiplier = { g: 1, kg: 1000, ml: 1, cl: 10, l: 1000 }[u];
  const size = round(value * multiplier);
  return size > 0 && size <= 50000
    ? { amount: size, unit: ['g', 'kg'].includes(u) ? 'g' : 'ml' }
    : null;
}

function imageFor(code, url) {
  if (typeof url !== 'string' || url.length > 500) return undefined;
  const match =
    /^https:\/\/images\.openfoodfacts\.org\/images\/products\/([\d/]+)\/front_[a-z_-]+\.\d+\.\d+\.jpg$/i.exec(
      url,
    );
  if (match && match[1].replaceAll('/', '').padStart(14, '0') === code.padStart(14, '0'))
    return url;
}

function words(value) {
  return (
    value
      .toLowerCase()
      .normalize('NFC')
      .replace(/[’']/gu, '')
      .match(/[\p{L}\p{M}\p{N}]+/gu) || []
  );
}
function matches(query, name) {
  const tokens = new Set(words(name));
  const needed = words(query);
  return needed.length > 0 && needed.every((token) => tokens.has(token) || tokens.has(token + 's'));
}

function productIdentity(product, lookup) {
  const barcode = text(product?.code, 14),
    name = text(product?.product_name, 160);
  if (!name || !gtin(barcode)) return null;
  const brands = Array.isArray(product.brands) ? product.brands : [product.brands];
  const brand = brands
    .map((b) => text(b, 80).replace(/^[a-z]{2}:/, ''))
    .filter(Boolean)
    .slice(0, 3)
    .join(', ');
  const quantity = text(product.quantity, 60);
  const pack = measure(product.product_quantity, product.product_quantity_unit, quantity);
  const label = text(product.serving_size, 60);
  const serving = measure(product.serving_quantity, product.serving_quantity_unit, label);
  const unit = pack?.unit || serving?.unit || 'g';
  const description = [
    name,
    brand,
    quantity,
    pack && pack.amount + ' ' + unit,
    pack && pack.amount + unit,
  ]
    .filter(Boolean)
    .join(' ');
  if (
    lookup.code
      ? barcode.padStart(14, '0') !== lookup.code.padStart(14, '0')
      : !matches(lookup.query, description)
  )
    return null;
  return { barcode, name, brand, unit, pack, label, serving };
}

function productFood(product, lookup) {
  const identity = productIdentity(product, lookup);
  if (!identity) return null;
  const { barcode, name, brand, unit, pack, label, serving } = identity;
  const n = product.nutriments;
  if (!n || (pack && serving && serving.unit !== pack.unit)) return null;
  const macros = nutrition(
    {
      calories: n['energy-kcal_100g'] ?? number(n['energy-kj_100g']) / 4.184,
      protein: n.proteins_100g,
      carbs: n.carbohydrates_100g,
      fat: n.fat_100g,
      fiber: n.fiber_100g,
      sugar: n.sugars_100g,
      sodium: number(n.sodium_100g) * 1000,
    },
    unit,
  );
  if (!macros) return null;
  const servings = [];
  const printed = measure(null, null, label);
  const validServing =
    serving &&
    (!pack || serving.amount <= pack.amount) &&
    (!printed || (printed.unit === unit && Math.abs(printed.amount - serving.amount) < 0.1));
  if (validServing) {
    servings.push({ label: label || 'Serving', amount: serving.amount });
  }
  if (pack && pack.amount !== servings[0]?.amount)
    servings.push({ label: 'Full pack', amount: pack.amount });
  const imageUrl = imageFor(barcode, product.image_front_url);
  return {
    name,
    brand,
    barcode,
    quantity: 100,
    unit,
    servingSize: '100 ' + unit,
    servings,
    portion: validServing ? serving.amount : Math.min(pack?.amount || 100, 100),
    ...macros,
    source: 'Open Food Facts',
    estimated: false,
    ...(imageUrl && { imageUrl }),
  };
}

module.exports = {
  productIdentity,
  productFood,
  nutrition,
  gtin,
  FIELDS,
  words,
  matches,
  text,
  measure,
  number,
};
