import React, { useState, useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions, ImageBackground } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useTheme } from '../context/ThemeContext';
import { PrimaryButton } from '../components/Buttons';
import { useOnboarding } from '../context/OnboardingContext';

const { width } = Dimensions.get('window');
export default function DietaryPreferencesScreen({ navigation, route }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { prefs, updatePrefs } = useOnboarding();

    // Check if opened from settings
    const isSettings = route?.name === 'DietaryPreferences';

    const [selectedDiet, setSelectedDiet] = useState(prefs.diet || 'any');

    // Sync state if prefs populates after mount
    React.useEffect(() => {
        if (prefs?.diet) {
            setSelectedDiet(prefs.diet);
        }
    }, [prefs]);

    const options = [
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

    const toggle = (value) => {
        setSelectedDiet(value);
    };

    const handleAction = () => {
        updatePrefs({ diet: selectedDiet });

        if (isSettings) {
            navigation.goBack();
        } else {
            navigation.push('AILoading');
        }
    };

    return (
        <View style={styles.container}>
            <SafeAreaView style={{ flex: 1 }}>
                {/* Custom Header for Settings */}
                {isSettings && (
                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBackBtn}>
                            <Ionicons name="chevron-back" size={22} color={theme.textPrimary} />
                        </TouchableOpacity>
                        <CustomText style={styles.headerTitle}>Dietary Preferences</CustomText>
                        <View style={{ width: 40 }} />
                    </View>
                )}

                {/* Progress Dots for Onboarding */}
                {!isSettings && (
                    <View style={styles.progressDots}>
                        {[0, 1, 2].map(i => (
                            <View key={i} style={[styles.dot, i === 2 && styles.dotActive]}>
                                {i === 2 && <LinearGradient colors={theme.gradient.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />}
                            </View>
                        ))}
                    </View>
                )}

                <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
                    {!isSettings && (
                        <>
                            <CustomText style={styles.title}>Dietary{'\n'}preferences</CustomText>
                            <CustomText style={styles.subtitle}>Select all that apply. Our AI will tailor your meal plans perfectly.</CustomText>
                        </>
                    )}
                    <View style={styles.grid}>
                        {options.map(o => {
                            const isSelected = selectedDiet === o.value;
                            return (
                                <TouchableOpacity key={o.value} style={[styles.card, isSelected && styles.cardSelected]} onPress={() => toggle(o.value)} activeOpacity={0.8}>
                                    <ImageBackground source={{ uri: o.image }} style={styles.cardImage} imageStyle={styles.cardImageStyle}>
                                        <View style={[styles.overlay, isSelected && styles.overlaySelected]} />
                                        <View style={styles.cardContent}>
                                            <CustomText style={styles.cardLabel}>{o.label}</CustomText>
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
                </ScrollView>
                <View style={styles.footer}>
                    <PrimaryButton
                        text={isSettings ? "Save Changes" : "Continue to AI Plan"}
                        icon={isSettings ? "checkmark" : "sparkles"}
                        onPress={handleAction}
                    />
                    {!isSettings && <CustomText style={styles.hint}>You can change preferences in settings later.</CustomText>}
                </View>
            </SafeAreaView>
        </View>
    );
}

const cardW = (width - 48 - 12) / 2;
const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, height: 48 },
    headerBackBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: theme.glass, borderWidth: 1, borderColor: theme.border, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { color: theme.textPrimary, fontSize: 16, fontWeight: '700' },
    progressDots: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingTop: 16 },
    dot: { width: 32, height: 5, borderRadius: 3, backgroundColor: theme.primary, overflow: 'hidden' },
    dotActive: { width: 56 },
    body: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 100 },
    title: { fontSize: 32, fontWeight: '800', color: theme.textPrimary, letterSpacing: -0.5, lineHeight: 38 },
    subtitle: { fontSize: 14, color: theme.textSecondary, marginTop: 12, lineHeight: 20 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 28 },
    card: { width: '48%', height: 140, borderRadius: 16, marginBottom: 16, borderWidth: 2, borderColor: 'transparent' },
    cardSelected: { borderColor: theme.primary, transform: [{ scale: 0.98 }] },
    cardImage: { width: '100%', height: '100%', justifyContent: 'flex-end' },
    cardImageStyle: { borderRadius: 14 },
    overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 14 },
    overlaySelected: { backgroundColor: 'rgba(0,230,118,0.15)' },
    cardContent: { padding: 16, alignItems: 'center' },
    cardLabel: { color: theme.textPrimary, fontSize: 15, fontWeight: '700', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.8)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
    checkBadge: { position: 'absolute', top: 10, right: 10, backgroundColor: theme.primary, width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 3, elevation: 4 },
    footer: { paddingHorizontal: 24, paddingBottom: 16 },
    hint: { textAlign: 'center', color: theme.textTertiary, fontSize: 12, marginTop: 14 },
});
