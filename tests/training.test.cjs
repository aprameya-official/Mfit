const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
for (const ext of ['.mp4', '.jpg']) require.extensions[ext] = (mod, file) => (mod.exports = file);
const {
  videos,
  catalog,
  lookup,
  search,
  generateFastWorkout,
} = require('../src/services/exerciseDbService');
const {
  plan,
  asRows,
  dayKey,
  offset,
  summary,
  history,
  record,
  valid,
} = require('../src/utils/training');
const { PREBUILT_WORKOUTS } = require('../src/data/prebuiltWorkouts.js');
test('every day, location and difficulty has demos', () => {
  for (const location of ['large', 'small', 'bodyweight', 'home'])
    for (const experience of ['beginner', 'intermediate', 'advanced', 'expert'])
      for (const workoutDuration of ['quick', 'short', 'standard', 'long']) {
        const days = plan({ location, experience, workoutDays: 7, workoutDuration });
        assert.equal(days.length, 7);
        for (const d of days)
          for (const e of d.exercises) {
            const item = lookup(e.name);
            assert.ok(item.video, e.name);
            if (location === 'bodyweight') assert.equal(item.equipment, 'bodyweight');
            if (location === 'home') assert.match(item.equipment, /^(bodyweight|dumbbell)$/);
          }
      }
});
test('complete video paths in programs', () => {
  const missing = Object.values(PREBUILT_WORKOUTS)
    .flat()
    .flatMap((p) => p.workoutPlan.flatMap((d) => d.exercises))
    .filter((e) => !lookup(e.name)?.video);
  assert.deepEqual(
    missing.map((e) => e.name),
    [],
  );
});
test('catalog: unique IDs, working poster + video pairs and keyword filters', () => {
  console.log(catalog.length, 'entries', videos.length, 'videos');
  assert.equal(new Set(catalog.map((e) => e.id)).size, catalog.length);
  assert.ok(search('dumbbell chest').length > 1);
  assert.ok(videos.length >= 143);
  for (const e of videos) {
    assert.ok(e.instructions.length, e.name);
    assert.ok(fs.statSync(e.poster).size > 500);
    assert.ok(fs.statSync(e.video).size > 10000);
    if (e.id.startsWith('wg')) assert.ok(e.credit && e.source);
  }
});
test('fast workouts respect requested equipment, focus and difficulty', async () => {
  const w = await generateFastWorkout(30, 'chest', 'Small Gym', 'Beginner');
  assert.ok(w.exercises.length);
  for (const e of w.exercises) {
    const item = lookup(e.name);
    assert.equal(item.target, 'chest');
    assert.equal(item.level, 'beginner');
    assert.ok(item.video);
  }
  assert.equal(await generateFastWorkout(0, 'full', 'Small Gym', 'Beginner'), null);
});
test('warm-ups, skipped sets, time and working volume', () => {
  const rows = ['Warm-up', 'Normal', 'Drop', 'Superset', 'Normal'].map((kind, i) => ({
    kind,
    reps: '10',
    weight: i === 0 ? '110' : '20',
    completed: i !== 4,
  }));
  const session = {
    id: 'a',
    title: 'Gym',
    elapsed: 121000,
    exercises: [
      { name: 'Press', rows },
      { name: 'Skip', rows: [] },
      {
        name: 'Hold',
        rows: [{ kind: 'Normal', timed: true, completed: true, reps: '30', weight: '' }],
      },
    ],
  };
  const result = summary(session);
  assert.equal(result.reps, 30);
  assert.equal(result.totalSets, 4);
  assert.equal(result.weightLifted, 600);
  assert.equal(result.exercises, 2);
  assert.equal(result.durationMin, 2);
  assert.equal(record([result], 'Press'), 20);
  assert.equal(history([result], 'Press')[0].sets.length, 3);
  assert.equal(summary({ ...session, lb: true }).weightLifted, 272.16);
});
test('dates and timed quantities', () => {
  assert.equal(dayKey(new Date(2026, 11, 25, 0, 5)), '2026-12-25');
  assert.equal(offset('2026-01-01', -1), '2025-12-31');
  assert.equal(asRows({ reps: '30-45 sec' }, [])[0].timed, true);
  assert.equal(asRows({ reps: '12-15' }, [])[0].reps, '12');
  assert.equal(valid({ weight: '-3', reps: '5' }), false);
  assert.equal(valid({ weight: '0', reps: '0' }), false);
});
test('transfer only routine data and reject invalid plans', () => {
  const { importPlan, exportPlan } = require('../src/utils/transfer');
  const days = plan({ location: 'large', workoutDays: 5 });
  days[0].exercises[0].note = 'private';
  const code = exportPlan(days);
  assert.ok(!code.includes('private'));
  assert.equal(importPlan(code, 42).length, 5);
  assert.throws(() => importPlan('{"mfit":1,"days":[]}', 42));
  assert.throws(() => importPlan(code.replace('Dumbbell Goblet Squat', 'unknown'), 42));
});

test('all live previews are distinct, synthetic and explicitly bound to a single exercise', () => {
  const { createHash } = require('node:crypto');
  const seen = new Set();
  for (const item of videos) {
    assert.match(item.video, /atelier[/\\]Motion[/\\]/);
    assert.ok(['choreographed', 'estimated'].includes(item.track));
    assert.ok(!item.alternate);
    const hash = createHash('sha256').update(fs.readFileSync(item.video)).digest('hex');
    assert.ok(!seen.has(hash), item.name);
    seen.add(hash);
  }
  assert.equal(videos.length, Object.keys(require('../src/data/athlete')).length);
  assert.equal(lookup('Leg Press').track, 'choreographed');
  assert.equal(videos.length, catalog.length);
  assert.match(lookup('Sledgehammer Swings').video, /0902-Sledgehammer-Swings/);
  for (const item of catalog) {
    assert.ok(item.instructions.length, item.name);
    assert.ok(fs.existsSync(item.poster), item.name);
  }
});

test('the complete design library is available by exercise name and ID', () => {
  const movements = require('../docs/atelier/Movements.json');
  const path = require('node:path');
  assert.equal(catalog.length, movements.length);
  for (const move of movements) {
    const item = lookup(move.name);
    assert.equal(item?.id, move.id, move.name);
    assert.equal(path.basename(item.video), path.basename(move.file), move.name);
  }
  assert.equal(lookup('Seated Hip Adduction').target, 'adductors');
});
