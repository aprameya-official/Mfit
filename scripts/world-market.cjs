const fs = require('node:fs'),
  path = require('node:path');
const base = path.resolve(process.argv[2]),
  src = path.resolve(__dirname, '../src/nutrition');
const { key, foodKey, barcodeKey } = require('../src/nutrition/dedupe');
const { gtin, nutrition } = require('../backend/product');
const read = (f) => JSON.parse(fs.readFileSync(path.join(base, f), 'utf8'));
const data = read('witems.json'),
  images = read('wphotos.json'),
  stock = read('stock.json'),
  labels = read('labels.json');
const directory = {},
  links = {},
  summary = {},
  brands = {};
const seenCodes = new Set(),
  seen = new Set(),
  usedPhotos = new Set();
const index = require('../src/nutrition/indiaMarket.json');
const exact = require('../src/nutrition/marketMatches.json');
for (const code of Object.keys(exact)) seenCodes.add('IN' + barcodeKey(code));
for (const [shop, name, url, image, c = 'IN'] of index.stores) {
  seen.add(c + foodKey({ name }));
  if (image) usedPhotos.add(image.split('?')[0]);
}
const known = new Map(
  require('../src/nutrition/catalogData.json')
    .filter((f) => f.barcode)
    .map((f) => [f.barcode, f]),
);
function add(c, item) {
  const id = c + foodKey(item),
    code = item.barcode && c + barcodeKey(item.barcode);
  if (!foodKey(item) || seen.has(id) || (code && seenCodes.has(code))) return;
  seen.add(id);
  if (code) seenCodes.add(code);
  if (item.image) {
    const id = item.image.split('?')[0];
    if (usedPhotos.has(id)) delete item.image;
    else usedPhotos.add(id);
  }
  (directory[c] ??= []).push(item);
  if (item.barcode && item.image)
    links[c + ':' + barcodeKey(item.barcode)] = {
      country: c,
      barcode: item.barcode,
      shop: item.shop,
      url: item.url,
      image: item.image,
      name: item.name,
    };
}
for (const file of fs.readdirSync(path.join(base, 'brands')).sort()) {
  if (/liquiddeath|bluetokai|www.huel|www.fixandfogg|www.eatbobos/.test(file)) continue;
  const c = file.includes('madegoodfoods.com') ? 'US' : file.slice(0, 2);
  for (let [name, variant, _, brand, type, url, image] of read('brands/' + file)) {
    if (
      !/^https:\/\/[a-z0-9.-]+\/products\/[a-zA-Z0-9%-]+\?variant=\d+$/.test(url) ||
      /order protection|gift card|tote bag|merchandise|t-shirt|sample spoon|coffee mug|bottle only|shaker|mascot|subscription|candle|test product|workshop|silicone|voucher|spoon set|corporate gifting|delivery charge|shipping|apparel|empty jar|shipping protection|free gift|tumbler|accessories|sipper|cutlery|sticker|stuffed toy|hamper|greeting card/i.test(
        [name, type, variant].join(' '),
      )
    )
      continue;
    const host = new URL(url).hostname;
    brands[host] = c;
    const info = stock[url],
      barcode = info?.barcode;
    variant = variant === 'Default Title' ? '' : variant;
    name = name.replace(/\s+/g, ' ').trim();
    brand = brand
      .split('|')[0]
      .replace(/MadeGoodFoods.*/, 'MadeGood')
      .replace('SKCVMA', 'Sweet Karam Coffee')
      .trim();

    brand = brand
      .replace(/^Happilo International.*/i, 'Happilo')
      .replace(/^SKCV.*/, 'Sweet Karam Coffee')
      .replace(/^myfitness-official-store/i, 'MyFitness')
      .replace(/^(Open Secret) Store/i, '$1')
      .replace(/^vendor-unknown/i, '')
      .replace(/^TheYogaBar$/, 'Yoga Bar')
      .replace(/^Fab ?Box$/i, 'FabBox');
    if (host === 'www.tatanutrikorner.com' && /\d\s*(g|kg|ml|l)\b/i.test(variant))
      name = name.split('|')[0].trim();
    if (key(variant) === key(name)) variant = '';
    if (brand && !key(name).startsWith(key(brand))) name = brand + ' · ' + name;
    if (variant && !key(name).endsWith(key(variant))) name += ' · ' + variant;
    let entry = { shop: 'Brand', brand, name, variant, url };
    if (info?.checked && typeof info.available === 'boolean') {
      entry.observed = info.checked;
      entry.listedInStock = info.available;
    }
    if (image?.startsWith('https://cdn.shopify.com/')) entry.image = image;
    if (gtin(barcode)) {
      entry.barcode = barcode;
      const label = labels[barcode],
        old = known.get(barcode);
      const values = label || (c === 'IN' ? old : null);
      const serving = values?.servings?.find((s) => s.label === 'Full pack')?.amount || values?.pack;
      const size = Array.from(name.matchAll(/(\d+(?:\.\d+)?)\s*(kg|g|ml|l)\b/gi)).at(-1);
      const quantity = size && +size[1] * (['kg', 'l'].includes(size[2].toLowerCase()) ? 1000 : 1);
      if (size) entry.quantity = size[0];
      const unit = size && (['ml', 'l'].includes(size[2].toLowerCase()) ? 'ml' : 'g');
      const declaredSizes = Array.from(
        (values?.name || '').matchAll(/(\d+(?:\.\d+)?)\s*(kg|g|ml|l)\b/gi),
      );
      const conflict = declaredSizes.some((m) => key(m[0]) !== key(size?.[0]));
      if (
        values &&
        quantity &&
        serving === quantity &&
        !conflict &&
        nutrition(values, values.unit) &&
        unit === values.unit &&
        !/(?:pack of \d|\d\s*[x×]\s*\d)/i.test(name)
      ) {
        const { calories, protein, carbs, fat, unit, portion, servings } = values;
        entry.label = {
          calories,
          protein,
          carbs,
          fat,
          unit,
          portion,
          servings,
          source: 'Open Food Facts',
        };
      }
    }
    add(c, entry);
  }
}
for (const [c, urls] of Object.entries(data)) {
  for (const url of urls) {
    const match = images[url];
    let name = match?.[0] || url.split('/').pop().split('-itemid-')[0].replaceAll('-', ' ');
    if (
      /condom|sex |liquid |cigarette|dry shampoo|tobacco|vape|battery|pet food|sanita|cannabinoid|erotic|lube|snus|rolling paper|cigar|vodka|wipes|for dogs|for cats|manicure|e liquid|nicotine/i.test(
        name,
      )
    )
      continue;
    const entry = { shop: 'Wolt', name: name[0]?.toUpperCase() + name.slice(1), url };
    if (match) {
      entry.image = match[1];
      entry.venue = match[2];
    }
    add(c, entry);
  }
}
// Rebuilding the older feeds must preserve the additional product and menu records.
for (const [country, rows] of Object.entries(require('../src/nutrition/worldMarket.json'))) {
  for (const item of rows)
    if (item.marketId) {
      const id = country + foodKey(item),
        code = item.barcode && country + barcodeKey(item.barcode);
      if (seen.has(id) || (code && seenCodes.has(code))) continue;
      (directory[country] ??= []).push(item);
      seen.add(id);
      if (code) seenCodes.add(code);
    }
}
// Collapse sitemap aliases only after higher quality, variant-specific records have won.
for (const source of ['BigBasket', 'Hyperpure']) {
  index[source] = index[source].filter(([slug]) => {
    const name = slug.replace(/-pr-\d+$/, '').replace(/-/g, ' ');
    const id = 'IN' + foodKey({ name });
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}
fs.writeFileSync(
  path.join(src, 'indiaMarket.json'),
  JSON.stringify(index).replaceAll('],[', '],\n[') + '\n',
);
for (const c of Object.keys(require('../src/utils/regions.json'))) {
  let charts = [];
  try {
    charts = read('country/' + c + '.json').paths;
  } catch {}
  const apps = charts
    .filter((p) =>
      /deliver|grocer|zomato|swiggy|blinkit|zepto|instamart|bigbasket|ownly-food|toing-food|foodpanda|uber-eats|talabat|eatsure|instacart|doordash|pizza-|mcdonald|kfc-|burger-king|deliveroo|just-eat|wolt-|glovo-|rappi-|takeaway|takeout|food-order|food-delivery|carrefour|tesco-|orders-|dunkin|popeyes|domino-s-|dominos-|gopuff|grubhub|subway-|lieferando|foodora|pedidosya|bolt-food/.test(
        p,
      ),
    )
    .map((p) => 'https://apps.apple.com' + p);
  const rows = directory[c] || [];
  const other = index.stores.filter((x) => (x[4] || 'IN') === c);
  summary[c] = {
    apps,
    products:
      rows.length + other.length + (c === 'IN' ? index.BigBasket.length + index.Hyperpure.length : 0),
    images: rows.filter((x) => x.image).length + other.filter((x) => x[3]).length,
    matched:
      rows.filter((x) => x.image && x.label).length + (c === 'IN' ? Object.keys(exact).length : 0),
  };
}
const put = (f, d) => fs.writeFileSync(path.join(src, f + '.json'), JSON.stringify(d, null, 1) + '\n');
put('worldMarket', directory);
put('commerceHosts', brands);
put('commercePhotos', links);
put('marketCoverage', summary);
const all = Object.values(directory).flat();
console.log({
  regions: Object.keys(directory).length,
  rows: all.length,
  images: all.filter((x) => x.image).length,
  codes: all.filter((x) => x.barcode).length,
  labels: all.filter((x) => x.label).length,
  both: all.filter((x) => x.label && x.image).length,
  apps: Object.values(summary).filter((x) => x.apps.length).length,
});
