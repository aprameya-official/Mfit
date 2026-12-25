function reminderIds(text) {
  if (!text) return [];
  if (!text.startsWith('[')) return [text];
  const list = JSON.parse(text);
  return list.filter((x) => typeof x === 'string' && x.length);
}
async function replaceSchedule(storage, key, api, days, hour, minute, body) {
  const old = reminderIds(await storage.getItem(key)),
    created = [];
  const cancel = (id) => api.cancelScheduledNotificationAsync(id);
  try {
    for (const weekday of days) {
      const id = await api.scheduleNotificationAsync({
        content: { title: 'MFIT', body, sound: 'default' },
        trigger: {
          type: api.SchedulableTriggerInputTypes.WEEKLY,
          weekday,
          hour,
          minute,
          channelId: 'training',
        },
      });
      created.push(id);
    }
    await storage.setItem(key, JSON.stringify([...created, ...old]));
  } catch (error) {
    await Promise.allSettled(created.map(cancel));
    throw error;
  }
  await Promise.all(old.map(cancel));
  if (created.length) await storage.setItem(key, JSON.stringify(created));
  else await storage.removeItem(key);
}
module.exports = { reminderIds, replaceSchedule };
