import React, { useState, useEffect } from 'react';
import { useIsFocused } from '@react-navigation/native';
import Storage from '@react-native-async-storage/async-storage';
import { useAuth } from '../context/AuthContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { useLocalKey } from '../context/local';
import { mergeWorkouts } from '../utils/mergeLogs';
import Sheet from './Sheet';
import { Button, Label } from './ui';

export default function GuestImport() {
  const { currentUser } = useAuth(),
    { logs, importGuest } = useWorkoutLog();
  const key = useLocalKey('guestImportAsked'),
    focused = useIsFocused();
  const [open, show] = useState(false),
    [busy, set] = useState(false),
    [failed, error] = useState(false);
  useEffect(() => {
    if (!currentUser || currentUser.guest) return;
    let active = true;
    (async () => {
      if (await Storage.getItem(key)) return;
      const incoming = JSON.parse((await Storage.getItem('@mfit/local-guest/@workout_logs')) || '[]');
      if (active && mergeWorkouts(logs, incoming).length > logs.length) show(true);
    })().catch(() => {});
    return () => {
      active = false;
    };
  }, [key, currentUser?.guest, logs]);
  function close() {
    show(false);
    Storage.setItem(key, '1').catch(() => {});
  }
  async function copy() {
    if (busy) return;
    set(true);
    error(false);
    try {
      await importGuest();
      close();
    } catch {
      error(true);
    } finally {
      set(false);
    }
  }
  if (!open || !focused) return null;
  return (
    <Sheet title="Add guest workouts?" close={busy ? () => {} : close}>
      <Label>
        Only add workouts if the guest history on this device belongs to you. A copy will stay in guest
        mode.
      </Label>
      {failed && <Label>Could not copy the workouts. Try again or import later from Profile.</Label>}
      <Button primary disabled={busy} onPress={copy}>
        {busy ? 'Copying…' : 'Add to my account'}
      </Button>
      <Button disabled={busy} onPress={close}>
        Not now
      </Button>
    </Sheet>
  );
}
