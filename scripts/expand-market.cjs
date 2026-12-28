// Merge a checked batch into the offline directory and rebuild country counts.
// Run with node scripts/expand-market.cjs path/to/results.json [...]
const { createHash } = require('node:crypto');
const fs = require('node:fs'),
  path = require('node:path');
const { gtin, nutrition } = require('../backend/product');
const { foodKey, barcodeKey, displayFood } = require('../src/nutrition/dedupe');
const directory = require('../src/nutrition/worldMarket.json');
const coverage = require('../src/nutrition/marketCoverage.json');
const exact = require('../src/nutrition/marketMatches.json');
const index = require('../src/nutrition/indiaMarket.json');
const src = path.join(__dirname, '../src/nutrition');
const write = (file, content) =>
  fs.writeFileSync(path.join(src, file + '.json'), JSON.stringify(content, null, 1) + '\n');
const id = (country, url) =>
  createHash('sha256')
    .update(country + '|' + url)
    .digest('hex')
    .slice(0, 24);
const stats = {};
function reject(reason) {
  stats[reason] = (stats[reason] || 0) + 1;
}
function validURL(value) {
  try {
    const u = new URL(value);
    return (
      u.protocol === 'https:' &&
      !u.port &&
      !u.username &&
      !u.password &&
      (u.pathname !== '/' ||
        (u.hostname === 'stevesmart.shop' && /^\?sm_product=starter-\d+$/.test(u.search))) &&
      value.length < 1200 &&
      !/[<>"\s]/.test(value) &&
      !/[?&](token|key|auth|signature)=/i.test(value)
    );
  } catch {
    return false;
  }
}
function validateLabel(row) {
  const n = row.label;
  if (!n || !validURL(row.nutritionUrl || row.url)) return;
  if (n.unit === 'serving') {
    if (
      n.source !== 'Menu' ||
      n.portion !== 1 ||
      !['calories', 'protein', 'carbs', 'fat'].every((k) => Number.isFinite(n[k]) && n[k] >= 0)
    )
      return;
    const energy = 4 * (n.protein + n.carbs) + 9 * n.fat;
    if (!energy || Math.abs(n.calories - energy) > Math.max(15, 0.18 * n.calories)) return;
    return n;
  }
  const safe = nutrition(n, n.unit);
  if (
    !safe ||
    !['Product label', 'Menu'].includes(n.source) ||
    !Number.isFinite(n.portion) ||
    n.portion <= 0 ||
    n.portion > 10000
  )
    return;
  const servings =
    n.servings?.filter(
      (s) =>
        typeof s.label === 'string' && Number.isFinite(s.amount) && s.amount > 0 && s.amount <= 10000,
    ) || [];
  const pack = servings.find((s) => s.label === 'Full pack');
  if (pack && pack.amount < n.portion) return;
  return { ...safe, unit: n.unit, portion: n.portion, servings, source: n.source };
}
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const imports = process.argv.slice(2).flatMap(read);
if (!imports.length) throw Error('Expected at least one data file');
const rows = {};
for (const r of imports) {
  const { country, shop, url, image, barcode, quantity, brand, variant } = r;
  if (
    !Object.hasOwn(coverage, country) ||
    !r.name ||
    !shop ||
    !validURL(url) ||
    // A reused sample photo is not evidence of the exact product.
    (!(r.photoStatus === 'sample-only' && !image && !r.sourceImage) &&
      !validURL(image || r.sourceImage)) ||
    /placeholder|not-found|no[_-]image|default[_-]image/i.test(image)
  ) {
    reject('invalid');
    continue;
  }
  const name = r.name.trim().replace(/\s+/g, ' ');
  if (
    name.length < 2 ||
    name.length > 240 ||
    /\b(?:toothpaste|cat food|puppy|dog food|kitten|pet food|hair conditioner|laundry|dishwashing|shampoo|liquid soap|body lotion|dog treats|dog biscuits|nappies|room spray|tissue paper|toilet paper|hand soap|shower gel|cigarettes|perfume)\b/i.test(
      name,
    )
  ) {
    reject('excluded');
    continue;
  }
  const item = { shop, name, url, image, marketId: id(country, url) };
  if (r.sourceImage && !image) item.sourceImage = r.sourceImage;
  if (!image && !r.sourceImage) item.photoStatus = 'sample-only';
  if (brand && brand !== shop) item.brand = brand.trim();
  if (variant) item.variant = variant;
  if (quantity) item.quantity = quantity;
  if (gtin(barcode)) item.barcode = barcode;
  // Some feeds publish portion values as per-100 values and derive a second serving
  // by scaling again. Arithmetic checks alone cannot detect this source error.
  const uncertain =
    (country === 'AR' && shop.endsWith('.com.ar')) ||
    (country === 'PE' && ['7750885024808', '7758574005770'].includes(barcode));
  const label = uncertain ? undefined : validateLabel(r);
  if (label) {
    item.label = label;
    if (r.nutritionUrl && r.nutritionUrl !== url) item.nutritionUrl = r.nutritionUrl;
  } else if (r.label) {
    item.needsReview = true;
    reject('nutrition withheld');
  }
  (rows[country] ??= []).push(item);
}
for (const [country, added] of Object.entries(rows)) {
  const originals = directory[country] || [];
  const names = new Set(),
    codes = new Set(),
    photos = new Set(),
    pages = new Set();
  const imageKey = (url) => url?.split('?')[0];
  for (const [, name, url, image, region = 'IN'] of index.stores) {
    if (region !== country) continue;
    names.add(foodKey({ name }));
    if (image) photos.add(imageKey(image));
    pages.add(url);
  }
  if (country === 'IN') for (const code in exact) codes.add(barcodeKey(code));
  const merged = [];
  const updated = new Set(added.map((r) => r.marketId));
  // Replaying a photo-only feed after a label import must not erase the
  // verified panel. Do not carry facts over a reused page or a new pack.
  const prior = new Map(originals.filter((r) => r.marketId).map((r) => [r.marketId, r]));
  for (const row of added) {
    const prev = prior.get(row.marketId);
    if (!prev || row.label || row.needsReview) continue;
    if (prev.name !== row.name || prev.shop !== row.shop ||
        (prev.variant || '') !== (row.variant || '') ||
        barcodeKey(prev.barcode) !== barcodeKey(row.barcode) ||
        (row.quantity && prev.quantity !== row.quantity) ||
        (row.brand && prev.brand !== row.brand)) continue;
    if (prev.needsReview) row.needsReview = true;
    if (!prev.label || (!prev.barcode && prev.image !== row.image)) continue;
    for (const key of ['label', 'nutritionUrl', 'brand', 'quantity'])
      if (prev[key] !== undefined) row[key] = prev[key];
  }
  function include(row) {
    const name = foodKey(displayFood(row)),
      code = barcodeKey(row.barcode),
      photo = imageKey(row.image);
    if (
      !name ||
      names.has(name) ||
      (code && codes.has(code)) ||
      (row.marketId && (pages.has(row.url) || (photo && photos.has(photo))))
    ) {
      reject('duplicates');
      return;
    }
    names.add(name);
    if (code) codes.add(code);
    if (photo) photos.add(photo);
    pages.add(row.url);
    merged.push(row);
  }
  // Some early records predate market IDs. Upgrade only if the original
  // listing URL, variant, title, GTIN and photo agree. A category page
  // shared between multiple products must never act as an identity.
  const byId = new Map(added.map((r) => [r.marketId, r]));
  const upgraded = new Set();
  for (const row of originals) {
    if (row.marketId) continue;
    const replacement = byId.get(id(country, row.url));
    if (replacement?.label && !row.label && row.image === replacement.image &&
        row.name === replacement.name && row.shop === replacement.shop &&
        (row.variant || '') === (replacement.variant || '') &&
        barcodeKey(row.barcode) === barcodeKey(replacement.barcode) &&
        originals.filter((x) => x.url === row.url).length === 1) {
      upgraded.add(replacement.marketId);
      const { needsReview, ...previous } = row;
      include({ ...previous, ...replacement });
    } else include(row);
  }
  const score = (x) => Number(!!x.label) * 4 + Number(!!x.barcode) * 2 + Number(!!x.quantity);
  [...added.filter((x) => !upgraded.has(x.marketId)), ...originals.filter((x) => x.marketId && !updated.has(x.marketId))]
    .sort((a, b) => score(b) - score(a) || a.marketId.localeCompare(b.marketId))
    .forEach(include);
  directory[country] = merged;
}
for (const [country, c] of Object.entries(coverage)) {
  const local = index.stores.filter((x) => (x[4] || 'IN') === country),
    regional = directory[country] || [];
  c.products =
    regional.length +
    local.length +
    (country === 'IN' ? index.BigBasket.length + index.Hyperpure.length : 0);
  c.images = regional.filter((x) => x.image).length + local.filter((x) => x[3]).length;
  c.matched =
    regional.filter((x) => x.image && x.label).length +
    (country === 'IN' ? Object.keys(exact).length : 0);
}
write('worldMarket', directory);
write('marketCoverage', coverage);
const counts = Object.values(coverage);
console.log(stats, {
  countries: counts.filter((v) => v.products).length,
  photos: counts.reduce((s, v) => s + v.images, 0),
  matches: counts.reduce((s, v) => s + v.matched, 0),
  products: counts.reduce((s, v) => s + v.products, 0),
});
