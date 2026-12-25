import { useTheme } from '../../context/ThemeContext';
import React, { useMemo } from 'react';
import CustomText from '../../components/CustomText';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image } from 'react-native';
import OnboardingLayout from '../../components/OnboardingLayout';
import { useOnboarding } from '../../context/OnboardingContext';

const goals = [
    {
        label: 'Improve Overall\nFitness',
        value: 'fitness',
        // Running / Active lifestyle
        image: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?q=80&w=600&auto=format&fit=crop',
    },
    {
        label: 'Get Stronger',
        value: 'stronger',
        // Heavy lifting / Power
        image: 'https://images.unsplash.com/photo-1532384661798-58b53a4fbe37?w=900&auto=format&fit=crop',
    },
    {
        label: 'Get Lean\nand Defined',
        value: 'lean',
        // Shredded abs / Lean muscle
        image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=600&auto=format&fit=crop',
    },
    {
        label: 'Bulk Up',
        value: 'bulk',
        // Massive bodybuilder
        image: 'https://images.unsplash.com/photo-1603287681836-b174ce5074c2?w=900&auto=format&fit=crop',
    },
];

export default function FitnessGoalScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { updatePrefs } = useOnboarding();
    const pick = (val) => {
        updatePrefs({ goal: val });
        navigation.navigate('OnboardingLocation', { goal: val });
    };

    return (
        <OnboardingLayout
            navigation={navigation}
            step={4}
            title="What's your current fitness goal?"
        >
            <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 24 }}>
                {goals.map((g) => (
                    <TouchableOpacity
                        key={g.value}
                        style={styles.card}
                        onPress={() => pick(g.value)}
                        activeOpacity={0.7}
                    >
                        {/* Text on the left */}
                        <View style={styles.textArea}>
                            <CustomText style={styles.cardLabel}>{g.label}</CustomText>
                        </View>

                        {/* Physique Image on the right */}
                        <View style={styles.imageArea}>
                            <Image
                                source={{ uri: g.image }}
                                style={styles.physiqueImage}
                                resizeMode="cover"
                            />
                            {/* Gradient Overlay for blending */}
                            <View style={styles.gradientOverlay} />
                        </View>
                    </TouchableOpacity>
                ))}
                <View style={{ height: 30 }} />
            </ScrollView>
        </OnboardingLayout>
    );
}

const getStyles = (theme) => StyleSheet.create({
    card: {
        backgroundColor: theme.surface, // Match reference card background
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
        height: 140, // Fixed height for consistency
        overflow: 'hidden',
    },
    textArea: {
        flex: 1.2,
        paddingLeft: 24,
        paddingVertical: 24,
        zIndex: 10,
    },
    cardLabel: {
        color: theme.textPrimary,
        fontSize: 16,
        fontWeight: '600',
        lineHeight: 24,
        letterSpacing: 0.3,
        textShadowColor: 'rgba(0,0,0,0.5)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 4,
    },
    imageArea: {
        flex: 1,
        height: '100%',
        alignItems: 'flex-end',
        justifyContent: 'center',
        position: 'relative',
    },
    physiqueImage: {
        width: '100%',
        height: '100%',
    },
    gradientOverlay: {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: 0,
        width: 60, // width of fade
        backgroundColor: 'transparent',
        shadowColor: theme.surface,
        shadowOffset: { width: -30, height: 0 },
        shadowOpacity: 1,
        shadowRadius: 15,
        elevation: 10,
    }
});
