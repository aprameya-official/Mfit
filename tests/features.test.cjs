const test = require('node:test');
const assert = require('node:assert/strict');
for (const ext of ['.mp4', '.jpg']) require.extensions[ext] = (m, f) => (m.exports = f);
const { nextPlan, snapshot, workoutTimes, tcx } = require('../src/utils/companion');
const { mergeWorkouts } = require('../src/utils/mergeLogs');
const { checkIn, prompt } = require('../src/utils/coach');
const { importPlan, exportPlan } = require('../src/utils/transfer');
const { generateFastWorkout, lookup } = require('../src/services/exerciseDbService');
const { asRows } = require('../src/utils/training');
const { create, callback } = require('../backend/strava');
const log = {
  id: '2026-01-02T05:30:00.000Z',
  date: '2026-01-02',
  workoutName: 'Private',
  durationMin: 2,
  durationSeconds: 106,
  caloriesBurned: 25,
  exercisesList: [],
  weightLifted: 180,
  totalSets: 2,
};
test('device sharing is disabled by default and publishes only relevant data', () => {
  assert.deepEqual(snapshot({}, [log]), { widget: '', watch: '' });
  const prefs = { watch: true, widget: true, workoutDays: 2, weight: 82 };
  const active = {
    id: 'work',
    index: 0,
    restEnd: 400,
    running: true,
    exercises: [{ name: 'Press', rows: [{ completed: true }, { completed: false }], note: 'secret' }],
  };
  const value = snapshot(prefs, [log], active);
  assert.equal(JSON.parse(value.watch).detail, '1 of 2 sets · Training');
  assert.equal(JSON.parse(value.widget).title, 'Press');
  assert.ok(!value.watch.includes('secret'));
  assert.equal(JSON.parse(snapshot(prefs, [{ ...log, id: 'work' }], active).watch).restEnd, 0);
});
test('TCX includes actual seconds, avoids leaking titles or notes and rejects invalid dates', () => {
  const data = tcx(log);
  assert.ok(!data.includes('Private'));
  assert.match(data, /05:31:46.000Z/);
  assert.match(data, /<Calories>25<\/Calories>/);
  assert.throws(() => workoutTimes({ ...log, id: 'other' }));
  assert.throws(() => workoutTimes({ ...log, durationSeconds: 0 }));
});
test('merging guest workouts keeps existing changes and rejects malformed data', () => {
  const incoming = [{ ...log, weightLifted: 12 }, null, { id: 'bad' }, log];
  assert.deepEqual(mergeWorkouts([log], incoming), [log]);
  assert.equal(mergeWorkouts([], incoming).length, 1);
});
test('weekly review and custom rotation respect dates, restarts, private notes and JSON code blocks', () => {
  const prev = { ...log, date: '2025-12-25', durationMin: 5 };
  const prefs = { workoutDays: 4 };
  const { days } = nextPlan(prefs, []);
  const data = checkIn(prefs, [log, prev], '2026-01-02');
  assert.equal(data.current.minutes, 2);
  assert.equal(data.previous.minutes, 5);
  assert.equal(nextPlan(prefs, [{ ...log, workoutName: days[0].title }]).next, 1);
  days[0].exercises[0].note = 'private';
  assert.ok(!prompt(days).includes('private'));
  const fence = String.fromCharCode(96).repeat(3);
  assert.equal(importPlan(fence + 'json\n' + exportPlan(days) + '\n' + fence, 2).length, 4);
  assert.equal(asRows({ ...days[0].exercises[0], startKg: '12.5' }, [])[0].weight, '12.5');
});
test('custom equipment only allows selected equipment', async () => {
  assert.equal(await generateFastWorkout(15, 'full', 'Custom equipment', 'Intermediate', []), null);
  const workout = await generateFastWorkout(25, 'full', 'Custom equipment', 'Intermediate', [
    'dumbbell',
  ]);
  assert.ok(workout.exercises.length);
  for (const ex of workout.exercises) assert.equal(lookup(ex.name).equipment, 'dumbbell');
});
test('Strava rejects invalid redirects, scopes, times and posts a minimal activity via mock', async () => {
  const state = '12345678-1234-1234-1234-123456789000';
  assert.equal(callback({ state: 'x' }), null);
  assert.ok(!callback({ state, code: 'secret' }).includes('secret'));
  assert.match(callback({ state, scope: 'read,activity:write', code: 'secret' }), /code=secret/);
  assert.equal(await create({}, 'id', 'secret'), 400);
  let steps = 0;
  const code = 'approval';
  const result = await create(
    { ...workoutTimes(log), offset: -330, code },
    'id',
    'secret',
    async (url, options) => {
      steps++;
      if (steps === 1) {
        assert.equal(options.body.get('code'), code);
        return { ok: true, json: async () => ({ access_token: 'token' }) };
      }
      assert.equal(options.headers.Authorization, 'Bearer token');
      assert.equal(options.body.get('elapsed_time'), '106');
      assert.equal(options.body.get('start_date_local'), '2026-01-02T11:00:00Z');
      assert.ok(!options.body.toString().includes('secret'));
      return { ok: true };
    },
  );
  assert.equal(result, 201);
  assert.equal(steps, 2);
});
test('reminder upgrades legacy IDs and rolls back a failed weekly replacement', async () => {
  const { replaceSchedule } = require('../src/utils/reminders');
  let raw = 'legacy',
    canceled = [],
    set = [];
  const storage = {
    getItem: async () => raw,
    setItem: async (k, v) => (raw = v),
    removeItem: async () => (raw = null),
  };
  const api = {
    SchedulableTriggerInputTypes: { WEEKLY: 'weekly' },
    cancelScheduledNotificationAsync: async (id) => canceled.push(id),
    scheduleNotificationAsync: async ({ trigger }) => {
      if (trigger.weekday === 5) throw Error('mock failure');
      set.push(trigger);
      return 'day' + trigger.weekday;
    },
  };
  await replaceSchedule(storage, 'a', api, [2, 4], 6, 30, 'Train');
  assert.deepEqual(canceled, ['legacy']);
  assert.deepEqual(JSON.parse(raw), ['day2', 'day4']);
  await assert.rejects(replaceSchedule(storage, 'a', api, [3, 5], 7, 0, 'Train'));
  assert.deepEqual(canceled, ['legacy', 'day3']);
  assert.deepEqual(JSON.parse(raw), ['day2', 'day4']);
  await replaceSchedule(storage, 'a', api, [], 0, 0, '');
  assert.equal(raw, null);
  assert.deepEqual(canceled.slice(-2), ['day2', 'day4']);
});

test('calendar reminder uses the next local training date and the selected weekdays', () => {
  const { reminderCalendar } = require('../src/utils/reminders');
  const now = new Date(2026, 11, 26, 9, 15);
  const cal = reminderCalendar([2, 4, 2], 8, 5, now);
  assert.match(cal, /DTSTART:20261228T080500\r\n/);
  assert.match(cal, /RRULE:FREQ=WEEKLY;BYDAY=MO,WE\r\n/);
  assert.match(cal, /BEGIN:VALARM/);
  assert.match(reminderCalendar([7], 8, 5, now), /DTSTART:20270102T080500/);
  assert.throws(() => reminderCalendar([], 2, 20));
  assert.throws(() => reminderCalendar([1], 24, 65));
});

test('planner validates exercise names, applies location and level, and discards external media', () => {
  const { normalizePlan } = require('../src/utils/planner');
  const plan = {
    workoutPlan: [
      {
        title: 'Lift',
        exercises: [
          {
            name: 'Dumbbell Bench Press',
            locationAlternatives: { home_gym: 'Dumbbell Goblet Squat' },
            setsScaling: { intermediate: 4 },
            rest: '90 seconds',
            gifUrl: 'https://example.invalid',
          },
        ],
      },
    ],
  };
  const ex = normalizePlan(plan, { location: 'home', experience: 'intermediate' }).workoutPlan[0]
    .exercises[0];
  assert.equal(ex.name, 'Dumbbell Goblet Squat');
  assert.equal(ex.sets, 4);
  assert.equal(ex.rest, 90);
  assert.equal(ex.gifUrl, undefined);
  assert.throws(() => normalizePlan(plan, { location: 'bodyweight' }));
  assert.throws(() => normalizePlan({ workoutPlan: [{ exercises: [] }] }, {}));
  assert.throws(() => normalizePlan({ workoutPlan: [{ exercises: [{ name: 'unknown' }] }] }, {}));
});

test('custom prescriptions preserve individual set targets through logging', () => {
  const { valid, summary } = require('../src/utils/training');
  const ex = {
    name: 'Dumbbell Goblet Squat',
    sets: 2,
    reps: 10,
    targets: [
      { weight: '24.5', reps: '9' },
      { weight: '25', reps: '8' },
    ],
  };
  const rows = asRows(ex, []);
  assert.equal(rows[1].weight, '25');
  assert.equal(rows[1].reps, '8');
  assert.ok(rows.every(valid));
  assert.equal(valid({ ...rows[1], reps: '0' }), false);
  const result = summary({
    elapsed: 300000,
    exercises: [{ ...ex, rows: rows.map((r) => ({ ...r, completed: true })) }],
  });
  assert.equal(result.weightLifted, 420.5);
  assert.equal(result.totalSets, 2);
  assert.equal(result.reps, 17);
  const shared = exportPlan([{ title: 'Routine', exercises: [ex] }]);
  assert.equal(shared.includes('24.5'), false);
});
test('timed cardio uses seconds and does not inherit a previous load', () => {
  const { prescribe, catalog } = require('../src/services/exerciseDbService');
  const ex = prescribe(
    catalog.find((e) => e.category === 'cardio' || e.target === 'cardio'),
    2,
  );
  const rows = asRows({ ...ex, targets: [{ reps: '90' }, { reps: '60' }] }, [
    { exercisesList: [{ name: ex.name, sets: [{ weight: 20 }] }] },
  ]);
  assert.deepEqual(
    rows.map((r) => [r.timed, r.reps, r.weight]),
    [
      [true, '90', ''],
      [true, '60', ''],
    ],
  );
});
