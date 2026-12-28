const { gtin, nutrition } = require('../../backend/product');
const { countryCode } = require('../utils/region');
// Only product pages can provide item-level availability. Never parse a category page as a product.
const sites = {
  'www.bigbasket.com': ['IN', /^\/pd\/\d+\//],
  'www.zepto.com': ['IN', /^\/pn\/[^/]+\/pvid\//],
  'www.hyperpure.com': ['IN', /^\/(?:in|ind\/[^/]+)\//],
  'www.swiggy.com': ['IN', /^\/instamart\/p\//],
  'www.flipkart.com': ['IN', /^\/[^/]+\/p\/itm/],
  'www.dmart.in': ['IN', /^\/product\//],
  'www.walmart.com': ['US', /^\/ip\//],
  'www.walmart.ca': ['CA', /^\/en\/ip\//],
  'www.fairprice.com.sg': ['SG', /^\/product\//],
};
function productPage(url, country) {
  try {
    const page = new URL(url),
      provider = sites[page.hostname];
    return (
      !!provider &&
      page.protocol === 'https:' &&
      !page.username &&
      !page.password &&
      !page.port &&
      provider[0] === countryCode(country) &&
      provider[1].test(page.pathname)
    );
  } catch {
    return false;
  }
}
function parseOffer(html, url, country) {
  if (!productPage(url, country)) return {};
  const products = [];
  for (const m of html.matchAll(
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      const obj = JSON.parse(m[1]);
      products.push(...[obj['@graph'] || obj].flat().filter((x) => x?.['@type'] === 'Product'));
    } catch {}
  }
  if (products.length !== 1) return {};
  const item = products[0];
  if (
    item.url &&
    new URL(item.url, url).pathname.replace(/\/$/, '') !== new URL(url).pathname.replace(/\/$/, '')
  )
    return {};
  const offers = [item.offers].flat().filter(Boolean);
  const result = {};
  if (offers.length === 1) {
    const offer = offers[0];
    if (
      offer.eligibleRegion &&
      countryCode(offer.eligibleRegion?.name || offer.eligibleRegion) !== countryCode(country)
    )
      return {};
    const availability = String(offer.availability).split('/').pop();
    if (['InStock', 'OutOfStock', 'SoldOut'].includes(availability))
      result.available = availability === 'InStock';
  }
  const code = [item.gtin, item.gtin8, item.gtin12, item.gtin13, item.gtin14].find(gtin);
  if (code) result.barcode = code;
  const n = item.nutrition;
  const serving = String(n?.servingSize).match(/^(\d+(?:\.\d+)?)\s*(g|ml)$/i);
  if (serving && +serving[1] > 0 && +serving[1] <= 50000) {
    const amount = +serving[1],
      unit = serving[2].toLowerCase();
    const grams = (value) => Number(String(value).match(/^(\d+(?:\.\d+)?)\s*g$/i)?.[1]);
    const per100 = nutrition(
      Object.fromEntries(
        Object.entries({
          calories: Number(String(n.calories).match(/^(\d+(?:\.\d+)?)\s*(?:kcal|calories)$/i)?.[1]),
          protein: grams(n.proteinContent),
          fat: grams(n.fatContent),
          carbs: grams(n.carbohydrateContent),
        }).map(([k, v]) => [k, (v * 100) / amount]),
      ),
      unit,
    );
    if (per100)
      result.facts = {
        ...per100,
        per100,
        unit,
        grams: 100,
        quantity: 1,
        portion: amount,
        servingSize: '100 ' + unit,
        servings: [{ label: 'Serving', amount }],
      };
  }
  return result;
}
async function checkOffer(item, country, signal, request = fetch) {
  if (item.shop === 'Brand')
    return require('./brandOffer').brandOffer(item, countryCode(country), signal, request);
  if (!productPage(item.url, country)) return {};
  try {
    const r = await request(item.url, {
      signal,
      redirect: 'error',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
    });
    if (!r.ok || r.redirected || Number(r.headers?.get('content-length')) > 4000000) return {};
    const html = await r.text();
    return html.length <= 4000000 ? parseOffer(html, item.url, country) : {};
  } catch {
    return {};
  }
}
module.exports = { productPage, parseOffer, checkOffer };
