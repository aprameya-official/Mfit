function photoKey({ shop, name, url, marketId }) {
  if (marketId) return 'item:' + marketId;
  // A listing page can have many items. Product URLs can be keyed by SKU.
  if (shop === 'BigBasket' && url.match(/\/pd\/\d+\//))
    return 'bb:' + url.split('/pd/')[1].split('/')[0];
  if (shop === 'Zepto' && url.includes('/pvid/')) return 'z:' + url.split('/pvid/')[1];
  return url + '|' + name;
}
function shard(value) {
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = (Math.imul(hash, 31) + value.charCodeAt(i)) | 0;
  return hash & 31;
}
module.exports = { shard, photoKey };
