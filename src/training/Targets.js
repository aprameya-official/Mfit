import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useOnboarding } from '../context/OnboardingContext';
import { useTheme } from '../context/ThemeContext';
import { Page, Label, Button, line } from './ui';
export default function Targets({ navigation: n }) {
  const { prefs, updatePrefs } = useOnboarding(),
    { theme: t } = useTheme();
  const [data, set] = useState(prefs.nutritionTargets || prefs.generatedPlan?.dailyTargets || {});
  const fields = ['calories', 'protein', 'carbs', 'fat'];
  return (
    <Page
      back={() => n.goBack()}
      title="Daily targets"
      footer={
        <Button
          primary
          onPress={() => {
            updatePrefs({
              nutritionTargets: Object.fromEntries(fields.map((k) => [k, Number(data[k]) || 0])),
            });
            n.goBack();
          }}
        >
          Save targets
        </Button>
      }
    >
      <Label muted>
        Enter your own daily goals. Leave a field blank to track intake without a target.
      </Label>
      {fields.map((k) => (
        <View key={k} style={line}>
          <Label style={{ flex: 1, textTransform: 'capitalize' }} bold>
            {k}
          </Label>
          <TextInput
            accessibilityLabel={k}
            style={{
              color: t.textPrimary,
              fontSize: 18,
              padding: 16,
              backgroundColor: t.surface,
              borderRadius: 12,
              width: 110,
            }}
            placeholder="—"
            placeholderTextColor={t.textSecondary}
            keyboardType="number-pad"
            maxLength={5}
            value={String(data[k] || '')}
            onChangeText={(v) => set({ ...data, [k]: v.replace(/\D/g, '') })}
          />
          <Label style={{ width: 35 }}>{k === 'calories' ? 'kcal' : 'g'}</Label>
        </View>
      ))}
    </Page>
  );
}
