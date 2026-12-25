import { useTheme } from '../../context/ThemeContext';
import React, { useState , useMemo } from 'react';
import CustomText from '../../components/CustomText';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import OnboardingLayout from '../../components/OnboardingLayout';
import GreenButton from '../../components/GreenButton';
import { useOnboarding } from '../../context/OnboardingContext';

export default function WorkoutDaysScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [days, setDays] = useState(4);
    const { updatePrefs } = useOnboarding();

    return (
        <OnboardingLayout
            navigation={navigation}
            step={13}
            title="How often would you like to work out?"
            bottomContent={
                <GreenButton label="NEXT" onPress={() => { updatePrefs({ workoutDays: days }); navigation.navigate('OnboardingDuration', { days }); }} />
            }
        >
            <View style={styles.center}>
                <View style={styles.stepperRow}>
                    <TouchableOpacity
                        style={styles.stepperBtn}
                        onPress={() => setDays(Math.max(1, days - 1))}
                        activeOpacity={0.7}
                    >
                        <CustomText style={styles.stepperText}>−</CustomText>
                    </TouchableOpacity>

                    <CustomText style={styles.bigNumber}>{days}</CustomText>

                    <TouchableOpacity
                        style={styles.stepperBtn}
                        onPress={() => setDays(Math.min(7, days + 1))}
                        activeOpacity={0.7}
                    >
                        <CustomText style={styles.stepperText}>+</CustomText>
                    </TouchableOpacity>
                </View>

                <CustomText style={styles.label}>days per week</CustomText>
            </View>
        </OnboardingLayout>
    );
}

const getStyles = (theme) => StyleSheet.create({
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    stepperRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    stepperBtn: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: 'rgba(40, 70, 80, 0.8)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    stepperText: {
        color: theme.textPrimary,
        fontSize: 28,
        fontWeight: '300',
    },
    bigNumber: {
        color: theme.textPrimary,
        fontSize: 80,
        fontWeight: '700',
        marginHorizontal: 40,
    },
    label: {
        color: theme.textSecondary,
        fontSize: 18,
        marginTop: 8,
    },
});
