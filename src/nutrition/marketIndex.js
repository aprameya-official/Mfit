const { normalize } = require('./searchModel');
const stores = [
  'BigBasket',
  'Hyperpure',
  'DMart',
  'Blinkit',
  'Zepto',
  'Instamart',
  'Flipkart',
  'Zomato',
  'Swiggy',
  'KFC India',
  'Domino’s India',
];
const specific =
  /^(dmart|swiggy instamart|instamart|swiggy|zomato|flipkart(?: minutes)?|big ?basket|bb now|blinkit|zepto|hyperpure|kfc(?: india)?|dominos?(?: india)?)(?: |$)/;
const regional = { IN: stores, SG: ['FairPrice'], US: ['Walmart'], CA: ['Walmart'] };
function marketQuery(value, region = 'IN') {
  if (region !== 'IN') {
    const q = normalize(value);
    const seller = regional[region]?.find(
      (shop) => q === normalize(shop) || q.startsWith(normalize(shop) + ' '),
    );
    return { seller, text: seller ? q.slice(seller.length).trim() : q };
  }
  const q = normalize(value),
    tag = q.match(specific)?.[1] || '';
  const aliases = {
    'swiggy instamart': 'Instamart',
    'flipkart minutes': 'Flipkart',
    'big basket': 'BigBasket',
    'bb now': 'BigBasket',
    domino: 'Domino’s India',
    dominos: 'Domino’s India',
    kfc: 'KFC India',
  };
  return {
    seller: aliases[tag] || stores.find((x) => normalize(x) === tag),
    text: tag ? q.slice(tag.length).trim() : q,
  };
}
const format = (s) => s.replace(/\b[a-z]/g, (c) => c.toUpperCase());
const { foodKey, barcodeKey, uniqueFoods, displayFood } = require('./dedupe');
const { toSearchFood } = require('./searchModel');
const matches = require('./marketMatches.json');
const index = require('./indiaMarket.json');
const world = require('./worldMarket.json');
// A single menu or department URL may represent dozens of different items.
const byPage = new Map(
  Object.entries(matches).map(([code, item]) => [item.url + '|' + item.name, code]),
);
const ranked = {};
const regionsById = new Map();
const legacyLabels = new Map();
for (const [code, rows] of Object.entries(world)) {
  for (const item of rows) {
    if (item.marketId) regionsById.set(item.marketId, code);
    else if (item.label) legacyLabels.set(item.url, code);
  }
}
const rank = (row) => Number(!!row.image) * 4 + Number(!!row.label) * 2 + Number(!!row.barcode);
function regionalFoods(region) {
  if (!ranked[region]) {
    const all = [...(world[region] || [])];
    for (const [shop, name, url, image, country = 'IN'] of index.stores) {
      if (country === region)
        all.push({ shop, name, url, image, barcode: byPage.get(url + '|' + name) });
    }
    ranked[region] = all.sort((a, b) => rank(b) - rank(a));
  }
  return ranked[region];
}
// Cache only public directory results, bounded and scoped to the selected market.
const frequent = new Map();
function marketSearch(input, limit = 8, region = 'IN') {
  const cacheable = limit <= 32 && input.length <= 120;
  if (!cacheable) return searchDirectory(input, limit, region);
  const id = JSON.stringify([region, limit, normalize(input)]);
  let rows = frequent.get(id);
  if (rows) frequent.delete(id);
  else rows = searchDirectory(input, limit, region);
  frequent.set(id, rows);
  if (frequent.size > 96) frequent.delete(frequent.keys().next().value);
  return rows.slice();
}
function searchDirectory(input, limit, region) {
  const { seller, text } = marketQuery(input, region);
  const barcode = barcodeKey(text);
  if (!seller && text && text.length < 3 && /^[a-z0-9]+$/i.test(text)) return [];
  const tokens = text.split(' ').filter(Boolean);
  const rows = [],
    seen = new Set(),
    codes = new Set(),
    pages = new Set();
  const matches = (name) => tokens.every((w) => name.includes(w));
  function add(item) {
    const id = foodKey(item),
      code = barcodeKey(item.barcode);
    if (!id || seen.has(id) || (code && codes.has(code))) return;
    // Aggregated restaurant pages can describe many dishes.
    if (item.shop === 'BigBasket' || item.shop === 'Zepto') {
      if (pages.has(item.url)) return;
      pages.add(item.url);
    }
    seen.add(id);
    if (code) codes.add(code);
    rows.push(displayFood(item));
  }
  for (const item of regionalFoods(region)) {
    if (seller && seller !== item.shop) continue;
    if (
      barcode
        ? barcodeKey(item.barcode) !== barcode
        : !matches(normalize([item.brand, item.name, item.quantity].filter(Boolean).join(' ')))
    )
      continue;
    add(item);
    if (rows.length >= limit) return rows;
  }
  if (region !== 'IN' || barcode || (!seller && !text)) return rows;
  for (const shop of ['BigBasket', 'Hyperpure']) {
    if (seller && seller !== shop) continue;
    for (const [slug, id] of index[shop]) {
      if (!matches(slug)) continue;
      const name = format(slug.replace(/-pr-\d+$/, '').replace(/-/g, ' '));
      const url =
        shop === 'BigBasket'
          ? 'https://www.bigbasket.com/pd/' + id + '/' + slug + '/'
          : 'https://www.hyperpure.com/' + id + '/' + slug;
      add({ shop, name, url, barcode: byPage.get(url + '|' + name) });
      if (rows.length >= limit) return rows;
    }
  }
  return rows;
}
// Only use explicit net amounts. A count alone or fluid ounces must not
// become a weight. A weighed multipack can expose both one unit and the pack.
function packServings(quantity, unit, name) {
  const match = /^(?:(\d{1,3})\s*[x×]\s*)?(\d+(?:[.,]\d+)?)\s*(kg|g|oz|l|ml)$/i.exec(
    String(quantity || '').trim(),
  );
  if (!match) return [];
  const measure = match[3].toLowerCase();
  if ((['kg', 'g', 'oz'].includes(measure) ? 'g' : 'ml') !== unit) return [];
  const count = Number(match[1] || 1);
  // Do not turn a single pack into a multipack on an inconsistent feed.
  const compact = (s) => String(s).toLowerCase().replace(/×/g, 'x').replace(/\s/g, '');
  if (count > 1 && !compact(name).includes(compact(quantity))) return [];
  const amount = Number(match[2].replace(',', '.')) *
    ({ kg: 1000, g: 1, oz: 28.349523, l: 1000, ml: 1 })[measure];
  if (!count || !(amount > 0 && amount <= 10000)) return [];
  const choices = [];
  if (count > 1) choices.push({ label: 'One of ' + count, amount: +amount.toFixed(2) });
  if (amount * count <= 10000)
    choices.push({ label: 'Full pack', amount: +(amount * count).toFixed(2) });
  return choices;
}
function labelFor(product, region, offer = {}) {
  if (!product || offer?.mismatch || product.needsReview) return;
  if (product.marketId && regionsById.get(product.marketId) !== region) return;
  if (!product.marketId && legacyLabels.has(product.url) && legacyLabels.get(product.url) !== region)
    return;
  product = displayFood(product);
  const code = offer?.barcode || product.barcode;
  if (product.barcode && barcodeKey(product.barcode) !== barcodeKey(code)) return;
  const raw = offer?.facts || product.label;
  if (raw) {
    const reference = { market: region, ...(product.marketId ? { marketId: product.marketId } : {}) };
    // Menus sometimes give a complete serving without a measured mass. Preserve that basis.
    if (raw.unit === 'serving' && raw.source === 'Menu' && raw.portion === 1) {
      const { calories, protein, carbs, fat } = raw;
      if (![calories, protein, carbs, fat].every((n) => Number.isFinite(n) && n >= 0)) return;
      return {
        ...reference,
        name: product.name,
        brand: product.brand || '',
        source: 'Menu',
        quantity: 1,
        servingSize: '1 serving',
        unitOnly: true,
        calories,
        protein,
        carbs,
        fat,
      };
    }
    const food = toSearchFood({
      ...raw,
      name: product.name,
      brand: product.brand,
      quantity: 100,
      barcode: code,
      source: offer?.facts ? 'Product label' : raw.source,
    });
    if (food) {
      if (!food.servings.some((s) => s.label === 'Full pack')) {
        for (const pack of packServings(product.quantity, food.unit, product.name)) {
          if (pack.amount && !food.servings.some((s) => s.amount === pack.amount))
            food.servings.push(pack);
        }
      }
      return { ...food, ...reference };
    }
  }
  const local = region === 'IN' && code && require('./catalog').byBarcode(code);
  if (local && !local.needsReview) return displayFood(local);
}
function combineResults(products, foods, region) {
  const verified = uniqueFoods(foods.map(displayFood));
  const keys = new Set(verified.map(foodKey)),
    codes = new Set(verified.map((f) => barcodeKey(f.barcode)).filter(Boolean));
  // Keep the loggable row if a page only provides a name. Do not infer nutrition from that name.
  const shelf = uniqueFoods(products).filter(
    (p) => labelFor(p, region) || (!keys.has(foodKey(p)) && !codes.has(barcodeKey(p.barcode))),
  );
  const list = uniqueFoods([...shelf, ...verified]).slice(shelf.length);
  return { shelf, list };
}
module.exports = { marketSearch, marketQuery, combineResults, labelFor, regionalFoods };
