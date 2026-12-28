const hosts = require('./commerceHosts.json');
const { gtin } = require('../../backend/product');
const { barcodeKey } = require('./dedupe');
function brandPage(url) {
  try {
    const page = new URL(url);
    if (
      page.protocol !== 'https:' ||
      page.port ||
      page.username ||
      page.password ||
      page.hash ||
      !Object.hasOwn(hosts, page.hostname) ||
      !/^\/products\/[a-zA-Z0-9%-]+$/.test(page.pathname) ||
      !/^\?variant=\d+$/.test(page.search)
    )
      return;
    return {
      region: hosts[page.hostname],
      endpoint: page.origin + page.pathname + '.js',
      variant: page.search.slice(9),
    };
  } catch {
    return;
  }
}
async function brandOffer(item, region, signal, request = fetch) {
  const page = brandPage(item.url);
  if (!page || region !== page.region) return {};
  try {
    const response = await request(page.endpoint, {
      signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      redirect: 'error',
    });
    if (
      !response.ok ||
      response.redirected ||
      Number(response.headers?.get('content-length')) > 4000000
    )
      return {};
    const data = await response.json();
    if (!Array.isArray(data.variants)) return {};
    const variant = data.variants.find((x) => String(x.id) === page.variant);
    if (!variant) return {};
    const code = String(variant.barcode || '');
    if (item.barcode && code && barcodeKey(item.barcode) !== barcodeKey(code))
      return { mismatch: true };
    const offer = {};
    if (gtin(code)) offer.barcode = code;
    if (typeof variant.available === 'boolean') offer.available = variant.available;
    const source = variant.featured_image?.src || (data.variants.length === 1 && data.featured_image);
    if (typeof source === 'string') {
      const image = new URL(source, page.endpoint);
      if (
        image.origin === 'https://cdn.shopify.com' &&
        !image.username &&
        !image.password &&
        image.pathname.startsWith('/s/files/')
      )
        offer.image = image.href;
    }
    return offer;
  } catch {
    return {};
  }
}
module.exports = { brandPage, brandOffer };
