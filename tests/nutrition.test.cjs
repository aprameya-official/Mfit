const test = require('node:test'),
  assert = require('node:assert/strict');
for (const ext of ['.mp4', '.jpg']) require.extensions[ext] = (m, f) => (m.exports = f);
const {
  goals,
  budget,
  portion,
  ingredientList,
  amounts,
  milestones,
  mergeDiary,
  fromCode,
} = require('../src/nutrition/model');
const today = '2026-12-26',
  prev = '2026-12-25';
const data = { age: 26, height: 170, weight: 70, gender: 'female', goalWeight: 70, workoutDays: 3 };
test('goal setup respects manual settings, age, weight and activity preferences', () => {
  const a = goals(data);
  assert.ok(a.calories > goals({ ...data, addBurn: true }).calories);
  assert.ok(Math.abs(a.calories - a.protein * 4 - a.carbs * 4 - a.fat * 9) < 10);
  for (const patch of [
    { manualOnly: true },
    { age: 14 },
    { gender: 'other' },
    { goalWeight: 30 },
    { age: null },
  ])
    assert.equal(goals({ ...data, ...patch }), null);
});
test('credit workouts once, cap rollover, and handle missing logs', () => {
  const options = { rollover: true, addBurn: true, activity: { [today]: { extra: 20, energy: 300 } } };
  const records = { [prev]: [{ calories: 1600 }], [today]: [{ calories: 545 }] };
  const w = [
    { date: today, caloriesBurned: 220 },
    { date: prev, caloriesBurned: 30 },
  ];
  const d = budget(today, { calories: 2000 }, options, records, w);
  assert.equal(d.burned, 300);
  assert.equal(d.left, 1955);
  assert.equal(d.carry, 200);
  assert.equal(budget(today, { calories: 2000 }, options, {}, w).carry, 0);
  assert.equal(budget(today, { calories: 2000 }, {}, records, w).left, 1455);
  assert.equal(budget(today, {}, options, records, w).score, null);
});
test('scaled ingredients round-trip and retain micros', () => {
  const lib = [
    { name: 'Rice', calories: 195, iron: 0.5 },
    { name: 'Dal', calories: 180, protein: 12 },
  ];
  const ingredients = ingredientList('2 rice and dal', lib);
  const meal = { ingredients, ...amounts(ingredients) };
  assert.equal(meal.calories, 570);
  assert.equal(meal.iron, 1);
  const half = portion(meal, 0.5);
  assert.equal(half.protein, 6);
  assert.equal(half.ingredients[0].quantity, 1);
  assert.equal(portion(half, 1).calories, 570);
  assert.deepEqual(ingredientList('rice with unknown sauce', lib), []);
});
test('food streak counts unique logged dates and water independently', () => {
  const logs = { [today]: [], [prev]: [{}, {}], '2026-12-24': [{}] };
  const stats = milestones(logs, { [today]: 0.25 }, {}, {}, [], today);
  assert.equal(stats.streak, 2);
  assert.equal(stats.badges.length, 30);
  assert.equal(stats.earned.length, 2);
});
test('manual sync merges IDs and retains local entries', () => {
  const local = {
    logs: { [today]: [{ id: 'a', name: 'A', calories: 110 }] },
    waterLogs: { [today]: 0.5 },
  };
  const remote = {
    logs: {
      [today]: [
        { id: 'a', name: 'x', calories: 11 },
        { id: 'b', name: 'B', calories: 90, photo: 'private' },
      ],
    },
    waterLogs: { [today]: 1 },
  };
  const merged = mergeDiary(local, remote);
  assert.equal(merged.waterLogs[today], 0.5);
  assert.equal(merged.logs[today][1].photo, undefined);
  assert.equal(amounts(merged.logs[today]).calories, 200);
  assert.deepEqual(mergeDiary(merged, remote), merged);
});
test('barcode conversion reads per 100g and converts minerals to mg', () => {
  const f = fromCode({
    product_name: 'Product',
    nutriments: { 'energy-kcal_100g': 149, sodium_100g: 0.245, proteins_100g: 13 },
  });
  assert.equal(f.sodium, 245);
  assert.equal(f.protein, 13);
  assert.throws(() => fromCode({}));
});
test('legacy diary photos migrate to account-specific rows, survive reload and clear on last removal', async () => {
  const { diaryStorage } = require('../src/nutrition/storage');
  const keys = ['food', 'water', 'weights', '@mfit/guest/nutrition-v1'];
  const photo = 'data:image/jpeg;base64,abc';
  const map = new Map([['food', JSON.stringify({ [today]: [{ photo }] })]]);
  const store = {
    getAllKeys: async () => [...map.keys()],
    multiGet: async (keys) => keys.map((k) => [k, map.get(k)]),
    multiSet: async (rows) => rows.forEach(([k, v]) => map.set(k, v)),
    multiRemove: async (keys) => keys.forEach((k) => map.delete(k)),
  };
  const diary = diaryStorage(store, keys[3]);
  const data = await diary.load(keys);
  data[3].progressPhotos = { [today]: photo };
  const entries = () => keys.map((k, i) => [k, data[i]]);
  await diary.save(entries());
  assert.equal(map.size, 5);
  assert.ok(!map.get('food').includes('base64'));
  const reopened = diaryStorage(store, keys[3]);
  assert.deepEqual(await reopened.load(keys), data);
  data[0] = {};
  await reopened.save(entries());
  assert.equal(map.size, 5);
  data[3] = {};
  await reopened.save(entries());
  assert.equal(map.size, 4);
});
const { syncRecords, encode } = require('../src/nutrition/cloud');
test('two devices propagate edits and removals while local photos stay private', () => {
  const a = {
    logs: { [today]: [{ id: 'f', name: 'Rice', photo: 'local', calories: 90 }] },
    workouts: [],
    weightLogs: { [today]: 73 },
    waterLogs: { [today]: 1 },
  };
  const last = JSON.parse(encode(a));
  assert.equal(last.logs[today][0].photo, undefined);
  const other = JSON.parse(encode(a));
  other.weightLogs = {};
  other.waterLogs[today] = 2;
  other.logs[today][0].calories = 112;
  const synced = syncRecords(a, other, last);
  assert.deepEqual(synced.weightLogs, {});
  assert.equal(synced.logs[today][0].photo, 'local');
  assert.equal(synced.logs[today][0].calories, 112);
  assert.equal(synced.waterLogs[today], 2);
  const removed = syncRecords({ ...a, logs: {}, waterLogs: { [today]: 0.5 } }, other, last);
  assert.deepEqual(removed.logs, {});
  assert.equal(removed.waterLogs[today], 0.5);
});
