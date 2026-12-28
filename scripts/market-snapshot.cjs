// Immutable, content-addressed data pages for an admin import. Never include user data.
const { createHash } = require('node:crypto');
const digest = (value) => createHash('sha256').update(value).digest('hex');
function snapshot() {
  const { stores, BigBasket, Hyperpure } = require('../src/nutrition/indiaMarket.json');
  const sets = {
    stores,
    BigBasket,
    Hyperpure,
    ...require('./market-groups.cjs').groupMarkets(require('../src/nutrition/worldMarket.json')),
    coverage: require('../src/nutrition/marketCoverage.json'),
    directory: require('../src/nutrition/localShops'),
    labels: require('../src/nutrition/catalogData.json')
      .filter((f) => f.barcode)
      .map(({ imageKey, photoSubject, ...label }) => label),
    menu: require('../src/nutrition/indiaMenu.json'),
    photos: require('../src/nutrition/marketMatches.json'),
  };
  const pages = [];
  for (const [kind, values] of Object.entries(sets)) {
    const rows = Array.isArray(values) ? values : Object.entries(values);
    for (let i = 0; i < rows.length; ) {
      let size = 0,
        start = i;
      while (i < rows.length && size < 345000) size += Buffer.byteLength(JSON.stringify(rows[i++])) + 1;
      const payload = JSON.stringify(rows.slice(start, i));
      pages.push({ id: kind + '-' + digest(payload), kind, count: i - start, payload });
    }
  }
  const payload = JSON.stringify({
    version: 4,
    source:
      'Open Food Facts (ODbL), official regional menus and product labels, commerce listings. Stock requires a live check.',
    format: {
      shared:
        'Combine common fields with each entry in markets. Country, page, image and nutrition remain local. Listings do not imply stock.',
      stores: ['shop', 'name', 'page', 'image?', 'region? (default IN)'],
      BigBasket: ['slug', 'productId'],
      Hyperpure: ['slug', 'path'],
    },
    pages: pages.map(({ id, kind, count }) => ({ id, kind, count })),
  });
  return [
    ...pages,
    { id: 'manifest-' + digest(payload), kind: 'manifest', count: pages.length, payload },
  ];
}
module.exports = snapshot;
