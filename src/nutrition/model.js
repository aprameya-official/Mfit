const { dayKey, offset } = require('../utils/training');
const macros = ['calories', 'protein', 'carbs', 'fat'];
const micros = [
  'fiber',
  'sugar',
  'sodium',
  'saturatedFat',
  'monounsaturatedFat',
  'polyunsaturatedFat',
  'cholesterol',
  'calcium',
  'iron',
  'potassium',
  'magnesium',
  'zinc',
  'vitaminA',
  'vitaminC',
  'vitaminD',
];
const nutrients = [...macros, ...micros];
const unit = (k) =>
  k === 'calories'
    ? 'kcal'
    : ['vitaminA', 'vitaminD'].includes(k)
      ? 'µg'
      : [
            'sodium',
            'cholesterol',
            'calcium',
            'iron',
            'potassium',
            'magnesium',
            'zinc',
            'vitaminC',
          ].includes(k)
        ? 'mg'
        : 'g';
const title = (k) => k.charAt(0).toUpperCase() + k.slice(1).replace(/[A-Z]/g, (m) => ' ' + m);
const round = (x) => Math.round(x * 100) / 100;
const num = (x) => (Number.isFinite(Number(x)) ? Math.max(0, Number(x)) : 0);
function amounts(items, factor = 1) {
  return Object.fromEntries(
    nutrients.map((k) => [k, round(items.reduce((s, item) => s + num(item[k]), 0) * factor)]),
  );
}
function portion(food, n = 1) {
  const multiplier = n / (num(food.quantity) || 1);
  return {
    ...food,
    ...amounts([food], multiplier),
    quantity: n,
    ...(food.ingredients?.length
      ? { ingredients: food.ingredients.map((i) => portion(i, (i.quantity || 1) * multiplier)) }
      : {}),
  };
}
function clean(item) {
  const { id, date, photo, time, feedback, created, ...rest } = item;
  return rest;
}
function goals(p) {
  const age = num(p.age),
    kg = num(p.weight),
    cm = num(p.height),
    goal = num(p.goalWeight) || kg;
  if (
    age < 18 ||
    age > 80 ||
    kg < 30 ||
    kg > 300 ||
    cm < 100 ||
    cm > 250 ||
    !['male', 'female'].includes(p.gender) ||
    p.manualOnly ||
    Math.min(kg, goal) / (cm / 100) ** 2 < 18.5
  )
    return null;
  const rest = 10 * kg + 6.25 * cm - 5 * age + (p.gender === 'male' ? 5 : -161);
  // MFIT uses a lower baseline when workouts will be credited individually.
  const factor = p.addBurn ? 1.2 : p.workoutDays >= 6 ? 1.65 : p.workoutDays >= 3 ? 1.5 : 1.3;
  const calories = Math.round(rest * factor + Math.sign(goal - kg) * (p.pace === 0.5 ? 450 : 225));
  if (calories < Math.max(rest, 1500) || calories > 5000) return null;
  return {
    calories,
    protein: Math.round((calories * 0.25) / 4),
    carbs: Math.round((calories * 0.5) / 4),
    fat: Math.round((calories * 0.25) / 9),
  };
}
function budget(date, targets, options, logs, workouts) {
  const burn = (d) => {
    const training = workouts.filter((w) => w.date === d).reduce((s, w) => s + num(w.caloriesBurned), 0);
    const a = options.activity?.[d] || {};
    // Health active energy can already include the logged workouts.
    return Math.round(Math.max(training + num(a.extra), num(a.energy)));
  };
  const base = num(targets.calories),
    yesterday = offset(date, -1),
    used = amounts(logs[yesterday] || []).calories;
  const carry = options.rollover && used > 0 ? Math.min(200, Math.max(0, base - used)) : 0;
  const burned = burn(date),
    extra = options.addBurn ? burned : 0;
  const calories = base ? Math.round(base + extra + carry) : 0;
  const total = amounts(logs[date] || []);
  const scoreKeys = macros.filter((k) => num(targets[k]) > 0);
  const score =
    calories && total.calories >= Math.min(500, calories * 0.25)
      ? Math.round(
          (100 *
            scoreKeys.reduce(
              (sum, k) =>
                sum +
                Math.max(0, 1 - Math.abs(1 - total[k] / (k === 'calories' ? calories : targets[k]))),
              0,
            )) /
            scoreKeys.length,
        )
      : null;
  return {
    total,
    targets: { ...targets, calories },
    base,
    carry,
    extra,
    burned,
    score,
    left: Math.round(calories - total.calories),
  };
}
function milestones(logs, water, weights, options, workouts, today = dayKey()) {
  const days = Object.keys(logs)
    .filter((d) => logs[d]?.length && d <= today)
    .sort();
  let run = 0,
    best = 0,
    prev;
  for (const d of days) {
    run = prev === offset(d, -1) ? run + 1 : 1;
    best = Math.max(run, best);
    prev = d;
  }
  const streak = prev >= offset(today, -1) ? run : 0;
  const badges = [];
  function add(values, count, label, icon) {
    for (const n of values)
      badges.push({
        name:
          n === 1
            ? {
                'foods logged': 'First food',
                'hydration days': 'Hydrated',
                'weigh-ins': 'First weigh-in',
                workouts: 'First workout',
                'meals created': 'Meal creator',
                'foods saved': 'First bookmark',
                'target days': 'On target',
              }[label] || label
            : n + ' ' + label,
        icon,
        won: count >= n,
        count,
        n,
      });
  }
  add([3, 10, 50, 100, 365, 1000], best, 'day streak', 'flame');
  add(
    [1, 5, 50, 500],
    days.reduce((a, d) => a + logs[d].length, 0),
    'foods logged',
    'restaurant',
  );
  add([1, 7, 30, 100], Object.values(water).filter((x) => x > 0).length, 'hydration days', 'water');
  add([1, 10, 50], Object.keys(weights).length, 'weigh-ins', 'scale');
  add([1, 10, 100], workouts.length, 'workouts', 'barbell');
  add([1, 5, 10], options.meals?.length || 0, 'meals created', 'book');
  add([1, 10, 50], options.saved?.length || 0, 'foods saved', 'bookmark');
  add(
    [1, 7, 30, 100],
    days.filter(
      (d) =>
        budget(d, options.targets || {}, options, logs, workouts).base &&
        Math.abs(budget(d, options.targets, options, logs, workouts).left) <= 100,
    ).length,
    'target days',
    'checkmark-circle',
  );
  return { streak, best, badges, earned: badges.filter((x) => x.won) };
}
function ingredientList(query, library) {
  const text = query
    .toLowerCase()
    .replace(/\b(and|with|plus)\b|[,+]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = text.split(' ');
  let count = 1;
  const list = [];
  for (let i = 0; i < words.length;) {
    if (/^\d+(\.\d+)?$/.test(words[i])) {
      if (
        i + 1 === words.length ||
        !Number(words[i]) ||
        Number(words[i]) > 1000 ||
        /^\d/.test(words[i + 1])
      )
        return [];
      count = Number(words[i++]);
      continue;
    }
    let matched = false;
    for (let k = Math.min(words.length - i, 6); k > 0; k--) {
      const term = words.slice(i, i + k).join(' ');
      const found = library.find((e) =>
        [e.name, ...(e.aliases || [])].some(
          (n) => n.toLowerCase() === term || n.toLowerCase() + 's' === term,
        ),
      );
      if (found) {
        list.push(portion(clean(found), count));
        i += k;
        count = 1;
        matched = true;
        break;
      }
    }
    if (!matched) return [];
  }
  return list;
}
function fromCode(product, strict = false) {
  if (strict) {
    const { productFood } = require('../../backend/product');
    const { toSearchFood } = require('./searchModel');
    const code = String(product?.code || '');
    const result = code && productFood(product, { code });
    const item = result && toSearchFood(result);
    if (!item) throw Error('No complete product label');
    return item;
  }
  const n = product?.nutriments;
  if (!product?.product_name || !n || !Number.isFinite(n['energy-kcal_100g']))
    throw Error('No complete listing');
  const map = {
    protein: 'proteins',
    carbs: 'carbohydrates',
    fiber: 'fiber',
    sugar: 'sugars',
    saturatedFat: 'saturated-fat',
  };
  const facts = {};
  for (const k of nutrients) {
    const field = map[k] || k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
    const value = n[field + '_100g'];
    if (value != null) facts[k] = round(num(value) * ({ mg: 1000, µg: 1000000 }[unit(k)] || 1));
  }
  return {
    ...facts,
    name: product.product_name,
    brand: product.brands || '',
    calories: num(n['energy-kcal_100g']),
    servingSize: '100 g',
    grams: 100,
    source: 'Open Food Facts',
  };
}
module.exports = {
  budget,
  goals,
  macros,
  micros,
  nutrients,
  unit,
  title,
  round,
  num,
  amounts,
  portion,
  clean,
  milestones,
  ingredientList,
  fromCode,
};

function mergeDiary(local, remote) {
  const logs = { ...local.logs };
  const valid = (d) => /^\d{4}-\d\d-\d\d$/.test(d) && offset(d, 0) === d;
  for (const [date, entries] of Object.entries(remote.logs || {})) {
    if (!valid(date) || !Array.isArray(entries)) continue;
    const existing = new Map((logs[date] || []).map((f) => [f.id, f]));
    for (const f of entries) {
      if (
        !f ||
        typeof f.id !== 'string' ||
        existing.has(f.id) ||
        typeof f.name !== 'string' ||
        !Number.isFinite(f.calories)
      )
        continue;
      const { photo, ...item } = f;
      existing.set(f.id, { ...item, date });
    }
    logs[date] = [...existing.values()];
  }
  const merge = (k) => ({
    ...Object.fromEntries(
      Object.entries(remote[k] || {}).filter(([d, v]) => valid(d) && Number.isFinite(v) && v >= 0),
    ),
    ...local[k],
  });
  return { logs, waterLogs: merge('waterLogs'), weightLogs: merge('weightLogs') };
}
module.exports.mergeDiary = mergeDiary;
