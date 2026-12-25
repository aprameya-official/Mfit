import React, { useState } from 'react';
import { doc, runTransaction, deleteField, updateDoc, setDoc } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { auth, db, app } from '../config/firebase';
import { confirmAction } from '../training/confirm';
import { Button, Label } from '../training/ui';
import { useDiary, Card } from './ui';
import { useFoodLog } from '../context/FoodLogContext';
import { dayKey } from '../utils/training';
import { mergeDiary } from './model';

export function Sync() {
  const { logs, waterLogs, weightLogs, mergeLocal, options, configure } = useFoodLog();
  const [busy, set] = useState(false),
    [status, say] = useState('');
  const user = auth?.currentUser;
  if (!user?.emailVerified)
    return (
      <Label muted>
        Nutrition sync is optional and requires a verified account. Guest entries stay on this device.
      </Label>
    );
  async function run(remove) {
    set(true);
    try {
      const ref = doc(db, 'users', user.uid);
      if (remove) {
        await updateDoc(ref, { diaryCopy: deleteField() });
        configure({ synced: null });
        say('Remote copy removed.');
      } else {
        const local = { logs, waterLogs, weightLogs };
        const merged = await runTransaction(db, async (tx) => {
          const snapshot = await tx.get(ref);
          const result = mergeDiary(local, JSON.parse(snapshot.data()?.diaryCopy || '{}'));
          const json = JSON.stringify(result, (k, v) => (k === 'photo' ? undefined : v));
          if (json.length > 500000) throw Error('size');
          tx.set(ref, { diaryCopy: json }, { merge: true });
          return result;
        });
        mergeLocal(merged);
        configure({ synced: Date.now() });
        say('Diary synchronized.');
      }
    } catch (e) {
      say(
        e.message === 'size'
          ? 'Diary too large for a single sync. Your local entries remain.'
          : 'Unable to sync. Check your account and connection.',
      );
    } finally {
      set(false);
    }
  }
  return (
    <Card>
      <Label bold>Sync data</Label>
      <Label muted>
        Merge meals, water and weight with your private Firebase profile. Photos, steps and Apple Health
        data stay on your device. This device wins conflicts. Deleted entries can return from a previous
        backup.
      </Label>
      {options.synced && <Label muted>Last sync · {new Date(options.synced).toLocaleString()}</Label>}
      <Button
        disabled={busy}
        onPress={() =>
          confirmAction(
            'Sync diary?',
            'Upload your food, water and weight history and import missing entries?',
            [{ text: 'Cancel' }, { text: 'Sync', onPress: () => run(false) }],
          )
        }
      >
        Sync data
      </Button>
      <Button
        disabled={busy}
        onPress={() =>
          confirmAction('Remove cloud diary?', 'Keep this device’s copy.', [
            { text: 'Cancel' },
            { text: 'Remove', onPress: () => run(true) },
          ])
        }
      >
        Remove cloud copy
      </Button>
      {!!status && <Label>{status}</Label>}
    </Card>
  );
}
export function Participation() {
  const { options } = useDiary();
  const [busy, set] = useState(false),
    [status, say] = useState('');
  const user = auth?.currentUser;
  if (!user?.emailVerified) return null;
  async function refresh(clear) {
    set(true);
    try {
      const groups = clear ? [] : options.groups || [];
      const utc = new Date().toISOString().slice(0, 10);
      const challengeIds = groups.flatMap((g) =>
        g.dates.includes(dayKey()) ? [g.id, g.id + '_' + utc] : [g.id],
      );
      await setDoc(doc(db, 'users', user.uid), { challengeIds }, { merge: true });
      if (!groups.length) return say('Participation removed from group counts.');
      const read = httpsCallable(getFunctions(app), 'challengeStats', { timeout: 12000 });
      const stats = await Promise.all(
        groups.map(async (g) => {
          const result = await read({ group: g.id });
          return (
            g.title +
            ' · ' +
            result.data.members +
            ' members · ' +
            result.data.checkins +
            ' checked in today (UTC)'
          );
        }),
      );
      say(stats.join('\n'));
    } catch {
      say('Counts unavailable. If membership was saved you can still remove it below.');
    } finally {
      set(false);
    }
  }
  return (
    <Card>
      <Label bold>Community participation</Label>
      <Label muted>
        Publish your current groups and check-in status to your private profile to contribute to
        aggregate counts. Refresh after joining or leaving.
      </Label>
      <Button disabled={busy} onPress={() => refresh(false)}>
        Publish & refresh counts
      </Button>
      <Button disabled={busy} onPress={() => refresh(true)}>
        Stop sharing counts
      </Button>
      {!!status && <Label>{status}</Label>}
    </Card>
  );
}
