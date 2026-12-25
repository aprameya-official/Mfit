import HealthAccess from '../components/HealthAccess';
import React, { useState } from 'react';
import { View, Linking, Platform } from 'react-native';
import { Label, Button, Page } from '../training/ui';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { useOnboarding } from '../context/OnboardingContext';
import { useTheme } from '../context/ThemeContext';
import { apple } from '../services/companion';
import { workoutTimes } from '../utils/companion';
import { exportActivity, postActivity, hasStrava } from '../services/activity';
import { confirmAction } from '../training/confirm';
import { useLocalKey } from '../context/local';
import Storage from '@react-native-async-storage/async-storage';

export default function Connections({ navigation: n, route }) {
  const { logs } = useWorkoutLog(),
    { prefs, updatePrefs } = useOnboarding(),
    { theme: t } = useTheme();
  const [index, choose] = useState(
    Math.max(
      0,
      logs.findIndex((e) => e.id === route.params?.id),
    ),
  );
  const [message, say] = useState(''),
    [busy, set] = useState(false);
  const entry = logs[index],
    prefix = useLocalKey('exports/');
  async function run(action) {
    if (!entry || busy) return;
    set(true);
    say('');
    try {
      const key = prefix + action + '/' + entry.id;
      if (action !== 'File' && (await Storage.getItem(key))) {
        say('Already exported to ' + action + '.');
        return;
      }
      if (action === 'File') {
        await exportActivity(entry);
        if (Platform.OS === 'web') say('TCX file prepared. Check your downloads.');
        return;
      }
      const { start, seconds } = workoutTimes(entry);
      const ok =
        action === 'Strava'
          ? await postActivity(entry)
          : await apple.saveWorkout(start, seconds, entry.id);
      if (!ok) {
        say('Export canceled.');
        return;
      }
      await Storage.setItem(key, 'true');
      say('Saved to ' + action + '.');
    } catch {
      say('Could not confirm the export. Check the destination and permissions before trying again.');
    } finally {
      set(false);
    }
  }
  const card = { padding: 16, borderRadius: 20, gap: 12, backgroundColor: t.surface };
  return (
    <Page title="Connections" back={() => n.goBack()}>
      <View style={card}>
        <Label size={18} bold>
          Training reminders
        </Label>
        <Label muted>
          {Platform.OS === 'web'
            ? 'Export a weekly schedule to your calendar.'
            : 'Choose when this device should remind you to train.'}
        </Label>
        <Button icon="calendar-outline" onPress={() => n.navigate('Notifications')}>
          Workout reminders
        </Button>
      </View>
      <HealthAccess />
      {apple && (
        <View style={card}>
          <Label bold size={18}>
            Workout previews
          </Label>
          <Label muted>
            Show the next session and active set count on this device or your paired watch. Previews can
            be visible to others.
          </Label>
          {['widget', 'watch'].map((k) => (
            <Button
              key={k}
              active={!!prefs[k]}
              icon={k === 'widget' ? 'grid-outline' : 'watch-outline'}
              onPress={() => updatePrefs({ [k]: !prefs[k] })}
            >
              {(k === 'watch' ? 'Apple Watch' : 'Today widget') + (prefs[k] ? ' · On' : ' · Off')}
            </Button>
          ))}
          <Label muted>
            Add MFIT Today from your home screen or open MFIT on your paired watch. Watch rest timers run
            independently.
          </Label>
        </View>
      )}
      <View style={card}>
        <Label bold size={18}>
          Export a workout
        </Label>
        {!entry ? (
          <Label muted>Finish a workout to export it here.</Label>
        ) : (
          <>
            <Label bold>{entry.workoutName}</Label>
            <Label muted>
              {entry.date} · {entry.durationMin} min · {entry.totalSets || 0}{' '}
              {entry.totalSets === 1 ? 'set' : 'sets'}
            </Label>
            {logs.length > 1 && (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Button
                  disabled={busy || !index}
                  onPress={() => {
                    choose(index - 1);
                    say('');
                  }}
                >
                  Newer
                </Button>
                <Button
                  disabled={busy || index === logs.length - 1}
                  onPress={() => {
                    choose(index + 1);
                    say('');
                  }}
                >
                  Older
                </Button>
              </View>
            )}
            <View style={card}>
              <Label size={18} bold>
                Training reminders
              </Label>
              <Label muted>
                {Platform.OS === 'web'
                  ? 'Export a weekly schedule to your calendar.'
                  : 'Choose when this device should remind you to train.'}
              </Label>
              <Button icon="calendar-outline" onPress={() => n.navigate('Notifications')}>
                Workout reminders
              </Button>
            </View>
            {apple && (
              <Button
                disabled={busy}
                icon="heart"
                onPress={() =>
                  confirmAction(
                    'Save to Apple Health?',
                    'Write the start time and active duration as strength training.',
                    [{ text: 'Cancel' }, { text: 'Save', onPress: () => run('Apple Health') }],
                  )
                }
              >
                Save to Apple Health
              </Button>
            )}
            {hasStrava && (
              <Button
                disabled={busy}
                onPress={() =>
                  confirmAction(
                    'Post to Strava?',
                    'Share start time and duration as weight training with the visibility set in Strava.',
                    [{ text: 'Cancel' }, { text: 'Authorize', onPress: () => run('Strava') }],
                  )
                }
              >
                Post to Strava
              </Button>
            )}
            <Button primary disabled={busy} icon="download-outline" onPress={() => run('File')}>
              Export TCX file
            </Button>
            <Label muted>
              Includes time, duration and logged calories. No GPS or heart rate. Import support varies by
              service.
            </Label>
          </>
        )}
        {!!(busy || message) && (
          <Label accessibilityLiveRegion="polite">{busy ? 'Exporting…' : message}</Label>
        )}
      </View>
      {!hasStrava && (
        <Button
          icon="open-outline"
          onPress={() =>
            Linking.openURL('https://www.strava.com/upload/manual').catch(() =>
              say('Could not open Strava.'),
            )
          }
        >
          Log manually on Strava
        </Button>
      )}
      {Platform.OS === 'ios' && !apple && (
        <Label muted>Health, Watch and widgets require an MFIT native build.</Label>
      )}
    </Page>
  );
}
