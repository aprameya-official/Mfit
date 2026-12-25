import React, { useEffect, useState } from 'react';
import { View, AppState } from 'react-native';
import { apple } from '../services/companion';
import { Label, Button } from '../training/ui';
import { useTheme } from '../context/ThemeContext';

export default function HealthAccess() {
  const { theme: t } = useTheme();
  const [status, show] = useState('checking'),
    [busy, lock] = useState(false);
  useEffect(() => {
    if (!apple?.healthStatus) return;
    let live = true;
    const refresh = () =>
      apple
        .healthStatus()
        .then((v) => {
          if (live) show(v);
        })
        .catch(() => {
          if (live) show('error');
        });
    refresh();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  async function request() {
    lock(true);
    try {
      show(await apple.authorizeHealth());
    } catch {
      show('error');
    } finally {
      lock(false);
    }
  }
  if (!apple?.healthStatus) return null;
  return (
    <View style={{ backgroundColor: t.surface, padding: 16, borderRadius: 20, gap: 12 }}>
      <Label size={18} bold>
        Apple Health
      </Label>
      <Label muted>
        Save completed workouts individually. MFIT only requests permission to write workouts.
      </Label>
      <Label accessibilityLiveRegion="polite" color={status === 'allowed' ? t.primary : t.textSecondary}>
        {
          {
            checking: 'Checking permissions…',
            denied:
              'In Health, open your profile, choose Apps and Services, then MFIT and allow Workouts.',
            allowed: 'Connected for workout exports',
            undecided: 'Permission has not been requested.',
            unavailable: 'Health is unavailable on this device.',
            error: 'Could not check permission. Try again.',
          }[status]
        }
      </Label>
      {['undecided', 'error'].includes(status) && (
        <Button icon="heart-outline" onPress={request} disabled={busy}>
          Connect Apple Health
        </Button>
      )}
    </View>
  );
}
