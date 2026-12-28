const { test } = require('node:test');
const assert = require('node:assert/strict');
const { protect } = require('../src/nutrition/attestation');

test('attestation is lazy, coalesces parallel checks and delegates token expiry to Firebase', async () => {
  let count = 0;
  const check = protect(() => ({ token: String(++count) }));
  assert.equal(count, 0);
  const [a, b] = await Promise.all([check(), check()]);
  assert.deepEqual(a, { 'X-Firebase-AppCheck': '1' });
  assert.deepEqual(a, b);
  assert.equal((await check())['X-Firebase-AppCheck'], '2');
});

test('attestation fails closed on rejected, incomplete, or stalled checks and permits a later request', async () => {
  const results = [() => { throw Error('denied'); }, () => ({}), () => ({ token: 'dummy', error: true }), () => new Promise(() => {}), () => ({ token: 'new' })];
  const check = protect(() => results.shift()(), 30);
  for (let i = 0; i < 4; i++)
    await assert.rejects(check(), { code: 'food/attestation' });
  assert.equal((await check())['X-Firebase-AppCheck'], 'new');
});
