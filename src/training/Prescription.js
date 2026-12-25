import React from 'react';
import { View, TextInput, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Label, Button, Thumb, line } from './ui';
import { useTheme } from '../context/ThemeContext';
import { asRows, valid } from '../utils/training';
import { lookup } from '../services/exerciseDbService';

export function planRows(ex, logs = []) {
  return asRows(ex, logs).map(({ weight, reps, timed }) => ({ weight, reps, timed }));
}
export function validPlan(ex) {
  return planRows(ex).every((r) => valid(r) && Number(r.weight) <= 999.99);
}
export default function Prescription({ ex, change, guide, replace, remove, number = 1, logs = [] }) {
  const { theme: t } = useTheme();
  const rows = planRows(ex, logs),
    timed = rows[0].timed;
  const apply = (next) =>
    change({
      ...ex,
      sets: next.length,
      reps: (next[0].reps || 0) + (timed ? ' sec' : ''),
      targets: next.map(({ weight, reps }) => ({ weight, reps })),
    });
  const field = {
    flex: 1,
    minWidth: 0,
    height: 44,
    fontSize: 15,
    fontFamily: 'Manrope_600SemiBold',
    textAlign: 'center',
    color: t.textPrimary,
    backgroundColor: t.glassLight,
    borderRadius: 22,
  };
  const rest = parseInt(ex.rest ?? 60) || 0;
  return (
    <View style={{ gap: 12 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={'Guide for ' + ex.name}
        onPress={guide}
        style={line}
      >
        <Thumb ex={ex} size={62} />
        <View style={{ flex: 1, gap: 4 }}>
          <Label bold size={17}>
            {ex.name}
          </Label>
          <Label muted size={12} style={{ textTransform: 'capitalize' }}>
            {lookup(ex.name)?.target || ex.muscleGroup} · {rows.length} sets
          </Label>
        </View>
        <Ionicons name="chevron-forward" color={t.textSecondary} size={16} />
      </Pressable>
      <View style={{ ...line, gap: 6 }}>
        <Button icon="play-outline" style={{ flex: 1, paddingHorizontal: 6 }} onPress={guide}>
          How to
        </Button>
        <Button icon="repeat-outline" style={{ flex: 1, paddingHorizontal: 6 }} onPress={replace}>
          Replace
        </Button>
        {remove && <Button label="Remove exercise" icon="trash-outline" onPress={remove} />}
      </View>
      <View style={line}>
        <Ionicons name="timer-outline" size={18} color={t.primary} />
        <Label muted style={{ flex: 1 }}>
          Rest
        </Label>
        <Button
          label="Decrease rest"
          disabled={rest <= 0}
          icon="remove"
          onPress={() => change({ ...ex, rest: Math.max(0, rest - 15) })}
        />
        <Label bold style={{ minWidth: 48, textAlign: 'center' }}>
          {Math.floor(rest / 60)}:{String(rest % 60).padStart(2, '0')}
        </Label>
        <Button
          label="Increase rest"
          disabled={rest >= 600}
          icon="add"
          onPress={() => change({ ...ex, rest: Math.min(600, rest + 15) })}
        />
      </View>
      <View style={line}>
        <Label muted bold size={10} style={{ width: 40, textAlign: 'center' }}>
          SET
        </Label>
        <Label muted bold size={10} style={{ flex: 1, textAlign: 'center' }}>
          {timed ? 'TIME (SEC)' : 'REPS'}
        </Label>
        {!timed && (
          <Label muted bold size={10} style={{ flex: 1, textAlign: 'center' }}>
            WEIGHT (KG)
          </Label>
        )}
        <View style={{ width: 40 }} />
      </View>
      {rows.map((row, i) => (
        <View key={i} style={line}>
          <Label bold style={{ width: 40, textAlign: 'center' }}>
            {i + 1}
          </Label>
          {(timed ? ['reps'] : ['reps', 'weight']).map((k) => (
            <TextInput
              key={k}
              accessibilityLabel={
                k === 'weight' && i === 0
                  ? 'Starting weight ' + number
                  : 'Exercise ' +
                    number +
                    ' set ' +
                    (i + 1) +
                    ' ' +
                    (k === 'reps' && timed ? 'seconds' : k)
              }
              value={row[k]}
              style={field}
              placeholder={k === 'weight' ? '0' : '—'}
              placeholderTextColor={t.textTertiary}
              maxLength={k === 'weight' ? 6 : 4}
              keyboardType={k === 'weight' ? 'decimal-pad' : 'number-pad'}
              onChangeText={(v) =>
                apply(rows.map((r, j) => (i === j ? { ...r, [k]: v.replace(',', '.') } : r)))
              }
            />
          ))}
          <Pressable
            style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}
            disabled={rows.length === 1}
            accessibilityRole="button"
            accessibilityLabel={'Remove set ' + (i + 1)}
            onPress={() => apply(rows.filter((_, j) => i !== j))}
          >
            <Ionicons
              name="remove-circle-outline"
              size={21}
              color={rows.length === 1 ? t.border : t.textSecondary}
            />
          </Pressable>
        </View>
      ))}
      {!validPlan(ex) && (
        <Label color={t.error}>Enter positive whole reps or seconds and a weight below 1,000 kg.</Label>
      )}
      <Button
        icon="add-circle-outline"
        disabled={rows.length >= 30}
        onPress={() => apply([...rows, { ...rows.at(-1) }])}
      >
        Add set
      </Button>
    </View>
  );
}
