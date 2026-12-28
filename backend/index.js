const { initializeApp } = require('firebase-admin/app');
const { getAppCheck } = require('firebase-admin/app-check');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret, defineString } = require('firebase-functions/params');
const { lookupFood, lookupScan, FoodLookupError, takeAIQuota } = require('./foodSearch');
initializeApp();
const key = defineSecret('GEMINI_API_KEY');
const model = defineString('GEMINI_MODEL', { default: 'gemini-3.5-flash-lite' });
const origins = defineString('MFIT_WEB_ORIGINS', { default: '' });
exports.planner = onRequest(
  { region: 'asia-south1', secrets: [key], maxInstances: 3, timeoutSeconds: 65 },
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
      res.set('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Firebase-AppCheck');
      res.set('Access-Control-Allow-Methods', 'POST');
      if (req.method === 'OPTIONS') return res.sendStatus(204);
    }
    if (req.method !== 'POST') return res.sendStatus(405);
    const jwt = req.get('Authorization')?.match(/^Bearer (.+)$/)?.[1];
    const token=req.get('X-Firebase-AppCheck');
    if (!jwt || !token) return res.sendStatus(401);
    let user;
    try {
      await getAppCheck().verifyToken(token);
      user = await getAuth().verifyIdToken(jwt, true);
    } catch {
      return res.sendStatus(401);
    }
    if (!user.email_verified) return res.sendStatus(403);
    if (!req.is('application/json') || req.rawBody.length > 5_000_000) return res.sendStatus(413);
    if (req.body?.action === 'foodSearch' || req.body?.action === 'foodScan') {
      const scan=req.body.action==='foodScan';
      if (!scan && req.rawBody.length > 2048) return res.sendStatus(413);
      const lookup=scan ? lookupScan : lookupFood;
      try {
        return res.json(
          await lookup(getFirestore(), user.uid, req.body, {
            key: key.value(),
            model: model.value(),
          }),
        );
      } catch (error) {
        if (error instanceof FoodLookupError) {
          return res.status(error.status).json({ reason: error.message });
        }
        return res.sendStatus(502);
      }
    }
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
      const ok = await takeAIQuota(getFirestore(), user.uid);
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
