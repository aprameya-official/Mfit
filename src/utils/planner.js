const { lookup } = require('../services/exerciseDbService');
function normalizePlan(result, prefs) {
  if (!Array.isArray(result?.workoutPlan) || !result.workoutPlan.length || result.workoutPlan.length > 7)
    throw new Error('Invalid weekly plan');
  const location =
    { large: 'large_gym', small: 'small_gym', home: 'home_gym' }[prefs.location] || prefs.location;
  const experience = prefs.experience === 'expert' ? 'advanced' : prefs.experience;
  const workoutPlan = result.workoutPlan
    .map((day, i) => {
      if (!Array.isArray(day?.exercises) || day.exercises.length > 30)
        throw new Error('Invalid exercise list');
      const exercises = day.exercises.map((ex) => {
        const selection = ex?.locationAlternatives?.[location];
        const item = lookup(selection) || lookup(ex?.name);
        if (!item) throw new Error('Unknown exercise');
        if (
          location === 'bodyweight' &&
          !['bodyweight', 'none (bodyweight exercise)', 'body only'].includes(item.equipment)
        )
          throw new Error('Equipment required');
        const sets = Number(ex.setsScaling?.[experience] ?? ex.sets ?? 3);
        const reps = String(ex.reps ?? '10')
          .trim()
          .slice(0, 60);
        const rest = parseInt(ex.rest, 10);
        return {
          name: item.name,
          muscleGroup: item.target,
          targetMuscles: [item.target],
          sets: Number.isInteger(sets) && sets >= 1 && sets <= 15 ? sets : 3,
          reps,
          rest: Number.isFinite(rest) && rest >= 0 && rest <= 600 ? rest : 60,
          notes: typeof ex.notes === 'string' ? ex.notes.slice(0, 300) : '',
        };
      });
      return {
        title:
          typeof day.title === 'string' && day.title.trim()
            ? day.title.trim().slice(0, 90)
            : 'Day ' + (i + 1),
        exercises,
      };
    })
    .filter((day) => day.exercises.length);
  if (!workoutPlan.length) throw new Error('Empty training week');
  const meals = result.mealPlan;
  if (meals) {
    const days = meals.days ?? [meals];
    if (
      !Array.isArray(days) ||
      days.some((d) => !Array.isArray(d?.meals) || d.meals.some((m) => typeof m?.name !== 'string'))
    )
      throw new Error('Invalid meals');
  }
  const targets = {};
  for (const [key, v] of Object.entries(result.dailyTargets || {})) {
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) targets[key] = v;
  }
  return {
    workoutPlan,
    summary: {
      planName: typeof result.summary?.planName === 'string' ? result.summary.planName : 'Weekly plan',
      workoutsPerWeek: workoutPlan.length,
    },
    dailyTargets: targets,
    mealPlan: meals || null,
  };
}
module.exports = { normalizePlan };
