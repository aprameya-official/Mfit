import { useTheme } from '../../context/ThemeContext';
import React, { useState , useMemo } from 'react';
import CustomText from '../../components/CustomText';
import { View, Text, StyleSheet } from 'react-native';
import OnboardingLayout from '../../components/OnboardingLayout';
import HorizontalRuler from '../../components/HorizontalRuler';
import UnitToggle from '../../components/UnitToggle';
import GreenButton from '../../components/GreenButton';
import { useOnboarding } from '../../context/OnboardingContext';

export default function WeightScreen({ navigation, route }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [unit, setUnit] = useState('KG');
    const [weight, setWeight] = useState(70);
    const { updatePrefs } = useOnboarding();

    const heightCm = route?.params?.height || 170;
    const bmi = (weight / ((heightCm / 100) ** 2)).toFixed(1);
    const bmiMsg =
        bmi < 18.5
            ? "You're underweight. Let's build strength and gain healthy mass!"
            : bmi < 25
                ? `Your BMI is ${bmi}. That's awesome! Let's get you even stronger and healthier`
                : `Your BMI is ${bmi}. Let's work together to get you in great shape!`;

    return (
        <OnboardingLayout
            navigation={navigation}
            step={9}
            title="What's your weight?"
            bottomContent={
                <GreenButton label="NEXT" onPress={() => { updatePrefs({ weight }); navigation.navigate('OnboardingGoalWeight', { weight, bmi }); }} />
            }
        >
            <View style={{ marginTop: 12 }}>
                <UnitToggle options={['KG', 'LB']} selected={unit} onSelect={setUnit} />
            </View>

            <HorizontalRuler
                min={30}
                max={200}
                initial={70}
                unit={unit.toLowerCase()}
                onValueChange={setWeight}
            />

            {/* BMI card */}
            <View style={styles.bmiCard}>
                <CustomText style={styles.bmiEmoji}>🔥</CustomText>
                <CustomText style={styles.bmiText}>{bmiMsg}</CustomText>
            </View>
        </OnboardingLayout>
    );
}

const getStyles = (theme) => StyleSheet.create({
    bmiCard: {
        flexDirection: 'row',
        backgroundColor: theme.cardBg,
        borderRadius: 16,
        padding: 20,
        marginTop: 24,
        alignItems: 'flex-start',
    },
    bmiEmoji: {
        fontSize: 28,
        marginRight: 14,
    },
    bmiText: {
        color: theme.textPrimary,
        fontSize: 14,
        lineHeight: 22,
        flex: 1,
    },
});
