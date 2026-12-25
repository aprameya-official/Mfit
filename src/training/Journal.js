import React, { useState, useEffect } from 'react';
import { View, TextInput, Pressable } from 'react-native';
import Storage from '@react-native-async-storage/async-storage';
import { useLocalKey } from '../context/local';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { useTheme } from '../context/ThemeContext';
import { dayKey, offset } from '../utils/training';
import { Page, Label, Button, line, Reveal } from './ui';
import { confirmAction } from './confirm';

const fields = ['Waist', 'Chest', 'Hips', 'Upper arm', 'Thigh', 'Calf'];
export default function Journal({ navigation: n, route }) {
  const { theme: t } = useTheme(),
    { logs, getWeekRange, logWorkout } = useWorkoutLog(),
    key = useLocalKey('measurements');
  const today = dayKey();
  const [date, choose] = useState(route.params?.date || today),
    [book, load] = useState(null),
    [draft, edit] = useState({}),
    [inch, unit] = useState(false),
    [metric, select] = useState('Waist'),
    [status, notify] = useState('');
  const { start, end } = getWeekRange(date);
  const week = Array.from({ length: 7 }, (_, i) => offset(start, i));
  const selected = logs.filter((l) => l.date === date);
  const history = Object.keys(book || {})
    .sort()
    .filter((d) => book[d][metric])
    .slice(-8);
  const values = history.map((d) => book[d][metric]);
  const format = (v) => Number((v / (inch ? 2.54 : 1)).toFixed(2));
  const card = { padding: 16, borderRadius: 21, gap: 12, backgroundColor: t.surface };
  const input = {
    textAlign: 'center',
    padding: 10,
    minHeight: 44,
    width: 100,
    borderRadius: 14,
    color: t.textPrimary,
    backgroundColor: t.glassLight,
  };
  useEffect(() => {
    Storage.getItem(key)
      .then((raw) => load(JSON.parse(raw) || {}))
      .catch(() => notify('Unable to load measurements.'));
  }, [key]);
  useEffect(() => {
    edit(Object.fromEntries(Object.entries(book?.[date] || {}).map(([k, v]) => [k, String(format(v))])));
  }, [date, book, inch]);
  async function save() {
    const next = { ...book },
      data = {};
    for (const field of fields) {
      const val = draft[field]?.trim().replace(',', '.');
      if (!val) continue;
      if (!/^\d{1,3}(\.\d{1,2})?$/.test(val) || Number(val) <= 0)
        return notify('Enter a positive number with up to two decimal places.');
      data[field] = Number(val) * (inch ? 2.54 : 1);
    }
    if (Object.keys(data).length) next[date] = data;
    else delete next[date];
    try {
      await Storage.setItem(key, JSON.stringify(next));
      load(next);
      notify('Saved on this device.');
    } catch {
      notify('Could not save measurements.');
    }
  }
  function go(d) {
    choose(d);
    notify('');
  }
  return (
    <Page title="Training journal" back={() => n.goBack()}>
      <View style={card}>
        <View style={line}>
          <Button label="Previous week" icon="chevron-back" onPress={() => go(offset(date, -7))} />
          <Label style={{ flex: 1, textAlign: 'center' }} bold>
            {start.slice(5)} — {end.slice(5)} · {end.slice(0, 4)}
          </Label>
          <Button
            label="Next week"
            disabled={end >= today}
            icon="chevron-forward"
            onPress={() => go(offset(date, 7) > today ? today : offset(date, 7))}
          />
        </View>
        <View style={{ ...line, gap: 3 }}>
          {week.map((d, i) => (
            <Pressable
              key={d}
              accessibilityLabel={d}
              disabled={d > today}
              onPress={() => go(d)}
              style={{
                flex: 1,
                alignItems: 'center',
                paddingVertical: 9,
                gap: 5,
                borderRadius: 15,
                backgroundColor: d === date ? t.primary : t.glassLight,
                opacity: d > today ? 0.28 : 1,
              }}
            >
              <Label size={11} color={d === date ? t.onPrimary : t.textSecondary}>
                {'MTWTFSS'[i]}
              </Label>
              <Label bold color={d === date ? t.onPrimary : t.textPrimary}>
                {d.slice(-2)}
              </Label>
              <View
                style={{
                  height: 5,
                  width: 5,
                  borderRadius: 4,
                  backgroundColor: logs.some((l) => l.date === d)
                    ? d === date
                      ? t.onPrimary
                      : t.primary
                    : book?.[d]
                      ? '#a58aff'
                      : 'transparent',
                }}
              />
            </Pressable>
          ))}
        </View>
        {date !== today && <Button onPress={() => go(today)}>Today</Button>}
        {selected.length === 0 && <Label muted>No training logged on this date.</Label>}
        {selected.map((l) => (
          <Entry key={l.id} entry={l} input={input} save={logWorkout} navigation={n} />
        ))}
      </View>
      <View style={card}>
        <View style={line}>
          <Label bold size={18} style={{ flex: 1 }}>
            Measurements
          </Label>
          <Button
            onPress={() => {
              unit(!inch);
              notify('');
            }}
          >
            {inch ? 'in ⇄ cm' : 'cm ⇄ in'}
          </Button>
        </View>
        <Label muted>
          {date} · {inch ? 'Inches' : 'Centimeters'} · Saved locally
        </Label>
        {fields.map((f) => (
          <View key={f} style={line}>
            <Label style={{ flex: 1 }}>{f}</Label>
            <TextInput
              accessibilityLabel={f}
              value={draft[f] || ''}
              onChangeText={(v) => {
                edit({ ...draft, [f]: v });
                notify('');
              }}
              maxLength={6}
              keyboardType="decimal-pad"
              style={input}
              placeholder="—"
              placeholderTextColor={t.textSecondary}
            />
          </View>
        ))}
        {!!status && <Label accessibilityLiveRegion="polite">{status}</Label>}
        <Button
          disabled={!book}
          primary
          onPress={() =>
            book?.[date] && Object.keys(book[date]).some((f) => !draft[f]?.trim())
              ? confirmAction('Clear measurements?', 'Blank values for this date will be removed.', [
                  { text: 'Cancel' },
                  { text: 'Save', onPress: save },
                ])
              : save()
          }
        >
          Save measurements
        </Button>
      </View>
      <Label bold size={19}>
        Measurement trends
      </Label>
      <View style={{ ...line, flexWrap: 'wrap' }}>
        {fields.map((f) => (
          <Button key={f} label={f + ' trend'} active={metric === f} onPress={() => select(f)}>
            {f}
          </Button>
        ))}
      </View>
      {!history.length && <Label muted>No measurements for this area yet.</Label>}
      {history.reverse().map((d) => (
        <Pressable key={d} onPress={() => go(d)}>
          <Reveal style={{ gap: 8 }}>
            <Label>
              {d} · {format(book[d][metric])} {inch ? 'in' : 'cm'}
            </Label>
            <View
              style={{
                height: 7,
                borderRadius: 8,
                backgroundColor: t.primary,
                width: (100 * book[d][metric]) / Math.max(...values) + '%',
              }}
            />
          </Reveal>
        </Pressable>
      ))}
    </Page>
  );
}
function Entry({ entry: e, input, save, navigation: n }) {
  const [minutes, duration] = useState(String(e.durationMin)),
    [energy, set] = useState(String(e.caloriesBurned || '')),
    [message, say] = useState('');
  async function submit() {
    if (!/^\d{1,4}$/.test(minutes) || +minutes < 1 || +minutes > 1440 || !/^\d{0,5}$/.test(energy))
      return say('Check minutes and calories.');
    try {
      await save({
        ...e,
        durationMin: +minutes,
        durationSeconds: +minutes === e.durationMin ? e.durationSeconds : +minutes * 60,
        caloriesBurned: +energy,
      });
      say('Updated workout.');
    } catch {
      say('Could not save workout.');
    }
  }
  return (
    <>
      <Label bold>
        {e.workoutName} · {e.totalSets || 0} {e.totalSets === 1 ? 'set' : 'sets'}
      </Label>
      <View style={line}>
        <Label style={{ flex: 1 }}>Minutes</Label>
        <TextInput
          accessibilityLabel="Workout minutes"
          style={input}
          value={minutes}
          keyboardType="number-pad"
          onChangeText={duration}
        />
      </View>
      <View style={line}>
        <Label style={{ flex: 1 }}>Calories (optional)</Label>
        <TextInput
          accessibilityLabel="Workout calories"
          style={input}
          value={energy}
          keyboardType="number-pad"
          onChangeText={set}
        />
      </View>
      {message ? <Label>{message}</Label> : null}
      <Button onPress={submit}>Update workout</Button>
      <Button onPress={() => n.navigate('ConnectedDevices', { id: e.id })}>Export workout</Button>
    </>
  );
}
