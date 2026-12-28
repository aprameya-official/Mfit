const test = require('node:test');
const assert = require('node:assert/strict');
const {
  parseQuery,
  productFood,
  searchProducts,
  estimateFood,
  lookupFood,
} = require('./foodSearch');

const product = {
  code: '8904004400731',
  product_name: 'Aloo Bhujia Sev',
  brands: ["xx:Haldiram's"],
  quantity: '200 g',
  serving_size: '1 portion (20 g)',
  nutriments: {
    'energy-kcal_100g': 569,
    proteins_100g: 9,
    carbohydrates_100g: 48,
    fat_100g: 38,
    sodium_100g: 0.65,
  },
  image_front_url:
    'https://images.openfoodfacts.org/images/products/890/400/440/0731/front_en.3.400.jpg',
};
const recipe = {
  kind: 'generic',
  name: 'Ragi dosa',
  unit: 'g',
  calories: 165,
  carbs: 25,
  protein: 5,
  fat: 5,
  servings: [
    { label: '1 small dosa', amount: 75 },
    { label: '1 large dosa', amount: 130 },
  ],
};
function aiResponse(r = recipe) {
  return Response.json({
    candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(r) }] } }],
  });
}
const config = { model: 'test-model', key: 'test-only' };

test('cache identity is stable but preserves locale, size, brand and preparation', () => {
  const hash = (query, country) => parseQuery({ query, country }).id;
  assert.equal(hash('RAgI   DOSA', 'IN'), hash(' ragi dosa ', 'in'));
  for (const q of ['Ragi dosa 100g', 'Ragi dosa fried', 'MTR Ragi dosa', 'Dosa']) {
    assert.notEqual(hash(q), hash('Ragi dosa'));
  }
  assert.notEqual(hash('Ragi dosa', 'US'), hash('Ragi dosa', 'IN'));
  assert.ok(hash('मसाला डोसा'));
  for (const query of ['', false, '8904004400732', '00000000', '123456789', 'x'.repeat(141)]) {
    assert.throws(() => parseQuery({ query }), { status: 400 });
  }
  assert.equal(parseQuery({ query: product.code, allowAI: true }).allowAI, false);
});

test('strict product and barcode match, secure image host and per-100 normalization', () => {
  const q = parseQuery({ query: 'Haldiram Aloo Bhujia' });
  const food = productFood(product, q);
  assert.equal(food.barcode, product.code);
  assert.equal(food.quantity, 100);
  assert.equal(food.portion, 20);
  assert.equal(food.sodium, 650);
  assert.equal(food.servings[1].amount, 200);
  assert.equal(Math.round((food.calories * food.portion) / 100), 114);
  assert.equal(food.imageUrl, product.image_front_url);
  for (const query of [
    'Aloo Bhujia spicy',
    'OtherBrand Aloo Bhujia',
    '3017620422003',
    'Bhujia 500 g',
  ]) {
    assert.equal(productFood(product, parseQuery({ query })), null);
  }
  for (const image_front_url of [
    'https://bad.example/image.jpg',
    product.image_front_url.replace('0731', '0732'),
  ]) {
    assert.equal(productFood({ ...product, image_front_url }, q).imageUrl, undefined);
  }
  for (const bad of [
    { fat_100g: null },
    { proteins_100g: -1 },
    { 'energy-kcal_100g': 0 },
    { carbohydrates_100g: 95 },
  ]) {
    assert.equal(
      productFood({ ...product, nutriments: { ...product.nutriments, ...bad } }, q),
      null,
    );
  }
});

test('zero energy drinks keep volume units without gram conversion', async () => {
  const drink = {
    code: '5000112594218',
    product_name: 'Coca Cola Zero',
    quantity: '1,5l',
    serving_size: '1 glass (250 ml)',
    nutriments: { 'energy-kcal_100g': 0, proteins_100g: 0, carbohydrates_100g: 0, fat_100g: 0 },
  };
  const {
    foods: [food],
  } = await searchProducts(parseQuery({ query: 'Coca Cola Zero' }), async (url) => {
    assert.equal(new URL(url).searchParams.get('q'), 'Coca Cola Zero');
    return Response.json({ hits: [drink, drink, product] });
  });
  assert.equal(food.unit, 'ml');
  assert.equal(food.calories, 0);
  assert.equal(food.portion, 250);
  assert.equal(food.servings[1].amount, 1500);
  assert.equal(
    productFood({ ...drink, serving_size: '100g' }, parseQuery({ query: 'cola' })),
    null,
  );
});

test('AI output is an estimate and cannot supply product identifiers, images or impossible macros', async () => {
  const estimate = (result) =>
    estimateFood(parseQuery({ query: 'Ragi Dosa' }), config, async () => aiResponse(result));
  const [food] = await estimate({
    ...recipe,
    imageUrl: 'https://example.com',
    servings: [...recipe.servings, { label: '500 ml', amount: 500 }, { label: '20 g', amount: 50 }],
  });
  assert.equal(food.estimated, true);
  assert.equal(food.imageUrl, undefined);
  assert.deepEqual(food.servings, recipe.servings);
  for (const bad of [
    { kind: 'unknown' },
    { brand: 'Brand' },
    { name: 'Dosa' },
    { unit: 'cup' },
    { carbs: null },
    { protein: 500 },
    { calories: 2000 },
    { fat: 'unknown' },
    { barcode: '8904004400731' },
  ]) {
    assert.deepEqual(await estimate({ ...recipe, ...bad }), []);
  }
});

const local =
  process.env.FIRESTORE_EMULATOR_HOST === '127.0.0.1:8089' &&
  process.env.FIREBASE_AUTH_EMULATOR_HOST === '127.0.0.1:9099' &&
  process.env.GCLOUD_PROJECT === 'demo-mfit';

test(
  'verified planner, cache hits, owner deletion and guarded Firestore writes',
  { skip: !local },
  async (t) => {
    process.env.GEMINI_API_KEY = config.key;
    process.env.GEMINI_MODEL = config.model;
    const { planner } = require('./index');
    t.mock.method(require('firebase-admin/app-check').getAppCheck(),'verifyToken',async token=>assert.equal(token,'test-attestation'));
    const { getAuth } = require('firebase-admin/auth');
    const db = require('firebase-admin/firestore').getFirestore();
    const { randomUUID } = require('node:crypto');
    async function account(email) {
      const response = await fetch(
        'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:' +
          (email ? 'signInWithPassword' : 'signUp') +
          '?key=demo-key',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email || randomUUID() + '@example.com',
            password: 'local-fixture',
            returnSecureToken: true,
          }),
        },
      );
      assert.equal(response.status, 200);
      return response.json();
    }
    const owner = await account(),
      other = await account();
    const uid = owner.localId,
      cache = db.doc('foodLookupCache/' + uid);
    t.after(async () => {
      await Promise.all([
        cache.delete(),
        db.doc('plannerUsage/' + uid).delete(),
        getAuth().deleteUser(uid),
        getAuth().deleteUser(other.localId),
      ]);
      await db.terminate();
    });
    await getAuth().updateUser(uid, { emailVerified: true });
    const verified = (await account(owner.email)).idToken;
    async function call(auth, query, allowAI) {
      const req = {
        method: 'POST',
        is: () => true,
        get: (key) => (key==='X-Firebase-AppCheck'?'test-attestation':key === 'Authorization' && auth ? 'Bearer ' + auth : ''),
        body: { action: 'foodSearch', query, allowAI },
        rawBody: Buffer.alloc(64),
      };
      const res = {
        set() {},
        sendStatus(status) {
          this.code = status;
        },
        status(status) {
          this.code = status;
          return this;
        },
        json(data) {
          this.code ??= 200;
          this.data = data;
        },
      };
      await planner(req, res);
      return res;
    }
    async function access(user, method) {
      const r = await fetch(
        'http://127.0.0.1:8089/v1/projects/demo-mfit/databases/(default)/documents/foodLookupCache/' +
          uid,
        {
          method,
          headers: { Authorization: 'Bearer ' + user.idToken, 'Content-Type': 'application/json' },
          body:
            method === 'PATCH'
              ? JSON.stringify({ fields: { entries: { stringValue: 'invalid' } } })
              : undefined,
        },
      );
      return r.status;
    }
    const request = global.fetch;
    let searches = 0,
      models = 0;
    global.fetch = async (url, options) => {
      if (String(url).startsWith('https://search.openfoodfacts.org/')) {
        searches++;
        return Response.json({ hits: [product] });
      }
      if (String(url).startsWith('https://world.openfoodfacts.org/'))
        return Response.json({ status: 0 }, { status: 404 });
      if (String(url).startsWith('https://generativelanguage.googleapis.com/')) {
        models++;
        assert.equal(options.headers['x-goog-api-key'], config.key);
        return aiResponse();
      }
      return request(url, options);
    };
    t.after(() => {
      global.fetch = request;
    });
    assert.equal((await call(null, 'no food', true)).code, 401);
    assert.equal((await call(other.idToken, 'Ragi dosa', true)).code, 403);
    assert.equal((await call(verified, '8904004400732', true)).code, 400);
    assert.equal((await call(verified, '3017620422003', true)).data.reason, 'check_label');
    assert.equal((await call(verified, 'Aloo bhujia', true)).data.foods[0].barcode, product.code);
    assert.equal((await call(verified, 'Ragi Dosa', false)).data.reason, 'needs_consent');
    assert.equal(models, 0);
    const incomplete = await lookupFood(
      db,
      uid,
      { query: 'Haldiram Bhujia', allowAI: true },
      config,
      async (url) => {
        assert.ok(String(url).startsWith('https://search.openfoodfacts.org/'));
        return Response.json({ hits: [{ ...product, nutriments: {} }] });
      },
    );
    assert.deepEqual(incomplete.foods, []);
    assert.equal(incomplete.reason, 'check_label');
    const result = await call(verified, 'Ragi dosa', true);
    assert.equal(result.data.foods[0].portion, 75);
    const second = await call(verified, 'RAGI   DOSA', true);
    assert.equal(second.data.cached, true);
    assert.deepEqual(second.data.foods, result.data.foods);
    assert.equal(searches, 2);
    assert.equal(models, 1);
    assert.equal((await db.doc('plannerUsage/' + uid).get()).data().count, 1);
    for (const user of [owner, other])
      for (const method of ['GET', 'PATCH']) {
        assert.equal(await access(user, method), 403);
      }
    assert.equal(await access(other, 'DELETE'), 403);
    assert.equal(await access(owner, 'DELETE'), 200);
    assert.equal((await cache.get()).exists, false);
    const pending = lookupFood(
      db,
      uid,
      { query: 'Ragi dosa', allowAI: false },
      config,
      async () => {
        await assert.rejects(lookupFood(db, uid, { query: 'Ragi dosa', allowAI: true }, config), {
          status: 409,
        });
        await cache.delete();
        return Response.json({ hits: [product] });
      },
    );
    await pending;
    assert.equal((await cache.get()).exists, false);
  },
);
