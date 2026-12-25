import { reminderIds } from '../utils/reminders';
import Storage from '@react-native-async-storage/async-storage';
export async function clearProfile(uid) {
  const keys = (await Storage.getAllKeys()).filter((k) => k.startsWith('@mfit/' + uid + '/'));
  const stored = await Storage.getItem('@mfit/' + uid + '/reminder');
  const meals = await Storage.getItem('@mfit/' + uid + '/mealReminder');
  for (const id of [...reminderIds(stored), ...reminderIds(meals)])
    await require('expo-notifications')
      .cancelScheduledNotificationAsync(id)
      .catch(() => {});
  if (keys.length) await Storage.multiRemove(keys);
}
