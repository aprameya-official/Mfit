// Keep photos out of large JSON rows. All keys remain under the current account.
function diaryStorage(store, namespace) {
  const prefix = namespace + '/image/';
  const refs = new Map();
  let next = 0;
  async function load(keys) {
    const rows = await store.multiGet(keys);
    const values = new Map(rows.map(([key, json]) => [key, json ? JSON.parse(json) : {}]));
    const paths = (await store.getAllKeys()).filter((key) => key.startsWith(prefix));
    if (paths.length) {
      const images = new Map(await store.multiGet(paths));
      function restore(uri) {
        if (!String(uri).startsWith(prefix)) return uri;
        const image = images.get(uri);
        if (!image) throw Error('Missing photo');
        refs.set(image, uri);
        return image;
      }
      for (const entries of Object.values(values.get(keys[0])))
        for (const entry of entries) if (entry.photo) entry.photo = restore(entry.photo);
      const photos = values.get(namespace).progressPhotos || {};
      for (const date of Object.keys(photos)) photos[date] = restore(photos[date]);
    }
    return keys.map((key) => values.get(key));
  }
  async function save(rows) {
    const active = new Map(),
      fresh = [];
    function keep(uri) {
      if (typeof uri !== 'string' || !uri.startsWith('data:image/')) return uri;
      let key = refs.get(uri) || active.get(uri);
      if (!key) {
        key = prefix + Date.now() + '-' + next++ + '-' + Math.random().toString(36).slice(2);
        fresh.push([key, uri]);
      }
      active.set(uri, key);
      return key;
    }
    const data = rows.map(([key, value]) => [
      key,
      JSON.stringify(value, function (name, v) {
        if (name === 'photo') return keep(v);
        if (name === 'progressPhotos' && v)
          return Object.fromEntries(Object.entries(v).map(([date, uri]) => [date, keep(uri)]));
        return v;
      }),
    ]);
    if (fresh.length) await store.multiSet(fresh);
    await store.multiSet(data);
    const stale = Array.from(refs)
      .filter(([uri]) => !active.has(uri))
      .map(([, key]) => key);
    refs.clear();
    for (const [image, path] of active) refs.set(image, path);
    if (stale.length) await store.multiRemove(stale);
  }
  return { load, save };
}
module.exports = { diaryStorage };
