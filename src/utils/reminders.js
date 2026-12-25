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

// Floating local time keeps the reminder at the chosen hour after a timezone change.
function reminderCalendar(days, hour, minute, now = new Date()) {
  const weekdays = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const valid = (number, min, max) => Number.isInteger(number) && number >= min && number <= max;
  if (
    !Array.isArray(days) ||
    !days.length ||
    !days.every((d) => valid(d, 1, 7)) ||
    !valid(hour, 0, 23) ||
    !valid(minute, 0, 59)
  )
    throw new Error('Choose training days and a time');
  const selected = [...new Set(days)].sort();
  const start = new Date(now);
  start.setHours(hour, minute, 0, 0);
  while (start <= now || !selected.includes(start.getDay() + 1)) start.setDate(start.getDate() + 1);
  const pad = (v) => String(v).padStart(2, '0');
  const date = start.getFullYear() + pad(start.getMonth() + 1) + pad(start.getDate());
  const time = pad(hour) + pad(minute) + '00';
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MFIT//Training//EN',
    'BEGIN:VEVENT',
    'UID:training-' + selected.join('') + '-' + time + '@mfit.local',
    'DTSTAMP:' +
      now
        .toISOString()
        .replace(/[-:]/g, '')
        .replace(/\.\d+Z/, 'Z'),
    'DTSTART:' + date + 'T' + time,
    'DURATION:PT30M',
    'RRULE:FREQ=WEEKLY;BYDAY=' + selected.map((d) => weekdays[d - 1]).join(','),
    'SUMMARY:MFIT workout',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:PT0M',
    'DESCRIPTION:Time to train',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
module.exports.reminderCalendar = reminderCalendar;
