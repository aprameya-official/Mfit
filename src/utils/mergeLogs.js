function mergeWorkouts(current, incoming) {
  if (!Array.isArray(incoming)) throw Error('Invalid workout history');
  const byId = new Map(current.map((e) => [e.id, e]));
  for (const e of incoming) {
    if (
      !e ||
      typeof e.id !== 'string' ||
      byId.has(e.id) ||
      typeof e.workoutName !== 'string' ||
      !/^\d{4}-\d\d-\d\d$/.test(e.date) ||
      !Array.isArray(e.exercisesList) ||
      !e.exercisesList.every(
        (x) =>
          x &&
          typeof x.name === 'string' &&
          Array.isArray(x.sets) &&
          x.sets.every((s) => s && typeof s === 'object'),
      )
    )
      continue;
    byId.set(e.id, e);
  }
  return [...byId.values()].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}
module.exports = { mergeWorkouts };
