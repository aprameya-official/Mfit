import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useOnboarding } from '../context/OnboardingContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { useTheme } from '../context/ThemeContext';
import { nextPlan } from '../utils/companion';
import { Page, Button, Label, Row, Reveal } from '../training/ui';

export default function WorkoutDetailsScreen({ navigation: n, route }) {
  const { theme: t } = useTheme(),
    { prefs } = useOnboarding(),
    { logs } = useWorkoutLog();
  const { days, next } = nextPlan(prefs, logs);
  const [selected, choose] = useState(route.params?.activeDay ?? next);
  const index = days[selected] ? selected : next;
  const day = days[index];
  return (
    <Page
      title="Training days"
      back={() => n.goBack()}
      footer={
        <Button primary icon="play" onPress={() => n.navigate('ActiveSession', { workout: day })}>
          Start workout
        </Button>
      }
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {days.map((d, i) => (
          <Button key={i} active={index === i} onPress={() => choose(i)}>
            {'Day ' + (i + 1)}
          </Button>
        ))}
      </ScrollView>
      <Reveal key={index} style={{ gap: 12 }}>
        <Label bold size={25}>
          {day.title}
        </Label>
        <Label muted>
          {day.exercises.length} exercises ·{' '}
          {day.exercises.reduce((s, e) => s + (parseInt(e.sets) || 3), 0)} sets
        </Label>
        <View style={{ paddingHorizontal: 14, borderRadius: 22, backgroundColor: t.surface }}>
          {day.exercises.map((e, i) => (
            <Row
              key={i}
              ex={e}
              subtitle={
                (e.sets || 3) +
                ' sets · ' +
                (e.reps || 10) +
                (/^\d+(-\d+)?$/.test(e.reps || 10) ? ' reps' : '')
              }
              onPress={() => n.navigate('ExerciseDetail', { exercise: e })}
            />
          ))}
        </View>
        <Button
          icon="create-outline"
          onPress={() => n.navigate('Routine', { routine: day, copy: true })}
        >
          Customize day
        </Button>
      </Reveal>
    </Page>
  );
}
