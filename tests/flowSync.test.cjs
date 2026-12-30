const test = require('node:test');
const assert = require('node:assert/strict');
for (const ext of ['.mp4', '.jpg']) require.extensions[ext] = (m, f) => (m.exports = f);
const {
  toRows,
  fromRows,
  workout,
  routine,
  projectPlan,
  asFood,
  dateOf,
  dayNumber,
} = require('../src/sync/records');
const { videos } = require('../src/services/exerciseDbService');
const empty = () => ({
  prefs: {},
  options: {},
  logs: {},
  waterLogs: {},
  weightLogs: {},
  workouts: [],
});
const date = '2026-12-31',
  n = dayNumber(date);
test('All 1214 exercise identities match the planner', () => {
  const catalog = require('../docs/atelier/Movements.json');
  assert.deepEqual(
    videos.map((v) => v.name),
    catalog.map((v) => v.name),
  );
  const w = {
    title: 'Custom',
    exercises: [{ name: 'Plank', sets: 3, reps: '35 sec', targets: [{ reps: 35 }] }],
  };
  assert.deepEqual(routine(workout(w)).exercises, w.exercises);
});
test('Diary round trip preserves IDs, quantities, nutrients and native-only privacy', () => {
  const data = empty();
  data.logs[date] = [
    {
      id: '123',
      mealSlot: 'dinner',
      name: 'Dinner',
      calories: 230,
      protein: 7,
      carbs: 30,
      fat: 9,
      iron: 3,
      created: 1,
      photo: 'file:///local',
    },
  ];
  data.waterLogs[date] = 1.25;
  data.weightLogs[date] = 67;
  data.options = {
    progressPhotos: { [date]: 'private' },
    activity: { [date]: { energy: 987 } },
    addBurn: true,
  };
  data.prefs = {
    diet: 'vegan',
    allergies: ['peanuts'],
    goal: 'bulk',
    location: 'bodyweight',
    nutritionTargets: { calories: 2100, protein: 120, carbs: 230, fat: 60 },
    watch: true,
  };
  const rows = toRows(data);
  assert.doesNotMatch(JSON.stringify([...rows]), /private|987|file:|watch/);
  const native = fromRows(rows, empty());
  assert.equal(native.logs[date][0].iron, 3);
  assert.equal(native.logs[date][0].id, '123');
  assert.equal(native.waterLogs[date], 1.25);
  assert.equal(native.weightLogs[date], 67);
  assert.equal(rows.get('cfg_gear'), '1');
  assert.equal(rows.get('cfg_focus'), '3');
  assert.equal(rows.get('cfg_diet'), '2');
  assert.equal(native.prefs.nutritionTargets.calories, 2100);
  assert.equal(dateOf(n), date);
  rows.delete('entry_' + n + '_123');
  assert.deepEqual(fromRows(rows, native).logs, {});
});
test('Swapping a plan leaves the logged slot intact', () => {
  const local = empty();
  const meal = { name: 'Oats', k: 200, qty: 1.5, p: 8, c: 22, f: 5, time: '08:15' };
  const rows = new Map([['meal_' + n + '_0', JSON.stringify(meal)]]);
  const a = fromRows(rows, local);
  a.logs[date] = [{ ...asFood(meal, 0), flowId: 'slot0', id: 'breakfast' }];
  const after = toRows(a);
  after.set('meal_' + n + '_0', JSON.stringify({ ...meal, name: 'Toast' }));
  const b = fromRows(after, local);
  assert.equal(b.logs[date][0].name, 'Oats');
  assert.equal(b.logs[date][0].calories, 300);
  assert.equal(b.prefs.schedule[date].meals[0].name, 'Toast');
  assert.equal(JSON.parse(after.get('entry_' + n + '_slot0')).planSlot, 0);
});
test('Projected cross-year training and meal plans keep unrelated dated records', () => {
  const p = {
    generatedPlanDate: '2026-12-31T12:00:00',
    generatedPlan: {
      workoutPlan: [{ title: 'A', exercises: [{ name: 'Plank', sets: 2, reps: 30 }] }],
      mealPlan: { days: [{ meals: [{ meal: 'Lunch', name: 'Rice', calories: 400 }] }] },
    },
    schedule: { '2027-02-01': { log: { 0: 2 } } },
  };
  const days = projectPlan(p);
  assert.equal(days[date].work.list[0].id, 744);
  assert.equal(days[date].meals[1].name, 'Rice');
  assert.equal(days['2027-01-01'].work.list.length, 0);
  assert.equal(days['2027-02-01'].log[0], 2);
});
test('Changing training keeps swapped meals and completed workout history', () => {
  const p = {
    generatedPlanDate: date + 'T12:00:00',
    generatedPlan: {
      workoutPlan: [{ title: 'New', exercises: [] }],
      mealPlan: { meals: [{ meal: 'Lunch', name: 'Old' }] },
    },
    schedule: {
      [date]: { work: { name: 'Recorded' }, log: { 0: 3 }, meals: { 1: { name: 'Swapped' } } },
    },
  };
  const next = projectPlan(p, { ...p, generatedPlan: { mealPlan: p.generatedPlan.mealPlan } });
  assert.deepEqual(next[date], p.schedule[date]);
});
test('Flow sets are displayed once and their removal clears the shared count', () => {
  const rows = new Map([
    ['work_' + n, JSON.stringify({ name: 'A', list: [{ id: 744, sets: 3, reps: 35 }] })],
    ['log_' + n, '{"0":2}'],
  ]);
  const a = fromRows(rows, empty());
  assert.equal(a.workouts[0].totalSets, 2);
  assert.equal(toRows(a).get('log_' + n), '{"0":2}');
  assert(![...toRows(a).keys()].some((k) => k.startsWith('pref_session_')));
  a.workouts = [];
  assert(!toRows(a).has('log_' + n));
});
