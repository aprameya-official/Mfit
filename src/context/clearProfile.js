import Storage from '@react-native-async-storage/async-storage';
export async function clearProfile(uid) {
  const keys = (await Storage.getAllKeys()).filter((k) => k.startsWith('@mfit/' + uid + '/'));
  const id = await Storage.getItem('@mfit/' + uid + '/reminder');
  if (id)
    await require('expo-notifications')
      .cancelScheduledNotificationAsync(id)
      .catch(() => {});
  if (keys.length) await Storage.multiRemove(keys);
}
