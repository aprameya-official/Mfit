import { useTheme } from '../../context/ThemeContext';
import React, { useMemo } from 'react';
import CustomText from '../../components/CustomText';
import { View, Text, StyleSheet, ScrollView, ImageBackground } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GreenButton from '../../components/GreenButton';
import { useOnboarding } from '../../context/OnboardingContext';

const GREEN = '#7BFF00';
const BG = '#0B1517';

import { getExerciseImage } from '../../utils/muscleImages';

export default function PlanReadyScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const insets = useSafeAreaInsets();
    const { prefs } = useOnboarding();
    const plan = prefs.generatedPlan;

    // Fallback if no plan
    if (!plan) {
        return (
            <View style={[styles.container, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}>
                <CustomText style={styles.headline}>Your plan is being prepared...</CustomText>
                <GreenButton label="CONTINUE" onPress={() => navigation.navigate('OnboardingReminder')} />
            </View>
        );
    }

    const summary = plan.summary || {};
    const dailyTargets = plan.dailyTargets || {};
    const workoutPlan = plan.workoutPlan || [];
    const mealPlan = plan.mealPlan || {};
    const meals = mealPlan.days?.[0]?.meals || mealPlan.meals || [];

    // Show only Day 1 for the preview
    const day1 = workoutPlan[0];

    return (
        <View style={[styles.container, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
                <CustomText style={styles.headline}>
                    Your personalized plan{'\n'}is <CustomText style={styles.greenText}>ready</CustomText>!
                </CustomText>

                {summary.planName && (
                    <CustomText style={styles.planName}>{summary.planName}</CustomText>
                )}

                {/* Stats row */}
                <View style={styles.statsRow}>
                    <View style={styles.statItem}>
                        <CustomText style={styles.statNum}>{summary.workoutsPerWeek || '-'}</CustomText>
                        <CustomText style={styles.statLabel}>Workouts{'\n'}per week</CustomText>
                    </View>
                    <View style={styles.statItem}>
                        <CustomText style={styles.statNum}>{summary.avgDurationMinutes || '-'}</CustomText>
                        <CustomText style={styles.statNumSmall}>Min</CustomText>
                        <CustomText style={styles.statLabel}>Avg Duration</CustomText>
                    </View>
                    <View style={styles.statItem}>
                        <CustomText style={styles.statNum}>{dailyTargets.calories || '-'}</CustomText>
                        <CustomText style={styles.statLabel}>Daily{'\n'}Calories</CustomText>
                    </View>
                </View>

                {/* Macros bar */}
                {(dailyTargets.protein || dailyTargets.carbs || dailyTargets.fat) && (
                    <View style={styles.macroRow}>
                        <View style={styles.macroItem}>
                            <View style={[styles.macroDot, { backgroundColor: '#FF6B6B' }]} />
                            <CustomText style={styles.macroLabel}>Protein</CustomText>
                            <CustomText style={styles.macroValue}>{dailyTargets.protein}g</CustomText>
                        </View>
                        <View style={styles.macroItem}>
                            <View style={[styles.macroDot, { backgroundColor: '#4ECDC4' }]} />
                            <CustomText style={styles.macroLabel}>Carbs</CustomText>
                            <CustomText style={styles.macroValue}>{dailyTargets.carbs}g</CustomText>
                        </View>
                        <View style={styles.macroItem}>
                            <View style={[styles.macroDot, { backgroundColor: '#FFE66D' }]} />
                            <CustomText style={styles.macroLabel}>Fat</CustomText>
                            <CustomText style={styles.macroValue}>{dailyTargets.fat}g</CustomText>
                        </View>
                    </View>
                )}

                {/* Day 1 Workout */}
                {day1 && (
                    <>
                        <CustomText style={styles.sectionTitle}>
                            <Ionicons name="barbell-outline" size={16} color={GREEN} /> WORKOUT PREVIEW — {day1.title || 'DAY 1'}
                        </CustomText>

                        {day1.exercises && day1.exercises.slice(0, 4).map((ex, i) => (
                            <View key={i} style={styles.exerciseCard}>
                                <ImageBackground
                                    source={{ uri: ex.gifUrl ? ex.gifUrl : getExerciseImage(ex.muscleGroup) }}
                                    style={[styles.exImagePlaceholder, ex.gifUrl && { backgroundColor: '#fff' }]}
                                    imageStyle={[ex.gifUrl ? { resizeMode: 'contain' } : { opacity: 0.65 }]}
                                >
                                    {!ex.gifUrl && <View style={styles.exOverlay} />}
                                </ImageBackground>
                                <View style={styles.exContent}>
                                    <CustomText style={styles.exName}>{ex.name}</CustomText>
                                    <CustomText style={styles.exSets}>
                                        {ex.sets} sets • {ex.reps} reps • Rest {ex.rest}
                                    </CustomText>
                                    {ex.notes && (
                                        <CustomText style={styles.exNotes}>💡 {ex.notes}</CustomText>
                                    )}
                                </View>
                            </View>
                        ))}

                        {day1.exercises && day1.exercises.length > 4 && (
                            <CustomText style={styles.moreText}>
                                +{day1.exercises.length - 4} more exercises in this workout
                            </CustomText>
                        )}
                    </>
                )}

                {/* Meal Plan Preview */}
                {meals.length > 0 && (
                    <>
                        <CustomText style={[styles.sectionTitle, { marginTop: 28 }]}>
                            <Ionicons name="restaurant-outline" size={16} color={GREEN} /> MEAL PLAN — {mealPlan.dailyCalories || summary.estimatedDailyCalories} cal/day
                        </CustomText>

                        {meals.slice(0, 4).map((meal, i) => (
                            <View key={i} style={styles.mealCard}>
                                <View style={styles.mealHeader}>
                                    <CustomText style={styles.mealType}>{meal.meal}</CustomText>
                                    <CustomText style={styles.mealCal}>{meal.calories} cal</CustomText>
                                </View>
                                <CustomText style={styles.mealName}>{meal.name}</CustomText>
                                <View style={styles.mealMacros}>
                                    <CustomText style={styles.mealMacro}>P: {meal.protein}g</CustomText>
                                    <CustomText style={styles.mealMacro}>C: {meal.carbs}g</CustomText>
                                    <CustomText style={styles.mealMacro}>F: {meal.fat}g</CustomText>
                                    {meal.prepTime && <CustomText style={styles.mealPrep}>⏱ {meal.prepTime}</CustomText>}
                                </View>
                            </View>
                        ))}

                        {meals.length > 4 && (
                            <CustomText style={styles.moreText}>
                                +{meals.length - 4} more meals in your daily plan
                            </CustomText>
                        )}
                    </>
                )}

                {/* Full workout plan summary */}
                {workoutPlan.length > 1 && (
                    <>
                        <CustomText style={[styles.sectionTitle, { marginTop: 28 }]}>
                            <Ionicons name="calendar-outline" size={16} color={GREEN} /> YOUR WEEKLY SPLIT
                        </CustomText>
                        {workoutPlan.map((day, i) => (
                            <View key={i} style={styles.splitRow}>
                                <CustomText style={styles.splitDay}>{day.day}</CustomText>
                                <CustomText style={styles.splitTitle}>{day.title}</CustomText>
                                <CustomText style={styles.splitCount}>{day.exercises?.length || 0} exercises</CustomText>
                            </View>
                        ))}
                    </>
                )}

                <View style={{ height: 80 }} />
            </ScrollView>

            <GreenButton label="CONTINUE" onPress={() => navigation.navigate('OnboardingReminder')} />
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.background,
        paddingHorizontal: 24,
    },
    headline: {
        color: theme.textPrimary,
        fontSize: 30,
        fontWeight: '700',
        lineHeight: 40,
        textAlign: 'center',
        marginBottom: 8,
    },
    greenText: {
        color: GREEN,
    },
    planName: {
        color: GREEN,
        fontSize: 14,
        fontWeight: '700',
        textAlign: 'center',
        letterSpacing: 1,
        marginBottom: 20,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20,
    },
    statItem: {
        alignItems: 'center',
        flex: 1,
    },
    statNum: {
        color: theme.textPrimary,
        fontSize: 26,
        fontWeight: '800',
    },
    statNumSmall: {
        color: theme.textPrimary,
        fontSize: 16,
        fontWeight: '700',
    },
    statLabel: {
        color: theme.textSecondary,
        fontSize: 11,
        marginTop: 4,
        textAlign: 'center',
    },
    macroRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        backgroundColor: theme.cardBg,
        borderRadius: 12,
        padding: 16,
        marginBottom: 24,
    },
    macroItem: {
        alignItems: 'center',
    },
    macroDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginBottom: 4,
    },
    macroLabel: {
        color: theme.textSecondary,
        fontSize: 11,
        fontWeight: '600',
    },
    macroValue: {
        color: theme.textPrimary,
        fontSize: 16,
        fontWeight: '700',
        marginTop: 2,
    },
    sectionTitle: {
        color: theme.textPrimary,
        fontSize: 13,
        fontWeight: '800',
        letterSpacing: 1,
        marginBottom: 14,
        fontFamily: 'Manrope_700Bold',
        textTransform: 'uppercase'
    },
    exerciseCard: {
        borderRadius: 16,
        overflow: 'hidden',
        marginBottom: 14,
        backgroundColor: theme.glass,
    },
    exImagePlaceholder: {
        width: '100%',
        height: 120,
        backgroundColor: 'rgba(0,0,0,0.5)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    exOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.25)',
    },
    exContent: {
        padding: 12,
    },
    exName: {
        color: theme.textPrimary,
        fontSize: 17,
        fontWeight: '700',
    },
    exSets: {
        color: theme.textSecondary,
        fontSize: 13,
        marginTop: 4,
    },
    exNotes: {
        color: theme.textSecondary,
        fontSize: 12,
        fontStyle: 'italic',
        marginTop: 4,
    },
    moreText: {
        color: GREEN,
        fontSize: 13,
        fontWeight: '600',
        textAlign: 'center',
        marginVertical: 8,
    },
    mealCard: {
        backgroundColor: theme.cardBg,
        borderRadius: 14,
        padding: 16,
        marginBottom: 10,
    },
    mealHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 4,
    },
    mealType: {
        color: GREEN,
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    mealCal: {
        color: theme.textSecondary,
        fontSize: 13,
        fontWeight: '600',
    },
    mealName: {
        color: theme.textPrimary,
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 6,
    },
    mealMacros: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    mealMacro: {
        color: theme.textSecondary,
        fontSize: 12,
        fontWeight: '600',
        marginRight: 12,
    },
    mealPrep: {
        color: theme.textSecondary,
        fontSize: 11,
        marginLeft: 'auto',
    },
    splitRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.cardBg,
        borderRadius: 10,
        paddingVertical: 12,
        paddingHorizontal: 16,
        marginBottom: 6,
    },
    splitDay: {
        color: GREEN,
        fontSize: 12,
        fontWeight: '800',
        width: 50,
    },
    splitTitle: {
        color: theme.textPrimary,
        fontSize: 14,
        fontWeight: '600',
        flex: 1,
    },
    splitCount: {
        color: theme.textSecondary,
        fontSize: 12,
    },
});
