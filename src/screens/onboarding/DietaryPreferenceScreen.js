import { useTheme } from '../../context/ThemeContext';
import React, { useState , useMemo } from 'react';
import CustomText from '../../components/CustomText';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OnboardingLayout from '../../components/OnboardingLayout';
import GreenButton from '../../components/GreenButton';
import { useOnboarding } from '../../context/OnboardingContext';

const GREEN = '#77E5C6';

const dietaryOptions = [
    { label: 'Any', value: 'any', image: require('../../../docs/atelier/Onboarding-icons/plate.webp') },
    { label: 'Vegetarian', value: 'vegetarian', image: require('../../../docs/atelier/Onboarding-icons/salad.webp') },
    { label: 'Vegan', value: 'vegan', image: require('../../../docs/atelier/Onboarding-icons/vegan.webp') },
    { label: 'Keto', value: 'keto', image: require('../../../docs/atelier/Onboarding-icons/boiled.webp') },
    { label: 'Paleo', value: 'paleo', image: require('../../../docs/atelier/Onboarding-icons/chicken.webp') },
    { label: 'Pescetarian', value: 'pescetarian', image: require('../../../docs/atelier/Onboarding-icons/salmon.webp') },
    { label: 'Mediterranean', value: 'mediterranean', image: require('../../../docs/atelier/Onboarding-icons/oil.webp') },
    { label: 'Carnivore', value: 'carnivore', image: require('../../../docs/atelier/Onboarding-icons/tikka.webp') },
    { label: 'Halal', value: 'halal', image: require('../../../docs/atelier/Onboarding-icons/pot.webp') },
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
            step={12}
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
                                <View style={{flex:1,backgroundColor:theme.surface,borderRadius:18,padding:8,alignItems:'center',justifyContent:'center',gap:5}}>
                                <Image source={option.image} resizeMode="contain" style={{width:58,height:58}}/>
                                <CustomText style={{color:theme.textPrimary,textAlign:'center',fontWeight:'700'}}>{option.label}</CustomText>
                                {isSelected&&<View style={styles.checkBadge}><Ionicons name="checkmark" size={14} color={theme.onPrimary}/></View>}
                                </View>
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
        height: 120, // Square-ish cards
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
