// No fuzzy matches, food-image similarity, or calorie transfer between variants.
const fs = require('node:fs');
const { stores } = require('../src/nutrition/indiaMarket.json');
const foods = require('../src/nutrition/catalogData.json');
const norm = (t) =>
  t
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s·,.'’!|-]/g, '');
const matches = {};
const ids = new Set();
for (const f of foods) {
  if (!f.barcode || !f.pack) continue;
  const target =
    f.barcode === '8904004400731'
      ? "Haldiram's Aloo Bhujia Sev | Crunchy Savory Snack 200 g"
      : f.name + f.pack + f.unit;
  const row = stores.find(
    ([, name, , image, country]) =>
      image && (!country || country === 'IN') && norm(name) === norm(target),
  );
  if (row && !ids.has(row[3])) {
    matches[f.barcode] = { shop: row[0], name: row[1], url: row[2], image: row[3] };
    ids.add(row[3]);
  }
}
console.log('Exact matches', Object.keys(matches).length);
fs.writeFileSync('src/nutrition/marketMatches.json', JSON.stringify(matches, null, 2) + '\n');
