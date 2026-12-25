import { useTheme } from '../../context/ThemeContext';
import React, { useState , useMemo } from 'react';
import CustomText from '../../components/CustomText';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ImageBackground } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OnboardingLayout from '../../components/OnboardingLayout';
import GreenButton from '../../components/GreenButton';
import { useOnboarding } from '../../context/OnboardingContext';

const GREEN = '#7BFF00';

const dietaryOptions = [
    { label: 'Any', value: 'any', image: 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=900&auto=format&fit=crop' },
    { label: 'Vegetarian', value: 'vegetarian', image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=400&auto=format&fit=crop' },
    { label: 'Vegan', value: 'vegan', image: 'https://images.unsplash.com/photo-1511690743698-d9d85f2fbf38?q=80&w=400&auto=format&fit=crop' },
    { label: 'Keto', value: 'keto', image: 'https://plus.unsplash.com/premium_photo-1664648005718-91b617643af5?w=900&auto=format&fit=crop' },
    { label: 'Paleo', value: 'paleo', image: 'https://images.unsplash.com/photo-1547496502-affa22d38842?q=80&w=400&auto=format&fit=crop' },
    { label: 'Pescetarian', value: 'pescetarian', image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?q=80&w=400&auto=format&fit=crop' },
    { label: 'Mediterranean', value: 'mediterranean', image: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?q=80&w=400&auto=format&fit=crop' },
    { label: 'Carnivore', value: 'carnivore', image: 'https://plus.unsplash.com/premium_photo-1668616816720-c293b5f4debd?w=900&auto=format&fit=crop' },
    { label: 'Halal', value: 'halal', image: 'https://images.unsplash.com/photo-1628294895950-9805252327bc?q=80&w=400&auto=format&fit=crop' },
];

export default function DietaryPreferenceScreen({ navigation, route }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [selectedDiet, setSelectedDiet] = useState('any');
    const { updatePrefs } = useOnboarding();

    // Carry forward any params from previous screens
    const currentWeight = route?.params?.currentWeight || 70;
    const goalWeight = route?.params?.goalWeight || 70;

    const handleNext = () => {
        updatePrefs({ diet: selectedDiet });
        navigation.navigate('OnboardingAllergies', {
            currentWeight,
            goalWeight,
            diet: selectedDiet
        });
    };

    return (
        <OnboardingLayout
            navigation={navigation}
            step={11} // Updated step count to fit 15 total screens
            title="Any specific dietary preferences?"
            subtitle="This helps us tailor your meal plans and calorie goals."
            showSkip
            onSkip={() => setSelectedDiet('any') || handleNext()}
            bottomContent={
                <GreenButton label="NEXT" onPress={handleNext} />
            }
        >
            <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 24, paddingBottom: 40 }}>
                <View style={styles.grid}>
                    {dietaryOptions.map((option) => {
                        const isSelected = selectedDiet === option.value;
                        return (
                            <TouchableOpacity
                                key={option.value}
                                style={[
                                    styles.card,
                                    isSelected && styles.cardSelected
                                ]}
                                onPress={() => setSelectedDiet(option.value)}
                                activeOpacity={0.8}
                            >
                                <ImageBackground
                                    source={{ uri: option.image }}
                                    style={styles.cardImage}
                                    imageStyle={styles.cardImageStyle}
                                >
                                    {/* Gradient overlay to ensure text is readable */}
                                    <View style={[
                                        styles.overlay,
                                        isSelected && styles.overlaySelected
                                    ]} />

                                    <View style={styles.cardContent}>
                                        <CustomText style={styles.label}>
                                            {option.label}
                                        </CustomText>
                                    </View>

                                    {isSelected && (
                                        <View style={styles.checkBadge}>
                                            <Ionicons name="checkmark" size={14} color={theme.onPrimary} />
                                        </View>
                                    )}
                                </ImageBackground>
                            </TouchableOpacity>
                        );
                    })}
                </View>
                <View style={{ height: 40 }} />
            </ScrollView>
        </OnboardingLayout>
    );
}

const getStyles = (theme) => StyleSheet.create({
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    card: {
        width: '48%', // Two columns
        height: 140, // Square-ish cards
        borderRadius: 16,
        marginBottom: 16,
        borderWidth: 2,
        borderColor: 'transparent',
    },
    cardSelected: {
        borderColor: theme.primary,
        transform: [{ scale: 0.98 }] // Slight press effect when selected
    },
    cardImage: {
        width: '100%',
        height: '100%',
        justifyContent: 'flex-end',
    },
    cardImageStyle: {
        borderRadius: 14,
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.45)', // Darken image
        borderRadius: 14,
    },
    overlaySelected: {
        backgroundColor: 'rgba(123, 255, 0, 0.15)', // Green tint
    },
    cardContent: {
        padding: 16,
        alignItems: 'center',
    },
    label: {
        color: theme.textPrimary,
        fontSize: 15,
        fontWeight: '700',
        textAlign: 'center',
        textShadowColor: 'rgba(0,0,0,0.8)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 3,
    },
    checkBadge: {
        position: 'absolute',
        top: 10,
        right: 10,
        backgroundColor: theme.primary,
        width: 24,
        height: 24,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 3,
        elevation: 4,
    },
});
