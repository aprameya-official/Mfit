// Run from the repo root with Application Default Credentials for the MFIT project.
// The mobile client never gets catalog write access. Old versions remain immutable.
const snapshot = require('./market-snapshot.cjs');
const projectId = process.env.FIRESTORE_EMULATOR_HOST ? 'demo-mfit' : 'mfit-aprameya-in';
const backend = require('node:module').createRequire(require.resolve('../backend/package.json'));

async function save() {
  const { initializeApp, applicationDefault, deleteApp } = backend('firebase-admin/app');
  const { getFirestore } = backend('firebase-admin/firestore');
  const app = initializeApp({ projectId, credential: applicationDefault() });
  try {
    const db = getFirestore(app);
    const pages = snapshot();
    const inventory = await db.collection('mfitCatalog').select().limit(513).get();
    console.log(
      'Catalog budget',
      require('./market-budget.cjs').planPublication(pages, inventory.docs),
    );
    const manifest = pages.pop();
    const refs = (group) => group.map((row) => db.collection('mfitCatalog').doc(row.id));
    async function publish(group) {
      const docs = refs(group);
      const prev = await db.getAll(...docs, { fieldMask: ['count'] });
      const batch = db.batch();
      let writes = 0;
      prev.forEach((doc, i) => {
        if (doc.exists) return;
        const { payload, kind, count } = group[i];
        batch.create(docs[i], { payload, kind, count });
        writes++;
      });
      if (writes) await batch.commit();
      const saved = await db.getAll(...docs);
      saved.forEach((doc, i) => {
        const row = group[i];
        if (
          doc.get('payload') !== row.payload ||
          doc.get('count') !== row.count ||
          doc.get('kind') !== row.kind
        )
          throw Error('Catalog verification failed for ' + row.id);
      });
    }
    for (let i = 0; i < pages.length; i += 10) await publish(pages.slice(i, i + 10));
    await publish([manifest]);
    console.log('Verified', manifest.id);
  } finally {
    await deleteApp(app);
  }
}
if (require.main === module)
  save().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
