import React, { useState, useCallback } from 'react';
import { View, Text } from 'react-native';
import OnboardingLayout from '../../components/OnboardingLayout';
import ScrollPicker from '../../components/ScrollPicker';
import UnitToggle from '../../components/UnitToggle';
import GreenButton from '../../components/GreenButton';
import { useOnboarding } from '../../context/OnboardingContext';

// Convert total inches to feet'inches" display
const inchesToFeetLabel = (totalInches) => {
    const ft = Math.floor(totalInches / 12);
    const inches = totalInches % 12;
    return `${ft}'${inches}"`;
};

// Convert total inches to list item display
const inchesToFeetListItem = (totalInches) => {
    const ft = Math.floor(totalInches / 12);
    const inches = totalInches % 12;
    return `${ft}'${inches}"`;
};

export default function HeightScreen({ navigation }) {
    const [unit, setUnit] = useState('CM');
    const [heightCm, setHeightCm] = useState(170);
    const [heightInches, setHeightInches] = useState(67); // 5'7"
    const { updatePrefs } = useOnboarding();

    const handleUnitSwitch = (newUnit) => {
        if (newUnit === unit) return;
        if (newUnit === 'FT') {
            // Convert cm to total inches
            setHeightInches(Math.round(heightCm / 2.54));
        } else {
            // Convert total inches to cm
            setHeightCm(Math.round(heightInches * 2.54));
        }
        setUnit(newUnit);
    };

    const handleNext = () => {
        const valueCm = unit === 'CM' ? heightCm : Math.round(heightInches * 2.54);
        updatePrefs({ height: valueCm });
        navigation.navigate('OnboardingWeight', { height: valueCm, unit });
    };

    return (
        <OnboardingLayout
            navigation={navigation}
            step={8}
            title="What's your height?"
            bottomContent={
                <GreenButton label="NEXT" onPress={handleNext} />
            }
        >
            <View style={{ marginTop: 16 }}>
                <UnitToggle options={['CM', 'FT']} selected={unit} onSelect={handleUnitSwitch} />
            </View>

            {unit === 'CM' ? (
                <ScrollPicker
                    key="cm-picker"
                    min={100}
                    max={250}
                    initial={170}
                    unit="cm"
                    onValueChange={setHeightCm}
                />
            ) : (
                <ScrollPicker
                    key="ft-picker"
                    min={36}
                    max={96}
                    initial={67}
                    formatLabel={inchesToFeetLabel}
                    formatListItem={inchesToFeetListItem}
                    onValueChange={setHeightInches}
                />
            )}
        </OnboardingLayout>
    );
}
