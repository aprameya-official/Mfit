// Storefront responses also contain related products. Require one matching
// product slug and a title that agrees with its brand, variant and amount.
const { foodKey } = require('./dedupe');
function sameProduct(slug, name) {
  if (!/^[a-z0-9-]+$/.test(slug) || typeof name !== 'string') return false;
  const original = slug.replace(/-pr-\d+$/, '').replace(/-/g, ' ');
  return !!foodKey({ name }) && foodKey({ name }) === foodKey({ name: original });
}
function productPhoto(url) {
  return typeof url === 'string' &&
    /^https:\/\/assets\.hyperpure\.com\/data\/images\/products\/[a-zA-Z0-9_/-]+\.(jpg|webp|png|jpeg)$/.test(url) &&
    !/default|placeholder|no[-_]?image/i.test(url);
}
function refreshProduct(html, slug) {
  const script = html.match(/<script\b[^>]*\bid=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!script) return;
  try {
    const catalog = JSON.parse(script[1]).props.pageProps.initialState.catalog;
    const items = Object.values(catalog.productsById).filter((x) => x.Slug === slug);
    const [item] = items;
    if (items.length === 1 && sameProduct(slug, item.Name) && productPhoto(item.ImagePath))
      return item.ImagePath;
  } catch {
    // An unreadable response isn't evidence of the correct variant.
  }
}
module.exports = { sameProduct, productPhoto, refreshProduct };
