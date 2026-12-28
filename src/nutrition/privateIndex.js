// Private to one signed-in account. No raw search history, diary times, or camera data.
const { doc, getDoc, runTransaction } = require('firebase/firestore');
const recent = new Map();
const maxSize = 210000;
function read(snapshot) {
  try {
    const list = JSON.parse(snapshot.data()?.items || '[]');
    return Array.isArray(list)
      ? list.filter(
          (x) =>
            x &&
            typeof x.lookupId === 'string' &&
            typeof x.name === 'string' &&
            (!x.brand || typeof x.brand === 'string') &&
            (!x.servings || Array.isArray(x.servings)) &&
            (!x.ingredients || Array.isArray(x.ingredients)) &&
            (!x.aliases || Array.isArray(x.aliases)) &&
            (!x.photo || /^https:\/\/images\.openfoodfacts\.org\/images\/products\//.test(x.photo)) &&
            !x.imageUrl &&
            x.savedAt > Date.now() - (x.barcode && !x.scanKey ? 7 : 30) * 86400000,
        )
      : [];
  } catch {
    return [];
  }
}
function connect(namespace, services) {
  const { auth, db } = services || require('../config/firebase');
  const uid = auth?.currentUser?.uid;
  if (!db || !uid || namespace !== '@mfit/' + uid + '/lookupFoods') return;
  return doc(db, 'personalFoodIndexes', uid);
}
async function loadIndex(namespace, services) {
  const ref = connect(namespace, services);
  if (!ref) return [];
  const hit = recent.get(namespace);
  if (hit?.until > Date.now()) return hit.items;
  const items = await getDoc(ref).then(read);
  recent.set(namespace, { until: Date.now() + 60000, items });
  return items;
}
async function saveIndex(namespace, food, services) {
  const ref = connect(namespace, services);
  if (!ref) return;
  const items = await runTransaction(ref.firestore, async (tx) => {
    const previous = read(await tx.get(ref));
    const rows = [food, ...previous.filter((x) => x.lookupId !== food.lookupId)].slice(0, 150);
    let size = 2;
    const entries = [];
    for (const entry of rows) {
      size += JSON.stringify(entry).length + 1;
      if (size > maxSize) break;
      entries.push(entry);
    }
    tx.set(ref, { items: JSON.stringify(entries), version: 1 });
    return entries;
  });
  recent.set(namespace, { until: Date.now() + 60000, items });
}
module.exports = { loadIndex, saveIndex };
