const { mergeDiary } = require('./model');
const { mergeWorkouts } = require('../utils/mergeLogs');

// Compare to this device's last successful sync, including when a record no longer exists.
const encode = (v) =>
  JSON.stringify(v, (k, value) =>
    ['photo', 'image', 'gifUrl', 'poster'].includes(k) ? undefined : value,
  );
function reconcile(local, remote, base) {
  const result = {};
  for (const k of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    const l = local[k],
      r = remote[k],
      b = base[k];
    const changed = encode(l) !== encode(b);
    const value = changed ? l : r;
    if (value !== undefined) result[k] = !changed && l?.photo ? { ...value, photo: l.photo } : value;
  }
  return result;
}
function byId(entries = []) {
  return Object.fromEntries(entries.map((e) => [e.id, e]));
}
function syncRecords(local, incoming, previous = {}) {
  const remote = mergeDiary({}, incoming);
  const logs = {};
  for (const d of new Set([...Object.keys(local.logs), ...Object.keys(remote.logs)])) {
    const day = reconcile(byId(local.logs[d]), byId(remote.logs[d]), byId(previous.logs?.[d]));
    if (Object.keys(day).length)
      logs[d] = Object.values(day).sort((a, b) => (a.created || 0) - (b.created || 0));
  }
  const workouts = Object.values(
    reconcile(
      byId(local.workouts),
      byId(mergeWorkouts([], incoming.workouts || [])),
      byId(previous.workouts),
    ),
  );
  return {
    logs,
    workouts: workouts.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)),
    waterLogs: reconcile(local.waterLogs, remote.waterLogs, previous.waterLogs || {}),
    weightLogs: reconcile(local.weightLogs, remote.weightLogs, previous.weightLogs || {}),
  };
}
async function syncCloud(db, uid, local, base) {
  const { doc, runTransaction } = require('firebase/firestore');
  const ref = doc(db, 'users', uid);
  return runTransaction(db, async (tx) => {
    const snapshot = await tx.get(ref);
    const copy = snapshot.data()?.diaryCopy;
    const merged = syncRecords(local, JSON.parse(copy || '{}'), copy && base ? JSON.parse(base) : {});
    const json = encode(merged);
    if (json.length > 500000) throw Error('size');
    tx.set(ref, { diaryCopy: json }, { merge: true });
    return { merged, json };
  });
}
module.exports = { syncRecords, syncCloud, encode };
