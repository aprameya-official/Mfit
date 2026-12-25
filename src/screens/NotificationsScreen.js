import React, { useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import { Page, Label, Button, line } from '../training/ui';
import { useLocalKey } from '../context/local';
import Storage from '@react-native-async-storage/async-storage';
import { useOnboarding } from '../context/OnboardingContext';
export default function NotificationsScreen({ navigation: n }) {
  const { prefs, updatePrefs } = useOnboarding();
  const key = useLocalKey('reminder');
  const [hour, set] = useState(prefs.reminderHour ?? 8),
    [minute, setMinute] = useState(prefs.reminderMinute ?? 0),
    [busy, wait] = useState(false);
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
      const old = await Storage.getItem(key);
      if (old) await api.cancelScheduledNotificationAsync(old);
      if (on) {
        const id = await api.scheduleNotificationAsync({
          content: { title: 'MFIT', body: 'Ready to train? Open your next workout.' },
          trigger: { type: api.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: 'training' },
        });
        await Storage.setItem(key, id);
      } else await Storage.removeItem(key);
      updatePrefs({ reminderHour: hour, reminderMinute: minute });
      Alert.alert(on ? 'Reminder scheduled' : 'Reminder removed');
      n.goBack();
    } catch {
      Alert.alert('Could not update reminders', 'Try again in an installed MFIT build.');
    } finally {
      wait(false);
    }
  }
  return (
    <Page title="Workout reminders" back={() => n.goBack()}>
      {Platform.OS === 'web' ? (
        <Label>Set reminders in the iOS or Android app.</Label>
      ) : (
        <>
          <Label muted>Daily reminder on this device, in local time</Label>
          <Label size={42} bold>
            {String(hour).padStart(2, '0')}:{String(minute).padStart(2, '0')}
          </Label>
          {[
            [hour, set, 24, 1, 'Hour'],
            [minute, setMinute, 60, 5, 'Minute'],
          ].map(([v, fn, max, step, name]) => (
            <View key={name} style={line}>
              <Label style={{ flex: 1 }}>{name}</Label>
              <Button
                label={'Earlier ' + name}
                icon="remove"
                onPress={() => fn((v + max - step) % max)}
              />
              <Button label={'Later ' + name} icon="add" onPress={() => fn((v + step) % max)} />
            </View>
          ))}
          <Button primary disabled={busy} onPress={() => schedule(true)}>
            Set reminder
          </Button>
          <Button disabled={busy} onPress={() => schedule(false)}>
            Turn off
          </Button>
        </>
      )}
    </Page>
  );
}
