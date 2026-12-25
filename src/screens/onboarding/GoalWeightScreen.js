import { useTheme } from '../../context/ThemeContext';
import React, { useState , useMemo } from 'react';
import CustomText from '../../components/CustomText';
import { View, Text, StyleSheet } from 'react-native';
import OnboardingLayout from '../../components/OnboardingLayout';
import HorizontalRuler from '../../components/HorizontalRuler';
import UnitToggle from '../../components/UnitToggle';
import GreenButton from '../../components/GreenButton';
import { useOnboarding } from '../../context/OnboardingContext';

export default function GoalWeightScreen({ navigation, route }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [unit, setUnit] = useState('KG');
    const { updatePrefs, prefs } = useOnboarding();
    const currentWeight = route?.params?.weight || prefs.weight;
    const [goalWeight, setGoalWeight] = useState(currentWeight);

    const diff = Number((goalWeight - currentWeight).toFixed(1));
    let insight = '';
    let emoji = '🏋️';
    if (diff === 0) {
        insight = "You're maintaining your current weight.\nPerfect! Let's focus on building strength and improving performance.";
    } else if (diff < 0) {
        insight = `You want to lose ${Math.abs(diff)}kg.\nWe'll create a plan to help you reach your target safely and effectively.`;
        emoji = '🎯';
    } else {
        insight = `You want to gain ${diff}kg.\nLet's build a plan to add healthy mass and strength.`;
        emoji = '💪';
    }

    return (
        <OnboardingLayout
            navigation={navigation}
            step={11}
            title="What's your goal weight?"
            showSkip
            onSkip={() => { updatePrefs({ goalWeight: currentWeight }); navigation.navigate('OnboardingDietary', { goalWeight: currentWeight, currentWeight }); }}
            bottomContent={
                <GreenButton label="NEXT" onPress={() => { updatePrefs({ goalWeight }); navigation.navigate('OnboardingDietary', { goalWeight, currentWeight }); }} />
            }
        >
            <View style={{ marginTop: 12 }}>
                <UnitToggle options={['KG', 'LB']} selected={unit} onSelect={setUnit} />
            </View>

            <HorizontalRuler
                min={30}
                max={200}
                initial={currentWeight}
                unit={unit.toLowerCase()}
                onValueChange={setGoalWeight}
            />

            {/* Insight card */}
            <View style={styles.card}>
                <CustomText style={styles.emoji}>{emoji}</CustomText>
                <View style={{ flex: 1 }}>
                    <CustomText style={styles.cardText}>{insight}</CustomText>
                </View>
            </View>
        </OnboardingLayout>
    );
}

const getStyles = (theme) => StyleSheet.create({
    card: {
        flexDirection: 'row',
        backgroundColor: theme.cardBg,
        borderRadius: 16,
        padding: 20,
        marginTop: 24,
        alignItems: 'flex-start',
    },
    emoji: {
        fontSize: 28,
        marginRight: 14,
    },
    cardText: {
        color: theme.textPrimary,
        fontSize: 14,
        lineHeight: 22,
    },
});
