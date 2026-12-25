import React from 'react';
import OnboardingLayout from '../../components/OnboardingLayout';
import OptionCard from '../../components/OptionCard';
import { useOnboarding } from '../../context/OnboardingContext';

export default function WorkoutFrequencyScreen({ navigation }) {
    const { updatePrefs } = useOnboarding();
    const pick = (val) => {
        updatePrefs({ frequency: val });
        navigation.navigate('OnboardingGoal', { frequency: val });
    };

    return (
        <OnboardingLayout
            navigation={navigation}
            step={3}
            title="How often do you work out?"
        >
            <OptionCard
                title="Regularly"
                subtitle="I work out regularly, at least twice a week"
                icon="calendar-number-outline"
                onPress={() => pick('regularly')}
                style={{ marginTop: 50 }}
            />
            <OptionCard
                title="Inconsistently"
                subtitle="I train inconsistently, some weeks I do, some weeks I don't"
                icon="calendar-outline"
                onPress={() => pick('inconsistently')}
            />
            <OptionCard
                title="Never"
                subtitle="I've never trained or I haven't worked out in over 6 months"
                icon="calendar-clear-outline"
                onPress={() => pick('never')}
            />
        </OnboardingLayout>
    );
}
