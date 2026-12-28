// Only collapse equivalent descriptions. Never copy a label or photo on a text match.
function key(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/®|™/g, '')
    .replace(/(\d),(?=\d)/g, '$1.')
    .replace(
      /(\d+(?:\.\d+)?)\s*(kilograms?|kgs?|litres?|liters?|ltr|l|grams?|gms?|g|millilit(?:re|er)s?|ml)\b/g,
      (_, amount, unit) => {
        const big = /^(k|l)/.test(unit);
        return (
          Math.round(Number(amount) * (big ? 1000 : 1) * 1000) / 1000 +
          (/^(m|l)/.test(unit) ? 'ml' : 'g')
        );
      },
    )
    .replace(/\b(pouch|carton|packet|tin|tetra pak|bottle|box)\b(?=\s*$)/, '')
    .replace(/\b(?:pack of|combo of)\s*(\d+)/g, 'x$1')
    .replace(/×/g, 'x')
    .replace(/\.(?!\d)/g, '')
    .replace(/[^\p{L}\p{N}\p{M}.%]+/gu, '');
}
// Some feeds put the seller in the brand or product field. Keep the original for lookups.
function displayText(value) {
  return String(value || '')
    .replace(
      /\b(?:wolt(?: market)?|big\s?basket|flipkart(?: grocery| minutes)?|hyperpure|blinkit|zepto|swiggy(?: instamart)?|instamart|zomato|walmart|fairprice|dmart)\b/gi,
      '',
    )
    .replace(/^[,\s·|\-:]+|[,\s·|\-:]+$/g, '')
    .replace(/,\s*·/g, ' ·')
    .replace(/\s+/g, ' ')
    .trim();
}
function displayFood(item) {
  const withoutSeller = (value) =>
    displayText(value)
      .replace(
        /\b(?:plaza vea|jaya grocer|good food maldives|healthy options|spinneys|carrefour|shwapno|auchan|mercadona|picard|aldi)\b/gi,
        '',
      )
      .replace(item.shop === 'Jumbo' ? /^jumbo\s+/i : /^$/, '')
      .replace(/^[,\s·|\-:]+|[,\s·|\-:]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  const name =
      withoutSeller(item.name).replace(/^haldiram[’']?s\s*·\s*haldiram\s+/i, 'Haldiram’s · ') ||
      'Food item',
    brand = withoutSeller(item.brand);
  return name === item.name && brand === (item.brand || '') ? item : { ...item, name, brand };
}
function foodKey(item) {
  const clean = displayFood(item);
  let name = key(clean.name),
    brand = key(clean.brand);
  let full = brand && !name.startsWith(brand) ? brand + name : name;
  const pack = item.pack || item.servings?.find((s) => s.label === 'Full pack')?.amount;
  const size = pack ? key(pack + (item.unit || 'g')) : '';
  if (size && !full.endsWith(size)) full += size;
  // This snack is sold under both its short name and an expanded title.
  if (
    /^haldirams(?:namkeen)?aloobhujia(?:sev)?(?:crunchysavorysnack|namkeen|del)?\d+(?:\.\d+)?g$/.test(
      full,
    )
  )
    full = 'haldiramsaloobhujia' + full.match(/\d+(?:\.\d+)?g$/)[0];
  const variant = key(item.variant);
  return full + (variant && !full.includes(variant) ? variant : '');
}
function barcodeKey(code) {
  const digits = String(code || '')
    .trim()
    .replace(/[\s-]/g, '');
  return /^\d{8,14}$/.test(digits) ? digits.padStart(14, '0') : '';
}
function uniqueFoods(items) {
  const keys = new Set(),
    codes = new Set(),
    ids = new Set(),
    result = [];
  for (const item of items) {
    const id = foodKey(item),
      code = barcodeKey(item.barcode);
    const duplicate =
      (item.marketId && ids.has(item.marketId)) || (code && codes.has(code)) || (id && keys.has(id));
    if (item.marketId) ids.add(item.marketId);
    if (code) codes.add(code);
    if (id) keys.add(id);
    if (!duplicate) result.push(item);
  }
  return result;
}
module.exports = { displayText, displayFood, key, foodKey, barcodeKey, uniqueFoods };
