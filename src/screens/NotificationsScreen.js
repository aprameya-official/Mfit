import { useFoodLog } from '../context/FoodLogContext';
import { replaceSchedule, reminderCalendar } from '../utils/reminders';
import { useWords } from '../training/language';
import React, { useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import { Page, Label, Button, line } from '../training/ui';
import { useLocalKey } from '../context/local';
import Storage from '@react-native-async-storage/async-storage';
import { useOnboarding } from '../context/OnboardingContext';
export default function NotificationsScreen({ navigation: n, route, onFinish }) {
  const nutrition = route?.params?.nutrition;
  const user = useOnboarding();
  const { options, configure } = useFoodLog();
  const prefs = nutrition ? options.reminders || {} : user.prefs;
  const updatePrefs = nutrition ? (reminders) => configure({ reminders }) : user.updatePrefs;
  const translate = useWords();
  const [days, choose] = useState(prefs.reminderDays || [2, 3, 4, 5, 6, 7, 1]);
  const key = useLocalKey(nutrition ? 'mealReminder' : 'reminder');
  const [hour, set] = useState(prefs.reminderHour ?? 8),
    [minute, setMinute] = useState(prefs.reminderMinute ?? 0),
    [busy, wait] = useState(false);
  const [status, report] = useState('');
  function download() {
    try {
      const file = new Blob(
        [
          reminderCalendar(days, hour, minute)
            .replace('UID:training-', nutrition ? 'UID:meals-' : 'UID:training-')
            .replace('MFIT workout', nutrition ? 'MFIT meal log' : 'MFIT workout')
            .replace('Time to train', nutrition ? 'Log your meals' : 'Time to train'),
        ],
        {
          type: 'text/calendar;charset=utf-8',
        },
      );
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = nutrition ? 'MFIT-meals.ics' : 'MFIT-training.ics';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      updatePrefs({ reminderDays: days, reminderHour: hour, reminderMinute: minute });
      report('Import the downloaded file in your calendar to activate reminders.');
    } catch {
      report('Could not download. Check the selected time and browser permissions.');
    }
  }
  async function schedule(on) {
    wait(true);
    try {
      const api = require('expo-notifications');
      if (on) {
        if (Platform.OS === 'android')
          await api.setNotificationChannelAsync('training', {
            name: 'Workout reminders',
            importance: api.AndroidImportance.DEFAULT,
          });
        const permission = await api.requestPermissionsAsync();
        if (!permission.granted)
          return Alert.alert(
            'Notifications are off',
            'Allow notifications for MFIT in device settings.',
          );
      }
      await replaceSchedule(
        Storage,
        key,
        api,
        on ? days : [],
        hour,
        minute,
        nutrition
          ? 'Check in and log your meals.'
          : translate('Ready to train? Open your next workout.'),
      );
      updatePrefs({ reminderDays: days, reminderHour: hour, reminderMinute: minute });
      Alert.alert(on ? 'Reminder scheduled' : 'Reminder removed');
      if (onFinish) await onFinish();
      else n.goBack();
    } catch {
      Alert.alert('Could not update reminders', 'Try again in an installed MFIT build.');
    } finally {
      wait(false);
    }
  }
  return (
    <Page title={nutrition ? 'Tracking reminders' : 'Workout reminders'} back={() => n.goBack()}>
      {Platform.OS === 'web' && (
        <Label muted>
          Choose your weekly schedule and import it into your calendar. Manage alerts and changes in your
          calendar app.
        </Label>
      )}
      <Label muted>Reminder days · local device time</Label>
      <View style={{ ...line, flexWrap: 'wrap', gap: 6 }}>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, i) => {
          const day = ((i + 1) % 7) + 1;
          return (
            <Button
              key={day}
              active={days.includes(day)}
              onPress={() => choose(days.includes(day) ? days.filter((d) => d !== day) : [...days, day])}
            >
              {label}
            </Button>
          );
        })}
      </View>
      <Label size={42} bold>
        {String(hour).padStart(2, '0')}:{String(minute).padStart(2, '0')}
      </Label>
      {[
        [hour, set, 24, 1, 'Hour'],
        [minute, setMinute, 60, 5, 'Minute'],
      ].map(([v, fn, max, step, name]) => (
        <View key={name} style={line}>
          <Label style={{ flex: 1 }}>{name}</Label>
          <Button label={'Earlier ' + name} icon="remove" onPress={() => fn((v + max - step) % max)} />
          <Button label={'Later ' + name} icon="add" onPress={() => fn((v + step) % max)} />
        </View>
      ))}
      {Platform.OS === 'web' ? (
        <>
          <Button primary icon="calendar-outline" disabled={!days.length} onPress={download}>
            Download calendar
          </Button>
          {!!status && <Label accessibilityLiveRegion="polite">{status}</Label>}
        </>
      ) : (
        <>
          <Button primary disabled={busy || !days.length} onPress={() => schedule(true)}>
            Set reminder
          </Button>
          {!onFinish && (
            <Button disabled={busy} onPress={() => schedule(false)}>
              Turn off
            </Button>
          )}
        </>
      )}
      {!!onFinish && (
        <Button onPress={onFinish} disabled={busy}>
          {status ? 'Continue to my plan' : 'Skip for now'}
        </Button>
      )}
    </Page>
  );
}
