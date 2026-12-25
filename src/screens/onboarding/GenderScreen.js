import React from 'react';
import OnboardingLayout from '../../components/OnboardingLayout';
import OptionCard from '../../components/OptionCard';
import { useOnboarding } from '../../context/OnboardingContext';

export default function GenderScreen({ navigation }) {
    const { updatePrefs } = useOnboarding();
    const pick = (val) => {
        updatePrefs({ gender: val });
        navigation.navigate('OnboardingExperience', { gender: val });
    };

    return (
        <OnboardingLayout
            navigation={navigation}
            step={1}
            title="Which gender do you identify with?"
        >
            <OptionCard title="Male" icon="male-outline" onPress={() => pick('male')} style={{ marginTop: 14 }} />
            <OptionCard title="Female" icon="female-outline" onPress={() => pick('female')} />
            <OptionCard title="Other" icon="male-female-outline" onPress={() => pick('other')} />
        </OnboardingLayout>
    );
}
