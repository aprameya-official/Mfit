import React, { useState, useEffect, useMemo, useRef } from 'react';
import CustomText from '../components/CustomText';
import { View, StyleSheet, ScrollView, TouchableOpacity, Dimensions, ActivityIndicator, Image, Animated, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { PrimaryButton } from '../components/Buttons';
import { analyzeFoodImage } from '../services/geminiService';
import { useFoodLog } from '../context/FoodLogContext';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');

const BASE_MICROS = [
    { key: 'vitaminC', label: 'Vitamin C', icon: 'sunny-outline', color: '#FFA726', unit: 'mg' },
    { key: 'iron', label: 'Iron', icon: 'ellipse', color: '#EF5350', unit: 'mg' },
    { key: 'calcium', label: 'Calcium', icon: 'fitness-outline', color: '#29B6F6', unit: 'mg' },
    { key: 'potassium', label: 'Potassium', icon: 'water-outline', color: '#66BB6A', unit: 'mg' },
];

export default function NutritionalAnalysisScreen({ route, navigation }) {
    const { theme, isDarkMode } = useTheme();
    const isDark = isDarkMode;
    const styles = useMemo(() => getStyles(theme, isDark), [theme, isDark]);
    const { base64Image, uri } = route.params || {};
    const { logFood } = useFoodLog();

    const [loading, setLoading] = useState(true);
    const [foodData, setFoodData] = useState(null);
    const [error, setError] = useState(null);

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(30)).current;

    useEffect(() => {
        if (!base64Image) {
            setError('No image provided.');
            setLoading(false);
            return;
        }

        analyzeFoodImage(base64Image)
            .then(data => {
                setFoodData(data);
                Animated.parallel([
                    Animated.timing(fadeAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
                    Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true })
                ]).start();
            })
            .catch(err => {
                console.error(err);
                setError('Failed to analyze the food. Please try again.');
            })
            .finally(() => setLoading(false));
    }, [base64Image]);

    const handleAddToLog = () => {
        if (!foodData) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

        logFood({
            name: foodData.name,
            calories: foodData.calories,
            protein: foodData.protein,
            carbs: foodData.carbs,
            fat: foodData.fat,
            fiber: foodData.fiber,
            sugar: foodData.sugar,
            sodium: foodData.sodium,
            calcium: foodData.calcium,
            vitaminD: foodData.vitaminD,
            vitaminC: foodData.vitaminC,
            iron: foodData.iron,
            potassium: foodData.potassium,
            magnesium: foodData.magnesium,
            zinc: foodData.zinc,
            servingSize: foodData.servingSize,
            isAIGenerated: true,
            date:route.params?.date, mealSlot:route.params?.mealSlot || 'snack'
        });

        navigation.goBack();
    };

    // Loading State
    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                {uri && <Image source={{ uri }} style={styles.bgImage} blurRadius={12} />}
                <View style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? 'rgba(5,19,23,0.8)' : 'rgba(255,255,255,0.7)' }]} />
                <BlurView
                    tint={isDark ? 'dark' : 'light'}
                    intensity={Platform.OS === 'ios' ? 80 : 100}
                    style={styles.loadingBox}
                >
                    <ActivityIndicator size="large" color={theme.primary} style={{ marginBottom: 20 }} />
                    <CustomText style={styles.loadingTitle}>AI Analysis in Progress</CustomText>
                    <CustomText style={styles.loadingSub}>Extracting macros & ingredients...</CustomText>
                </BlurView>
            </View>
        );
    }

    // Error State
    if (error || !foodData) {
        return (
            <View style={styles.loadingContainer}>
                {uri && <Image source={{ uri }} style={styles.bgImage} blurRadius={15} />}
                <View style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? 'rgba(5,19,23,0.9)' : 'rgba(0,0,0,0.6)' }]} />
                <View style={styles.errorBox}>
                    <Ionicons name="warning-outline" size={48} color={theme.error} style={{ marginBottom: 16 }} />
                    <CustomText style={styles.errorTitle}>Analysis Failed</CustomText>
                    <CustomText style={styles.errorMsg}>{error || 'Something went wrong.'}</CustomText>
                    <TouchableOpacity
                        onPress={() => navigation.goBack()}
                        style={[styles.retryBtn, { backgroundColor: theme.primary }]}
                    >
                        <CustomText style={[styles.retryText, { color: theme.onPrimary }]}>Try Again</CustomText>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    const macros = [
        { label: 'Protein', value: `${foodData.protein || 0}g`, pct: Math.min((foodData.protein / 50) * 100, 100), color: theme.macros.protein, icon: 'egg-outline' },
        { label: 'Carbs', value: `${foodData.carbs || 0}g`, pct: Math.min((foodData.carbs / 100) * 100, 100), color: theme.macros.carbs, icon: 'pizza-outline' },
        { label: 'Fat', value: `${foodData.fat || 0}g`, pct: Math.min((foodData.fat / 30) * 100, 100), color: theme.macros.fat, icon: 'water-outline' },
        { label: 'Fiber', value: `${foodData.fiber || 0}g`, pct: Math.min((foodData.fiber / 15) * 100, 100), color: theme.macros.fiber, icon: 'leaf-outline' },
    ];

    const micros = BASE_MICROS.map(m => ({
        ...m,
        value: `${foodData[m.key] || 0}${m.unit}`
    }));

    return (
        <View style={styles.container}>
            {uri && (
                <View style={StyleSheet.absoluteFill}>
                    <Image source={{ uri }} style={StyleSheet.absoluteFill} />
                    <LinearGradient
                        colors={[isDark ? 'rgba(5,19,23,0.3)' : 'rgba(255,255,255,0.3)', theme.background]}
                        locations={[0, 0.4]}
                        style={StyleSheet.absoluteFill}
                    />
                </View>
            )}

            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="chevron-back" size={22} color={theme.textPrimary} />
                    </TouchableOpacity>
                    <CustomText style={styles.headerTitle}>Analysis Results</CustomText>
                    <TouchableOpacity style={styles.backBtn}>
                        <Ionicons name="share-outline" size={20} color={theme.textPrimary} />
                    </TouchableOpacity>
                </View>

                <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
                    <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
                        <View style={styles.titleContainer}>
                            <CustomText style={styles.foodName}>{foodData.name}</CustomText>
                            <CustomText style={styles.servingSize}>Est. Serving: {foodData.servingSize}</CustomText>
                        </View>

                        {foodData.harmfulIngredients && foodData.harmfulIngredients.length > 0 && (
                            <View style={styles.warningBox}>
                                <Ionicons name="warning" size={16} color="#FFB74D" />
                                <CustomText style={styles.warningText}>Heads up! Contains: {foodData.harmfulIngredients.join(', ')}</CustomText>
                            </View>
                        )}

                        {/* Calorie Hero Card */}
                        <LinearGradient
                            colors={isDark ? ['rgba(57,255,20,0.12)', 'rgba(57,255,20,0.02)'] : ['rgba(45,184,10,0.1)', 'rgba(45,184,10,0.02)']}
                            style={styles.totalCard}
                        >
                            <View style={[styles.totalBorder, { borderColor: isDark ? 'rgba(57,255,20,0.15)' : 'rgba(0,0,0,0.06)', backgroundColor: isDark ? 'rgba(15,33,37,0.5)' : 'rgba(255,255,255,0.7)' }]}>
                                <Ionicons name="flame" size={20} color={theme.primary} />
                                <CustomText style={styles.totalLabel}>Total Calories</CustomText>
                                <CustomText style={styles.totalValue}>{foodData.calories}</CustomText>
                                <CustomText style={styles.totalUnit}>kcal</CustomText>
                            </View>
                        </LinearGradient>

                        {/* Macronutrients */}
                        <CustomText style={styles.section}>Macronutrients</CustomText>
                        <View style={styles.macroGrid}>
                            {macros.map(m => (
                                <View key={m.label} style={[styles.macroCard, { borderColor: theme.border, borderTopColor: m.color, borderTopWidth: 2 }]}>
                                    <Ionicons name={m.icon} size={18} color={m.color} />
                                    <CustomText style={styles.macroLabel}>{m.label}</CustomText>
                                    <CustomText style={styles.macroVal}>{m.value}</CustomText>
                                    <View style={styles.macroBar}>
                                        <View style={[styles.macroFill, { width: `${m.pct}%`, backgroundColor: m.color }]} />
                                    </View>
                                </View>
                            ))}
                        </View>

                        {/* Micronutrients */}
                        <CustomText style={styles.section}>Micronutrients</CustomText>
                        <View style={styles.microGrid}>
                            {micros.map(m => (
                                <View key={m.label} style={[styles.microCard, { borderColor: theme.border }]}>
                                    <LinearGradient colors={[m.color + '25', m.color + '08']} style={styles.microIcon}>
                                        <Ionicons name={m.icon} size={18} color={m.color} />
                                    </LinearGradient>
                                    <CustomText style={styles.microLabel}>{m.label}</CustomText>
                                    <CustomText style={styles.microVal}>{m.value}</CustomText>
                                </View>
                            ))}
                        </View>
                        <View style={{ height: 100 }} />
                    </Animated.View>
                </ScrollView>
                <View style={styles.footer}>
                    <PrimaryButton text="Add to Daily Log" icon="add-circle-outline" onPress={handleAddToLog} />
                </View>
            </SafeAreaView>
        </View>
    );
}

const cardW = (width - 48 - 12) / 2;
const getStyles = (theme, isDark) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },

    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, height: 48 },
    backBtn: {
        width: 40, height: 40, borderRadius: 20,
        backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
        borderWidth: 1, borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
        alignItems: 'center', justifyContent: 'center'
    },
    headerTitle: { fontSize: 16, fontFamily: 'Manrope_600SemiBold', color: theme.textPrimary },

    body: { paddingHorizontal: 24, paddingBottom: 100, paddingTop: 16 },

    titleContainer: { alignItems: 'center', marginBottom: 16 },
    foodName: { fontSize: 28, color: theme.textPrimary, textAlign: 'center', fontFamily: 'Manrope_700Bold' },
    servingSize: { fontSize: 14, color: theme.primary, fontFamily: 'Manrope_600SemiBold', marginTop: 4 },

    warningBox: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: isDark ? 'rgba(255,167,38,0.1)' : 'rgba(255,167,38,0.08)',
        padding: 14, borderRadius: 16, marginBottom: 16,
        borderWidth: 1, borderColor: isDark ? 'rgba(255,167,38,0.3)' : 'rgba(255,167,38,0.25)', gap: 10
    },
    warningText: { color: '#FFB74D', fontSize: 12, fontFamily: 'Manrope_500Medium', flex: 1 },

    totalCard: { borderRadius: 24, overflow: 'hidden' },
    totalBorder: {
        padding: 28, borderRadius: 24, borderWidth: 1, alignItems: 'center',
    },
    totalLabel: { fontSize: 13, color: theme.textSecondary, fontFamily: 'Manrope_600SemiBold', marginTop: 8 },
    totalValue: { fontSize: 56, color: theme.textPrimary, marginTop: 4, fontFamily: 'Manrope_700Bold' },
    totalUnit: { fontSize: 14, color: theme.textTertiary, fontFamily: 'Manrope_500Medium' },

    section: {
        fontSize: 13, color: theme.textPrimary, marginTop: 32, marginBottom: 14,
        textTransform: 'uppercase', letterSpacing: 1, fontFamily: 'Manrope_700Bold'
    },

    macroGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    macroCard: {
        width: cardW, backgroundColor: theme.surface,
        borderRadius: 20, padding: 16, alignItems: 'center',
        borderWidth: 1,
    },
    macroLabel: { fontSize: 12, color: theme.textSecondary, marginTop: 8, fontFamily: 'Manrope_500Medium' },
    macroVal: { fontSize: 20, color: theme.textPrimary, marginTop: 4, fontFamily: 'Manrope_700Bold' },
    macroBar: { width: '100%', height: 4, backgroundColor: theme.border, borderRadius: 2, marginTop: 12 },
    macroFill: { height: 4, borderRadius: 2 },

    microGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    microCard: {
        width: cardW, backgroundColor: theme.surface,
        borderRadius: 20, padding: 18, alignItems: 'center',
        borderWidth: 1,
    },
    microIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    microLabel: { fontSize: 12, color: theme.textSecondary, marginTop: 10, fontFamily: 'Manrope_500Medium' },
    microVal: { fontSize: 16, color: theme.textPrimary, marginTop: 2, fontFamily: 'Manrope_700Bold' },

    footer: { paddingHorizontal: 24, paddingBottom: 16 },

    // Loading / Error States
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.background },
    bgImage: { ...StyleSheet.absoluteFillObject, resizeMode: 'cover' },
    loadingBox: {
        padding: 32, borderRadius: 28, alignItems: 'center', maxWidth: '85%',
        borderWidth: 1, borderColor: isDark ? 'rgba(57,255,20,0.2)' : 'rgba(0,0,0,0.06)',
        overflow: 'hidden', elevation: 12
    },
    loadingTitle: { color: theme.textPrimary, fontSize: 18, fontFamily: 'Manrope_600SemiBold', marginBottom: 8 },
    loadingSub: { color: theme.textSecondary, fontSize: 14, fontFamily: 'Manrope_400Regular', textAlign: 'center' },
    errorBox: {
        backgroundColor: theme.surface, padding: 32, borderRadius: 24,
        alignItems: 'center', maxWidth: '85%', elevation: 10,
        borderWidth: 1, borderColor: theme.border
    },
    errorTitle: { color: theme.textPrimary, fontSize: 20, fontFamily: 'Manrope_700Bold', marginBottom: 8 },
    errorMsg: { color: theme.textSecondary, fontSize: 15, textAlign: 'center', lineHeight: 22, fontFamily: 'Manrope_400Regular' },
    retryBtn: { marginTop: 24, paddingHorizontal: 32, paddingVertical: 14, borderRadius: 24, width: '100%', alignItems: 'center' },
    retryText: { fontSize: 15, fontFamily: 'Manrope_600SemiBold' },
});
