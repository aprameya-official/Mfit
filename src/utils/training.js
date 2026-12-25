const { lookup, prescribe } = require('../services/exerciseDbService');
function dayKey(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
function offset(day, n) {
  let d = new Date(day + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return dayKey(d);
}
const home = [
  'Curtsy Lunge',
  'Push-Up',
  'Glute Bridge',
  'Superman',
  'Dead Bug',
  'Lateral Lunge with Reach',
  'Quadruped Glute Kickback',
  'Sit-Up',
  'Side Plank with Hip Dip',
  'Lying Leg Raise',
];
const gym = [
  'Dumbbell Goblet Squat',
  'Dumbbell Bench Press',
  'Single-Arm Dumbbell Row',
  'Seated Dumbbell Shoulder Press',
  'Dead Bug',
  'Dumbbell Walking Lunge',
  'Standing Hammer Curl',
  'Bent-Over Dumbbell Row',
  'Dumbbell Fly',
  'Lying Leg Raise',
];
const layouts = [
  [0, 1, 2, 3, 4],
  [5, 7, 6, 8, 9],
  [2, 1, 5, 3, 9],
  [0, 7, 8, 6, 4],
  [5, 2, 1, 7, 9],
  [0, 3, 6, 8, 4],
  [2, 5, 7, 1, 9],
];
function plan(p) {
  const count = Math.min(7, Math.max(1, Number(p.workoutDays) || 3));
  const names = p.location === 'bodyweight' ? home : [...gym];
  if (p.location === 'large') {
    names[7] = 'Lat Pulldown';
    names[5] = 'Leg Press';
  }
  if (p.location === 'home') {
    names[1] = 'Push-Up';
    names[8] = 'Glute Bridge';
    names[2] = 'Bent-Over Dumbbell Row';
    names[3] = 'Dumbbell Lateral Raise';
    names[7] = 'Dumbbell Shrug';
  }
  const targets = {
    arms: ['biceps', 'triceps', 'forearms'],
    sixpack: ['abdominals', 'obliques'],
    legs: ['quadriceps', 'hamstrings', 'legs', 'calves'],
  };
  const focus = (p.focusAreas || []).flatMap((x) => targets[x] || [x]);
  function prioritize(row) {
    const ids = [...row, names.findIndex((_, i) => !row.includes(i))];
    if (focus.length && p.focusAreas.length < 7) {
      const matches = (i) => {
        const e = lookup(names[i]);
        return Number(focus.includes(e.target) || focus.includes(e.bodyPart));
      };
      ids.sort((a, b) => matches(b) - matches(a));
    }
    return ids;
  }
  const strength = p.goal === 'stronger';
  const sets = ['expert', 'advanced'].includes(p.experience)
    ? 4
    : p.experience === 'intermediate'
      ? 3
      : 2;
  return layouts.slice(0, count).map((row, i) => ({
    title: [
      'Full body A',
      'Full body B',
      'Core & strength',
      'Upper & lower',
      'Full body C',
      'Strength circuit',
      'Full body D',
    ][i],
    exercises: prioritize(row)
      .slice(0, { quick: 3, short: 4, standard: 5, long: 6 }[p.workoutDuration] || 5)
      .map((id) =>
        prescribe(
          lookup(names[id]),
          sets,
          strength ? 6 : p.goal === 'lean' ? 12 : p.goal === 'bulk' ? 8 : 10,
          strength ? 90 : 60,
        ),
      ),
  }));
}
const work = (s) => s.kind !== 'Warm-up';
function history(logs, name) {
  return logs
    .flatMap((l) =>
      (l.exercisesList || [])
        .filter((e) => e.name === name && Array.isArray(e.sets))
        .map((e) => ({ date: l.date, sets: e.sets.filter(work) })),
    )
    .filter((e) => e.sets.length);
}
function record(logs, name) {
  return history(logs, name).reduce(
    (max, e) => Math.max(max, ...e.sets.map((s) => Number(s.weight) || 0)),
    0,
  );
}
function asRows(ex, logs) {
  const previous = history(logs, ex.name)[0]?.sets || [];
  const timed = /\b(sec(ond)?s?|s|min(ute)?s?)\b/i.test(ex.reps);
  const match = String(ex.reps).match(/(?:x\s*)?(\d+)\s*(?:-|$|sec|min|rep)/i);
  const reps = (Number(match?.[1]) || 10) * (/min/i.test(ex.reps) ? 60 : 1);
  return Array.from({ length: Math.min(30, Math.max(1, parseInt(ex.sets, 10) || 3)) }, (_, i) => ({
    kind: 'Normal',
    weight: timed ? '' : String(ex.targets?.[i]?.weight ?? (ex.startKg || previous[i]?.weight || '')),
    reps: String(ex.targets?.[i]?.reps ?? reps),
    timed,
    completed: false,
  }));
}
function valid(row) {
  return (
    /^\d{1,4}$/.test(row.reps) &&
    Number(row.reps) > 0 &&
    (!row.weight || /^\d{1,4}(\.\d{1,3})?$/.test(row.weight))
  );
}
function summary(session) {
  const list = session.exercises
    .map((ex) => ({
      ...ex,
      sets: ex.rows
        .filter((r) => r.completed && valid(r))
        .map((r, i) => ({
          kind: r.kind,
          setNumber: i + 1,
          reps: r.timed ? 0 : Number(r.reps),
          seconds: r.timed ? Number(r.reps) : 0,
          weight: session.lb
            ? Math.round(Number(r.weight) * 0.45359237 * 1000) / 1000
            : Number(r.weight),
        })),
    }))
    .filter((ex) => ex.sets.length);
  const sets = list.flatMap((e) => e.sets).filter(work);
  return {
    id: session.id,
    workoutName: session.title,
    durationSeconds: Math.max(1, Math.round(session.elapsed / 1000)),
    durationMin: Math.max(1, Math.round(session.elapsed / 60000)),
    exercises: list.length,
    exercisesList: list.map(({ rows, ...e }) => e),
    muscleGroups: [...new Set(list.flatMap((e) => e.targetMuscles || [e.muscleGroup]).filter(Boolean))],
    totalSets: sets.length,
    reps: sets.reduce((n, s) => n + s.reps, 0),
    weightLifted: Math.round(sets.reduce((n, s) => n + s.weight * s.reps, 0) * 100) / 100,
  };
}
module.exports = { dayKey, offset, plan, history, record, asRows, valid, summary };
