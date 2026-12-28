import { useTheme } from '../../context/ThemeContext';
import React, { useState , useMemo } from 'react';
import CustomText from '../../components/CustomText';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OnboardingLayout from '../../components/OnboardingLayout';
import GreenButton from '../../components/GreenButton';
import { useOnboarding } from '../../context/OnboardingContext';

const GREEN = '#77E5C6';

const allergyOptions = [
    { label: 'None', value: 'none', image: require('../../../docs/atelier/Onboarding-icons/shield.webp') }, // clean plate/healthy
    { label: 'Gluten / Wheat', value: 'gluten', image: require('../../../docs/atelier/Onboarding-icons/toast.webp') },
    { label: 'Dairy', value: 'dairy', image: require('../../../docs/atelier/Onboarding-icons/dairy.webp') },
    { label: 'Peanuts', value: 'peanuts', image: require('../../../docs/atelier/Onboarding-icons/peanuts.webp') },
    { label: 'Eggs', value: 'eggs', image: require('../../../docs/atelier/Onboarding-icons/eggs.webp') },
    { label: 'Seafood', value: 'seafood', image: require('../../../docs/atelier/Onboarding-icons/salmon.webp') },
    { label: 'Soy', value: 'soy', image: require('../../../docs/atelier/Onboarding-icons/dal.webp') },
    { label: 'Shellfish', value: 'shellfish', image: require('../../../docs/atelier/Onboarding-icons/shrimp.webp') },
    { label: 'Sesame', value: 'sesame', image: require('../../../docs/atelier/Onboarding-icons/masala.webp') },
];

export default function FoodAllergiesScreen({ navigation, route }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [selectedAllergies, setSelectedAllergies] = useState(['none']);
    const { updatePrefs } = useOnboarding();

    // Carry forward params
    const currentWeight = route?.params?.currentWeight || 70;
    const goalWeight = route?.params?.goalWeight || 70;
    const diet = route?.params?.diet || 'any';

    const toggleAllergy = (val) => {
        if (val === 'none') {
            setSelectedAllergies(['none']);
        } else {
            let next = selectedAllergies.filter(item => item !== 'none');
            if (next.includes(val)) {
                next = next.filter(item => item !== val);
            } else {
                next.push(val);
            }
            if (next.length === 0) next = ['none'];
            setSelectedAllergies(next);
        }
    };

    const handleNext = () => {
        updatePrefs({ allergies: selectedAllergies });
        navigation.navigate('OnboardingWorkoutDays', {
            currentWeight,
            goalWeight,
            diet,
            allergies: selectedAllergies
        });
    };

    return (
        <OnboardingLayout
            navigation={navigation}
            step={13}
            title="Any food allergies or exclusions?"
            subtitle="Select all that apply. We will exclude these from your custom meal plans."
            showSkip
            onSkip={() => setSelectedAllergies(['none']) || handleNext()}
            bottomContent={
                <GreenButton label="NEXT" onPress={handleNext} />
            }
        >
            <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 24, paddingBottom: 40 }}>
                {allergyOptions.map((option) => {
                    const isSelected = selectedAllergies.includes(option.value);
                    return (
                        <TouchableOpacity
                            key={option.value}
                            style={[
                                styles.card,
                                isSelected && styles.cardSelected
                            ]}
                            onPress={() => toggleAllergy(option.value)}
                            activeOpacity={0.7}
                        >
                            <View style={[styles.imageWrapper, isSelected && styles.imageWrapperSelected]}>
                                <Image source={option.image} style={styles.thumbnail} />
                            </View>
                            <CustomText style={styles.cardLabel}>{option.label}</CustomText>

                            {/* Checkbox circle on the right */}
                            <View style={[
                                styles.checkbox,
                                isSelected && styles.checkboxActive
                            ]}>
                                {isSelected && <Ionicons name="checkmark" size={14} color={theme.onPrimary} />}
                            </View>
                        </TouchableOpacity>
                    );
                })}
                <View style={{ height: 40 }} />
            </ScrollView>
        </OnboardingLayout>
    );
}

const getStyles = (theme) => StyleSheet.create({
    card: {
        backgroundColor: theme.cardBg,
        borderRadius: 16,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        borderWidth: 1.5,
        borderColor: 'transparent',
    },
    cardSelected: {
        borderColor: theme.primary,
        backgroundColor: 'rgba(123, 255, 0, 0.05)',
    },
    imageWrapper: {
        width: 48,
        height: 48,
        borderRadius: 8,
        overflow: 'hidden',
        marginRight: 16,
        borderWidth: 1,
        borderColor: theme.borderLight,
    },
    imageWrapperSelected: {
        borderColor: theme.primary,
    },
    thumbnail: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    cardLabel: {
        flex: 1,
        color: theme.textPrimary,
        fontSize: 16,
        fontWeight: '600',
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: theme.borderLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkboxActive: {
        backgroundColor: theme.primary,
        borderColor: theme.primary,
    },
});
