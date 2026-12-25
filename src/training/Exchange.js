import React, { useState } from 'react';
import { TextInput, Platform, Share, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useOnboarding } from '../context/OnboardingContext';
import { Button, Label, Page } from './ui';
import { exportPlan, importPlan } from '../utils/transfer';
export default function Exchange({ navigation: n, route }) {
  const { prefs, updatePrefs } = useOnboarding(),
    { theme: t } = useTheme(),
    days = route.params?.days;
  const [text, set] = useState(() => (days ? exportPlan(days) : '')),
    [message, notify] = useState('');
  async function share() {
    const message = route.params?.invite
      ? 'Train with me on MFIT. Paste the JSON below into Programs & saved routines → Import.\n\n' + text
      : text;
    try {
      if (Platform.OS === 'web') {
        if (navigator.share) await navigator.share({ text: message });
        else {
          await navigator.clipboard.writeText(message);
          notify('Copied to the clipboard.');
        }
      } else await Share.share({ message });
    } catch (e) {
      if (e.name !== 'AbortError') notify('Select the text below to copy it.');
    }
  }
  function save() {
    try {
      const routines = importPlan(text, Date.now());
      updatePrefs({ routines: [...routines, ...(prefs.routines || [])] });
      n.replace('Workout');
    } catch (e) {
      notify(
        'Use an MFIT plan with 1–7 days and up to 30 exercises per day. Check exercise names and set counts.',
      );
    }
  }
  return (
    <Page title={days ? 'Save or share plan' : 'Import routines'} back={() => n.goBack()}>
      <Label muted>
        {days
          ? 'Only exercise names, sets, reps and rest times are included. Save a copy in your routines, or share the text to import on another device.'
          : 'Paste the text from another MFIT plan. Existing routines are kept.'}
      </Label>
      <TextInput
        value={text}
        onChangeText={set}
        multiline
        maxLength={60000}
        editable={!days}
        accessibilityLabel="Plan text"
        style={{
          backgroundColor: t.surface,
          color: t.textPrimary,
          minHeight: 150,
          maxHeight: 265,
          borderRadius: 16,
          padding: 16,
          textAlignVertical: 'top',
        }}
      />
      {!!message && <Label>{message}</Label>}
      <Button primary disabled={!text.trim()} onPress={save}>
        {days ? 'Save days as routines' : 'Import routines'}
      </Button>
      {days && (
        <Button onPress={share} icon="share-outline">
          {route.params?.invite ? 'Share invitation' : 'Share plan'}
        </Button>
      )}
    </Page>
  );
}
