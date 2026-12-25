import { choosePhoto } from './Recap';
import React, { useState } from 'react';
import { View, TextInput, Image } from 'react-native';
import { Label, Button, line } from './ui';
import Sheet from './Sheet';
import { useTheme } from '../context/ThemeContext';
import { record } from '../utils/training';

export default function Finish({ entry, logs, finish, close, saving, failed, total }) {
  const { theme: t } = useTheme();
  const [minutes, time] = useState(String(entry.durationMin)),
    [calories, energy] = useState('');
  const [photo, pick] = useState(null),
    [photoFailed, report] = useState(false);
  async function addPhoto() {
    report(false);
    if (photo) {
      pick(null);
      return;
    }
    try {
      pick(await choosePhoto());
    } catch {
      report(true);
    }
  }
  const best = entry.exercisesList.filter((ex) =>
    ex.sets.some((r) => r.kind !== 'Warm-up' && r.weight > record(logs, ex.name)),
  ).length;
  const ok = Number(minutes) >= 1 && Number(minutes) <= 1440;
  return (
    <Sheet
      title="Finish workout"
      close={saving ? () => {} : close}
      footer={
        <Button
          primary
          icon="checkmark"
          disabled={saving || !ok}
          onPress={() =>
            finish(
              {
                ...entry,
                caloriesBurned: Number(calories),
                durationMin: Number(minutes),
                durationSeconds:
                  Number(minutes) === entry.durationMin ? entry.durationSeconds : Number(minutes) * 60,
              },
              photo,
            )
          }
        >
          {saving ? 'Saving…' : 'Save workout'}
        </Button>
      }
    >
      <Label bold size={23}>
        {entry.workoutName}
      </Label>
      <Label muted>
        {entry.exercises} of {total} exercises logged. Only completed sets will be saved.
      </Label>
      <View style={{ ...line, backgroundColor: t.surface, padding: 17, borderRadius: 22 }}>
        {[
          [entry.totalSets, 'Working sets'],
          [entry.weightLifted, 'Volume (kg)'],
          [best, 'Records'],
        ].map(([v, k]) => (
          <View key={k} style={{ flex: 1, gap: 6, alignItems: 'center' }}>
            <Label color={t.primary} size={22} bold>
              {v}
            </Label>
            <Label size={11} muted>
              {k}
            </Label>
          </View>
        ))}
      </View>
      {[
        ['Duration (min)', minutes, time],
        ['Calories (optional)', calories, energy],
      ].map(([label, value, change]) => (
        <View key={label} style={line}>
          <Label style={{ flex: 1 }}>{label}</Label>
          <TextInput
            accessibilityLabel={label}
            value={value}
            onChangeText={(v) => change(v.replace(/\D/g, ''))}
            keyboardType="number-pad"
            maxLength={4}
            placeholder="—"
            placeholderTextColor={t.textTertiary}
            style={{
              backgroundColor: t.surface,
              color: t.textPrimary,
              borderRadius: 16,
              width: 100,
              textAlign: 'center',
              fontSize: 17,
              height: 48,
            }}
          />
        </View>
      ))}
      {!ok && <Label color={t.error}>Use between 1 and 1,440 minutes.</Label>}
      {failed && <Label color={t.error}>Could not save the workout. Try again.</Label>}
      <View style={line}>
        {photo && <Image source={{ uri: photo }} style={{ width: 60, height: 60, borderRadius: 14 }} />}
        <Button style={{ flex: 1 }} icon="image-outline" disabled={saving} onPress={addPhoto}>
          {photo ? 'Remove photo' : 'Add a gym photo'}
        </Button>
      </View>
      {photoFailed && <Label color={t.error}>Unable to open photos.</Label>}
      <Label muted size={12}>
        Photos appear only on your recap. You can share or export after saving.
      </Label>
    </Sheet>
  );
}
