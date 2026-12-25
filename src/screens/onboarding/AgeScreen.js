import React, { useState } from 'react';
import OnboardingLayout from '../../components/OnboardingLayout';
import ScrollPicker from '../../components/ScrollPicker';
import GreenButton from '../../components/GreenButton';
import { useOnboarding } from '../../context/OnboardingContext';

export default function AgeScreen({ navigation }) {
    const [age, setAge] = useState(30);
    const { updatePrefs } = useOnboarding();

    return (
        <OnboardingLayout
            navigation={navigation}
            step={7}
            title="What's your age?"
            bottomContent={
                <GreenButton label="NEXT" onPress={() => { updatePrefs({ age }); navigation.navigate('OnboardingHeight', { age }); }} />
            }
        >
            <ScrollPicker min={14} max={80} initial={30} onValueChange={setAge} />
        </OnboardingLayout>
    );
}
