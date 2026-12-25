const { nextPlan } = require('./companion');
const { offset, history } = require('./training');
const { exportPlan } = require('./transfer');
function week(logs, end) {
  const start = offset(end, -6);
  const items = logs.filter((l) => l.date >= start && l.date <= end);
  const total = (k) => Math.round(items.reduce((s, l) => s + (Number(l[k]) || 0), 0));
  return {
    sessions: items.length,
    minutes: total('durationMin'),
    sets: total('totalSets'),
    kg: total('weightLifted'),
  };
}
function checkIn(prefs, logs, today) {
  const { days, next } = nextPlan(prefs, logs);
  const goal = days.length;
  const current = week(logs, today),
    previous = week(logs, offset(today, -7));
  const day = days[next];
  const reminders = day.exercises.map((e) => {
    const last = history(logs, e.name)[0];
    return {
      name: e.name,
      previous: last?.sets
        .map((s) => (s.seconds ? s.seconds + 's' : s.reps + ' × ' + s.weight + ' kg'))
        .join(' · '),
    };
  });
  return { current, previous, goal, day, reminders };
}
function prompt(days) {
  return [
    'Reorder my training plan using only these exercise names. Keep all sets, reps, and rest periods unchanged. Return only valid JSON matching this exact MFIT format, without markdown.',
    exportPlan(days),
  ].join('\n');
}
module.exports = { week, checkIn, prompt };
