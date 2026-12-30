import React, { useState } from 'react';
import { publishGroups } from './community';
import { auth, db } from '../config/firebase';
import { Button, Label } from '../training/ui';
import { useDiary, Card } from './ui';
import { dayKey } from '../utils/training';
import { useAccountSync } from '../sync/AccountSync';

export function Sync() {
  const { status, refresh, verified } = useAccountSync();
  return (
    <Card>
      <Label bold>Account sync · {status}</Label>
      <Label muted>
        {verified
          ? 'Plans, diary, water, weigh-ins and workouts sync automatically. Photos and Health imports stay on this device.'
          : 'Sign in with a verified MFIT account to sync. Guest data stays on this device.'}
      </Label>
      {auth?.currentUser && (
        <Button onPress={refresh}>{verified ? 'Reconnect' : 'Check verification'}</Button>
      )}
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
        Share your membership and daily check-in status to contribute to aggregate counts. Refresh
        after joining or leaving.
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
