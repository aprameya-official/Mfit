// Match an official regional menu tile to that country's item details, never by dish name alone.
const { key } = require('../src/nutrition/dedupe');
const { nutrition } = require('../backend/product');
function menuLabel(tile, details) {
  const region = new URL(tile.nutritionUrl).searchParams;
  if (
    region.get('country') !== ({ GB: 'UK', SA: 'SAR' }[tile.country] || tile.country) ||
    region.get('item') !== tile.id ||
    String(details.item_id) !== tile.id ||
    new URL(tile.url).pathname.split('/')[1] !== tile.country.toLowerCase()
  )
    return;
  const simple = (s) => key(String(s).replace(/&(?:reg|amp|trade|#39);/g, ''));
  if (
    ![details.item_name, details.item_marketing_name, details.imported_item_name].some(
      (v) => typeof v === 'string' && simple(v) === simple(tile.name),
    )
  )
    return;
  const raw = details.nutrient_facts?.nutrient;
  if (!Array.isArray(raw)) return;
  function value(id, unit) {
    const fields = raw.filter((x) => x.nutrient_name_id === id);
    if (fields.length !== 1) return NaN;
    const field = fields[0],
      amount = String(field.value).trim();
    if (!/^\d+(?:[.,]\d+)?$/.test(amount) || !String(field.uom).toLowerCase().split('/').includes(unit))
      return NaN;
    return Number(amount.replace(',', '.'));
  }
  const serving = {
    calories: value('energy_kcal', 'kcal'),
    protein: value('protein', 'g'),
    fat: value('fat', 'g'),
    carbs: value('carbohydrate', 'g'),
  };
  if (
    !Object.values(serving).every(Number.isFinite) ||
    serving.calories <= 0 ||
    serving.calories > 3000 ||
    Object.values(serving)
      .slice(1)
      .some((v) => v > 500)
  )
    return;
  const kcal = 4 * (serving.protein + serving.carbs) + 9 * serving.fat;
  if (!kcal || Math.abs(kcal - serving.calories) > Math.max(15, serving.calories * 0.18)) return;
  const unit = value('primary_serving_size', 'ml') ? 'ml' : 'g';
  const portion = value('primary_serving_size', unit);
  if (!portion) return { ...serving, unit: 'serving', portion: 1, source: 'Menu' };
  if (portion > 3000) return;
  const scaled = nutrition(
    Object.fromEntries(Object.entries(serving).map(([k, v]) => [k, (v * 100) / portion])),
    unit,
  );
  if (!scaled) return;
  return {
    ...scaled,
    unit,
    portion,
    servings: [{ label: 'Serving', amount: portion }],
    source: 'Menu',
  };
}
module.exports = menuLabel;
