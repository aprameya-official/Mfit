import { useIsFocused } from '@react-navigation/native';
import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { useOnboarding } from '../context/OnboardingContext';
import { Button, Label, line, Thumb } from './ui';
import { lookup } from '../services/exerciseDbService';
import Picker from './Choose';
import Sheet from './Sheet';
import Prescription, { validPlan, planRows } from './Prescription';

export default function WorkoutList({ day, save, n, start }) {
  const { theme: t } = useTheme(),
    { logs } = useWorkoutLog(),
    { prefs } = useOnboarding();
  const [draft, edit] = useState(null),
    [pick, choose] = useState(null),
    [compact, fold] = useState(false);
  const focused = useIsFocused();
  const exercises = day.exercises;
  function updated(ex) {
    return { ...day, exercises: exercises.map((v, i) => (i === draft.index ? ex : v)) };
  }
  function apply(begin) {
    const result = updated(draft.ex);
    save(result);
    edit(null);
    if (begin) start(result);
  }
  function guide(ex) {
    n.navigate('ExerciseDetail', { exercise: ex });
  }
  return (
    <View style={{ gap: 4 }}>
      <View style={line}>
        <Label bold size={12} style={{ flex: 1, letterSpacing: 0.9 }}>
          {exercises.length} EXERCISES
        </Label>
        <Button
          icon={compact ? 'expand-outline' : 'contract-outline'}
          label={compact ? 'Expand exercises' : 'Compact exercises'}
          onPress={() => fold(!compact)}
        />
        <Button
          icon="add-outline"
          label="Add exercises"
          disabled={exercises.length >= 30}
          onPress={() => choose('add')}
        />
      </View>
      {exercises.map((ex, i) => {
        const rows = planRows(ex, logs),
          first = rows[0],
          weight = Number(first.weight);
        return (
          <View
            key={i + ex.name}
            style={{
              ...line,
              paddingVertical: compact ? 4 : 11,
              borderBottomWidth: 1,
              borderColor: t.border,
            }}
          >
            <Pressable
              accessibilityRole="button"
              onPress={() => guide(ex)}
              style={{ ...line, flex: 1, gap: 14 }}
            >
              {!compact && (
                <View>
                  <Thumb ex={ex} size={70} />
                  {lookup(ex.name)?.video != null && (
                    <View
                      style={{
                        position: 'absolute',
                        bottom: 0,
                        right: -5,
                        backgroundColor: t.surfaceLight,
                        borderRadius: 9,
                        padding: 5,
                      }}
                    >
                      <Ionicons name="videocam" color={t.primary} size={14} />
                    </View>
                  )}
                </View>
              )}
              <View style={{ flex: 1, gap: 5 }}>
                <Label bold size={16}>
                  {ex.name}
                </Label>
                <Label muted size={13}>
                  {rows.length} sets · {first.reps}
                  {first.timed ? ' sec' : ' reps'}
                  {weight
                    ? ' · ' +
                      Number((weight * (prefs.lb ? 2.20462 : 1)).toFixed(2)) +
                      (prefs.lb ? ' lb' : ' kg')
                    : ''}
                </Label>
              </View>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={'Edit ' + ex.name}
              onPress={() => edit({ index: i, ex })}
              style={{ width: 35, height: 48, alignItems: 'center', justifyContent: 'center' }}
            >
              <Ionicons name="ellipsis-vertical" size={19} color={t.textSecondary} />
            </Pressable>
          </View>
        );
      })}
      {focused && draft && !pick && (
        <Sheet
          title="Exercise settings"
          close={() => edit(null)}
          footer={
            <View style={line}>
              <Button disabled={!validPlan(draft.ex)} onPress={() => apply(false)}>
                Save
              </Button>
              <Button
                primary
                disabled={!validPlan(draft.ex)}
                style={{ flex: 1 }}
                onPress={() => apply(true)}
              >
                Start workout
              </Button>
            </View>
          }
        >
          <Prescription
            logs={logs}
            ex={draft.ex}
            change={(ex) => edit({ ...draft, ex })}
            guide={() => guide(draft.ex)}
            replace={() => choose('replace')}
            remove={
              exercises.length > 1
                ? () => {
                    save({ ...day, exercises: exercises.filter((_, j) => j !== draft.index) });
                    edit(null);
                  }
                : null
            }
          />
        </Sheet>
      )}
      {!!pick && (
        <Sheet
          title={pick === 'add' ? 'Add exercises' : 'Replace exercise'}
          expanded
          close={() => choose(null)}
        >
          <Picker
            multiple={pick === 'add' ? 30 - exercises.length : 0}
            choose={(result) => {
              if (pick === 'add') save({ ...day, exercises: [...exercises, ...result] });
              else edit({ ...draft, ex: result });
              choose(null);
            }}
          />
        </Sheet>
      )}
    </View>
  );
}
