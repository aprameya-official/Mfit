import Recap from '../training/Recap';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { Page, Label, Button, Reveal, line } from '../training/ui';
export default function Success({ route, navigation: n }) {
  const { calculateStreak } = useWorkoutLog();
  const streak = calculateStreak().dailyStreak;
  const { theme: t } = useTheme(),
    e = route.params.entry;
  return (
    <Page
      title="Workout saved"
      footer={
        <Button
          primary
          onPress={() => {
            n.popToTop();
            n.navigate('Dashboard', { screen: 'Home' });
          }}
        >
          Back to my plan
        </Button>
      }
    >
      <Reveal style={{ alignItems: 'center', padding: 20, gap: 10 }}>
        <Ionicons name="trophy" size={72} color={t.primary} />
        <Label size={26} bold>
          {streak} day streak
        </Label>
      </Reveal>
      <Recap entry={e} initialPhoto={route.params.photo} />
      <Button icon="share-outline" onPress={() => n.navigate('ConnectedDevices', { id: e.id })}>
        Export workout
      </Button>
      {e.exercisesList.map((x, i) => (
        <Reveal
          key={i}
          delay={Math.min(i * 80, 450)}
          style={{ padding: 16, gap: 7, backgroundColor: t.surface, borderRadius: 18 }}
        >
          <Label bold>{x.name}</Label>
          {x.sets.map((s, j) => (
            <View key={j} style={line}>
              <Label muted>{s.kind}</Label>
              <Label>
                {s.seconds ? s.seconds + ' s' : s.reps + ' reps'} · {s.weight} kg
              </Label>
            </View>
          ))}
          {!!x.note && <Label>{x.note}</Label>}
        </Reveal>
      ))}
    </Page>
  );
}
