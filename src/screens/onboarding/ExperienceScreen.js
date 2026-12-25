import React from 'react';
import OnboardingLayout from '../../components/OnboardingLayout';
import OptionCard from '../../components/OptionCard';
import { useOnboarding } from '../../context/OnboardingContext';

export default function ExperienceScreen({ navigation }) {
    const { updatePrefs } = useOnboarding();
    const pick = (val) => {
        updatePrefs({ experience: val });
        navigation.navigate('OnboardingFrequency', { experience: val });
    };

    return (
        <OnboardingLayout
            navigation={navigation}
            step={2}
            title="What's your strength training experience?"
        >
            <OptionCard
                title="Beginner"
                subtitle="Less than 1 year"
                icon="walk-outline"
                onPress={() => pick('beginner')}
                style={{ marginTop: 50 }}
            />
            <OptionCard
                title="Intermediate"
                subtitle="1–2 years"
                icon="bicycle-outline"
                onPress={() => pick('intermediate')}
            />
            <OptionCard
                title="Advanced"
                subtitle="2–4 years"
                icon="barbell-outline"
                onPress={() => pick('advanced')}
            />
            <OptionCard title="Expert" subtitle="Over 4 years" icon="trophy-outline" onPress={()=>pick('expert')}/>
        </OnboardingLayout>
    );
}
