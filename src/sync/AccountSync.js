import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import Storage from '@react-native-async-storage/async-storage';
import {
  collection,
  doc,
  onSnapshot,
  writeBatch,
  serverTimestamp,
  getDocFromServer,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { useAuth } from '../context/AuthContext';
import { useFoodLog } from '../context/FoodLogContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { useOnboarding } from '../context/OnboardingContext';
import { toRows, fromRows, projectPlan } from './records';
import { milestones } from '../nutrition/model';
import { syncRecords } from '../nutrition/cloud';

const Context = React.createContext({});
export const useAccountSync = () => useContext(Context);
const active = new Map();
export function stopSync(uid) {
  active.get(uid)?.();
}
function connect(uid, latest, apply, notify) {
  const key = '@mfit/' + uid + '/sync-v1';
  const ref = collection(db, 'users', uid, 'plannerRecords');
  let stopped = false,
    ready = false,
    writing = false,
    pending = new Map(),
    prev = toRows(latest.current),
    timer,
    unsubscribe;
  let queue = Promise.resolve(),
    initialized = false,
    failed = false;
  const valid = () => !stopped && auth.currentUser?.uid === uid;
  const status = (s) => {
    if (valid()) notify(s);
  };
  const persist = () => {
    const str = JSON.stringify({ initialized, pending: [...pending] });
    queue = queue
      .then(() => Storage.setItem(key, str))
      .catch(() => {
        failed = true;
        status('Storage error');
      });
    return queue;
  };
  function change() {
    if (!valid()) return;
    const next = toRows(latest.current);
    for (const k of new Set([...prev.keys(), ...next.keys()]))
      if (prev.get(k) !== next.get(k)) pending.set(k, next.get(k) ?? null);
    prev = next;
    if (!pending.size) return;
    status('Changes queued');
    if (loaded) {
      persist();
      clearTimeout(timer);
      timer = setTimeout(flush, 180);
    }
  }
  async function flush() {
    if (!valid() || !ready || writing || !pending.size) return;
    writing = true;
    try {
      while (valid() && pending.size) {
        await queue;
        if (!valid()) return;
        const group = [];
        let size = 0;
        for (const row of pending) {
          size += row[1]?.length || 0;
          if (group.length && (group.length === 300 || size > 1900000)) break;
          group.push(row);
        }
        const batch = writeBatch(db);
        for (const [k, data] of group) {
          const target = doc(ref, k);
          if (data === null) batch.delete(target);
          else batch.set(target, { v: 1, data, updatedAt: serverTimestamp() });
        }
        await batch.commit();
        if (!valid()) return;
        for (const [k, data] of group) if (pending.get(k) === data) pending.delete(k);
        await persist();
      }
      status(failed ? 'Storage error' : 'Synced');
    } catch {
      status('Sync paused');
    } finally {
      writing = false;
    }
  }
  let loaded = false;
  async function start() {
    try {
      const saved = JSON.parse(await Storage.getItem(key));
      if (!valid()) return;
      initialized = !!saved?.initialized;
      pending = new Map([...(saved?.pending || []), ...pending]);
      loaded = true;
      if (pending.size) persist();
      let legacy = null;
      if (!initialized) {
        const user = (await getDocFromServer(doc(db, 'users', uid))).data();
        if (!valid()) return;
        if (user?.diaryCopy) legacy = JSON.parse(user.diaryCopy);
      }
      unsubscribe = onSnapshot(
        ref,
        { includeMetadataChanges: true },
        (snap) => {
          if (!valid() || snap.metadata.hasPendingWrites) return;
          if (snap.metadata.fromCache) {
            status('Offline · queued');
            return;
          }
          try {
            const rows = new Map();
            snap.forEach((d) => {
              const { v, data } = d.data();
              if (v !== 1 || typeof data !== 'string') throw Error('Unsupported version');
              rows.set(d.id, data);
            });
            const local = latest.current;
            if (!initialized) {
              // Import older device history once. Never replay a stale backup over
              // a record that another device already changed or removed.
              const first = !rows.has('pref_import_v1');
              const initial = { ...local };
              if (first && legacy)
                Object.assign(
                  initial,
                  syncRecords(local, legacy, JSON.parse(local.options.syncBase || '{}')),
                );
              if (first && !local.prefs.schedule && local.prefs.generatedPlan)
                initial.prefs = { ...local.prefs, schedule: projectPlan(local.prefs) };
              const base = local.options.syncBase
                ? toRows({ ...local, ...JSON.parse(local.options.syncBase) })
                : new Map();
              for (const [k, data] of toRows(initial)) {
                if (rows.has(k) || pending.has(k)) continue;
                if (
                  !first &&
                  (base.has(k) || !/^(entry_|routine_|pref_(water|weight|session)_)/.test(k))
                )
                  continue;
                pending.set(k, data);
              }
              if (first) pending.set('pref_import_v1', 'true');
              initialized = true;
            }
            for (const [k, v] of pending) v === null ? rows.delete(k) : rows.set(k, v);
            const next = fromRows(rows, local);
            const mapped = toRows(next);
            if (
              mapped.size !== prev.size ||
              [...mapped].some(([k, v]) => prev.get(k) !== v) ||
              JSON.stringify(next.workouts) !== JSON.stringify(local.workouts)
            ) {
              // Synced history should not replay old celebrations over the diary.
              const earned = milestones(
                next.logs,
                next.waterLogs,
                next.weightLogs,
                { ...next.options, targets: next.prefs.nutritionTargets || {} },
                next.workouts,
              ).earned;
              next.options.seen = [
                ...new Set([...(next.options.seen || []), ...earned.map((b) => b.name)]),
              ];
              prev = mapped;
              latest.current = next;
              apply(next);
            }
            ready = true;
            persist();
            status(pending.size ? 'Changes queued' : failed ? 'Storage error' : 'Synced');
            flush();
          } catch (e) {
            if (__DEV__)
              console.warn(
                'Synchronization failed',
                e.name,
                e.stack?.split('\n').slice(1, 4).join(' '),
              );
            status('Check saved data');
          }
        },
        () => status('Sync paused'),
      );
    } catch {
      status('Sync paused');
    }
  }
  function stop() {
    stopped = true;
    clearTimeout(timer);
    unsubscribe?.();
    if (active.get(uid) === stop) active.delete(uid);
  }
  active.get(uid)?.();
  active.set(uid, stop);
  start();
  return { change, stop };
}
export function AccountSync({ children }) {
  const { currentUser } = useAuth(),
    food = useFoodLog(),
    training = useWorkoutLog(),
    profile = useOnboarding();
  const [status, notify] = useState('Connecting…'),
    [generation, retry] = React.useReducer((n) => n + 1, 0);
  const [verified, setVerified] = useState(!!currentUser?.emailVerified);
  const uid = !currentUser?.guest && currentUser?.uid;
  const enabled =
    uid &&
    verified &&
    profile.isLoaded &&
    !food.storageError &&
    !training.storageError &&
    !profile.storageError;
  const latest = useRef(),
    connection = useRef();
  const { logs, waterLogs, weightLogs, options } = food;
  useLayoutEffect(() => {
    latest.current = {
      logs,
      waterLogs,
      weightLogs,
      options,
      prefs: profile.prefs,
      workouts: training.logs,
    };
    connection.current?.change();
  }, [logs, waterLogs, weightLogs, options, profile.prefs, training.logs]);
  async function refresh() {
    if (!uid) return;
    try {
      await currentUser.reload();
      await currentUser.getIdToken(true);
      setVerified(currentUser.emailVerified);
      retry();
    } catch {
      notify('Sync paused');
    }
  }
  useEffect(() => {
    if (!enabled) return;
    notify('Connecting…');
    const c = (connection.current = connect(
      uid,
      latest,
      (next) => {
        profile.receive(next.prefs);
        food.receive(next);
        training.receive(next.workouts);
      },
      notify,
    ));
    return () => {
      connection.current = null;
      c.stop();
    };
  }, [uid, enabled, generation]);
  useEffect(() => {
    if (!uid) return;
    const reconnect = () => {
      if (!verified || status === 'Sync paused') refresh();
    };
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') reconnect();
    });
    const timer = status === 'Sync paused' ? setTimeout(reconnect, 30000) : null;
    globalThis.addEventListener?.('online', reconnect);
    return () => {
      clearTimeout(timer);
      sub.remove();
      globalThis.removeEventListener?.('online', reconnect);
    };
  }, [uid, verified, status]);
  const label = !uid
    ? 'Device only'
    : !verified
      ? 'Verify email'
      : !enabled
        ? 'Check local storage'
        : status;
  return (
    <Context.Provider value={{ status: label, refresh, verified }}>{children}</Context.Provider>
  );
}
