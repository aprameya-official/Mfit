import { useTheme } from '../../context/ThemeContext';
import React, { useMemo } from 'react';
import CustomText from '../../components/CustomText';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OnboardingLayout from '../../components/OnboardingLayout';
import { useOnboarding } from '../../context/OnboardingContext';
import { useAuth } from '../../context/AuthContext';

const GREEN = '#7BFF00';

export default function PlanTypeScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { updatePrefs } = useOnboarding();
    const { completeOnboarding } = useAuth();

    const pick = (type) => {
        updatePrefs({ planType: type });
        navigation.navigate('OnboardingSocialProof', { planType: type });
    };

    return (
        <OnboardingLayout
            navigation={navigation}
            step={15}
            title="How would you like to set up your workouts?"
            subtitle="You can change this anytime"
        >
            <View style={{ marginTop: 16 }}>
                {/* AI-Generated */}
                <TouchableOpacity style={styles.card} onPress={() => pick('ai')} activeOpacity={0.7}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="sparkles" size={22} color={theme.primary} style={{ marginRight: 10 }} />
                        <CustomText style={styles.cardTitle}>AI-Generated Plan</CustomText>
                        <View style={styles.badge}>
                            <CustomText style={styles.badgeText}>RECOMMENDED</CustomText>
                        </View>
                    </View>
                    <CustomText style={styles.cardDesc}>
                        Get a fully personalized workout plan made just for you. Ideal for users who want a plan that fits their needs, maximizing performance and results.
                    </CustomText>
                    <View style={styles.chevronWrap}>
                        <Ionicons name="chevron-forward" size={20} color={theme.textTertiary} />
                    </View>
                </TouchableOpacity>

                {/* Custom */}
                <TouchableOpacity style={styles.card} onPress={() => pick('custom')} activeOpacity={0.7}>
                    <View style={styles.cardHeader}>
                        <Ionicons name="build-outline" size={22} color={theme.textSecondary} style={{ marginRight: 10 }} />
                        <CustomText style={styles.cardTitle}>Custom Plan</CustomText>
                    </View>
                    <CustomText style={styles.cardDesc}>
                        Create and organize your own workouts. Ideal for users who want to build a plan from scratch or log an existing one.
                    </CustomText>
                    <View style={styles.chevronWrap}>
                        <Ionicons name="chevron-forward" size={20} color={theme.textTertiary} />
                    </View>
                </TouchableOpacity>
            </View>
        </OnboardingLayout>
    );
}

const getStyles = (theme) => StyleSheet.create({
    card: {
        backgroundColor: theme.cardBg,
        borderRadius: 16,
        padding: 24,
        marginBottom: 14,
        position: 'relative',
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        flexWrap: 'wrap',
        gap: 8,
    },
    cardTitle: {
        color: theme.textPrimary,
        fontSize: 18,
        fontWeight: '700',
        flexShrink: 1,
    },
    badge: {
        backgroundColor: GREEN,
        borderRadius: 6,
        paddingHorizontal: 8,
        paddingVertical: 4,
        flexShrink: 0,
    },
    badgeText: {
        color: theme.onPrimary,
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    cardDesc: {
        color: theme.textSecondary,
        fontSize: 14,
        lineHeight: 22,
        paddingRight: 24,
    },
    chevronWrap: {
        position: 'absolute',
        right: 20,
        top: '50%',
        marginTop: -10,
    },
});
