const test = require('node:test');
const assert = require('node:assert/strict');
for (const ext of ['.mp4', '.jpg']) require.extensions[ext] = (m, f) => (m.exports = f);
const { catalog } = require('../src/nutrition/catalog');
const {
  findFoods,
  queryParts,
  measuredFood,
  quantityMultiplier,
  servingChoices,
  suggestedQuantity,
  toSearchFood,
} = require('../src/nutrition/searchModel');
const { lookupFood } = require('../src/nutrition/searchClient');
const { parseMeal } = require('../src/nutrition/mealEstimate');
const response = (body) => ({ ok: true, json: async () => body });
function memory() {
  const db = new Map();
  return { getItem: async (k) => db.get(k), setItem: async (k, value) => db.set(k, value) };
}
function search(query, overrides) {
  return { query, namespace: 'tester', signal: new AbortController().signal, ...overrides };
}
const juice = {
  name: 'Apple drink',
  brand: 'Example',
  quantity: 100,
  unit: 'ml',
  servingSize: '100 ml',
  portion: 150,
  servings: [
    { label: 'Glass', amount: 150 },
    { label: 'Full pack', amount: 500 },
  ],
  calories: 46,
  protein: 0.2,
  carbs: 11.1,
  fat: 0.1,
  sodium: 7.68,
  source: 'Open Food Facts',
  barcode: '1234567890128',
  imageUrl: 'https://images.openfoodfacts.org/images/products/123/456/789/0128/front_en.1.200.jpg',
};
const estimate = {
  ...juice,
  name: 'Apple cooler',
  source: 'AI estimate',
  estimated: true,
  brand: '',
  barcode: '',
};

test('local search covers every catalog entry including same-name references, aliases and barcodes', () => {
  assert.equal(findFoods(catalog, '').count, catalog.length);
  const item = findFoods(catalog, '8904004400731').items[0];
  assert.match(item.name, /aloo bhujia/i);
  assert.equal(findFoods(catalog, 'HALDIRAM’S aloo bhujia sev').items[0].barcode, item.barcode);
  assert.equal(findFoods([item], 'Aloo Bhujia 70 g').exact, false);
  assert.equal(findFoods([{ name: 'Chapati', aliases: ['रोटी'] }], 'रोटी').exact, true);
  const serving = measuredFood(item, suggestedQuantity(item));
  assert.equal(serving.amount, 20);
  assert.equal(serving.calories, 113.8);
  assert.equal(serving.imageKey, item.imageKey);
  assert.equal(servingChoices(item).find((s) => s.label === 'Full pack').amount, 200);
});
test('drink quantities retain ml, label basis and macros across serving changes and edits', () => {
  const item = toSearchFood(juice);
  const selection = queryParts('0,375 l of apple drink');
  assert.deepEqual(selection, { amount: 375, term: 'apple drink', unit: 'ml' });
  const serving = measuredFood(item, suggestedQuantity(item, selection));
  assert.equal(serving.calories, 172.5);
  assert.equal(serving.sodium, 28.8);
  assert.equal(serving.photo, juice.imageUrl);
  assert.equal(serving.amountUnit, 'ml');
  const twice = measuredFood(serving, 2 / quantityMultiplier(item, 'Serving'));
  assert.equal(twice.amount, 300);
  assert.equal(twice.protein, 0.6);
  assert.equal(twice.carbs, 33.3);
  assert.equal(twice.fat, 0.3);
  assert.equal(twice.calories, 138);
  assert.equal(suggestedQuantity(item, queryParts('300g apple drink')), 1.5);
  assert.equal(queryParts('Example drink 500ml').term, 'Example drink 500ml');
});
test('meals scale all ingredients once and reopen without changing quantity', () => {
  const item = parseMeal(
    {
      name: 'Two items',
      ingredients: [
        { name: 'First', unit: 'g', amount: 55, calories: 110, protein: 10, carbs: 8, fat: 4 },
        { name: 'Second', unit: 'g', amount: 105, calories: 118, protein: 6, carbs: 15, fat: 4 },
      ],
    },
    'photo',
  );
  const small = measuredFood(item, 0.5);
  assert.equal(small.amount, 80);
  assert.equal(small.calories, 114);
  assert.equal(small.ingredients[0].calories, 55);
  assert.equal(measuredFood(small, 1).calories, 228);
  assert.equal(measuredFood(small, 1).ingredients[1].carbs, 15);
});
test('malformed food data is unusable and AI cannot attach a product photo', () => {
  assert.equal(toSearchFood({ ...juice, protein: null }), null);
  assert.equal(toSearchFood({ ...juice, calories: 800 }), null);
  assert.equal(toSearchFood({ ...juice, quantity: 1 }), null);
  assert.equal(toSearchFood({ ...juice, unit: 'kg' }), null);
  assert.equal(toSearchFood(estimate).photo, undefined);
});
test('an authorized missing food is estimated once and exact aliases hit the local cache', async () => {
  const store = memory();
  let calls = 0,
    ai = 0;
  const api = {
    store,
    request: async () => {
      calls++;
      return response({ hits: [] });
    },
    estimateMeal: async () => {
      ai++;
      return toSearchFood(estimate);
    },
  };
  const q = search('Iced apple cooler', { allowAI: true });
  const first = await lookupFood(q, api);
  assert.equal(first.foods[0].source, 'AI estimate');
  const second = await lookupFood({ ...q, query: '  ICED   apple cooler ' }, api);
  assert.equal(second.cached, true);
  assert.equal(calls, 1);
  assert.equal(ai, 1);
  await lookupFood({ ...q, namespace: 'different', allowAI: false }, api);
  assert.equal(calls, 2);
  assert.equal(ai, 1);
});
test('direct product lookup respects brand and pack, reuses barcode, never estimates codes', async () => {
  const store = memory();
  let calls = 0;
  const product = {
    code: juice.barcode,
    product_name: juice.name,
    brands: juice.brand,
    quantity: '500 ml',
    serving_size: '150 ml',
    image_front_url: juice.imageUrl,
    nutriments: {
      'energy-kcal_100g': 46,
      proteins_100g: 0.2,
      carbohydrates_100g: 11.1,
      fat_100g: 0.1,
    },
  };
  const api = {
    store,
    request: async (uri) => {
      calls++;
      return response(uri.includes('/product/') ? { product } : { hits: [product] });
    },
    estimateMeal: async () => assert.fail('Unexpected AI call'),
  };
  const result = await lookupFood(search('Example apple drink 500ml', { allowAI: true }), api);
  assert.equal(result.foods[0].portion, 150);
  assert.equal(result.foods[0].photo, juice.imageUrl);
  const mismatch = await lookupFood(search('Example apple drink 100ml'), api);
  assert.equal(mismatch.foods.length, 0);
  const barcode = search(juice.barcode, { allowAI: true });
  assert.equal((await lookupFood(barcode, api)).foods[0].barcode, juice.barcode);
  assert.equal((await lookupFood(barcode, api)).cached, true);
  assert.equal((await lookupFood(search('99999999', { allowAI: true }), api)).foods.length, 0);
  assert.equal(calls, 3);
});
test('verified server requests include explicit consent, country and a token but no profile data', async () => {
  const store = memory();
  let calls = 0;
  const api = {
    store,
    token: async () => 'test-token',
    request: async (_, options) => {
      calls++;
      assert.equal(options.headers.Authorization, 'Bearer test-token');
      assert.deepEqual(JSON.parse(options.body), {
        action: 'foodSearch',
        query: 'Apple cooler',
        allowAI: true,
        country: 'IN',
      });
      return response({ foods: [estimate] });
    },
  };
  const q = search('Apple cooler', { country: 'India', allowAI: true });
  assert.equal((await lookupFood(q, api)).foods[0].estimated, true);
  assert.equal((await lookupFood(q, api)).cached, true);
  assert.equal(calls, 1);
});
test('aborted and rate-limited calls do not estimate or save a partial record', async () => {
  const store = memory(),
    abort = new AbortController();
  const api = {
    store,
    request: async () => {
      abort.abort();
      return response({ hits: [] });
    },
    estimateMeal: async () => assert.fail('Unexpected estimate'),
  };
  assert.equal(await lookupFood(search('Other', { signal: abort.signal, allowAI: true }), api), null);
  api.request = async () => ({ status: 429 });
  await assert.rejects(lookupFood(search('Other', { allowAI: true }), api), /Please wait/);
});
test('missing label values and explicit pack queries cannot be filled in by AI', async () => {
  const api = {
    store: memory(),
    request: async () =>
      response({
        hits: [
          {
            code: juice.barcode,
            product_name: 'Apple drink',
            brands: 'Example',
            nutriments: { 'energy-kcal_100g': 46 },
          },
        ],
      }),
    estimateMeal: async () => assert.fail('Unknown brand nutrition must require label review'),
  };
  for (const query of ['Example apple drink', 'Mystery chips packet']) {
    const result = await lookupFood(search(query, { allowAI: true }), api);
    assert.equal(result.reason, 'check_label');
    assert.deepEqual(result.foods, []);
  }
  assert.equal(findFoods(catalog, '08904004400731').items[0].barcode, '8904004400731');
});
test('first miss asks for consent, then reuses the product miss and caches the estimate', async () => {
  let db = 0,
    ai = 0;
  const api = {
    store: memory(),
    request: async () => {
      db++;
      return response({ hits: [] });
    },
    estimateMeal: async () => {
      ai++;
      return toSearchFood(estimate);
    },
  };
  const q = search('Unlisted iced apple drink');
  assert.equal((await lookupFood(q, api)).reason, 'needs_consent');
  assert.equal(ai, 0);
  await lookupFood({ ...q, allowAI: true }, api);
  assert.ok((await lookupFood(q, api)).cached);
  assert.deepEqual([db, ai], [1, 1]);
});

test('a barcode cached without a market cannot override a regional label', async () => {
  const { findCachedFood } = require('../src/nutrition/foodCache');
  const food = { name: 'Unscoped pack', barcode: '013000006057', calories: 20, carbs: 5, protein: 0, fat: 0 };
  const store = { getItem: async () => JSON.stringify({ version: 1, entries: [food] }) };
  assert.equal(await findCachedFood('test', food.barcode, store, 'AI'), undefined);
  food.market = 'AI';
  assert.equal((await findCachedFood('test', food.barcode, store, 'AI')).name, food.name);
});
