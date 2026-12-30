import {aiAvailable} from '../services/geminiService';
import {confirmAction} from '../training/confirm';
import {Button} from '../training/ui'
import {dayKey} from '../utils/training'
import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import CustomText from '../components/CustomText';
import { View, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useTheme } from '../context/ThemeContext';
import { useOnboarding } from '../context/OnboardingContext';
import { useFoodLog } from '../context/FoodLogContext';
import { CircularProgress } from '../components/Buttons';

const { width } = Dimensions.get('window');

const MEAL_SLOTS = [
    { key: 'breakfast', label: 'BREAKFAST', icon: 'cafe-outline', color: '#FFA726' },
    { key: 'lunch', label: 'LUNCH', icon: 'restaurant-outline', color: '#5C6BC0' },
    { key: 'dinner', label: 'DINNER', icon: 'moon-outline', color: '#AB47BC' },
    { key: 'snack', label: 'SNACKS', icon: 'ice-cream-outline', color: '#26A69A' },
];

import {asFood} from '../sync/records';
export default function NutritionPlanScreen({ navigation, route }) {
    const { prefs } = useOnboarding();
    const { getFoodForDate, removeFood, getDailyTotals } = useFoodLog();
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const plan = prefs?.generatedPlan;
    const dailyPlan = prefs?.dailyPlan;
    const targets = prefs.nutritionTargets || plan?.dailyTargets || {};

    // Date navigation
    const [dateOffset, setDateOffset] = useState(0);

    // Reset date when tab is pressed
    useEffect(() => {
        if (route.params?.reset) {
            setDateOffset(0);
        }
    }, [route.params?.reset]);
    const selectedDate = useMemo(() => {
        const d = new Date();
        d.setDate(d.getDate() + dateOffset);
        return d;
    }, [dateOffset]);
    const dateStr = dayKey(selectedDate);
    const isToday = dateOffset === 0;
    const displayDate = isToday ? 'Today' : selectedDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

    // Get logged foods and daily totals
    const loggedFoods = useMemo(() => getFoodForDate(dateStr), [getFoodForDate, dateStr]);
    const totals = useMemo(() => getDailyTotals(dateStr), [getDailyTotals, dateStr]);

    const targetCalories = targets.calories || 0;
    const targetProtein = targets.protein || 0;
    const targetCarbs = targets.carbs || 0;
    const targetFat = targets.fat || 0;
    const remaining = Math.abs(targetCalories-totals.calories);
    const progress = targetCalories > 0 ? Math.min(totals.calories / targetCalories, 1) : 0;

    // AI-suggested meals from the plan
    const aiMeals = useMemo(() => {
        const meals=prefs.schedule?.[dateStr]?.meals;
        if(meals)return Object.entries(meals).map(([slot,m])=>({...asFood(m,+slot),icon:'sparkles'}));
        let activeDayIdx = 0;
        if (prefs?.generatedPlanDate) {
            const start = new Date(prefs.generatedPlanDate);
            start.setHours(0, 0, 0, 0);
            const current = new Date(selectedDate);
            current.setHours(0, 0, 0, 0);
            const diffDays = Math.floor((current - start) / (1000 * 60 * 60 * 24));
            activeDayIdx = Math.max(0, diffDays % 7);
        }

        const source = (dateOffset === 0 && dailyPlan?.todayMeals) ? dailyPlan.todayMeals : (plan?.mealPlan?.days?.[activeDayIdx]?.meals || plan?.mealPlan?.meals || []);
        return source.map(m => ({
            name: m.name || 'Meal',
            calories: m.calories || 0,
            protein: m.protein || 0,
            carbs: m.carbs || 0,
            fat: m.fat || 0,
            mealSlot: (m.meal || 'snack').toLowerCase(),
            icon: 'sparkles',
        }));
    }, [dailyPlan, plan, prefs?.generatedPlanDate, selectedDate, dateOffset,prefs.schedule,dateStr]);

    // Group logged foods by meal slot
    const groupedFoods = useMemo(() => {
        const groups = {};
        MEAL_SLOTS.forEach(s => { groups[s.key] = []; });
        loggedFoods.forEach(f => {
            const slot = f.mealSlot || 'snack';
            if (groups[slot]) groups[slot].push(f);
            else groups['snack'].push(f);
        });
        return groups;
    }, [loggedFoods]);

    // Get AI suggestions for a specific meal slot (excluding already logged from AI)
    const getAISuggestionsForSlot = useCallback((slotKey) => {
        const logged = groupedFoods[slotKey] || [];
        return aiMeals
            .filter(m => m.mealSlot === slotKey)
            .filter(m => !logged.some(l => l.name === m.name && l.isAISuggested));
    }, [aiMeals, groupedFoods]);

    const slotCalories = useCallback((slotKey) => {
        return (groupedFoods[slotKey] || []).reduce((s, f) => s + (f.calories || 0), 0);
    }, [groupedFoods]);

    const handleRemove = useCallback((id) => {
        confirmAction('Remove Food', 'Remove this item from your log?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Remove', style: 'destructive', onPress: () => removeFood(id, dateStr) },
        ]);
    }, [removeFood, dateStr]);

    const handleSwap = useCallback((food) => {
        // Navigate immediately to FoodSearch, which will handle the smart swap loading
        navigation.navigate('FoodSearch', {
            mealSlot: food.mealSlot,
            date: dateStr,
            swapId: food.id,
            swapFoodObj: food, // Pass the entire object to generate swaps on the next screen
        });
    }, [navigation, dateStr]);

    const handleAddFood = useCallback((slotKey) => {
        const slotSuggestions = aiMeals.filter(m => m.mealSlot === slotKey);
        navigation.navigate('FoodSearch', {
            mealSlot: slotKey,
            date: dateStr,
            aiSuggestions: slotSuggestions,
        });
    }, [navigation, dateStr, aiMeals]);

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <SafeAreaView edges={route.name==='Diet'?[]:['top']} style={{ flex: 1 }}>
                {/* Date Strip — pixel-perfect match with workout tab */}
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.dateStripScroll}
                    style={{flexGrow:0,minHeight:78}}
                >
                    {Array.from({ length: 7 }).map((_, i) => {
                        const d = new Date();
                        d.setDate(d.getDate() - 3 + i);
                        const dayName = d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
                        const dayNum = d.getDate();
                        const offset = i - 3;
                        const isSelected = dateOffset === offset;
                        const isFuture = offset > 0;
                        const checkDateStr = dayKey(d);
                        const hasLoggedFood = getFoodForDate(checkDateStr).length > 0;

                        return (
                            <TouchableOpacity
                                key={i}
                                style={[
                                    styles.dateCircle,
                                    isSelected && styles.dateCircleActive,
                                    hasLoggedFood && !isSelected && styles.dateCircleLogged,
                                    isFuture && !isSelected && !hasLoggedFood && { opacity: 0.65 },
                                ]}
                                onPress={() => setDateOffset(offset)}
                                activeOpacity={0.7}
                            >
                                {hasLoggedFood ? (
                                    <Ionicons name="checkmark-circle" size={16} color={isSelected ? theme.onPrimary : theme.primary} style={{ marginBottom: 2 }} />
                                ) : null}
                                <CustomText style={[styles.dateLabel, isSelected && styles.dateLabelActive]}>{dayName}</CustomText>
                                <CustomText style={[styles.dateSublabel, isSelected && styles.dateLabelActive]}>{dayNum}</CustomText>
                                {!hasLoggedFood && (
                                    <Ionicons name="nutrition" size={12} color={isSelected ? theme.onPrimary : theme.textTertiary} style={{ marginTop: 2 }} />
                                )}
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>

                <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
                    <Button icon="options-outline" onPress={()=>navigation.navigate('Targets')}>{targetCalories?'Edit daily targets':'Set daily targets'}</Button>
                    <LinearGradient colors={theme.gradient.green} style={styles.ringCard}>
                        <View style={styles.ringContent}>
                            <CircularProgress
                                size={142}
                                strokeWidth={12}
                                progress={progress}
                                color={theme.primary}
                                trackColor={theme.borderLight}
                            >
                                <CustomText style={styles.ringCalVal}>{totals.calories}</CustomText>
                                <CustomText style={styles.ringCalLabel}>kcal logged</CustomText>
                            </CircularProgress>
                        </View>

                        <View style={styles.ringStatsRow}>
                            <View style={styles.ringStat}>
                                <CustomText style={[styles.ringStatVal, { color: theme.primary }]}>{targetCalories||'—'}</CustomText>
                                <CustomText style={styles.ringStatLabel}>Target</CustomText>
                            </View>
                            <View style={styles.ringDivider} />
                            <View style={styles.ringStat}>
                                <CustomText style={[styles.ringStatVal, { color: theme.accent }]}>{targetCalories?remaining:'—'}</CustomText>
                                <CustomText style={styles.ringStatLabel}>{targetCalories&&totals.calories>targetCalories?'Over target':'Remaining'}</CustomText>
                            </View>
                        </View>
                    </LinearGradient>

                    {/* Macro Summary */}
                    <LinearGradient colors={theme.gradient.card} style={styles.macroCard}>
                        <MacroBar label="Protein" consumed={totals.protein} goal={targetProtein} color="#9E86C6" unit="g" />
                        <MacroBar label="Carbs" consumed={totals.carbs} goal={targetCarbs} color="#FF7043" unit="g" />
                        <MacroBar label="Fat" consumed={totals.fat} goal={targetFat} color="#FFCA28" unit="g" />
                    </LinearGradient>

                    <Button icon="scan-outline" onPress={()=>navigation.navigate('MealScan',{date:dateStr})}>Scan food</Button>
                    {/* Meal Sections */}
                    {MEAL_SLOTS.map(slot => {
                        const foods = groupedFoods[slot.key] || [];
                        const suggestions = getAISuggestionsForSlot(slot.key);
                        const cal = slotCalories(slot.key);

                        return (
                            <View key={slot.key} style={styles.mealSection}>
                                <View style={styles.mealHeader}>
                                    <View style={styles.mealHeaderLeft}>
                                        <LinearGradient colors={[slot.color + '25', slot.color + '08']} style={styles.mealIcon}>
                                            <Ionicons name={slot.icon} size={18} color={slot.color} />
                                        </LinearGradient>
                                        <CustomText style={styles.mealLabel}>{slot.label}</CustomText>
                                    </View>
                                    <CustomText style={styles.mealCal}>{cal} kcal</CustomText>
                                </View>

                                {/* Logged foods */}
                                {foods.map(food => (
                                    <View
                                        key={food.id}
                                        style={styles.foodItem}
                                    >
                                        <View style={styles.foodItemLeft}>
                                            {food.isAISuggested && <Ionicons name="sparkles" size={12} color={theme.primary} style={{ marginRight: 6 }} />}
                                            <CustomText style={styles.foodItemName} numberOfLines={1}>{food.name}</CustomText>
                                        </View>
                                        <View style={styles.foodItemRight}>
                                            <View style={styles.foodItemCalGroup}>
                                                <CustomText style={styles.foodItemCal}>{food.calories}</CustomText>
                                                <CustomText style={styles.foodItemUnit}>kcal</CustomText>
                                            </View>
                                            <View style={styles.foodActionContainer}>
                                                <TouchableOpacity onPress={() => handleSwap(food)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                                                    <Ionicons name="swap-horizontal" size={18} color={theme.textSecondary} style={styles.actionIcon} />
                                                </TouchableOpacity>
                                                <TouchableOpacity onPress={() => handleRemove(food.id)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 5 }}>
                                                    <Ionicons name="trash-outline" size={18} color="#FF6B6B" style={styles.actionIcon} />
                                                </TouchableOpacity>
                                            </View>
                                        </View>
                                    </View>
                                ))}

                                {/* AI Suggestions (tap to quickly log) */}
                                {isToday && suggestions.map((s, i) => (
                                    <QuickSuggestion
                                        key={`sug-${slot.key}-${i}`}
                                        food={s}
                                        dateStr={dateStr}
                                    />
                                ))}

                                {/* Add Food Button */}
                                <TouchableOpacity style={styles.addFoodBtn} onPress={() => handleAddFood(slot.key)} activeOpacity={0.7}>
                                    <Ionicons name="add" size={18} color={theme.primary} />
                                    <CustomText style={styles.addFoodText}>ADD FOOD</CustomText>
                                </TouchableOpacity>
                            </View>
                        );
                    })}

                    <View style={{ height: 100 }} />
                </ScrollView>
            </SafeAreaView>
        </View>
    );
}

/* ── Quick Suggestion (tap to log) ── */
function QuickSuggestion({ food, dateStr }) {
    const { theme } = useTheme();
    const styles = getStyles(theme);
    const { logFood } = useFoodLog();
    const [logged, setLogged] = useState(false);

    const handleLog = () => {
        logFood({
            date: dateStr,
            mealSlot: food.mealSlot,
            name: food.name,
            calories: food.calories,
            protein: food.protein,
            carbs: food.carbs,
            fat: food.fat,
            isAISuggested: true,
        });
        setLogged(true);
    };

    if (logged) return null;

    return (
        <TouchableOpacity style={styles.suggestionItem} onPress={handleLog} activeOpacity={0.7}>
            <View style={styles.suggestionLeft}>
                <Ionicons name="sparkles" size={14} color={theme.primary} style={{ marginRight: 8 }} />
                <CustomText style={styles.suggestionName} numberOfLines={1}>{food.name}</CustomText>
            </View>
            <View style={styles.suggestionRight}>
                <CustomText style={styles.suggestionCal}>{food.calories} kcal</CustomText>
                <Ionicons name="add-circle" size={22} color={theme.primary} />
            </View>
        </TouchableOpacity>
    );
}

/* ── Macro Bar ── */
function MacroBar({ label, consumed, goal, color, unit }) {
    const { theme } = useTheme();
    const styles = getStyles(theme);
    const pct = goal > 0 ? Math.min((consumed / goal) * 100, 100) : 0;
    return (
        <View style={styles.macroRow}>
            <View style={styles.macroLabelRow}>
                <LinearGradient colors={[color + '60', color + '20']} style={styles.macroDot} />
                <CustomText style={styles.macroLabel}>{label}</CustomText>
                <CustomText style={styles.macroValue}>{consumed}{unit}{goal?' / '+goal+unit:''}</CustomText>
            </View>
            <View style={styles.macroBarBg}>
                <LinearGradient colors={[color, color + '80']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.macroBarFill, { width: `${pct}%` }]} />
            </View>
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, width:'100%',maxWidth:700,alignSelf:'center', backgroundColor: theme.background },

    // Date Strip — pixel-perfect match with workout tab
    dateStripScroll: { paddingHorizontal: 14, paddingVertical: 8,gap:5,flexGrow:1 },
    dateCircle: {
        minWidth:40,flexGrow:1,height:62,borderRadius:16,backgroundColor:theme.surface,
        alignItems: 'center', justifyContent: 'center',gap:4,
        borderWidth: 1, borderColor: theme.border,
    },
    dateCircleActive: { borderColor: theme.primary, backgroundColor: theme.primary },
    dateCircleLogged: { backgroundColor: 'rgba(57,255,20,0.06)', borderColor: 'rgba(57,255,20,0.25)' },
    dateLabel: { fontSize: 11, fontWeight: '800', color: theme.textSecondary, fontFamily: 'Manrope_700Bold', letterSpacing: 0.5 },
    dateSublabel: { fontSize: 15, fontWeight: '800', color: theme.textSecondary, fontFamily: 'Manrope_700Bold' },
    dateLabelActive: { color: theme.onPrimary },

    body: { paddingHorizontal: 20, paddingTop: 8 },

    // Calorie Ring Card
    ringCard: {marginTop:14,
        borderRadius: 28,
        paddingVertical: 18, paddingHorizontal: 20, marginBottom: 12,
        borderWidth: 1, borderColor: theme.border,
    },
    ringContent: { alignItems: 'center', marginBottom: 12 },
    ringCalVal: { fontSize: 38, fontWeight: '900', color: theme.textPrimary, letterSpacing: -1 },
    ringCalLabel: { fontSize: 13, color: theme.textSecondary, fontWeight: '600', marginTop: -2 },
    ringStatsRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
    ringStat: { alignItems: 'center', flex: 1 },
    ringStatVal: { fontSize: 22, fontWeight: '800' },
    ringStatLabel: { fontSize: 10, fontWeight: '700', color: theme.textTertiary, letterSpacing: 0.5, marginTop: 4 },
    ringDivider: { width: 1, height: 32, backgroundColor: 'rgba(57,255,20,0.15)' },

    // Macro Card
    macroCard: {
        borderRadius: 20, padding: 20, marginBottom: 20,
        borderWidth: 1, borderColor: theme.border,
    },
    macroRow: { marginBottom: 12 },
    macroLabelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
    macroDot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
    macroLabel: { fontSize: 13, fontWeight: '700', color: theme.textPrimary, flex: 1 },
    macroValue: { fontSize: 13, fontWeight: '700', color: theme.textSecondary },
    macroBarBg: { height: 6, backgroundColor: theme.glass, borderRadius: 3, overflow: 'hidden' },
    macroBarFill: { height: '100%', borderRadius: 3 },

    // Meal Section
    mealSection: { marginBottom: 20 },
    mealHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    mealHeaderLeft: { flexDirection: 'row', alignItems: 'center' },
    mealIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
    mealLabel: { fontSize: 11, fontWeight: '800', color: theme.textTertiary, letterSpacing: 1.5 },
    mealCal: { fontSize: 13, fontWeight: '700', color: theme.textSecondary },

    // Logged Food Item
    foodItem: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        backgroundColor: theme.cardBg, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 16,
        marginBottom: 6, borderWidth: 1, borderColor: theme.border,
    },
    foodItemLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 },
    foodItemName: { fontSize: 13, fontWeight: '700', color: theme.textPrimary, flex: 1 },
    foodItemRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    foodItemCalGroup: { flexDirection: 'row', alignItems: 'baseline', width: 44, justifyContent: 'flex-end' },
    foodItemCal: { fontSize: 15, fontWeight: '800', color: theme.textPrimary },
    foodItemUnit: { fontSize: 9, fontWeight: '700', color: theme.textTertiary, marginLeft: 2 },
    foodActionContainer: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 8, borderLeftWidth: 1, borderColor: theme.border },
    actionIcon: { opacity: 0.8 },

    // AI Suggestion (dashed)
    suggestionItem: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        borderRadius: 14, paddingVertical: 12, paddingHorizontal: 16,
        marginBottom: 6, borderWidth: 1, borderColor: 'rgba(57,255,20,0.2)',
        borderStyle: 'dashed', backgroundColor: 'rgba(57,255,20,0.03)',
    },
    suggestionLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 12 },
    suggestionName: { fontSize: 13, fontWeight: '600', color: theme.textSecondary, flex: 1 },
    suggestionRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    suggestionCal: { fontSize: 12, fontWeight: '700', color: theme.textSecondary },

    // Add Food Button
    addFoodBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 12, borderRadius: 14, borderWidth: 1,
        borderColor: 'rgba(57,255,20,0.2)', borderStyle: 'dashed', gap: 6,
    },
    addFoodText: { fontSize: 12, fontWeight: '800', color: theme.primary, letterSpacing: 0.5 },
});
