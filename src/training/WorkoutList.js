import { MovementCard, useDemo } from './MovementCards';
import { useIsFocused } from '@react-navigation/native';
import React, { useState } from 'react';
import { View } from 'react-native';

import { useWorkoutLog } from '../context/WorkoutLogContext';
import { useOnboarding } from '../context/OnboardingContext';
import { Button, Label, line } from './ui';

import Picker from './Choose';
import Sheet from './Sheet';
import Prescription, { validPlan, planRows } from './Prescription';

export default function WorkoutList({ day, save, n, start }) {
  const demo = useDemo(),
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
    <View style={{ gap: 10 }}>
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
          onPress={() => {
            demo.select(null);
            choose('add');
          }}
        />
      </View>
      {exercises.map((ex, i) => {
        const rows = planRows(ex, logs),
          first = rows[0],
          weight = Number(first.weight);
        const subtitle =
          rows.length +
          ' sets · ' +
          first.reps +
          (first.timed ? ' sec' : ' reps') +
          (weight
            ? ' · ' +
              Number((weight * (prefs.lb ? 2.20462 : 1)).toFixed(2)) +
              (prefs.lb ? ' lb' : ' kg')
            : '');
        return (
          <MovementCard
            key={i + ex.name}
            identity={(day.scheduledDate || day.title) + ':' + i}
            demo={demo}
            index={i}
            ex={ex}
            compact={compact}
            guide={() => guide(ex)}
            edit={() => edit({ index: i, ex })}
            subtitle={subtitle}
          />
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
