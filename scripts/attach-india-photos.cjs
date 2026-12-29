// Input is a checked NDJSON export of the commerce catalog, after validating
// the actual image responses. Upgrade existing candidates in place, never
// create a product or transfer nutrition from a similar name.
const fs = require('node:fs');
const { sameProduct, productPhoto } = require('../src/nutrition/hyperpure');
const { foodKey } = require('../src/nutrition/dedupe');
const file = require.resolve('../src/nutrition/indiaMarket.json');
const index = require(file);
const world = require('../src/nutrition/worldMarket.json').IN || [];
const known = new Set(world.map((r) => foodKey(r)));
const photos = new Set(world.map((r) => r.image?.split('?')[0]));
const pages = new Set(world.map((r) => r.url));
for (const [, name, url, image, country = 'IN'] of index.stores) {
  if (country !== 'IN') continue;
  known.add(foodKey({ name }));
  pages.add(url);
  if (image) photos.add(image.split('?')[0]);
}
const bySlug = new Map();
for (const line of fs.readFileSync(process.argv[2], 'utf8').trim().split('\n')) {
  const entry = JSON.parse(line);
  // Ambiguous snapshots wait for a fresh check.
  bySlug.set(entry.slug, bySlug.has(entry.slug) ? null : entry);
}
const before = index.Hyperpure.length;
index.Hyperpure = index.Hyperpure.filter(([slug, path]) => {
  const row = bySlug.get(slug);
  if (!row || row.path !== path || !sameProduct(slug, row.name) || !productPhoto(row.image))
    return true;
  const url = 'https://www.hyperpure.com/' + path + '/' + slug;
  const key = foodKey({ name: row.name });
  if (known.has(key) || photos.has(row.image) || pages.has(url)) return true;
  known.add(key);
  photos.add(row.image);
  pages.add(url);
  index.stores.push(['Hyperpure', row.name, url, row.image]);
  return false;
});
console.log({ checked: bySlug.size, upgraded: before - index.Hyperpure.length });
fs.writeFileSync(file, JSON.stringify(index).replaceAll('],[', '],\n[') + '\n');
