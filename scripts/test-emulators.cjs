// Only use the isolated demo project, even when production credentials exist locally.
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const project = 'demo-mfit';
Object.assign(process.env, {
  GCLOUD_PROJECT: project,
  FIREBASE_CONFIG: JSON.stringify({ projectId: project }),
  FIRESTORE_EMULATOR_HOST: '127.0.0.1:8089',
  FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099',
  MFIT_WEB_ORIGINS: 'https://training.example',
  GEMINI_API_KEY: 'test-only',
  GEMINI_MODEL: 'test-model',
});
const { planner, challengeStats } = require('../backend');
const { createRequire } = require('node:module');
const backend = createRequire(require.resolve('../backend'));
const admin = backend('firebase-admin/auth').getAuth();
const db = backend('firebase-admin/firestore').getFirestore();
const accounts = [];
async function account(action, email) {
  const r = await fetch(
    'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:' + action + '?key=demo-key',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'test-only-314', returnSecureToken: true }),
    },
  );
  assert.equal(r.status, 200);
  const result = await r.json();
  if (action === 'signUp') accounts.push(result.localId);
  return result;
}
async function access(user, path, method = 'GET') {
  const r = await fetch(
    'http://127.0.0.1:8089/v1/projects/' + project + '/databases/(default)/documents/' + path,
    {
      method,
      headers: {
        ...(user && { Authorization: 'Bearer ' + user.idToken }),
        'Content-Type': 'application/json',
      },
      body:
        method === 'PATCH'
          ? JSON.stringify({ fields: { country: { stringValue: 'India' } } })
          : undefined,
    },
  );
  return r.status;
}
async function call(
  user,
  method = 'POST',
  origin = 'https://training.example',
  parts = [{ text: 'test' }],
) {
  const headers = {};
  let status;
  const req = {
    method,
    rawBody: Buffer.alloc(10),
    headers: {},
    get: (k) => (k === 'Origin' ? origin : user ? 'Bearer ' + user.idToken : ''),
    is: (k) => k === 'application/json',
    body: { contents: [{ parts }] },
  };
  const res = {
    set: (k, v) => {
      headers[k] = v;
    },
    vary: () => {},
    sendStatus: (v) => {
      status = v;
    },
    json: () => {
      status = 200;
    },
  };
  await planner(req, res);
  if (origin === 'https://training.example')
    assert.equal(headers['Access-Control-Allow-Origin'], origin);
  else assert.equal(headers['Access-Control-Allow-Origin'], undefined);
  return status;
}
async function run() {
  const a = await account('signUp', randomUUID() + '@example.com'),
    b = await account('signUp', randomUUID() + '@example.com');
  const path = 'users/' + a.localId;
  assert.equal(await access(a, path, 'PATCH'), 200);
  assert.equal(await access(a, path), 200);
  assert.equal(await access(null, path), 403);
  for (const method of ['GET', 'PATCH', 'DELETE']) assert.equal(await access(b, path, method), 403);
  assert.equal(await access(a, 'plannerUsage/' + a.localId, 'PATCH'), 403);
  assert.equal(await access(a, path, 'DELETE'), 200);
  console.log('PASS owner-only profiles and protected usage counters');
  assert.equal(await call(null, 'OPTIONS'), 204);
  assert.equal(await call(null, 'OPTIONS', 'https://other.example'), 405);
  assert.equal(await call(null), 401);
  assert.equal(await call(a), 403);
  await admin.updateUser(a.localId, { emailVerified: true });
  const verified = await account('signInWithPassword', a.email);
  assert.equal(await call(verified, 'POST', undefined, []), 400);
  const request = global.fetch;
  let sent = 0;
  global.fetch = async (url, options) => {
    if (!String(url).startsWith('https://generativelanguage.googleapis.com/'))
      return request(url, options);
    assert.ok(url.endsWith('/test-model:generateContent'));
    assert.equal(options.headers['x-goog-api-key'], 'test-only');
    assert.deepEqual(JSON.parse(options.body).contents, [{ parts: [{ text: 'test' }] }]);
    sent++;
    return Response.json({ candidates: [] });
  };
  try {
    assert.equal(await call(verified), 200);
    await db.doc('plannerUsage/' + a.localId).update({ count: 40 });
    assert.equal(await call(verified), 429);
    assert.equal(sent, 1);
  } finally {
    global.fetch = request;
  }
  const context = {
    auth: { uid: a.localId, token: { email_verified: true } },
    data: { group: 'club1' },
  };
  await assert.rejects(challengeStats.run({ ...context, auth: null }), /Verify/);
  await db.doc(path).set({ challengeIds: ['club1', 'club1_' + new Date().toISOString().slice(0, 10)] });
  await db.doc('users/' + b.localId).set({ challengeIds: ['club1'] });
  await assert.rejects(challengeStats.run({ ...context, data: { group: 'club3' } }), /Join/);
  assert.deepEqual(await challengeStats.run(context), { members: 2, checkins: 1 });
  console.log('PASS aggregate challenge counts and membership checks');
  console.log('PASS planner CORS, token validation, verified email, body, mock provider and quota');
}
run()
  .finally(async () => {
    for (const id of accounts) {
      await db.doc('users/' + id).delete();
      await db.doc('plannerUsage/' + id).delete();
      await admin.deleteUser(id);
    }
    await db.terminate();
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
