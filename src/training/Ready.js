import React, { useState, useMemo, useEffect } from 'react';
import { View, ScrollView } from 'react-native';
import { Page, Label, Button, Reveal, useMotion, Thumb, line } from './ui';
import { useAuth } from '../context/AuthContext';
import { useOnboarding } from '../context/OnboardingContext';
import { useTheme } from '../context/ThemeContext';
import { CircularProgress } from '../components/Buttons';
import { plan } from '../utils/training';
export default function Ready({ navigation: n }) {
  const { prefs } = useOnboarding(),
    { theme: t } = useTheme(),
    { completeOnboarding } = useAuth();
  const motion = useMotion(),
    [value, set] = useState(0),
    [active, select] = useState(0);
  const days = useMemo(() => plan(prefs), [prefs]),
    day = days[active] || days[0];
  useEffect(() => {
    if (motion === null) return;
    if (!motion) {
      set(1);
      return;
    }
    const start = Date.now();
    const id = setInterval(() => {
      const pct = Math.min(1, (Date.now() - start) / 1250);
      set(pct);
      if (pct === 1) clearInterval(id);
    }, 40);
    return () => clearInterval(id);
  }, [motion]);
  const minutes =
    { quick: '≤20', short: '20–40', standard: '40–60', long: '60+' }[prefs.workoutDuration] || '40–60';
  return (
    <Page
      title="Step 16 of 16"
      back={() => n.goBack()}
      footer={
        value === 1 && (
          <Button primary onPress={completeOnboarding}>
            Use my plan
          </Button>
        )
      }
    >
      {value < 1 ? (
        <View style={{ alignItems: 'center', gap: 28, paddingVertical: 100 }}>
          <CircularProgress
            size={158}
            strokeWidth={7}
            trackColor={t.glassLight}
            color={t.primary}
            progress={value}
          >
            <Label bold size={28}>
              {Math.round(value * 100)}%
            </Label>
          </CircularProgress>
          <Label bold size={20}>
            Building your training plan…
          </Label>
        </View>
      ) : (
        <Reveal style={{ gap: 18 }}>
          <View style={{ alignItems: 'center', paddingVertical: 10 }}>
            <Label size={26} bold>
              Your personalized plan
            </Label>
            <Label size={26} bold color={t.primary}>
              is ready!
            </Label>
          </View>
          <View style={line}>
            {[
              [days.length + '×', 'Per week'],
              [minutes, 'Minutes'],
              [day.exercises.reduce((v, e) => v + Number(e.sets), 0), 'Sets this day'],
            ].map(([v, k]) => (
              <View key={k} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                <Label bold size={19}>
                  {v}
                </Label>
                <Label muted size={12}>
                  {k}
                </Label>
              </View>
            ))}
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ borderRadius: 26, backgroundColor: t.surface }}
            contentContainerStyle={{ flexGrow: 1 }}
          >
            {days.map((d, i) => (
              <Button
                key={d.title}
                style={{ flexGrow: 1, minWidth: 75, paddingHorizontal: 8 }}
                active={active === i}
                onPress={() => select(i)}
              >
                {'DAY ' + (i + 1)}
              </Button>
            ))}
          </ScrollView>
          <Reveal key={active} style={{ gap: 10 }}>
            <Label bold size={20}>
              {day.title}
            </Label>
            {day.exercises.map((ex, i) => (
              <View
                key={i}
                style={{ ...line, backgroundColor: t.surface, padding: 10, borderRadius: 20 }}
              >
                <Thumb ex={ex} size={85} />
                <View style={{ flex: 1, gap: 6 }}>
                  <Label bold size={16}>
                    {ex.name}
                  </Label>
                  <Label muted>
                    {ex.sets} sets · {ex.reps}
                    {typeof ex.reps === 'number' ? ' reps' : ''}
                  </Label>
                </View>
              </View>
            ))}
          </Reveal>
        </Reveal>
      )}
    </Page>
  );
}
