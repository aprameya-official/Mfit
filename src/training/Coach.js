import React, { useState } from 'react';
import { Linking, View, TextInput } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { checkIn, prompt } from '../utils/coach';
import { nextPlan } from '../utils/companion';
import { dayKey } from '../utils/training';
import { useOnboarding } from '../context/OnboardingContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { useTheme } from '../context/ThemeContext';
import { Button, Label, Page, line, Reveal } from './ui';
import { aiAvailable, askCoach } from '../services/geminiService';
import { confirmAction } from './confirm';

export default function Coach({ navigation: n }) {
  const { theme: t } = useTheme(),
    { prefs } = useOnboarding(),
    { logs } = useWorkoutLog();
  const { current, previous, day, goal, reminders } = checkIn(prefs, logs, dayKey());
  const { days } = nextPlan(prefs, logs);
  const [message, say] = useState(''),
    [query, type] = useState(''),
    [answer, show] = useState(''),
    [loading, lock] = useState(false);
  const card = { backgroundColor: t.surface, padding: 16, gap: 12, borderRadius: 22 };
  async function open(url) {
    try {
      await Clipboard.setStringAsync(prompt(days));
      say('Plan copied. Paste it into a chat, then copy the returned JSON into Import routines.');
      await Linking.openURL(url);
    } catch {
      say('Use Save or share plan under My plan to copy your routine manually.');
    }
  }
  async function ask() {
    lock(true);
    try {
      show(await askCoach(query, { current, previous, goal }));
    } catch {
      show('Coach unavailable. Your local review is still here.');
    } finally {
      lock(false);
    }
  }
  return (
    <Page title="Training review" back={() => n.goBack()}>
      {aiAvailable() && (
        <Button icon="sparkles-outline" active onPress={() => n.navigate('OnboardingAIGenerating')}>
          Weekly planner
        </Button>
      )}
      <Reveal style={card}>
        <Label muted size={12}>
          LAST 7 DAYS
        </Label>
        <Label bold size={26}>
          {current.sessions} of {goal} sessions
        </Label>
        <View style={{ ...line, gap: 5 }}>
          {Array.from({ length: goal }, (_, i) => (
            <View
              key={i}
              style={{
                height: 8,
                flex: 1,
                borderRadius: 6,
                backgroundColor: i < current.sessions ? t.primary : t.glassLight,
              }}
            />
          ))}
        </View>
        <Label muted>
          {current.sessions >= goal
            ? 'Weekly goal reached.'
            : goal - current.sessions + ' remaining to reach your plan frequency.'}
        </Label>
        {Object.entries({ sets: 'Working sets', minutes: 'Minutes', kg: 'Volume (kg)' }).map(
          ([k, label]) => (
            <View style={line} key={k}>
              <Label style={{ flex: 1 }}>{label}</Label>
              <Label bold>{current[k]}</Label>
              <Label muted>{previous[k]} last week</Label>
            </View>
          ),
        )}
      </Reveal>
      <View style={card}>
        <Label bold size={19}>
          Up next · {day.title}
        </Label>
        <Label muted>Compare your last working sets before training.</Label>
        {reminders.map((r, i) => (
          <View key={i} style={{ gap: 4 }}>
            <Label bold>{r.name}</Label>
            <Label muted>{r.previous || 'No working sets yet'}</Label>
          </View>
        ))}
        <Button icon="body-outline" onPress={() => n.navigate('Recovery')}>
          Check recovery
        </Button>
      </View>
      {aiAvailable() && (
        <View style={card}>
          <Label bold size={18}>
            Ask about your training
          </Label>
          <TextInput
            multiline
            maxLength={400}
            accessibilityLabel="Question"
            placeholder="Compare my training weeks"
            value={query}
            onChangeText={type}
            placeholderTextColor={t.textSecondary}
            style={{ color: t.textPrimary, minHeight: 60 }}
          />
          <Button
            disabled={!query.trim() || loading}
            onPress={() =>
              confirmAction(
                'Ask Gemini?',
                'Share your question, weekly totals and session goal with the configured AI service.',
                [{ text: 'Cancel' }, { text: 'Ask', onPress: ask }],
              )
            }
          >
            {loading ? 'Working…' : 'Ask coach'}
          </Button>
          {!!answer && <Label>{answer}</Label>}
        </View>
      )}
      <View style={card}>
        <Label bold size={19}>
          Adjust with another coach
        </Label>
        <Label muted>
          Copy your plan to the clipboard and open a chat. Only paste it if you want to share it. Review
          the result before training.
        </Label>
        <Button onPress={() => open('https://chatgpt.com/')}>Copy plan & open ChatGPT</Button>
        <Button onPress={() => open('https://claude.ai/new')}>Copy plan & open Claude</Button>
        {!!message && <Label>{message}</Label>}
        <Button primary onPress={() => n.navigate('Exchange')}>
          Import routines
        </Button>
      </View>
    </Page>
  );
}
