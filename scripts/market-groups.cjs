// Shared identity only for unambiguous equivalents. Local labels, titles and
// photo URLs remain attached to each country's offer even on the same GTIN.
const { gtin } = require('../backend/product');
const { barcodeKey, key, foodKey } = require('../src/nutrition/dedupe');
function groupMarkets(world) {
  const grouped = new Map(),
    separate = [];
  for (const [country, rows] of Object.entries(world)) {
    for (const item of rows) {
      const size = key(item.quantity || '');
      const id =
        gtin(item.barcode) && /^\d+(\.\d+)?(g|ml)$/.test(size)
          ? [barcodeKey(item.barcode), foodKey(item), size, key(item.variant)].join('|')
          : null;
      if (!id) {
        separate.push({ ...item, country });
        continue;
      }
      if (!grouped.has(id)) grouped.set(id, []);
      grouped.get(id).push({ ...item, country });
    }
  }
  const shared = [];
  for (const rows of grouped.values()) {
    if (rows.length === 1 || new Set(rows.map((r) => r.country)).size !== rows.length) {
      separate.push(...rows);
      continue;
    }
    const { barcode, name, quantity, variant, brand } = rows[0];
    const common = { barcode, name, quantity, variant, brand };
    for (const k of Object.keys(common)) if (rows.some((r) => r[k] !== common[k])) delete common[k];
    const markets = rows.map((row) =>
      Object.fromEntries(Object.entries(row).filter(([k]) => !Object.hasOwn(common, k))),
    );
    shared.push({ ...common, markets });
  }
  return { world: separate, shared };
}
module.exports = { groupMarkets };
