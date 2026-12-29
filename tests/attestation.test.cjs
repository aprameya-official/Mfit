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

const { analyzeOnce, verificationError } = require('../src/nutrition/attestation');
test('a stalled web assessment cancels the pending upload without retry', async () => {
  let signal, attempts = 0;
  const model = {
    generateContent(parts, options) {
      attempts++;
      signal = options.signal;
      return new Promise(() => {});
    },
  };
  await assert.rejects(analyzeOnce(model, ['food'], 20), { code: 'food/attestation' });
  assert.equal(signal.aborted, true);
  assert.equal(attempts, 1);
});

test('web scans pass the limited-use SDK result through and redact wrapped rejection details', async () => {
  const result = { response: 'success' };
  assert.equal(await analyzeOnce({ generateContent: () => result }, []), result);
  const failure = verificationError(Error('private URL (appCheck/initial-throttle)'));
  assert.match(failure.message, /Try later/);
  assert.doesNotMatch(failure.message, /private/);
});
