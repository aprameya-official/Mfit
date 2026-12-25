const { lookup, prescribe } = require('../services/exerciseDbService');
function exportPlan(days) {
  return JSON.stringify({
    mfit: 1,
    days: days.map((d) => ({
      title: d.title,
      exercises: d.exercises.map((e) => [
        e.name,
        parseInt(e.sets) || 3,
        String(e.reps || 10),
        parseInt(e.rest ?? 60),
      ]),
    })),
  });
}
function importPlan(str, stamp) {
  const { mfit, days } = JSON.parse(
    str
      .trim()
      .replace(/^Train with me on MFIT\.[^\n]+\s*/, '')
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, ''),
  );
  if (mfit !== 1 || !Array.isArray(days) || days.length < 1 || days.length > 7)
    throw Error('Invalid plan');
  return days.map((d, i) => {
    if (
      typeof d.title !== 'string' ||
      !d.title.trim() ||
      !Array.isArray(d.exercises) ||
      !d.exercises.length ||
      d.exercises.length > 30
    )
      throw Error('Invalid routine');
    return {
      id: String(stamp) + '-' + i,
      title: d.title.trim().slice(0, 45),
      exercises: d.exercises.map((entry) => {
        const [name, sets, reps, rest] = entry;
        if (
          !Array.isArray(entry) ||
          typeof name !== 'string' ||
          !Number.isInteger(sets) ||
          sets < 1 ||
          sets > 30 ||
          !Number.isInteger(rest) ||
          rest < 0 ||
          rest > 600 ||
          typeof reps !== 'string' ||
          !/^\d{1,4}(-\d{1,4})?( (sec|reps|min))?$/i.test(reps) ||
          !parseInt(reps)
        )
          throw Error('Invalid exercise');
        const item = prescribe(lookup(name), sets, reps, rest);
        return { ...item, reps };
      }),
    };
  });
}
module.exports = { importPlan, exportPlan };
