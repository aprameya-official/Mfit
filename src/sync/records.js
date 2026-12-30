// Wire format shared with scripts/atelier/cloud.js. Calendar days are local dates,
// encoded as UTC day numbers (no conversion of a user's meal time to UTC).
const { videos, lookup, prescribe } = require('../services/exerciseDbService');
const { dayKey } = require('../utils/training');
const { encode } = require('../nutrition/cloud');
const dayNumber = (date) => Date.parse(date + 'T00:00Z') / 86400000;
const dateOf = (n) => new Date(Number(n) * 86400000).toISOString().slice(0, 10);
const slots = ['breakfast', 'lunch', 'dinner', 'snack'];
const diets = ['any', 'vegetarian', 'vegan', 'pescetarian'];
const equipment = ['large', 'bodyweight', 'home', 'home', 'home', 'home', 'small', 'large'];
const level = ['beginner', 'intermediate', 'advanced', 'expert'];
const goals = ['stronger', 'fitness', 'fitness', 'bulk', 'lean'];
const minutes = { quick: 15, short: 20, standard: 30, long: 45 };
const nativePrefs = [
  'gender',
  'country',
  'goal',
  'location',
  'experience',
  'frequency',
  'focusAreas',
  'workoutDays',
  'workoutDuration',
  'planType',
  'regionalDiet',
  'generatedPlan',
  'generatedPlanDate',
  'dailyPlan',
  'dailyPlanDate',
  'localPlan',
  'resetAt',
  'nutritionTargets',
  'diet',
  'allergies',
  'equipment',
  'units',
  'lb',
  'favorites',
  'rest',
  'language',
  'lastOnboardingScreen',
  'favoriteExercises',
  'muscleGoals',
  'recovery',
  'countdown',
  'sound',
];
const nutrition = [
  'meals',
  'foods',
  'profile',
  'pace',
  'setup',
  'startWeight',
  'steps',
  'goals',
  'snow',
  'celebrate',
  'alerts',
  'autoMacros',
  'favorites',
  'slots',
  'consumed',
  'grid',
];
const numbers = { age: 'age', height: 'height', weight: 'current', goalWeight: 'goalweight' };
const safeId = (id) =>
  String(id).replace(/[^a-zA-Z0-9-]/g, (c) => '_' + c.charCodeAt(0).toString(16) + '_');
function clean(obj) {
  return JSON.parse(encode(obj), (key, x) => {
    if (
      [
        '__proto__',
        'prototype',
        'constructor',
        'base64Image',
        'uri',
        'progressPhotos',
        'imageUri',
        'photoUri',
        'gif',
        'health',
        'imageUrl',
      ].includes(key)
    )
      return undefined;
    if (typeof x === 'string' && /^(?:data:|file:|content:|ph:)/i.test(x)) return undefined;
    return x;
  });
}
const movementIndex = new Map(videos.map((v, i) => [v.name, i]));
function workout(day) {
  const list = day.exercises.map((ex) => {
    const id = movementIndex.get(lookup(ex.name)?.name || ex.name);
    return { id, sets: Math.max(1, parseInt(ex.sets) || 1), reps: parseInt(ex.reps) || 10 };
  });
  if (list.some((ex) => ex.id === undefined)) return null;
  return {
    name: day.title,
    list,
    duration: day.duration || 30,
    time: day.time || '07:00',
    native: clean(day),
  };
}
function routine(w) {
  if (!w || !Array.isArray(w.list) || !w.list.every((e) => videos[e.id]))
    throw Error('Invalid exercise');
  return {
    ...w.native,
    title: w.name,
    time: w.time,
    duration: w.duration,
    exercises: w.list.map((e, i) => {
      const v = videos[e.id],
        base = prescribe(v, e.sets, e.reps),
        prior = w.native?.exercises?.[i];
      if (
        prior?.name === v.name &&
        Number(prior.sets) === e.sets &&
        parseInt(prior.reps) === e.reps
      )
        return prior;
      return {
        ...base,
        reps: typeof base.reps === 'string' && base.reps.includes('sec') ? e.reps + ' sec' : e.reps,
      };
    }),
  };
}
function meal(m, i) {
  return {
    name: m.name,
    k: +m.calories || 0,
    p: +m.protein || 0,
    c: +m.carbs || 0,
    f: +m.fat || 0,
    min: 0,
    qty: 1,
    time: /^\d\d:\d\d$/.test(m.time) ? m.time : ['08:00', '13:00', '19:30', '16:30'][i],
    id: -1,
    pic: 0,
    tags: [],
  };
}
function asFood(m, i) {
  const amount = (k) => Math.round((Number(m[k]) || 0) * (m.qty ?? 1) * 10) / 10;
  return {
    name: m.name,
    calories: Math.round(amount('k')),
    protein: amount('p'),
    carbs: amount('c'),
    fat: amount('f'),
    mealSlot: slots[i],
    time: m.time,
    servingSize: (m.qty ?? 1) + ' ×',
    flowSlot: i,
    flowMeal: m,
  };
}
function projectPlan(p, previous) {
  const schedule = { ...p.schedule };
  const g = p.generatedPlan;
  const start = dayNumber(dayKey(new Date(p.generatedPlanDate || Date.now())));
  if (
    g &&
    Number.isInteger(start) &&
    (p.generatedPlanDate !== previous?.generatedPlanDate ||
      JSON.stringify(g) !== JSON.stringify(previous?.generatedPlan))
  ) {
    const changed = (key) =>
      JSON.stringify(g[key]) !== JSON.stringify(previous?.generatedPlan?.[key]);
    const days = changed('workoutPlan') ? g.workoutPlan || [] : [];
    const replaceMeals = changed('mealPlan');
    for (let i = 0; i < 7; i++) {
      const date = dateOf(start + i),
        d = { ...schedule[date] };
      if (
        days.length &&
        (!previous ||
          JSON.stringify(days[i]) !== JSON.stringify(previous.generatedPlan?.workoutPlan?.[i]) ||
          !d.work)
      ) {
        const w = days[i]
          ? workout({
              ...days[i],
              duration: days[i].duration || p.flowDuration || minutes[p.workoutDuration],
            })
          : { name: 'Rest day', list: [], time: '07:00', duration: 0 };
        if (w && !Object.values(d.log || {}).some(Boolean)) d.work = w;
      }
      const menu = g.mealPlan?.days?.[i]?.meals || g.mealPlan?.meals;
      if (replaceMeals && menu?.length)
        d.meals = menu
          .map((m, j) => [
            Math.max(
              0,
              slots.indexOf(String(m.meal || m.mealSlot || slots[j] || 'snack').toLowerCase()),
            ),
            m,
          ])
          .reduce((a, [slot, m]) => {
            a[slot] = meal(m, slot);
            return a;
          }, {});
      schedule[date] = d;
    }
  }
  return schedule;
}
function toRows({ prefs: p, options: o, logs, waterLogs, weightLogs, workouts }) {
  const rows = new Map(),
    put = (key, v) => {
      if (v !== undefined) rows.set(key, JSON.stringify(clean(v)));
    };
  for (const k of nativePrefs) put('pref_native_' + k, p[k]);
  for (const k of nutrition) put('pref_option_' + k, o[k]);
  for (const [name, key] of Object.entries(numbers)) put('pref_user_' + key, p[name]);
  const target = p.nutritionTargets || p.generatedPlan?.dailyTargets;
  if (target?.calories) put('pref_calories', target.calories);
  if (target && ['protein', 'carbs', 'fat'].every((k) => target[k] != null))
    put('pref_macros', [target.protein, target.carbs, target.fat]);
  put('pref_user_waterGoal', o.waterGoal);
  put('pref_activity', o.addBurn);
  put('pref_carry', o.rollover);
  if (p.goal)
    put('cfg_focus', p.flowFocus ?? { stronger: 0, fitness: 2, bulk: 3, lean: 4 }[p.goal] ?? 2);
  if (p.location) put('cfg_gear', p.flowGear ?? Math.max(0, equipment.indexOf(p.location)));
  if (p.experience) put('cfg_level', Math.max(0, level.indexOf(p.experience)));
  put('cfg_duration', p.flowDuration ?? minutes[p.workoutDuration]);
  put('cfg_days', p.flowDays || [0, 2, 4, 6, 1, 3, 5].slice(0, p.workoutDays || 3).sort());
  put('cfg_diet', diets.includes(p.diet) ? diets.indexOf(p.diet) : 4);
  put(
    'cfg_avoid',
    (p.allergies || []).filter((v) => v !== 'none'),
  );
  for (const [date, d] of Object.entries(p.schedule || {})) {
    const n = dayNumber(date);
    if (d.work) put('work_' + n, d.work);
    for (const [i, m] of Object.entries(d.meals || {})) put('meal_' + n + '_' + i, m);
    if (
      d.log &&
      (!d.work ||
        !Object.values(d.log).some(Boolean) ||
        workouts.some((w) => w.fromFlow && w.date === date))
    )
      put('log_' + n, d.log);
  }
  for (const r of p.routines || []) {
    const w = workout(r),
      id = r.flowId || safeId(r.id);
    if (w) put('routine_' + id, { ...w, syncId: id, created: Number(r.created || r.id) || 0 });
    else put('pref_custom_' + id, r);
  }
  for (const [date, list] of Object.entries(logs))
    for (const item of list) {
      const { flowMeal, flowSlot, flowId, ...f } = item;
      const syncId = flowId || safeId(f.id);
      put('entry_' + dayNumber(date) + '_' + syncId, {
        syncId,
        loggedAt: f.created,
        title: f.name,
        energy: f.calories,
        mealType: f.mealSlot,
        amount: { label: f.servingSize || '1 serving' },
        mac: [f.protein || 0, f.carbs || 0, f.fat || 0],
        native: f,
        planned: flowMeal,
        planSlot: flowSlot,
      });
    }
  for (const [date, v] of Object.entries(waterLogs)) put('pref_water_' + dayNumber(date), v);
  for (const [date, v] of Object.entries(weightLogs)) put('pref_weight_' + dayNumber(date), v);
  for (const w of workouts) if (!w.fromFlow) put('pref_session_' + safeId(w.id), w);
  return rows;
}
function fromRows(rows, local) {
  const prefs = { ...local.prefs, schedule: {}, routines: [] },
    options = { ...local.options },
    logs = {},
    workouts = [],
    waterLogs = {},
    weightLogs = {};
  const data = Object.fromEntries([...rows].map(([k, v]) => [k, JSON.parse(v)]));
  for (const k of nativePrefs) if ('pref_native_' + k in data) prefs[k] = data['pref_native_' + k];
  for (const k of nutrition) if ('pref_option_' + k in data) options[k] = data['pref_option_' + k];
  for (const [k, v] of Object.entries(numbers))
    if (data['pref_user_' + v] != null) prefs[k] = data['pref_user_' + v];
  const {
    cfg_focus: focus,
    cfg_gear: gear,
    cfg_days: days,
    cfg_duration: dur,
    cfg_diet: diet,
    cfg_level: l,
  } = data;
  if (goals[focus]) {
    prefs.goal = goals[focus];
    prefs.flowFocus = focus;
  }
  if (equipment[gear]) {
    prefs.location = equipment[gear];
    prefs.flowGear = gear;
  }
  if (level[l]) prefs.experience = level[l];
  if (diets[diet]) prefs.diet = diets[diet];
  if (data.cfg_avoid) {
    const extra = (prefs.allergies || []).filter(
      (t) => !['none', 'eggs', 'peanuts', 'dairy', 'shellfish'].includes(t),
    );
    const all = [...new Set([...data.cfg_avoid, ...extra])];
    prefs.allergies = all.length ? all : ['none'];
  }
  if (days?.length) {
    prefs.flowDays = days;
    prefs.workoutDays = days.length;
  }
  if (dur) {
    prefs.flowDuration = dur;
    prefs.workoutDuration =
      dur <= 15 ? 'quick' : dur <= 20 ? 'short' : dur <= 30 ? 'standard' : 'long';
  }
  if (data.pref_calories || data.pref_macros) {
    const t = { ...(prefs.nutritionTargets || prefs.generatedPlan?.dailyTargets) };
    if (data.pref_calories) t.calories = data.pref_calories;
    if (data.pref_macros) [t.protein, t.carbs, t.fat] = data.pref_macros;
    prefs.nutritionTargets = t;
  }
  if (data.pref_user_waterGoal != null) options.waterGoal = data.pref_user_waterGoal;
  if (data.pref_activity != null) options.addBurn = data.pref_activity;
  if (data.pref_carry != null) options.rollover = data.pref_carry;
  for (const [key, v] of Object.entries(data)) {
    if (key.startsWith('pref_water_')) waterLogs[dateOf(key.slice(11))] = v;
    if (key.startsWith('pref_weight_')) weightLogs[dateOf(key.slice(12))] = v;
    if (key.startsWith('pref_session_')) workouts.push(v);
    if (key.startsWith('pref_custom_')) prefs.routines.push(v);
    if (key.startsWith('routine_'))
      prefs.routines.push({
        ...routine(v),
        id: v.native?.id || v.syncId,
        flowId: v.syncId,
        created: v.created,
      });
    const match = /^(work|meal|log|entry)_(-?\d+)(?:_(.+))?$/.exec(key);
    if (!match) continue;
    const [, type, n, i] = match,
      date = dateOf(n);
    if (type === 'entry') {
      const f = {
        ...v.native,
        id: v.native?.id || key,
        flowId: i,
        date,
        created: v.loggedAt || 0,
        mealSlot: String(v.mealType || 'snack').toLowerCase(),
        name: v.title,
        calories: v.energy,
        protein: v.mac?.[0] || 0,
        carbs: v.mac?.[1] || 0,
        fat: v.mac?.[2] || 0,
        servingSize: v.amount?.label || '1 serving',
        flowMeal: v.planned,
        flowSlot: v.planSlot,
      };
      const photo = local.logs[date]?.find((m) => m.id === f.id)?.photo;
      if (photo) f.photo = photo;
      (logs[date] ??= []).push(f);
    } else {
      const d = (prefs.schedule[date] ??= {});
      if (type === 'meal') {
        if (!/^[0-3]$/.test(i) || typeof v?.time !== 'string' || typeof v?.name !== 'string')
          throw Error('Invalid meal');
        (d.meals ??= {})[i] = v;
      } else {
        if (type === 'work') routine(v);
        d[type] = v;
      }
    }
  }
  for (const list of Object.values(logs)) list.sort((a, b) => a.created - b.created);
  for (const [date, d] of Object.entries(prefs.schedule)) {
    if (!d.work || !d.log) continue;
    const exercisesList = routine(d.work)
      .exercises.map((e, i) => ({
        ...e,
        sets: Array.from({ length: Math.min(30, d.log[i] || 0) }, (_, j) => ({
          kind: 'Normal',
          setNumber: j + 1,
          reps: /sec/.test(e.reps) ? 0 : parseInt(e.reps) || 0,
          seconds: /sec/.test(e.reps) ? parseInt(e.reps) : 0,
          weight: 0,
        })),
      }))
      .filter((e) => e.sets.length);
    if (!exercisesList.length) continue;
    workouts.push({
      id: date + 'T12:00:00.001Z',
      fromFlow: true,
      workoutName: d.work.name,
      date,
      exercisesList,
      exercises: exercisesList.length,
      weightLifted: 0,
      durationMin: 0,
      totalSets: exercisesList.reduce((n, e) => n + e.sets.length, 0),
    });
  }
  workouts.sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)));
  return { prefs, options, logs, waterLogs, weightLogs, workouts };
}
module.exports = {
  dayNumber,
  dateOf,
  toRows,
  fromRows,
  workout,
  routine,
  projectPlan,
  asFood,
  meal,
  slots,
};
