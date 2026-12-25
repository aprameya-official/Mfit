import React, { useRef, useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useOnboarding } from '../../context/OnboardingContext';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { aiAvailable, generatePlan } from '../../services/geminiService';
import { Button, Page, Label, Reveal, Row } from '../../training/ui';

export default function Planner({ navigation: n }) {
  const { theme: t } = useTheme(),
    { prefs, updatePrefs } = useOnboarding(),
    { hasCompletedOnboarding } = useAuth();
  const [busy, lock] = useState(false),
    [error, report] = useState(''),
    [preview, set] = useState(null);
  const [info, setInfo] = useState(null);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  async function generate() {
    if (busy) return;
    lock(true);
    report('');
    try {
      const data = await generatePlan(prefs);
      if (live.current) set(data);
    } catch (e) {
      if (live.current)
        report(
          e.message.includes('429')
            ? 'Planner limit reached. Try again later.'
            : 'Could not create a usable plan. Your saved plan is unchanged.',
        );
    } finally {
      if (live.current) lock(false);
    }
  }
  function apply() {
    updatePrefs({
      localPlan: false,
      generatedPlan: preview,
      generatedPlanDate: new Date().toISOString(),
      dailyPlan: null,
      dailyPlanDate: null,
    });
    if (hasCompletedOnboarding) n.reset({ index: 0, routes: [{ name: 'Dashboard' }] });
    else n.navigate('OnboardingReminder');
  }
  function local() {
    if (hasCompletedOnboarding) n.replace('PlanSettings');
    else n.replace('Ready');
  }
  return (
    <Page
      title="Weekly planner"
      back={() => (n.canGoBack() ? n.goBack() : local())}
      footer={
        preview ? (
          <Button primary onPress={apply}>
            Use this plan
          </Button>
        ) : undefined
      }
    >
      {preview ? (
        <>
          <Label bold size={26}>
            {preview.summary.planName}
          </Label>
          <Label muted>
            Review your training days. Using this plan replaces your active schedule and meal
            suggestions.
          </Label>
          {info && (
            <Label muted>
              {info.name} · {info.rest}s rest · {info.notes}
            </Label>
          )}
          {preview.workoutPlan.map((day, i) => (
            <Reveal
              key={i}
              style={{ backgroundColor: t.surface, borderRadius: 20, padding: 14, gap: 6 }}
            >
              <Label bold color={t.primary} size={12}>
                DAY {i + 1}
              </Label>
              <Label bold size={20}>
                {day.title}
              </Label>
              {day.exercises.map((ex, k) => (
                <Row
                  key={k}
                  ex={ex}
                  subtitle={ex.sets + ' sets · ' + ex.reps}
                  onPress={() =>
                    hasCompletedOnboarding ? n.navigate('ExerciseDetail', { exercise: ex }) : setInfo(ex)
                  }
                />
              ))}
            </Reveal>
          ))}
          <Button onPress={() => set(null)}>Discard preview</Button>
        </>
      ) : (
        <>
          <View style={{ padding: 20, gap: 12, borderRadius: 22, backgroundColor: t.surface }}>
            <Ionicons name="sparkles-outline" size={34} color={t.primary} />
            <Label bold size={24}>
              Plan your week
            </Label>
            <Label muted>
              Build a training schedule and meal suggestions around your goals, equipment and available
              time.
            </Label>
            <Label bold>{prefs.workoutDays} days per week</Label>
          </View>
          {aiAvailable() ? (
            <>
              <Label muted>
                Generating a plan sends your training preferences, profile measurements, country and
                dietary choices to Google Gemini through MFIT. Review the result before saving.
              </Label>
              {busy && <ActivityIndicator color={t.primary} />}
              {!!error && <Label color={t.error}>{error}</Label>}
              <Button primary icon="sparkles-outline" disabled={busy} onPress={generate}>
                {busy ? 'Preparing preview…' : 'Generate preview'}
              </Button>
            </>
          ) : (
            <Label muted>
              Connected planning requires a verified account and a configured planner. You can build a
              plan on this device.
            </Label>
          )}
          <Button icon="options-outline" onPress={local}>
            Plan on this device
          </Button>
        </>
      )}
    </Page>
  );
}
