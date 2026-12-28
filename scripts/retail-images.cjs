// Publish just a URL directory. The image bytes are always served by the retailer.
const fs = require('node:fs'),
  path = require('node:path');
const { stores } = require('../src/nutrition/indiaMarket.json');
const { shard, photoKey } = require('../src/nutrition/photoKey');
const out = path.join(__dirname, '../public/market');
fs.mkdirSync(out, { recursive: true });
const groups = Array.from({ length: 32 }, () => ({}));
for (const [shop, name, url, photo] of stores) {
  if (!photo) continue;
  const id = photoKey({ shop, name, url });
  groups[shard(id)][id] = photo;
}
for (const item of Object.values(require('../src/nutrition/worldMarket.json')).flat()) {
  if (!item.image) continue;
  const id = photoKey(item);
  groups[shard(id)][id] = item.image;
}
groups.forEach((group, index) =>
  fs.writeFileSync(path.join(out, index + '.json'), JSON.stringify(group) + '\n'),
);
