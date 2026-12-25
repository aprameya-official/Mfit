// One explicit authorization per activity. Never persist access or refresh tokens.
function callback(query) {
  const state = String(query.state || '');
  if (!/^[a-f0-9-]{36}$/i.test(state)) return null;
  const code = String(query.code || '');
  const params = new URLSearchParams({ state });
  if (
    /^[a-z0-9_-]{6,256}$/i.test(code) &&
    String(query.scope || '')
      .split(',')
      .includes('activity:write')
  )
    params.set('code', code);
  return 'mfittraining://strava?' + params;
}
async function create(body, client_id, client_secret, request = fetch) {
  const { code, start, seconds, offset } = body || {};
  if (
    typeof code !== 'string' ||
    !/^[a-z0-9_-]{6,256}$/i.test(code) ||
    !Number.isSafeInteger(start) ||
    start < 946684800000 ||
    start > Date.now() + 60000 ||
    !Number.isInteger(offset) ||
    Math.abs(offset) > 840 ||
    !Number.isInteger(seconds) ||
    seconds < 1 ||
    seconds > 86400
  )
    return 400;
  const token = await request('https://www.strava.com/oauth/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id, client_secret, code, grant_type: 'authorization_code' }),
    signal: AbortSignal.timeout(10000),
  });
  if (!token.ok) return 403;
  const { access_token } = await token.json();
  if (!access_token) return 403;
  const activity = await request('https://www.strava.com/api/v3/activities', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + access_token },
    body: new URLSearchParams({
      name: 'MFIT training',
      sport_type: 'WeightTraining',
      start_date_local: new Date(start - offset * 60000).toISOString().slice(0, 19) + 'Z',
      elapsed_time: String(seconds),
    }),
    signal: AbortSignal.timeout(15000),
  });
  return activity.ok ? 201 : 502;
}
module.exports = { callback, create };
