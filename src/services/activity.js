import { Platform } from 'react-native';
import * as Crypto from 'expo-crypto';
import * as Browser from 'expo-web-browser';
import * as Sharing from 'expo-sharing';
import * as Files from 'expo-file-system/legacy';
import { workoutTimes, tcx } from '../utils/companion';

const endpoint = process.env.EXPO_PUBLIC_STRAVA_URL;
const client = process.env.EXPO_PUBLIC_STRAVA_CLIENT_ID;
export const hasStrava =
  Platform.OS !== 'web' && endpoint?.startsWith('https://') && /^\d+$/.test(client);
export async function postActivity(entry) {
  const { start, seconds } = workoutTimes(entry);
  const state = Crypto.randomUUID();
  const callback = 'mfittraining://strava';
  const query = new URLSearchParams({
    client_id: client,
    redirect_uri: endpoint,
    response_type: 'code',
    scope: 'activity:write',
    approval_prompt: 'force',
    state,
  });
  const auth = await Browser.openAuthSessionAsync(
    'https://www.strava.com/oauth/authorize?' + query,
    callback,
  );
  if (auth.type !== 'success') return false;
  const url = new URL(auth.url);
  const code = url.searchParams.get('code');
  if (
    url.protocol !== 'mfittraining:' ||
    url.hostname !== 'strava' ||
    url.searchParams.get('state') !== state ||
    !code
  )
    return false;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 35000);
  try {
    const result = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, start, seconds, offset: new Date(start).getTimezoneOffset() }),
    });
    if (!result.ok) throw Error('Check Strava before retrying.');
    return true;
  } finally {
    clearTimeout(timer);
  }
}
export async function exportActivity(entry) {
  const data = tcx(entry),
    name = 'MFIT-' + workoutTimes(entry).start + '.tcx';
  if (Platform.OS === 'web') {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/xml' }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  } else {
    const uri = Files.cacheDirectory + name;
    await Files.writeAsStringAsync(uri, data);
    try {
      await Sharing.shareAsync(uri, { mimeType: 'application/xml', UTI: 'public.xml' });
    } finally {
      await Files.deleteAsync(uri, { idempotent: true });
    }
  }
}
