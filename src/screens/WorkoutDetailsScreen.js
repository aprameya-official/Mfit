import React, { useState } from 'react';
import { ScrollView } from 'react-native';
import { useOnboarding } from '../context/OnboardingContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { MovementCards } from '../training/MovementCards';
import { nextPlan } from '../utils/companion';
import { Page, Button, Label, Reveal } from '../training/ui';

export default function WorkoutDetailsScreen({ navigation: n, route }) {
  const { prefs } = useOnboarding(),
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
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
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
        <MovementCards
          exercises={day.exercises}
          guide={(exercise) => n.navigate('ExerciseDetail', { exercise })}
        />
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
