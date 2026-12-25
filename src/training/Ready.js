import React, { useState, useEffect } from 'react';
import { View } from 'react-native';
import { Page, Label, Button, Reveal, useMotion } from './ui';
import { useAuth } from '../context/AuthContext';
import { useOnboarding } from '../context/OnboardingContext';
import { useTheme } from '../context/ThemeContext';
import { CircularProgress } from '../components/Buttons';
import { plan } from '../utils/training';
export default function Ready({ navigation: n }) {
  const { prefs } = useOnboarding(),
    { theme: t } = useTheme(),
    { completeOnboarding } = useAuth();
  const motion = useMotion();
  const [value, set] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => {
      const pct = Math.min(1, (Date.now() - start) / 1250);
      set(pct);
      if (pct === 1) clearInterval(id);
    }, 40);
    return () => clearInterval(id);
  }, []);
  const days = plan(prefs);
  return (
    <Page
      title="Your weekly plan"
      back={() => n.goBack()}
      footer={
        <Button primary disabled={value < 1} onPress={completeOnboarding}>
          Use my plan
        </Button>
      }
    >
      <View style={{ alignItems: 'center', gap: 18, paddingVertical: 16 }}>
        <CircularProgress
          size={145}
          strokeWidth={8}
          trackColor={t.glassLight}
          color={t.primary}
          progress={motion ? value : 1}
        >
          <Label bold size={28}>
            {days.length} days
          </Label>
        </CircularProgress>
        <Label bold size={24}>
          Your plan is ready
        </Label>
        <Label muted>
          {prefs.height} cm · {prefs.weight} kg · {prefs.experience}
        </Label>
      </View>
      {days.map((d, i) => (
        <Reveal
          key={i}
          delay={90 * i}
          style={{ gap: 8, padding: 16, borderRadius: 18, backgroundColor: t.surface }}
        >
          <Label size={16} bold>
            Day {i + 1} · {d.title}
          </Label>
          <Label muted>{d.exercises.map((ex) => ex.name).join(' · ')}</Label>
        </Reveal>
      ))}
    </Page>
  );
}
