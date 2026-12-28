// Resolve by country and product identity. Keep URLs and retailer names out of diary entries.
const directory = require('./worldMarket.json');
const { barcodeKey } = require('./dedupe');
const indices = new Map();
function listingPhoto(item) {
  if (!item.marketId && !item.barcode) return;
  const market = item.market;
  if (!Object.hasOwn(directory, market)) return;
  if (!indices.has(market)) {
    const rows = new Map();
    for (const row of directory[market]) {
      if (!row.image || (!row.marketId && !(row.barcode && row.label))) continue;
      if (row.marketId) rows.set(row.marketId, row);
      if (row.barcode) rows.set(barcodeKey(row.barcode), row);
    }
    indices.set(market, rows);
  }
  const row = indices.get(market).get(item.marketId || barcodeKey(item.barcode));
  if (row && (!item.barcode || barcodeKey(item.barcode) === barcodeKey(row.barcode))) return row;
}
module.exports = { listingPhoto };
