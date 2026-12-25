import React from 'react';
import { ScrollView } from 'react-native';
import OnboardingLayout from '../../components/OnboardingLayout';
import OptionCard from '../../components/OptionCard';
import { useOnboarding } from '../../context/OnboardingContext';

const locations = [
    {
        title: 'Large Gym',
        subtitle: 'Fully equipped gym with machines, cables, and free weights',
        icon: 'grid',
        value: 'large',
    },
    {
        title: 'Small Gym',
        subtitle: 'Compact gym with dumbbells, barbells, and basic equipment',
        icon: 'barbell',
        value: 'small',
    },
    {
        title: 'Home Gym',
        subtitle: 'Limited equipment, such as dumbbells, bands and pull-up bar',
        icon: 'home',
        value: 'home',
    },
    {
        title: 'Bodyweight',
        subtitle: 'No equipment — bodyweight exercises only',
        icon: 'accessibility',
        value: 'bodyweight',
    },
];

export default function WorkoutLocationScreen({ navigation }) {
    const { updatePrefs } = useOnboarding();
    const pick = (val) => {
        updatePrefs({ location: val });
        navigation.navigate('OnboardingFocusAreas', { location: val });
    };

    return (
        <OnboardingLayout
            navigation={navigation}
            step={5}
            title="Where do you work out?"
        >
            <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 16 }}>
                {locations.map((loc) => (
                    <OptionCard
                        key={loc.value}
                        title={loc.title}
                        subtitle={loc.subtitle}
                        icon={loc.icon}
                        onPress={() => pick(loc.value)}
                    />
                ))}
            </ScrollView>
        </OnboardingLayout>
    );
}
