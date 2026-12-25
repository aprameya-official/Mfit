import React, { useState } from 'react';
import { ScrollView, Pressable, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OnboardingLayout from '../components/OnboardingLayout';
import GreenButton from '../components/GreenButton';
import { useOnboarding } from '../context/OnboardingContext';
import { useTheme } from '../context/ThemeContext';
import Sheet from './Sheet';
import { Label, line, Button } from './ui';

const fields = [
  { key: 'age', name: 'Age', unit: 'years', low: 14, high: 80 },
  { key: 'height', name: 'Height', unit: 'cm', low: 91, high: 250 },
  { key: 'weight', name: 'Weight', unit: 'kg', low: 30, high: 200 },
];
export default function ConfirmDetails({ navigation }) {
  const { prefs, updatePrefs } = useOnboarding(),
    { theme: t } = useTheme();
  const [field, select] = useState(null),
    [value, set] = useState('');
  const close = () => select(null);
  const valid =
    field &&
    Number(value) >= field.low &&
    Number(value) <= field.high &&
    (field.key === 'weight' ? /^\d{1,3}(\.\d)?$/ : /^\d{1,3}$/).test(value);
  return (
    <OnboardingLayout
      navigation={navigation}
      title="Confirm your details"
      step={10}
      subtitle="Tap a measurement to edit it."
      bottomContent={
        <GreenButton
          label="NEXT"
          onPress={() => navigation.navigate('OnboardingGoalWeight', { weight: prefs.weight })}
        />
      }
    >
      <ScrollView contentContainerStyle={{ gap: 12, paddingVertical: 18 }}>
        {fields.map((f) => (
          <Pressable
            key={f.key}
            accessibilityRole="button"
            accessibilityLabel={'Edit ' + f.name}
            onPress={() => {
              select(f);
              set(String(prefs[f.key]));
            }}
            style={{
              ...line,
              borderColor: t.borderLight,
              borderWidth: 1,
              padding: 22,
              borderRadius: 24,
            }}
          >
            <View style={{ flex: 1, gap: 6 }}>
              <Label muted size={13}>
                {f.name}
              </Label>
              <Label bold size={21}>
                {prefs[f.key]} {f.unit}
              </Label>
            </View>
            <Ionicons name="chevron-forward" color={t.textSecondary} size={19} />
          </Pressable>
        ))}
      </ScrollView>
      {field && (
        <Sheet
          title={field.name}
          close={close}
          footer={
            <Button
              primary
              disabled={!valid}
              onPress={() => {
                updatePrefs({ [field.key]: Number(value) });
                close();
              }}
            >
              Done
            </Button>
          }
        >
          <View style={line}>
            <Button
              icon="remove"
              label="Decrease"
              onPress={() =>
                set(String(Number(Math.max(field.low, (Number(value) || field.low) - 1).toFixed(1))))
              }
            />
            <TextInput
              value={value}
              accessibilityLabel={field.name}
              onChangeText={(v) => set(v.replace(',', '.'))}
              selectTextOnFocus
              autoFocus
              keyboardType={field.key === 'weight' ? 'decimal-pad' : 'number-pad'}
              maxLength={5}
              style={{
                flex: 1,
                textAlign: 'center',
                fontSize: 31,
                color: t.textPrimary,
                padding: 12,
                backgroundColor: t.surface,
                borderRadius: 18,
              }}
            />
            <Button
              icon="add"
              label="Increase"
              onPress={() =>
                set(String(Number(Math.min(field.high, (Number(value) || field.low) + 1).toFixed(1))))
              }
            />
          </View>
          <Label muted style={{ textAlign: 'center' }}>
            {field.low} – {field.high} {field.unit}
          </Label>
        </Sheet>
      )}
    </OnboardingLayout>
  );
}
