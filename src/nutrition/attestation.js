// A blocked script must not leave the food editor spinning. Never retry a
// rejected assessment or a model call, and don't cache failed tokens.
function verificationError(cause) {
  const code = String(cause?.code || '');
  const message =
    code === 'food/host'
      ? 'Open MFIT on its secure website or in the signed app to analyze food.'
      : code === 'appCheck/throttled' || code === 'appCheck/initial-throttle'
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
module.exports = { protect, verificationError };
