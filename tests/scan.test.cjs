const test = require('node:test');
const assert = require('node:assert/strict');
for (const ext of ['.mp4', '.jpg']) require.extensions[ext] = (m, f) => (m.exports = f);
const { parseMeal } = require('../src/nutrition/mealEstimate');
const { fromCode } = require('../src/nutrition/model');
const { byBarcode, catalog } = require('../src/nutrition/catalog');
const { measuredFood, servingChoices, suggestedQuantity } = require('../src/nutrition/searchModel');
const { cacheFood, findCachedFood } = require('../src/nutrition/foodCache');
const drink = {
  name: 'Fruit juice',
  unit: 'ml',
  amount: 250,
  calories: 110,
  protein: 0,
  fat: 0,
  carbs: 27.5,
};
const label = { basis: 'label', ingredients: [drink], servingAmount: 125, packAmount: 500 };
test('read one column of a label, preserving millilitres, serving and full pack', () => {
  const product = parseMeal(label, 'label');
  assert.equal(product.per100.calories, 44);
  assert.equal(measuredFood(product, suggestedQuantity(product)).calories, 55);
  assert.deepEqual(
    servingChoices(product).map((s) => s.amount),
    [125, 500, 250, 100],
  );
  const full = measuredFood(product, 5);
  assert.equal(full.amountUnit, 'ml');
  assert.equal(full.carbs, 55);
  assert.equal(full.calories, 220);
});
test('reject unreadable, conflicting, implausible or mixed-unit nutrition', () => {
  for (const broken of [
    { basis: 'estimate' },
    { ingredients: [] },
    { ingredients: [drink, drink] },
    ...[{ amount: 0 }, { unit: 'cup' }, { carbs: undefined }, { fat: -1 }, { protein: 300 }].map(
      (change) => ({ ingredients: [{ ...drink, ...change }] }),
    ),
  ]) {
    assert.throws(() => parseMeal({ ...label, ...broken }, 'label'));
  }
  assert.throws(() => parseMeal({ ingredients: [drink, { ...drink, unit: 'g' }] }, 'photo'));
});
test('mixed dishes scale once, including after re-opening a fractional portion', () => {
  const meal = parseMeal(
    {
      name: 'Rice and tofu',
      ingredients: [
        { name: 'Rice', unit: 'g', amount: 150, calories: 195, carbs: 42, protein: 4, fat: 0.5 },
        { name: 'Tofu', unit: 'g', amount: 100, calories: 100, carbs: 3, protein: 10, fat: 5 },
      ],
    },
    'photo',
  );
  const half = measuredFood(meal, 0.5);
  assert.equal(half.amount, 125);
  assert.equal(half.calories, 147.5);
  assert.equal(half.ingredients[1].protein, 5);
  assert.equal(measuredFood(half, 1).calories, 295);
});
test('barcode nutrition requires complete macros and a matching image path', () => {
  const product = {
    code: '1234567890128',
    product_name: 'Fruit juice',
    quantity: '500 ml',
    image_front_url:
      'https://images.openfoodfacts.org/images/products/123/456/789/0128/front_en.1.200.jpg',
    nutriments: { 'energy-kcal_100g': 44, proteins_100g: 0, carbohydrates_100g: 11, fat_100g: 0 },
  };
  const result = fromCode(product, true);
  assert.equal(result.photo, product.image_front_url);
  assert.equal(result.unit, 'ml');
  assert.equal(
    fromCode({ ...product, image_front_url: product.image_front_url.replace('0128', '0129') }, true)
      .photo,
    undefined,
  );
  delete product.nutriments.fat_100g;
  assert.throws(() => fromCode(product, true));
});
test('device cache isolates accounts, keeps separate scans and excludes photo data', async () => {
  const data = new Map();
  const store = { getItem: async (k) => data.get(k), setItem: async (k, v) => data.set(k, v) };
  const food = parseMeal(label, 'label');
  await Promise.all(
    ['scan:label:a', 'scan:label:b'].map((scanKey) =>
      cacheFood(
        'a',
        {
          ...food,
          scanKey,
          photo: 'data:image/jpeg;base64,private',
          ingredients: [{ photo: 'file:private' }],
        },
        '',
        store,
      ),
    ),
  );
  for (const key of ['scan:label:a', 'scan:label:b'])
    assert.equal((await findCachedFood('a', key, store)).scanKey, key);
  assert.equal(await findCachedFood('b', 'scan:label:a', store), undefined);
  assert.ok(!data.get('a').includes('private'));
});
test('all referenced photos resolve, masks and credits exist, portions fit packs', () => {
  const assets = require('../src/nutrition/catalogAssets');
  const masks = require('../src/nutrition/catalogMasks.json');
  const credits = require('../src/nutrition/catalogCredits.json');
  for (const food of catalog) {
    if (food.pack) assert.ok(food.portion <= food.pack, food.name);
    if (!food.imageKey) continue;
    assert.ok(assets[food.imageKey]().endsWith(food.imageKey + '.jpg'));
    if (food.barcode) assert.ok(masks[food.imageKey]);
    else assert.ok(credits[food.imageKey.split('/')[1]]);
  }
  const sev = byBarcode('08904004400731');
  assert.equal(sev.portion, 20);
  assert.equal(measuredFood(sev, suggestedQuantity(sev)).calories, 113.8);
  assert.equal(catalog.find((x) => x.reference === 'ASC001').servings[0].label, 'tea cup');
});
