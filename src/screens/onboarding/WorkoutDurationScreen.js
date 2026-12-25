import { ScrollView } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import React from 'react';
import OnboardingLayout from '../../components/OnboardingLayout';
import OptionCard from '../../components/OptionCard';
import { useOnboarding } from '../../context/OnboardingContext';

const durations = [
  { title: 'Quick', subtitle: 'Up to 20 minutes', value: 'quick', icon: 'timer-outline' },
  { title: 'Short', subtitle: 'From 20 to 40 minutes', value: 'short', icon: 'stopwatch-outline' },
  { title: 'Standard', subtitle: 'From 40 to 60 minutes', value: 'standard', icon: 'time-outline' },
  { title: 'Long', subtitle: '60+ minutes', value: 'long', icon: 'hourglass-outline' },
];

export default function WorkoutDurationScreen({ navigation }) {
  const { updatePrefs } = useOnboarding();
  const { completeOnboarding } = useAuth();
  const pick = (val) => {
    updatePrefs({ workoutDuration: val });
    navigation.navigate('OnboardingNutrition', { onboarding: true });
  };

  return (
    <OnboardingLayout navigation={navigation} step={15} title="What's your ideal workout duration?">
      <ScrollView showsVerticalScrollIndicator={false}>
        {durations.map((d) => (
          <OptionCard
            key={d.value}
            title={d.title}
            subtitle={d.subtitle}
            icon={d.icon}
            onPress={() => pick(d.value)}
            style={{ marginTop: d.value === 'quick' ? 24 : 0 }}
          />
        ))}
      </ScrollView>
    </OnboardingLayout>
  );
}
