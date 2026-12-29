// A blocked script must not leave the food editor spinning. Never retry a
// rejected assessment or a model call, and don't cache failed tokens.
function verificationError(cause) {
  const code = String(cause?.code || '');
  const message =
    code === 'food/host'
      ? 'Open MFIT on its secure website or in the signed app to analyze food.'
      : /appCheck\/(?:initial-)?throttled?\b/i.test(code + ' ' + cause?.message)
        ? 'Firebase could not verify this browser. Try later or enter the label manually.'
        : 'Verification failed. Check your connection and allow reCAPTCHA, or enter the label manually.';
  return Object.assign(Error(message), { code: 'food/attestation' });
}

function protect(load, timeout = 15000) {
  let pending;
  return function headers() {
    if (pending) return pending;
    let timer;
    pending = Promise.race([
      Promise.resolve().then(load),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error('Verification timed out')), timeout);
      }),
    ])
      .then((result) => {
        if (typeof result?.token !== 'string' || !result.token.trim() || result.error)
          throw Error('Missing attestation');
        return { 'X-Firebase-AppCheck': result.token };
      })
      .catch((error) => { throw verificationError(error); })
      .finally(() => {
        clearTimeout(timer);
        pending = undefined;
      });
    return pending;
  };
}
// The SDK fetch timeout cannot settle a stalled reCAPTCHA script. Abort
// the request as well, so late verification cannot upload a timed-out scan.
async function analyzeOnce(model, parts, timeout = 45000) {
  const controller = new AbortController();
  let timer;
  try {
    return await Promise.race([
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          reject(verificationError());
          controller.abort();
        }, timeout);
      }),
      model.generateContent(parts, { signal: controller.signal }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
module.exports = { protect, verificationError, analyzeOnce };
