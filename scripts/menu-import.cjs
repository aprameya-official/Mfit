// Build an import from cached official menu pages and their JSON item details.
// Usage from the cache directory: node /path/to/scripts/menu-import.cjs > menu-results.json
// Save pages as www.mcdonalds.com_<country>_<language>_menu.html and extracted
// itemDetails.item objects as facts/<country in uppercase><item ID>.json.
const labelForMenu = require('./menu-label.cjs');
const fs = require('node:fs');
// The cached Saudi item details are for Riyadh. Do not pair a different city's menu with them.
const byRegion = {},
  seen = new Set();
for (const f of fs
  .readdirSync('.')
  .filter((f) => /^www.mcdonalds.com_.*menu.html$/.test(f) && !f.includes('jeddah'))) {
  const html = fs.readFileSync(f, 'utf8');
  const site = html.match(/data-site-country="([^"]+)" data-site-language="([^"]+)"/);
  if (!site) continue;
  const country = f.split('_')[1].toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) continue;
  for (const [, id, link, body] of html.matchAll(
    /<li[^>]*data-product-id="(\d+)"[^>]*>\s*<a href="([^"]+)"([\s\S]*?)<\/li>/g,
  )) {
    let name = body
      .match(/cmp-category__item-name[^>]*>([\s\S]*?)<\//)?.[1]
      ?.replace(/&#39;|&apos;/g, "'")
      .replace(/&amp;/g, '&')
      .replace(/®|™|&reg;/g, '')
      .trim();
    const image = body
      .match(/class="categories-item-img" src="([^"]+)"/)?.[1]
      ?.replaceAll('&amp;', '&');
    if (
      !name ||
      !image ||
      link.includes('/meal/') ||
      !link.startsWith('/' + country.toLowerCase() + '/') ||
      !+id ||
      seen.has(country + id)
    )
      continue;
    seen.add(country + id);
    const nutritionUrl =
      'https://www.mcdonalds.com/dnaapp/itemDetails?country=' +
      site[1] +
      '&language=' +
      site[2] +
      '&showLiveData=true&item=' +
      id;
    (byRegion[country] ??= []).push({
      country,
      name,
      image,
      id,
      url: 'https://www.mcdonalds.com' + link,
      nutritionUrl,
    });
  }
}

const rows = [];
for (const tile of Object.values(byRegion).flat()) {
  const file = 'facts/' + tile.country + tile.id + '.json';
  if (!fs.existsSync(file)) continue;
  const d = JSON.parse(fs.readFileSync(file));
  const label = labelForMenu(tile, d);
  if (
    !label ||
    tile.name.includes('<') ||
    !tile.image.startsWith('https://s7d1.scene7.com/is/image/mcdonalds/')
  )
    continue;
  const { id, ...row } = tile;
  const quantity = label.unit === 'serving' ? '1 serving' : label.portion + ' ' + label.unit;
  rows.push({
    ...row,
    shop: 'Menu',
    name: 'McDonald’s · ' + tile.name,
    brand: 'McDonald’s',
    quantity,
    label,
  });
}
process.stdout.write(JSON.stringify(rows) + '\n');
