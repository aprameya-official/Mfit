const test = require('node:test');
const assert = require('node:assert/strict');
for (const ext of ['.mp4', '.jpg']) require.extensions[ext] = (m, f) => (m.exports = f);
const {
  marketSearch,
  labelFor,
  combineResults,
  regionalFoods,
} = require('../src/nutrition/marketIndex');
const { barcodeKey, displayFood, foodKey, uniqueFoods } = require('../src/nutrition/dedupe');
const { measuredFood } = require('../src/nutrition/searchModel');
const { checkOffer } = require('../src/nutrition/offer');
const { resolvePhoto } = require('../src/nutrition/retailPhoto');
const { byBarcode } = require('../src/nutrition/catalog');
const world = require('../src/nutrition/worldMarket.json');

test('same product across sources, spelling and metric units appears once without losing different variants', () => {
  const rows = [
    { name: 'Brand · Spicy crisps 0.2 kg', barcode: '8904004400731' },
    { name: 'Spicy crisps 200 g pouch', brand: 'Brand' },
    { name: 'Brand Spicy Chips', barcode: '08904004400731' },
    { name: 'Brand Spicy crisps', pack: 200, unit: 'g' },
    { name: 'Brand Spicy crisps', pack: 400, unit: 'g' },
    { name: 'Brand Plain crisps', pack: 200, unit: 'g' },
    { name: 'Brand Spicy crisps 2 x 100g' },
  ];
  assert.deepEqual(uniqueFoods(rows), [rows[0], ...rows.slice(4)]);
  assert.equal(foodKey({ name: 'Fruit 1,5L' }), foodKey({ name: 'Fruit 1500 ml' }));
  assert.notEqual(foodKey({ name: 'Fruit 1.5L' }), foodKey({ name: 'Fruit 15L' }));
  assert.notEqual(
    foodKey({ name: 'Dahi', variant: 'Mango' }),
    foodKey({ name: 'Dahi', variant: 'Plain' }),
  );
  assert.equal(
    displayFood({ name: 'BB Royal, BigBasket · Honey', brand: 'BB Royal, BigBasket' }).name,
    'BB Royal · Honey',
  );
});

test('Haldiram’s appears once per size across results and labels and has the correct 20 g portion', () => {
  const products = marketSearch('Haldiram’s Aloo Bhujia', 40, 'IN');
  const food = byBarcode('8904004400731');
  const { shelf, list } = combineResults(products, [food, food], 'IN');
  assert.equal(list.length, 0);
  assert.equal(shelf.filter((x) => /\b200\s*g/i.test(x.name)).length, 1);
  assert.ok(shelf.some((x) => /400 g/i.test(x.name)));
  const item = shelf.find((x) => x.barcode === food.barcode);
  assert.equal(labelFor(item, 'IN', { barcode: '8901262178679' }), undefined);
  assert.equal(labelFor(item, 'CA'), undefined);
  const serving = measuredFood(labelFor(item, 'IN'), 0.2);
  assert.equal(Math.round(serving.calories), 114);
  assert.equal(Math.round(serving.protein * 10), 18);
  assert.equal(Math.round(serving.carbs * 10), 95);
  assert.equal(Math.round(serving.fat * 10), 75);
  assert.equal(marketSearch(food.barcode, 8, 'CA').length, 0);
  assert.ok(byBarcode('8906135191465').needsReview);
  assert.equal(labelFor({ barcode: '8906135191465' }, 'IN'), undefined);
});

test('all country directories are distinct by normalized product and barcode and no store title leaks', () => {
  const countries = Object.keys(require('../src/utils/regions.json'));
  assert.equal(countries.length, 250);
  for (const country of countries) {
    const rows = regionalFoods(country);
    assert.equal(uniqueFoods(rows).length, rows.length, country);
    const cards = marketSearch('', rows.length, country);
    assert.equal(cards.length, rows.length, country);
    assert.ok(
      cards.every(
        (item) =>
          !/(?:wolt|bigbasket|walmart|zepto|blinkit|hyperpure|instamart|swiggy|flipkart)/i.test(
            item.name,
          ),
      ),
    );
    for (const item of rows.filter((x) => x.label)) {
      assert.ok(labelFor(item, country));
      assert.equal(barcodeKey(item.barcode), barcodeKey(labelFor(item, country).barcode));
    }
  }
});

test('live stock and image recovery require the exact variant and country', async () => {
  const item = world.IN.find((x) => x.shop === 'Brand' && x.barcode && x.image);
  const variant = new URL(item.url).searchParams.get('variant');
  const image = 'https://cdn.shopify.com/s/files/1/selected.jpg';
  const request = async (url) => {
    if (url.includes('/market/')) return { ok: true, json: async () => ({}) };
    assert.equal(url, item.url.split('?')[0] + '.js');
    return {
      ok: true,
      json: async () => ({
        variants: [
          { id: 'other', available: true },
          { id: variant, available: false, barcode: item.barcode, featured_image: { src: image } },
        ],
      }),
    };
  };
  assert.deepEqual(await checkOffer(item, 'NZ', undefined, request), {});
  assert.deepEqual(await checkOffer(item, 'IN', undefined, request), {
    barcode: item.barcode,
    available: false,
    image,
  });
  assert.deepEqual(await checkOffer({ ...item, barcode: '8904004400731' }, 'IN', undefined, request), {
    mismatch: true,
  });
  assert.equal(await resolvePhoto(item, request), image);
  assert.deepEqual(await checkOffer(item, 'IN', undefined, async () => ({ ok: false })), {});
});

test('all sitemap leads are distinct from the main Indian directory', () => {
  const data = require('../src/nutrition/indiaMarket.json');
  const seen = new Set(regionalFoods('IN').map(foodKey));
  for (const group of [data.BigBasket, data.Hyperpure]) {
    for (const [slug] of group) {
      const id = foodKey({ name: slug.replace(/-pr-\d+$/, '').replace(/-/g, ' ') });
      assert.ok(!seen.has(id), slug);
      seen.add(id);
    }
  }
});

test('a category page never shares a label between unrelated drinks', () => {
  const items = regionalFoods('IN');
  const milk = items.find((row) => row.name === 'Amul Camel Milk 200 ml');
  assert.ok(milk.barcode);
  const others = items.filter((row) => row.url === milk.url && row !== milk);
  assert.ok(others.length > 0);
  assert.ok(others.every((row) => row.barcode !== milk.barcode));
});
