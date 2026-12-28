// Only synthetic demonstrations with an explicit exercise identity are eligible.
const athlete = require('../data/athlete');
const reference = require('../data/exercises.json');
const demos = [...require('../data/demos'), ...require('../data/wger')];
const aliases = {
  quads: 'quadriceps',
  abs: 'abdominals',
  upperBack: 'back',
  lowerBack: 'back',
  middleBack: 'back',
  trapezius: 'traps',
  rearDelts: 'shoulders',
  rotatorCuff: 'shoulders',
  forearm: 'forearms',
  hipFlexors: 'hip flexors',
};
const groups = {
  'middle back': 'back',
  'lower back': 'back',
  lats: 'back',
  traps: 'back',
  abdominals: 'core',
  quadriceps: 'legs',
  hamstrings: 'legs',
  calves: 'legs',
  glutes: 'legs',
};
const normalize = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
const text = new Map(reference.map((e) => [normalize(e.name), e]));
const fallbackNames = {
  'Shoulder Press, on Machine': 'Machine Shoulder (Military) Press',
  'Dumbbell Lunges Standing': 'Dumbbell Lunges',
  'Barbell Lunges Walking': 'Barbell Walking Lunge',
  'One Arm Triceps Extensions on Cable': 'Cable One Arm Tricep Extension',
  'Squats on Multipress': 'Smith Machine Squat',
  'Leg Curls (standing)': 'Standing Leg Curl',
};
const movementCues = {
  Iron_Cross: [
    'Stand with a light dumbbell in each hand and arms out to the sides.',
    'Bring your arms forward as you lower into a squat.',
    'Stand and open your arms to the sides again.',
  ],
  Side_Jackknife: [
    'Lie on one side with legs stacked and the lower arm supporting you.',
    'Bring your upper shoulder and legs toward each other in a side crunch.',
    'Lower slowly, then repeat on the other side.',
  ],
};
const byName = new Map();
const variants = require('../data/variants.json');
for (const e of [...demos, ...reference, ...variants]) {
  const key = normalize(e.name);
  if (byName.has(key)) {
    continue;
  }
  const muscle = e.primaryMuscles[0] || 'other',
    target = aliases[muscle] || muscle;
  const entry = {
    ...e,
    ...athlete[e.id],
    ...(athlete[e.id] && {
      credit: 'MFIT · Écorché, Z-Anatomy and BodyParts3D',
      source: 'https://github.com/Charleeh/ecorche',
    }),
    target,
    bodyPart: groups[target] || target,
    equipment: e.equipment || 'other',
    instructions: e.instructions.length
      ? e.instructions
      : movementCues[e.id] ||
        text.get(normalize(fallbackNames[e.name] || e.name))?.instructions ||
        (e.name === 'Shrugs on Multipress'
          ? [
              'Watch the shoulder movement in the demonstration.',
              'Follow the setup instructions on your specific machine.',
            ]
          : []),
  };
  byName.set(key, entry);
}
const catalog = [...byName.values()];
const videos = catalog.filter((e) => e.video != null);
function lookup(name) {
  return byName.get(normalize(name));
}
function search(query, items = catalog) {
  const words = query.trim().toLowerCase().split(/\s+/);
  return items.filter((e) =>
    words.every((w) =>
      [e.name, e.target, e.bodyPart, e.equipment, e.level, e.category, e.video != null ? 'video' : '']
        .join(' ')
        .toLowerCase()
        .includes(w),
    ),
  );
}
function prescribe(item, sets = 3, reps = 10, rest = 60) {
  if (!item) throw Error('Missing exercise');
  const timed =
    item.category === 'cardio' ||
    item.target === 'cardio' ||
    /^plank$|^side bridge$|^rowing machine$|^treadmill/i.test(item.name);
  return {
    name: item.name,
    muscleGroup: item.target,
    targetMuscles: [item.target],
    sets,
    reps: timed ? '30 sec' : reps,
    rest,
  };
}
async function generateFastWorkout(minutes, focus, location, difficulty, gear = []) {
  if (!focus || !Number.isFinite(minutes) || minutes < 5 || minutes > 120) return null;
  const requested = focus.split(',').map((m) => aliases[m] || m);
  const equipment = {
    'Custom equipment': Array.isArray(gear) ? gear : [],
    'No equipment': ['bodyweight'],
    'Home Gym': ['bodyweight', 'dumbbell'],
    'Small Gym': ['barbell', 'dumbbell', 'bodyweight', 'bench'],
  }[location];
  const levels = ['beginner', 'intermediate', 'advanced'].slice(
    0,
    { Beginner: 1, Intermediate: 2, Advanced: 3 }[difficulty] || 2,
  );
  const options = videos.filter(
    (e) =>
      !['recovery', 'mobility'].includes(e.category) &&
      levels.includes(e.level) &&
      (!equipment || e.equipment.split(', ').every((k) => equipment.includes(k))) &&
      (focus === 'full' || requested.includes(e.target) || requested.includes(e.bodyPart)),
  );
  if (!options.length) return null;
  const selected = [];
  const count = Math.max(1, Math.round(minutes / 6));
  while (selected.length < count && options.length) {
    const unused = options.filter((e) => !selected.some((s) => s.target === e.target));
    const candidates = unused.length ? unused : options;
    const choreographed = candidates.filter((e) => e.track === 'choreographed');
    const pool = choreographed.length ? choreographed : candidates;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    selected.push(pick);
    options.splice(options.indexOf(pick), 1);
  }
  return {
    title: minutes + ' min · ' + (focus === 'full' ? 'Full body' : requested.join(' + ')),
    exercises: selected.map((e) => prescribe(e, difficulty === 'Beginner' ? 2 : 3)),
  };
}
module.exports = {
  catalog,
  videos,
  lookup,
  search,
  prescribe,
  generateFastWorkout,
  initializeExerciseDB: async () => catalog,
  getExerciseByName: async (name) => {
    const item = lookup(name);
    if (!item) return null;
    const { video, poster, alternate, ...data } = item;
    return data;
  },
  getAllExerciseNames: async () => videos.map((e) => e.name + ' (' + e.equipment + ')').join('\n'),
};
