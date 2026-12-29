// A different pack, flavour or size is never an acceptable photo fallback.
const { brandPage, brandOffer } = require('./brandOffer');
const hosts = {
  'wolt.com': ['imageproxy.wolt.com'],
  'www.dmart.in': ['media.dmart.in'],
  'www.walmart.com': ['i5.walmartimages.com'],
  'www.walmart.ca': ['i5.walmartimages.ca'],
  'www.fairprice.com.sg': ['media.nedigital.sg'],
  'www.bigbasket.com': ['www.bbassets.com', 'bbassets.com'],
  'www.zepto.com': ['cdn.zeptonow.com', 'cdn.zepto.com'],
  'www.hyperpure.com': ['assets.hyperpure.com'],
  'www.swiggy.com': ['instamart-media-assets.swiggy.com', 'media-assets.swiggy.com'],
  'www.flipkart.com': ['rukminim2.flixcart.com', 'rukminim1.flixcart.com'],
};
const history = new Map();
const pending = new Map();
function allowed(url, page) {
  try {
    const u = new URL(url);
    return (
      u.protocol === 'https:' &&
      !u.port &&
      !u.username &&
      !u.password &&
      hosts[new URL(page).hostname]?.includes(u.hostname) &&
      !/placeholder|default[_-]image|logo\.|not-found/i.test(u.pathname)
    );
  } catch {
    return false;
  }
}
function parsePhoto(html, url) {
  const page = new URL(url);
  if (page.hostname === "www.hyperpure.com")
    return require("./hyperpure").refreshProduct(html, page.pathname.split("/").pop());
  const sku = page.pathname.match(/\/pd\/(\d+)\//)?.[1];
  const check = (src) => {
    if (typeof src !== 'string' || !allowed(src, url)) return;
    if (page.hostname === 'wolt.com' && !new URL(src).pathname.startsWith('/assets/')) return;
    if (sku && !new RegExp('[/]' + sku + '[_-]').test(new URL(src).pathname)) return;
    return src.replace(/&amp;/g, '&');
  };
  for (const tag of html.matchAll(/<meta\b[^>]*>/gi)) {
    if (!/(?:property|name)=["']og:image["']/i.test(tag[0])) continue;
    const src = check(tag[0].match(/content=["']([^"']+)["']/i)?.[1]);
    if (src) return src;
  }
  for (const m of html.matchAll(
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      const obj = JSON.parse(m[1]);
      const items = [obj['@graph'] || obj].flat().filter((x) => x?.['@type'] === 'Product');
      if (items.length !== 1) continue;
      const item = items[0];
      if (item.url && new URL(item.url, url).pathname !== page.pathname) continue;
      const photo = [item.image].flat()[0];
      const src = check(photo?.url || photo);
      if (src) return src;
    } catch {}
  }
}
async function refreshPhoto(url, request = fetch, item = { url }) {
  let page;
  try {
    page = new URL(url);
  } catch {
    return;
  }
  const brand = brandPage(url);
  const wolt = page.hostname === 'wolt.com' && /-itemid-[0-9a-f]{24}$/.test(page.pathname);
  if (!brand && !wolt && !Object.hasOwn(hosts, page.hostname)) return;
  if (
    page.protocol !== 'https:' ||
    page.port ||
    page.username ||
    page.password ||
    (!brand &&
      !wolt &&
      !/^\/(?:product\/|(?:en\/)?ip\/|pd\/\d+\/|pn\/[^/]+\/pvid\/|in\/|ind\/|instamart\/p\/|[^/]+\/p\/itm)/.test(
        page.pathname,
      ))
  )
    return;
  if (pending.has(url)) return pending.get(url);
  const prev = history.get(url);
  if (prev > Date.now() - 60000) return;
  if (history.size >= 256) history.delete(history.keys().next().value);
  history.set(url, Date.now());
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), 6000);
  const result = (async () => {
    try {
      if (brand) return (await brandOffer(item, brand.region, controller.signal, request)).image;
      const r = await request(url, {
        signal: controller.signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        redirect: 'error',
      });
      if (!r.ok || r.redirected || Number(r.headers?.get('content-length')) > 4000000) return;
      const html = await r.text();
      if (html.length <= 4000000) return parsePhoto(html, url);
    } catch {
    } finally {
      clearTimeout(timer);
    }
  })();
  pending.set(url, result);
  try {
    return await result;
  } finally {
    pending.delete(url);
  }
}
module.exports = { refreshPhoto, parsePhoto, allowed };

const { shard, photoKey } = require('./photoKey');
const groupCache = new Map();
const extra = {
  'www.dominos.co.in': 'images.dominos.co.in',
  'blinkit.com': 'cdn.grofers.com',
  'www.zomato.com': 'b.zmtcdn.com',
};
function trusted(item, uri) {
  try {
    const u = new URL(uri);
    if (item.marketId && (item.image || item.sourceImage)) {
      return (
        u.protocol === 'https:' &&
        uri !== item.sourceImage &&
        u.origin === new URL(item.image || item.sourceImage).origin &&
        !u.username &&
        !u.password &&
        !/placeholder|default[_-]image|logo\.|not-found/i.test(u.pathname)
      );
    }
    if (brandPage(item.url))
      return (
        u.origin === 'https://cdn.shopify.com' &&
        u.pathname.startsWith('/s/files/') &&
        !u.username &&
        !u.password
      );
    return (
      !!allowed(uri, item.url) ||
      (u.protocol === 'https:' &&
        u.hostname === extra[new URL(item.url).hostname] &&
        !u.port &&
        !u.username &&
        !u.password)
    );
  } catch {
    return false;
  }
}
async function resolvePhoto(item, request = fetch, failedUrl) {
  const key = photoKey(item);
  const group = shard(key);
  let entry = groupCache.get(group);
  if (!entry || entry.expires < Date.now()) {
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), 4000);
    const result = Promise.resolve()
      .then(() =>
        request('https://mfit-aprameya-in.web.app/market/' + group + '.json', {
          signal: controller.signal,
          credentials: 'omit',
          cache: 'no-cache',
        }),
      )
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}))
      .finally(() => clearTimeout(timer));
    groupCache.set(group, (entry = { result, expires: Date.now() + 120000 }));
  }
  const urls = await entry.result;
  if (urls?.[key] && urls[key] !== failedUrl && urls[key] !== item.image && trusted(item, urls[key]))
    return urls[key];
  if (item.marketId && !brandPage(item.url)) return;
  return refreshPhoto(item.url, request, item);
}
module.exports.resolvePhoto = resolvePhoto;
module.exports.trusted = trusted;
