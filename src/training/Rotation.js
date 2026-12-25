import React, { useState } from 'react';
import { View } from 'react-native';
import { useOnboarding } from '../context/OnboardingContext';
import { Button, Label, Page, line } from './ui';

export default function Rotation({ navigation: n }) {
  const { prefs, updatePrefs } = useOnboarding(),
    all = prefs.routines || [];
  const [chosen, choose] = useState([]);
  function apply() {
    const workoutPlan = chosen.map((r, i) => ({
      ...r,
      day: 'Day ' + (i + 1),
      title: r.title + ' · ' + (i + 1),
    }));
    updatePrefs({
      generatedPlan: { ...prefs.generatedPlan, workoutPlan },
      generatedPlanDate: new Date().toISOString(),
      localPlan: false,
      resetAt: new Date().toISOString(),
    });
    n.popToTop();
    n.navigate('Dashboard', { screen: 'Home' });
  }
  return (
    <Page
      title="My rotation"
      back={() => n.goBack()}
      footer={
        <Button primary disabled={!chosen.length} onPress={apply}>
          Use this rotation
        </Button>
      }
    >
      <Label muted>
        Pick up to seven training days in order. A routine can repeat. This replaces your active plan and
        keeps the original routines.
      </Label>
      {chosen.map((r, i) => (
        <View style={line} key={i}>
          <Label bold style={{ flex: 1 }}>
            Day {i + 1} · {r.title}
          </Label>
          <Button
            label={'Move day ' + (i + 1) + ' up'}
            icon="arrow-up"
            disabled={!i}
            onPress={() => {
              const next = chosen.slice();
              next.splice(i - 1, 2, r, chosen[i - 1]);
              choose(next);
            }}
          />
          <Button
            label={'Remove day ' + (i + 1)}
            icon="close"
            onPress={() => choose(chosen.filter((_, j) => j !== i))}
          />
        </View>
      ))}
      <Label size={19} bold>
        Saved routines
      </Label>
      {all.map((r) => (
        <Button
          key={r.id}
          icon="add"
          disabled={chosen.length >= 7}
          onPress={() => choose([...chosen, r])}
        >
          {r.title}
        </Button>
      ))}
    </Page>
  );
}
