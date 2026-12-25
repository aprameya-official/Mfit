import React, { useState } from 'react';
import { doc, deleteField, updateDoc } from 'firebase/firestore';
import { publishGroups } from './community';
import { auth, db } from '../config/firebase';
import { confirmAction } from '../training/confirm';
import { Button, Label } from '../training/ui';
import { useDiary, Card } from './ui';
import { useFoodLog } from '../context/FoodLogContext';
import { dayKey } from '../utils/training';
import { syncCloud } from './cloud';
import { useWorkoutLog } from '../context/WorkoutLogContext';

export function Sync() {
  const { logs: workouts, restoreWorkouts } = useWorkoutLog();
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
        configure({ synced: null, syncBase: null });
        say('Remote copy removed.');
      } else {
        const local = { logs, waterLogs, weightLogs, workouts };
        const { merged, json } = await syncCloud(db, user.uid, local, options.syncBase);
        if (auth.currentUser?.uid !== user.uid) return;
        await restoreWorkouts(merged.workouts, workouts);
        mergeLocal(merged, local);
        configure({ synced: Date.now(), syncBase: json });
        say('Diary and workouts synchronized.');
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
        Sync meals, water, weight and completed workouts on demand. Edits and deletions since your last
        sync are included. This device wins conflicts. Photos and Apple Health imports stay local.
      </Label>
      {options.synced && <Label muted>Last sync · {new Date(options.synced).toLocaleString()}</Label>}
      <Button
        disabled={busy}
        onPress={() =>
          confirmAction(
            'Sync diary?',
            'Merge meals, water, weight and completed workouts with your account? This includes edits and deletions on either device.',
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
      const result = await publishGroups(db, user.uid, groups, dayKey());
      if (!groups.length) return say('Participation removed from group counts.');
      const stats = result.map(
        (row, i) =>
          groups[i].title +
          ' · ' +
          row.members +
          ' members · ' +
          row.checkins +
          ' checked in today (UTC)',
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
        Share your membership and daily check-in status to contribute to aggregate counts. Refresh after
        joining or leaving.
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
