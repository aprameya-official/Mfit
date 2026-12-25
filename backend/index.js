const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret, defineString } = require('firebase-functions/params');
initializeApp();
const key = defineSecret('GEMINI_API_KEY');
const model = defineString('GEMINI_MODEL', { default: 'gemini-3.5-flash-lite' });
const origins = defineString('MFIT_WEB_ORIGINS', { default: '' });
exports.planner = onRequest(
  { secrets: [key], maxInstances: 3, timeoutSeconds: 65 },
  async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const origin = req.get('Origin');
    if (
      origin &&
      origins
        .value()
        .split(',')
        .map((s) => s.trim())
        .includes(origin)
    ) {
      res.vary('Origin');
      res.set('Access-Control-Allow-Origin', origin);
      res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.set('Access-Control-Allow-Methods', 'POST');
      if (req.method === 'OPTIONS') return res.sendStatus(204);
    }
    if (req.method !== 'POST') return res.sendStatus(405);
    const jwt = req.get('Authorization')?.match(/^Bearer (.+)$/)?.[1];
    if (!jwt) return res.sendStatus(401);
    let user;
    try {
      user = await getAuth().verifyIdToken(jwt, true);
    } catch {
      return res.sendStatus(401);
    }
    if (!user.email_verified) return res.sendStatus(403);
    if (!req.is('application/json') || req.rawBody.length > 5_000_000) return res.sendStatus(413);
    const parts = req.body?.contents?.[0]?.parts;
    if (
      !Array.isArray(parts) ||
      !parts.length ||
      parts.length > 2 ||
      !parts.every(
        (p) =>
          typeof p?.text === 'string' ||
          (p?.inlineData?.mimeType === 'image/jpeg' && typeof p.inlineData.data === 'string'),
      )
    )
      return res.sendStatus(400);
    try {
      const db = getFirestore(),
        day = new Date().toISOString().slice(0, 10);
      const ref = db.collection('plannerUsage').doc(user.uid);
      const ok = await db.runTransaction(async (tx) => {
        const usage = (await tx.get(ref)).data();
        const count = usage?.day === day ? usage.count : 0;
        if (count >= 40) return false;
        tx.set(ref, { day, count: count + 1 });
        return true;
      });
      if (!ok) return res.sendStatus(429);
      const body = {
        contents: [
          {
            parts: parts.map((p) =>
              typeof p.text === 'string'
                ? { text: p.text }
                : { inlineData: { mimeType: 'image/jpeg', data: p.inlineData.data } },
            ),
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.5,
          maxOutputTokens: 16384,
        },
      };
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model.value())}:generateContent`,
        {
          method: 'POST',
          headers: { 'x-goog-api-key': key.value(), 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(55000),
        },
      );
      if (!response.ok) return res.sendStatus(response.status === 429 ? 429 : 502);
      res.json(await response.json());
    } catch {
      res.sendStatus(502);
    }
  },
);

const strava = require('./strava');
const stravaSecret = defineSecret('STRAVA_CLIENT_SECRET');
const stravaId = defineString('STRAVA_CLIENT_ID', { default: '' });
exports.strava = onRequest(
  { secrets: [stravaSecret], maxInstances: 2, timeoutSeconds: 35 },
  async (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.set('Referrer-Policy', 'no-referrer');
    if (req.method === 'GET') {
      const url = strava.callback(req.query);
      return url ? res.redirect(302, url) : res.sendStatus(400);
    }
    if (req.method !== 'POST' || !req.is('application/json') || req.rawBody.length > 1024)
      return res.sendStatus(400);
    try {
      if (!stravaId.value() || !stravaSecret.value()) return res.sendStatus(503);
      return res.sendStatus(await strava.create(req.body, stravaId.value(), stravaSecret.value()));
    } catch {
      return res.sendStatus(502);
    }
  },
);

// Read only aggregate participation. No member profiles or food logs leave the server.
const { onCall, HttpsError } = require('firebase-functions/v2/https');
exports.challengeStats = onCall({ maxInstances: 3 }, async ({ auth, data }) => {
  if (!auth?.token.email_verified) throw new HttpsError('unauthenticated', 'Verify your account first.');
  if (typeof data?.group !== 'string' || !/^(club[0-4]|[a-f0-9-]{36})$/i.test(data.group))
    throw new HttpsError('invalid-argument', 'Invalid group');
  const db = getFirestore(),
    profile = await db.doc('users/' + auth.uid).get();
  if (!profile.get('challengeIds')?.includes(data.group))
    throw new HttpsError('permission-denied', 'Join before requesting counts.');
  const counts = await Promise.all(
    [data.group, data.group + '_' + new Date().toISOString().slice(0, 10)].map((key) =>
      db.collection('users').where('challengeIds', 'array-contains', key).count().get(),
    ),
  );
  return { members: counts[0].data().count, checkins: counts[1].data().count };
});
