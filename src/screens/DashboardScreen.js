import {aiAvailable} from '../services/geminiService'
import {dayKey} from '../utils/training'
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../context/AuthContext';
import { useOnboarding } from '../context/OnboardingContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { useFoodLog } from '../context/FoodLogContext';
import { useTheme } from '../context/ThemeContext';
import { Colors as StaticColors } from '../theme/colors';
import { CircularProgress } from '../components/Buttons';
import { generateDailyPlan } from '../services/geminiService';

const { width } = Dimensions.get('window');

function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
}

export default function DashboardScreen({ navigation }) {
    const { currentUser } = useAuth();
    const { prefs, updatePrefs } = useOnboarding();
    const { logs } = useWorkoutLog();
    const { getDailyTotals, getFoodForDate, getWaterForDate, logWater } = useFoodLog();
    const { theme, isDarkMode } = useTheme();
    const Colors = useMemo(() => ({
        ...theme,
        surfaceLighter: theme.surfaceLight,
        heroBg: theme.primary + '08',
        heroPillBg: theme.primary + '14',
        workoutBg: theme.card,
        workoutIconBg: theme.surface,
        macroProtein: '#9E86C6',
        macroCarbs: '#FF7043',
        macroFat: '#FFCA28',
    }), [theme]);
    const styles = useMemo(() => getStyles(Colors), [Colors]);
    const todayStr = dayKey(new Date());
    const foodTotals = getDailyTotals(todayStr);
    const todayLoggedFoods = getFoodForDate(todayStr);

    const plan = prefs.generatedPlan;
    const hasPlan = !!plan;

    const dt = prefs.nutritionTargets || plan?.dailyTargets || {};
    const mp = plan?.mealPlan || {};
    const sm = plan?.summary || {};
    const targets = {
        calories: dt.calories || mp.dailyCalories || sm.estimatedDailyCalories || 0,
        protein: dt.protein || sm.proteinGrams || 0,
        carbs: dt.carbs || sm.carbsGrams || 0,
        fat: dt.fat || sm.fatGrams || 0,
        fiber: dt.fiber || 0,
        sugar: dt.sugar || 0,
        sodium: dt.sodium || 0,
        calcium: dt.calcium || 0,
        vitaminD: dt.vitaminD || 0,
        vitaminC: dt.vitaminC || 0,
        iron: dt.iron || 0,
        potassium: dt.potassium || 0,
        magnesium: dt.magnesium || 0,
        zinc: dt.zinc || 0,
        water: dt.waterLiters || 0,
        steps: dt.steps || 0,
        activeMin: dt.activeMinutes || 0,
    };

    const dailyPlan = prefs.dailyPlan;
    const [loadingDaily, setLoadingDaily] = useState(false);
    const [dailyError, setDailyError] = useState(null);

    const activeDayIdx = React.useMemo(() => {
        if (!prefs?.generatedPlanDate) return 0;
        const start = new Date(prefs.generatedPlanDate);
        start.setHours(0, 0, 0, 0);
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        const diffDays = Math.floor(Math.abs(now - start) / (1000 * 60 * 60 * 24));
        return Math.max(0, diffDays % 7);
    }, [prefs?.generatedPlanDate]);

    const workoutPlan = plan?.workoutPlan || [];

    const todayWorkout = dailyPlan?.isRestDay ? null : (dailyPlan?.todayWorkout || workoutPlan[activeDayIdx] || null);
    const todayMeals = dailyPlan?.todayMeals || plan?.mealPlan?.days?.[activeDayIdx]?.meals || plan?.mealPlan?.meals || [];
    const isRestDay = dailyPlan?.isRestDay || (hasPlan && !todayWorkout);
    const isTodayCompleted = logs.some(l => l.date === todayStr);

    const actualTodayWorkoutIndex = React.useMemo(() => {
        if (!todayWorkout) return activeDayIdx;
        const idx = workoutPlan.findIndex(w => w.title === todayWorkout.title);
        return idx !== -1 ? idx : activeDayIdx;
    }, [todayWorkout, workoutPlan, activeDayIdx]);

    const fullName = currentUser?.displayName || currentUser?.email?.split('@')[0] || 'User';
    const firstName = fullName.split(' ')[0];

    const today = new Date();
    const dateOptions = { weekday: 'long', month: 'long', day: 'numeric' };
    const dateString = today.toLocaleDateString('en-US', dateOptions);

    const loadDailyPlan = useCallback(async () => {
        const today = dayKey(new Date());
        if (prefs.dailyPlanDate === today) return;
        if (!hasPlan) return;
        if (loadingDaily) return;

        setLoadingDaily(true);
        setDailyError(null);
        try {
            const result = await generateDailyPlan(prefs, logs);
            updatePrefs({
                dailyPlan: result,
                dailyPlanDate: today,
            });
        } catch (e) {
            console.error('[Dashboard] Daily plan generation failed:', e.message);
            setDailyError(e.message.includes('429') ? 'Rate limited. Will retry later.' : 'Could not generate daily plan.');
        } finally {
            setLoadingDaily(false);
        }
    }, [prefs, hasPlan, logs, loadingDaily, updatePrefs]);

    useEffect(() => {
        if (hasPlan && aiAvailable()) loadDailyPlan();
    }, [hasPlan]);

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <SafeAreaView edges={['top']} style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>

                    {/* ─── HEADER ─── */}
                    <View style={styles.header}>
                        <View style={{ flex: 1 }}>
                            <CustomText style={styles.greeting} adjustsFontSizeToFit numberOfLines={2}>{getGreeting()}, <CustomText style={styles.nameHighlight}>{fullName}</CustomText></CustomText>
                            <CustomText style={styles.headerDate}>{dateString}</CustomText>
                        </View>
                        <View style={styles.headerRight}>
                            <TouchableOpacity style={styles.iconBtn} onPress={()=>navigation.navigate('Targets')}>
                                <Ionicons name="options-outline" size={20} color={theme.textPrimary} />
                                <View style={styles.notifDot} />
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.avatarBtn} onPress={() => navigation.navigate('Profile')}>
                                <Ionicons name="person" size={16} color={theme.onPrimary} />
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* ─── CTA: NO PLAN ─── */}
                    {!hasPlan && (
                        <TouchableOpacity
                            style={styles.ctaCard}
                            onPress={() => aiAvailable()?navigation.navigate('OnboardingAIGenerating', { fromDashboard: true }):navigation.navigate('PlanSettings')}
                            activeOpacity={0.85}
                        >
                            <View style={styles.ctaCardInner}>
                                <View style={styles.ctaIconWrap}>
                                    <Ionicons name="sparkles" size={28} color={theme.primary} />
                                </View>
                                <View style={{ flex: 1, marginLeft: 16 }}>
                                    <CustomText style={styles.ctaTitle}>{aiAvailable()?'Generate Your AI Plan':'Personalize my plan'}</CustomText>
                                    <CustomText style={styles.ctaSub}>Equipment, experience and goals</CustomText>
                                </View>
                                <Ionicons name="arrow-forward" size={18} color={theme.textPrimary} />
                            </View>
                        </TouchableOpacity>
                    )}

                    {/* ─── HERO CALORIE RING ─── */}
                    {hasPlan && (
                        <View style={styles.heroCard}>
                            <View style={styles.heroContent}>
                                <CircularProgress
                                    size={180}
                                    strokeWidth={14}
                                    progress={targets.calories > 0 ? Math.min(foodTotals.calories / targets.calories, 1) : 0}
                                    color={theme.primary}
                                    trackColor="rgba(57,255,20,0.1)"
                                >
                                    <CustomText style={styles.heroCalVal}>{foodTotals.calories}</CustomText>
                                    <CustomText style={styles.heroCalLabel}>of {targets.calories}</CustomText>
                                    <CustomText style={styles.heroCalUnit}>kcal</CustomText>
                                </CircularProgress>
                            </View>

                            {/* Macro Pills Row */}
                            <View style={styles.macroPillRow}>
                                <MacroPill Colors={Colors} dotColor="#FFF" label="Protein" value={`${foodTotals.protein}/${targets.protein}g`} />
                                <MacroPill Colors={Colors} dotColor={theme.macroCarbs} label="Carbs" value={`${foodTotals.carbs}/${targets.carbs}g`} />
                                <MacroPill Colors={Colors} dotColor={theme.macroFat} label="Fat" value={`${foodTotals.fat}/${targets.fat}g`} />
                            </View>
                        </View>
                    )}

                    {/* ─── DAILY ACTIVITY STRIP ─── */}
                    {hasPlan && (
                        <View style={styles.activityStrip}>
                            <ActivityMiniCard Colors={Colors} icon="footsteps" label="Steps" value="0" goal={targets.steps.toLocaleString()} color="#42A5F5" />
                            <ActivityMiniCard Colors={Colors} icon="water" label="Water" value={getWaterForDate(todayStr).toFixed(1)} unit="L" goal={`${targets.water}L`} color="#29B6F6" />
                            <ActivityMiniCard Colors={Colors} icon="flame" label="Active" value="0" unit="m" goal={`${targets.activeMin}m`} color="#FF7043" />
                        </View>
                    )}

                    {/* ─── QUICK ACTIONS ─── */}
                    <View style={styles.quickActionsRow}>
                        <QuickAction Colors={Colors} icon="restaurant" label="Log Food" color="#FF7043" onPress={() => navigation.navigate('Diet')} />
                        <QuickAction Colors={Colors} icon="water" label="Log Water" color="#29B6F6" onPress={() => navigation.navigate('WaterLogging')} />
                        <QuickAction Colors={Colors} icon="bar-chart" label="Log Weight" color="#AB47BC" onPress={() => navigation.navigate('WeightLogging')} />
                        {aiAvailable()&&<QuickAction Colors={Colors} icon="scan" label="Scan Food" color={theme.primary} onPress={() => navigation.navigate('FoodScanner')} />}
                    </View>

                    {/* ─── TODAY'S WORKOUT ─── */}
                    <View style={styles.sectionRow}>
                        <CustomText style={styles.sectionTitle}>Today's Workout</CustomText>
                    </View>

                    {loadingDaily && (
                        <View style={styles.loadingCard}>
                            <ActivityIndicator size="small" color={theme.primary} />
                            <CustomText style={styles.loadingText}>Preparing today's plan...</CustomText>
                        </View>
                    )}

                    {!loadingDaily && isRestDay && hasPlan && (
                        <View style={styles.restDayCard}>
                            <Ionicons name="bed-outline" size={32} color={theme.primary} />
                            <CustomText style={styles.restDayTitle}>Rest Day</CustomText>
                            <CustomText style={styles.restDaySub}>Recovery is part of progress! Stretch, hydrate, and relax today.</CustomText>
                        </View>
                    )}

                    {!loadingDaily && todayWorkout && !isRestDay ? (
                        <PremiumWorkoutCard Colors={Colors}
                            title={todayWorkout.title || `Day ${actualTodayWorkoutIndex + 1}`}
                            exerciseCount={todayWorkout.exercises?.length || 0}
                            duration={todayWorkout.estimatedDurationMin || 45}
                            isCompleted={isTodayCompleted}
                            onPress={() => !isTodayCompleted && navigation.navigate('WorkoutDetails', { activeDay: actualTodayWorkoutIndex })}
                        />
                    ) : !loadingDaily && !isRestDay && (
                        <View style={styles.noPlanCard}>
                            <Ionicons name="calendar-outline" size={36} color={theme.textTertiary} />
                            <CustomText style={styles.noPlanText}>{hasPlan ? 'Rest Day' : 'Generate a plan to see workouts'}</CustomText>
                        </View>
                    )}

                    {/* ─── UPCOMING WORKOUTS ─── */}
                    {!loadingDaily && workoutPlan.length > 1 && (
                        <>
                            <View style={[styles.sectionRow, { marginTop: 24 }]}>
                                <CustomText style={styles.sectionTitle}>Upcoming</CustomText>
                                <TouchableOpacity onPress={() => navigation.navigate('WorkoutDetails', { activeDay: actualTodayWorkoutIndex })}>
                                    <CustomText style={styles.seeAll}>See plan →</CustomText>
                                </TouchableOpacity>
                            </View>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8, marginHorizontal: -20, paddingHorizontal: 20 }}>
                                {[...workoutPlan, ...workoutPlan].slice(activeDayIdx + 1, activeDayIdx + 4).map((w, i) => {
                                    const actualDayIndex = (activeDayIdx + 1 + i) % 7;
                                    return (
                                        <UpcomingWorkoutCard Colors={Colors}
                                            key={i}
                                            title={w.title || `Day ${actualDayIndex + 1}`}
                                            exercises={w.exercises?.length || 0}
                                            onPress={() => navigation.navigate('WorkoutDetails', { activeDay: actualDayIndex })}
                                        />
                                    );
                                })}
                                <View style={{ width: 20 }} />
                            </ScrollView>
                        </>
                    )}

                    {/* ─── NUTRITION BREAKDOWN ─── */}
                    {hasPlan && (
                        <>
                            <View style={styles.sectionRow}>
                                <CustomText style={styles.sectionTitle}>Nutrition</CustomText>
                            </View>
                            <View style={styles.nutritionCard}>
                                <CustomText style={styles.nutriSectionLabel}>MACRONUTRIENTS</CustomText>
                                <NutritionListRow Colors={Colors} label="Protein" consumed={foodTotals.protein} goal={targets.protein} unit="g" color={theme.macroProtein} />
                                <NutritionListRow Colors={Colors} label="Carbs" consumed={foodTotals.carbs} goal={targets.carbs} unit="g" color={theme.macroCarbs} />
                                <NutritionListRow Colors={Colors} label="Fat" consumed={foodTotals.fat} goal={targets.fat} unit="g" color={theme.macroFat} isLast />

                                <View style={styles.nutriDivider} />

                                <CustomText style={styles.nutriSectionLabel}>MICRONUTRIENTS</CustomText>
                                <View style={styles.microGrid}>
                                    <MicroChip Colors={Colors} label="Fiber" val={foodTotals.fiber} goal={targets.fiber} unit="g" icon="leaf" />
                                    <MicroChip Colors={Colors} label="Sugar" val={foodTotals.sugar} goal={targets.sugar} unit="g" icon="cube" />
                                    <MicroChip Colors={Colors} label="Sodium" val={foodTotals.sodium} goal={targets.sodium} unit="mg" icon="flask" />
                                    <MicroChip Colors={Colors} label="Calcium" val={foodTotals.calcium} goal={targets.calcium} unit="mg" icon="fitness" />
                                    <MicroChip Colors={Colors} label="Vitamin D" val={foodTotals.vitaminD} goal={targets.vitaminD} unit="IU" icon="sunny" />
                                    <MicroChip Colors={Colors} label="Vitamin C" val={foodTotals.vitaminC} goal={targets.vitaminC} unit="mg" icon="nutrition" />
                                    <MicroChip Colors={Colors} label="Iron" val={foodTotals.iron} goal={targets.iron} unit="mg" icon="medal" />
                                    <MicroChip Colors={Colors} label="Potassium" val={foodTotals.potassium} goal={targets.potassium} unit="mg" icon="pulse" />
                                    <MicroChip Colors={Colors} label="Magnesium" val={foodTotals.magnesium} goal={targets.magnesium} unit="mg" icon="battery-charging" />
                                    <MicroChip Colors={Colors} label="Zinc" val={foodTotals.zinc} goal={targets.zinc} unit="mg" icon="shield-checkmark" />
                                </View>
                            </View>
                        </>
                    )}

                    {/* ─── TODAY'S MEALS ─── */}
                    {todayMeals.length > 0 && (
                        <>
                            <View style={[styles.sectionRow, { marginTop: 32 }]}>
                                <CustomText style={styles.sectionTitle}>Today's Meals</CustomText>
                            </View>
                            {todayMeals.slice(0, 4).map((meal, i) => {
                                const isLogged = todayLoggedFoods.some(f => f.name === meal.name);
                                return <PremiumMealCard Colors={Colors} key={i} meal={meal} isLogged={isLogged} />;
                            })}
                            {todayMeals.length > 4 && (
                                <TouchableOpacity onPress={() => navigation.navigate('Diet')}>
                                    <CustomText style={styles.seeAllMeals}>+{todayMeals.length - 4} more meals — See all</CustomText>
                                </TouchableOpacity>
                            )}
                        </>
                    )}

                    {/* ─── ERROR / RETRY ─── */}
                    {dailyError && (
                        <TouchableOpacity style={styles.retryBanner} onPress={loadDailyPlan}>
                            <Ionicons name="refresh" size={16} color={theme.textPrimary} />
                            <CustomText style={styles.retryText}>{dailyError} Tap to retry.</CustomText>
                        </TouchableOpacity>
                    )}

                    <View style={{ height: 100 }} />
                </ScrollView>
            </SafeAreaView>
        </View>
    );
}

/* ─────────────── SUB-COMPONENTS ─────────────── */

function MacroPill({ Colors, dotColor, label, value }) {
    const styles = getStyles(Colors);
    return (
        <View style={styles.macroPill}>
            <View style={[styles.macroPillDot, { backgroundColor: dotColor }]} />
            <CustomText style={styles.macroPillLabel}>{label}</CustomText>
            <CustomText style={styles.macroPillValue}>{value}</CustomText>
        </View>
    );
}

function ActivityMiniCard({ Colors, icon, label, value, unit, goal, color }) {
    const styles = getStyles(Colors);
    return (
        <LinearGradient colors={[color + '20', color + '05']} style={styles.activityCard}>
            <View style={[styles.activityIconWrap, { backgroundColor: color + '20' }]}>
                <Ionicons name={icon} size={20} color={color} />
            </View>
            <View style={styles.activityContentWrap}>
                <CustomText style={styles.activityLabel}>{label}</CustomText>
                <View style={styles.activityValueRow}>
                    <CustomText style={styles.activityValue} numberOfLines={1}>{value}</CustomText>
                    {unit && <CustomText style={styles.activityUnit}>{unit}</CustomText>}
                    <CustomText style={styles.activityGoal}> / {goal}</CustomText>
                </View>
                <View style={[styles.activityBar, { backgroundColor: color + '20' }]}>
                    <View style={[styles.activityBarFill, { width: value === '0' ? '0%' : '100%', backgroundColor: color }]} />
                </View>
            </View>
        </LinearGradient>
    );
}

function QuickAction({ Colors, icon, label, color, onPress }) {
    const styles = getStyles(Colors);
    return (
        <TouchableOpacity style={styles.quickAction} onPress={onPress} activeOpacity={0.7}>
            <LinearGradient colors={[color + '25', color + '08']} style={[styles.quickActionIcon, { borderColor: color + '30' }]}>
                <Ionicons name={icon} size={28} color={color} />
            </LinearGradient>
            <CustomText style={styles.quickActionLabel} numberOfLines={1}>{label}</CustomText>
        </TouchableOpacity>
    );
}

function PremiumWorkoutCard({ Colors, title, exerciseCount, duration, onPress, isCompleted }) {
    const styles = getStyles(Colors);
    return (
        <TouchableOpacity style={styles.workoutCard} onPress={onPress} activeOpacity={isCompleted ? 1 : 0.8}>
            <View style={styles.workoutCardInner}>
                <View style={styles.workoutCardLeft}>
                    <View style={styles.workoutIconWrap}>
                        <Ionicons name={isCompleted ? "checkmark-circle" : "barbell"} size={30} color={isCompleted ? Colors.primary : "#FF7043"} style={!isCompleted && { transform: [{ rotate: '45deg' }] }} />
                    </View>
                    <View style={{ flex: 1, marginLeft: 16 }}>
                        <CustomText style={styles.workoutTitle} numberOfLines={2}>{title}</CustomText>
                        <View style={styles.workoutMetaRow}>
                            <View style={styles.workoutMetaChip}>
                                <Ionicons name="layers-outline" size={12} color={Colors.textSecondary} />
                                <CustomText style={styles.workoutMetaText}>{exerciseCount} exercises</CustomText>
                            </View>
                            <View style={styles.workoutMetaChip}>
                                <Ionicons name="time-outline" size={12} color={Colors.textSecondary} />
                                <CustomText style={styles.workoutMetaText}>{duration} min</CustomText>
                            </View>
                        </View>
                    </View>
                </View>

                {isCompleted ? (
                    <View style={[styles.startBtn, { backgroundColor: 'rgba(57,255,20,0.15)', borderColor: Colors.border }]}>
                        <Ionicons name="checkmark" size={16} color={Colors.primary} style={{ marginRight: 4 }} />
                        <CustomText style={[styles.startBtnText, { color: Colors.primary }]}>DONE</CustomText>
                    </View>
                ) : (
                    <TouchableOpacity style={styles.startBtn} onPress={onPress} activeOpacity={0.85}>
                        <CustomText style={styles.startBtnText}>START</CustomText>
                    </TouchableOpacity>
                )}
            </View>
        </TouchableOpacity>
    );
}

function UpcomingWorkoutCard({ Colors, title, exercises, onPress }) {
    const styles = getStyles(Colors);
    return (
        <TouchableOpacity style={styles.upcomingCard} onPress={onPress} activeOpacity={0.7}>
            <LinearGradient colors={['rgba(57,255,20,0.12)', 'rgba(57,255,20,0.02)']} style={styles.upcomingCardGrad}>
                <View style={styles.upcomingIconRow}>
                    <View style={styles.upcomingIcon}>
                        <Ionicons name="calendar-outline" size={18} color={Colors.primary} />
                    </View>
                </View>
                <CustomText style={styles.upcomingTitle} numberOfLines={1}>{title}</CustomText>
                <CustomText style={styles.upcomingSub}>{exercises} exercises</CustomText>
            </LinearGradient>
        </TouchableOpacity>
    );
}

function NutritionListRow({ Colors, label, consumed, goal, unit, color, isLast }) {
    const styles = getStyles(Colors);
    // Determine exact icon from string label matching new screenshot designs
    let iconName = 'water';
    if (label === 'Protein') iconName = 'egg';
    if (label === 'Carbs') iconName = 'flame';

    const safeGoal = goal || 1;
    const progress = Math.min((consumed / safeGoal) * 100, 100);

    return (
        <View style={[styles.nutriListRow, isLast && { borderBottomWidth: 0 }]}>
            <View style={styles.nutriHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons name={iconName} size={16} color={color} style={{ marginRight: 8 }} />
                    <CustomText style={styles.nutriListLabel}>{label}</CustomText>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                    <CustomText style={{ color: Colors.textPrimary, fontWeight: '800', fontSize: 15 }}>{consumed}</CustomText>
                    <CustomText style={{ color: Colors.textTertiary, fontSize: 13, fontWeight: '700', marginLeft: 2 }}>/ {goal}{unit}</CustomText>
                </View>
            </View>
            <View style={styles.nutriBarBg}>
                <View style={[styles.nutriBarFill, { backgroundColor: color, width: `${progress}%` }]} />
            </View>
        </View>
    );
}

function MicroChip({ Colors, label, val, goal, unit, icon }) {
    const styles = getStyles(Colors);
    const formattedVal = typeof val === 'number' ? Number(val.toFixed(2)) : val;
    return (
        <LinearGradient colors={['rgba(57,255,20,0.08)', 'rgba(57,255,20,0.01)']} style={[styles.microChip, { borderWidth: 1, borderColor: Colors.border }]}>
            <View style={styles.microChipHeader}>
                <LinearGradient colors={['rgba(57,255,20,0.25)', 'rgba(57,255,20,0.08)']} style={styles.microChipIcon}>
                    <Ionicons name={icon} size={15} color={Colors.primary} />
                </LinearGradient>
                <CustomText style={styles.microChipLabel} numberOfLines={1}>{label}</CustomText>
            </View>
            <CustomText style={styles.microChipVal} numberOfLines={1} adjustsFontSizeToFit>
                {formattedVal} <CustomText style={styles.microChipGoal}>/ {goal}{unit}</CustomText>
            </CustomText>
        </LinearGradient>
    );
}

function PremiumMealCard({ Colors, meal, isLogged }) {
    const styles = getStyles(Colors);
    const mealIcons = { breakfast: 'cafe-outline', lunch: 'restaurant-outline', dinner: 'moon-outline', snack: 'ice-cream-outline' };
    const mealColors = { breakfast: '#FFA726', lunch: '#5C6BC0', dinner: '#AB47BC', snack: '#26A69A' };
    const mealType = (meal.meal || '').toLowerCase();
    const icon = mealIcons[mealType] || 'restaurant-outline';
    const color = mealColors[mealType] || '#FF7043';

    return (
        <TouchableOpacity style={[styles.mealCard, isLogged && { borderColor: Colors.primary, borderWidth: 1, backgroundColor: 'rgba(57,255,20,0.03)' }]} activeOpacity={0.75}>
            <View style={[styles.mealIconWrap, { backgroundColor: isLogged ? Colors.primary : color + '15' }]}>
                <Ionicons name={isLogged ? "checkmark" : icon} size={22} color={isLogged ? Colors.onPrimary : color} />
            </View>
            <View style={{ flex: 1, marginLeft: 16 }}>
                <CustomText style={[styles.mealName, isLogged && { color: Colors.primary }]} numberOfLines={1}>{meal.name}</CustomText>
                <View style={styles.mealMacroRow}>
                    <CustomText style={styles.mealMacroText}><CustomText style={{ color: Colors.textTertiary }}>P:</CustomText> {meal.protein}g</CustomText>
                    <CustomText style={styles.mealMacroSeparator}>•</CustomText>
                    <CustomText style={styles.mealMacroText}><CustomText style={{ color: Colors.textTertiary }}>C:</CustomText> {meal.carbs}g</CustomText>
                    <CustomText style={styles.mealMacroSeparator}>•</CustomText>
                    <CustomText style={styles.mealMacroText}><CustomText style={{ color: Colors.textTertiary }}>F:</CustomText> {meal.fat}g</CustomText>
                </View>
            </View>
            <View style={styles.mealCaloriWrap}>
                <CustomText style={styles.mealCalValue}>{meal.calories}</CustomText>
                <CustomText style={styles.mealCalLabel}>kcal</CustomText>
            </View>
        </TouchableOpacity>
    );
}

/* ─────────────── STYLES ─────────────── */

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    body: { paddingHorizontal: 20, paddingTop: 10 },

    // Header
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, paddingVertical: 8 },
    greeting: { fontSize: 24, fontWeight: '700', color: theme.textSecondary, letterSpacing: -0.5 },
    nameHighlight: { fontWeight: '800', color: theme.primary },
    headerDate: { fontSize: 13, color: theme.textTertiary, fontWeight: '700', marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
    headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
    iconBtn: {
        width: 44, height: 44, borderRadius: 16, backgroundColor: theme.cardBg,
        alignItems: 'center', justifyContent: 'center',
    },
    notifDot: { position: 'absolute', top: 12, right: 12, width: 8, height: 8, borderRadius: 4, backgroundColor: theme.primary },
    avatarBtn: {
        width: 44, height: 44, borderRadius: 16, backgroundColor: theme.primary,
        alignItems: 'center', justifyContent: 'center',
    },

    // CTA Card
    ctaCard: { marginBottom: 20, borderRadius: 24, overflow: 'hidden', backgroundColor: theme.cardBg, borderWidth: 1, borderColor: theme.border },
    ctaCardInner: { padding: 20, flexDirection: 'row', alignItems: 'center' },
    ctaIconWrap: { width: 52, height: 52, borderRadius: 16, backgroundColor: 'rgba(57,255,20,0.12)', alignItems: 'center', justifyContent: 'center' },
    ctaTitle: { color: theme.textPrimary, fontSize: 17, fontWeight: '800', letterSpacing: -0.2 },
    ctaSub: { color: theme.textSecondary, fontSize: 13, marginTop: 4, fontWeight: '500' },

    // Hero Calorie Ring
    heroCard: { borderRadius: 32, backgroundColor: theme.heroBg, paddingVertical: 32, paddingHorizontal: 20, marginBottom: 16, borderWidth: 1, borderColor: theme.border },
    heroContent: { alignItems: 'center', marginBottom: 32 },
    heroCalVal: { fontSize: 44, fontWeight: '900', color: theme.textPrimary, letterSpacing: -1 },
    heroCalLabel: { fontSize: 14, color: theme.textSecondary, fontWeight: '600', marginTop: -2 },
    heroCalUnit: { fontSize: 12, color: theme.textTertiary, fontWeight: '700', marginTop: 2 },

    // Macro Pills Layout matching screenshot perfectly
    macroPillRow: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 6 },
    macroPill: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        backgroundColor: theme.heroPillBg, borderRadius: 24, paddingVertical: 10, paddingHorizontal: 16,
        borderWidth: 1, borderColor: theme.border,
    },
    macroPillDot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
    macroPillLabel: { fontSize: 12, color: theme.textSecondary, fontWeight: '700', marginRight: 4 },
    macroPillValue: { fontSize: 13, color: theme.textPrimary, fontWeight: '800' },

    // Activity Strip
    activityStrip: { flexDirection: 'row', gap: 12, marginBottom: 28 },
    activityCard: {
        flex: 1, borderRadius: 24, padding: 16, height: 168, borderWidth: 1, borderColor: theme.border
    },
    activityContentWrap: { flex: 1, paddingTop: 4 },
    activityIconWrap: { width: 44, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
    activityLabel: { fontSize: 13, color: theme.textSecondary, fontWeight: '700', marginBottom: 6 },
    activityValueRow: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 12, height: 32 },
    activityValue: { fontSize: 22, fontWeight: '900', color: theme.textPrimary, letterSpacing: -0.5 },
    activityUnit: { fontSize: 13, fontWeight: '800', color: theme.textPrimary, marginLeft: 1 },
    activityGoal: { fontSize: 10, color: theme.textTertiary, marginLeft: 2, fontWeight: '700' },
    activityBar: { height: 6, borderRadius: 3, width: '100%', overflow: 'hidden', marginTop: 4 },
    activityBarFill: { height: '100%', borderRadius: 3 },

    // Quick Actions
    quickActionsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 36, paddingHorizontal: 4 },
    quickAction: { alignItems: 'center', width: (width - 40) / 4 },
    quickActionIcon: {
        width: 72, height: 72, borderRadius: 24,
        alignItems: 'center', justifyContent: 'center',
        marginBottom: 12, borderWidth: 1.5,
        backgroundColor: theme.cardBg,
    },
    quickActionLabel: { fontSize: 13, color: theme.textSecondary, fontWeight: '800', textAlign: 'center', letterSpacing: -0.2 },

    // Section Headers
    sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    sectionTitle: { fontSize: 13, fontWeight: '800', color: theme.textPrimary, letterSpacing: 1, textTransform: 'uppercase', fontFamily: 'Lexend_700Bold' },
    seeAll: { color: theme.primary, fontSize: 14, fontWeight: '800' },

    // Loading / Empty States
    loadingCard: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        padding: 24, backgroundColor: theme.cardBg, borderRadius: 24, marginBottom: 16, gap: 12,
    },
    loadingText: { color: theme.textSecondary, fontSize: 14, fontWeight: '600' },
    noPlanCard: {
        padding: 40, backgroundColor: theme.cardBg, borderRadius: 24,
        alignItems: 'center', justifyContent: 'center', marginBottom: 16, borderWidth: 1, borderColor: theme.border, borderStyle: 'dashed'
    },
    noPlanText: { color: theme.textSecondary, fontSize: 15, marginTop: 14, fontWeight: '600' },
    restDayCard: { alignItems: 'center', padding: 36, backgroundColor: theme.cardBg, borderRadius: 24, marginBottom: 16 },
    restDayTitle: { fontSize: 22, fontWeight: '800', color: theme.textPrimary, marginTop: 14 },
    restDaySub: { fontSize: 14, color: theme.textSecondary, marginTop: 8, textAlign: 'center', fontWeight: '500', lineHeight: 22 },

    // Workout Card
    workoutCard: { borderRadius: 36, overflow: 'hidden', backgroundColor: theme.cardBg, marginBottom: 8, borderWidth: 1, borderColor: theme.border },
    workoutCardInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 18, paddingHorizontal: 16 },
    workoutCardLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 },
    workoutIconWrap: {
        width: 60, height: 60, borderRadius: 24,
        backgroundColor: theme.glass,
        alignItems: 'center', justifyContent: 'center',
    },
    workoutTitle: { fontSize: 17, fontWeight: '800', color: theme.textPrimary, marginBottom: 6, letterSpacing: -0.2, lineHeight: 22 },
    workoutMetaRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
    workoutMetaChip: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    workoutMetaText: { fontSize: 11, color: theme.textSecondary, fontWeight: '700' },
    startBtn: {
        backgroundColor: theme.primary,
        paddingHorizontal: 16, paddingVertical: 12,
        borderRadius: 16, alignItems: 'center', justifyContent: 'center'
    },
    startBtnText: { color: theme.onPrimary, fontSize: 13, fontWeight: '900', letterSpacing: 0.5 },

    // Upcoming Workouts
    upcomingCard: {
        width: 160, borderRadius: 24, marginRight: 14, overflow: 'hidden',
    },
    upcomingCardGrad: { flex: 1, padding: 20, borderRadius: 24, borderWidth: 1, borderColor: theme.border },
    upcomingIconRow: { marginBottom: 16 },
    upcomingIcon: {
        width: 44, height: 44, borderRadius: 16,
        backgroundColor: 'rgba(57,255,20,0.12)',
        alignItems: 'center', justifyContent: 'center',
    },
    upcomingTitle: { fontSize: 15, fontWeight: '800', color: theme.textPrimary, marginBottom: 6, letterSpacing: -0.2 },
    upcomingSub: { fontSize: 13, color: theme.textSecondary, fontWeight: '600' },

    // Nutrition Card
    nutritionCard: {
        backgroundColor: theme.cardBg, borderRadius: 28, paddingHorizontal: 24, paddingVertical: 24, marginBottom: 16, borderWidth: 1, borderColor: theme.border
    },
    nutriSectionLabel: { fontSize: 11, fontWeight: '800', color: theme.textTertiary, marginBottom: 16, letterSpacing: 1.5 },
    nutriListRow: {
        paddingVertical: 16, borderBottomWidth: 1, borderColor: theme.border
    },
    nutriHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    nutriListLabel: { fontSize: 15, fontWeight: '700', color: theme.textPrimary },
    nutriListValue: { fontSize: 14 },
    nutriBarBg: { height: 8, backgroundColor: theme.glass, borderRadius: 4, overflow: 'hidden' },
    nutriBarFill: { height: '100%', borderRadius: 4 },
    nutriDivider: { height: 20, backgroundColor: 'transparent' },

    // Micro Chips
    microGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 4 },
    microChip: {
        width: '48%', padding: 16, borderRadius: 24, marginBottom: 12, borderWidth: 1, borderColor: theme.border
    },
    microChipHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
    microChipIcon: {
        width: 32, height: 32, borderRadius: 12,
        alignItems: 'center', justifyContent: 'center', marginRight: 10,
    },
    microChipLabel: { fontSize: 13, color: theme.textSecondary, fontWeight: '700', flex: 1 },
    microChipVal: { fontSize: 17, fontWeight: '900', color: theme.textPrimary },
    microChipGoal: { color: theme.textTertiary, fontSize: 13, fontWeight: '700' },

    // Meal Cards
    mealCard: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: theme.cardBg, borderRadius: 24, padding: 20, marginBottom: 12, borderWidth: 1, borderColor: theme.border,
    },
    mealIconWrap: { width: 50, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    mealName: { fontSize: 16, fontWeight: '800', color: theme.textPrimary, letterSpacing: -0.2, marginBottom: 6 },
    mealMacroRow: { flexDirection: 'row', alignItems: 'center' },
    mealMacroText: { fontSize: 12, color: theme.textSecondary, fontWeight: '700' },
    mealMacroSeparator: { fontSize: 12, color: theme.textTertiary, marginHorizontal: 6 },
    mealCaloriWrap: { alignItems: 'flex-end', justifyContent: 'center', paddingLeft: 12 },
    mealCalValue: { fontSize: 18, fontWeight: '900', color: theme.textPrimary },
    mealCalLabel: { fontSize: 11, color: theme.textTertiary, fontWeight: '700', marginTop: -2 },
    seeAllMeals: { color: theme.primary, fontSize: 14, fontWeight: '800', textAlign: 'center', paddingVertical: 12 },

    // Error/Retry
    retryBanner: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,107,107,0.15)',
        borderRadius: 20, padding: 16, marginTop: 10, gap: 12,
        borderWidth: 1, borderColor: 'rgba(255,107,107,0.3)',
    },
    retryText: { color: '#FF6B6B', fontSize: 14, fontWeight: '600', flex: 1 },
});
