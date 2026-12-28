const { cacheFood, findCachedFood } = require('./foodCache');
const { normalize, toSearchFood } = require('./searchModel');
const { productFood, productIdentity, FIELDS, gtin } = require('../../backend/product');

// A consent prompt can follow a database miss. Avoid a second product call for that same submission.
const misses = new Map();
const endpoint = process.env.EXPO_PUBLIC_MFIT_PLANNER_URL;
const { countryCode, countryName } = require('../utils/region');
function checkResponse(response) {
  if (response.status === 429) throw Error('Please wait a minute before searching online again.');
  if (!response.ok) throw Error('Database unavailable');
}
async function directProducts(query, code, signal, request, region) {
  const uri = code
    ? 'https://world.openfoodfacts.org/api/v2/product/' + code + '.json?fields=' + FIELDS
    : 'https://search.openfoodfacts.org/search?q=' +
      encodeURIComponent(
        query +
          (region
            ? ' countries:"en:' + countryName(region).toLowerCase().replaceAll(' ', '-') + '"'
            : ''),
      ) +
      '&page_size=20&fields=' +
      FIELDS;
  const response = await request(uri, {
    headers: { 'User-Agent': 'MFIT/1.0 (https://github.com/aprameya-official/Mfit)' },
    signal,
  });
  if (code && response.status === 404) return { foods: [], matchedLabel: false };
  checkResponse(response);
  const data = await response.json();
  const rows = code ? [data.product] : data.hits;
  if (!Array.isArray(rows) || data.timed_out) throw Error('Invalid response');
  const found = new Map();
  let matchedLabel = false;
  for (const row of rows) {
    const item = toSearchFood(productFood(row, { code, query }));
    if (item) found.set(item.barcode, { ...item, market: region });
    else if (productIdentity(row, { code, query })) matchedLabel = true;
  }
  const rank = (item) =>
    4 * Number(normalize(item.name) === normalize(query)) + Number(item.servings.length > 0);
  return { foods: [...found.values()].sort((a, b) => rank(b) - rank(a)).slice(0, 8), matchedLabel };
}
function services() {
  const { auth } = require('../config/firebase');
  const { aiAvailable, estimateMeal } = require('../services/geminiService');
  return {
    request: fetch,
    appCheckHeaders: require('./appCheck').appCheckHeaders,
    estimateMeal,
    token: aiAvailable() ? () => auth.currentUser.getIdToken() : null,
  };
}

// Only submit complete searches. Product search providers prohibit search-as-you-type.
async function lookupFood({ query, country, namespace, allowAI, signal }, api = services()) {
  const cached = await findCachedFood(namespace, query, api.store, countryCode(country));
  if (signal.aborted) return null;
  if (cached) return { foods: [cached], cached: true };
  const code = /^[\d\s-]+$/.test(query) ? query.replace(/[\s-]/g, '') : '';
  if (!normalize(query) || (code && !gtin(code))) return { foods: [], reason: 'check_label' };
  let foods, reason, fromCache;
  if (api.token) {
    const [token, verification] = await Promise.all([api.token(), api.appCheckHeaders?.()]);
    if (signal.aborted) return null;
    const response = await api.request(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + token,
        ...verification,
      },
      body: JSON.stringify({
        action: 'foodSearch',
        query,
        country: countryCode(country),
        allowAI: !!allowAI && !code,
      }),
      signal,
    });
    checkResponse(response);
    const body = await response.json();
    foods = Array.isArray(body.foods) ? body.foods.map(toSearchFood).filter(Boolean) : [];
    reason = body.reason;
    fromCache = !!body.cached;
  } else {
    const missKey = JSON.stringify([namespace, query, country]);
    const justChecked = allowAI && misses.get(missKey) > Date.now();
    misses.delete(missKey);
    const products = justChecked
      ? { foods: [], matchedLabel: false }
      : await directProducts(query, code, signal, api.request, countryCode(country));
    foods = products.foods;
    const requiresLabel =
      code ||
      products.matchedLabel ||
      /[®™]|\b(?:barcode|branded|packet|package|packaged|pack|gtin|upc)\b|\d{8,}/iu.test(query);
    if (!foods.length && !signal.aborted && allowAI && !requiresLabel) {
      const item = await api.estimateMeal(
        'Identify this single unbranded food. For a branded product, uncertain name, or missing information, return no result. Market: ' +
          (countryCode(country) || 'unspecified') +
          '. Food: ' +
          query,
      );
      if (!item.brand && !item.barcode)
        foods = [{ ...item, market: countryCode(country), estimated: true, source: 'AI estimate' }];
    }
    if (!foods.length && !signal.aborted && !requiresLabel && !allowAI) {
      if (misses.size >= 20) misses.delete(misses.keys().next().value);
      misses.set(missKey, Date.now() + 60000);
      reason = 'needs_consent';
    } else if (!foods.length) reason = 'check_label';
  }
  if (signal.aborted) return null;
  // Only bind an ambiguous product search to a specific barcode when the user adds it.
  const confirmed = foods.length === 1 && (foods[0].estimated || (code && foods[0].barcode === code));
  const cacheFailed = !!confirmed && !(await cacheFood(namespace, foods[0], query, api.store));
  return { foods, reason, cached: fromCache, cacheFailed };
}
module.exports = { lookupFood };
