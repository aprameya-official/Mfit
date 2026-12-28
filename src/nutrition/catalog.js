const rows = [...require('./catalogData.json'), ...require('./indiaMenu.json')];
const { nutrients, round } = require('./model');
const { nutrition } = require('../../backend/product');
const servingLabels = require('./indianPortions.json');
const codes = new Map();
const codeKey = (value) => String(value).trim().padStart(14, '0');
const catalog = rows.map((row, catalogId) => {
  if (row.unitOnly) return { ...row, catalogId, quantity: 1 };
  const unit = row.unit || 'g';
  const basis = row.grams || 100;
  const portion = row.portion || Math.min(row.pack || basis, basis);
  const per100 = {};
  for (const key of nutrients) {
    if (row[key] != null) per100[key] = round((row[key] * 100) / basis);
  }
  const servings = [];
  if (row.portion || row.servingSize) {
    servings.push({
      label:
        row.servingSize ||
        (row.source === 'Indian Nutrient Databank' && servingLabels[row.reference]) ||
        'Serving',
      amount: portion,
    });
  }
  if (row.pack) servings.push({ label: 'Full pack', amount: row.pack });
  const item = {
    ...row,
    ...(row.barcode||row.source?.startsWith("McDonald")?{market:"IN"}:{}),
    ...per100,
    per100,
    catalogId,
    quantity: 1,
    unit,
    grams: 100,
    servingSize: '100 ' + unit,
    portion,
    servings,
    needsReview: !nutrition(per100, unit),
    estimated: row.source === 'MFIT recipe estimate',
  };
  if (row.barcode) codes.set(codeKey(row.barcode), item);
  return item;
});
function byBarcode(code) {
  return codes.get(codeKey(code));
}
module.exports = { catalog, byBarcode };
