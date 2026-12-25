import { useTheme } from '../context/ThemeContext';
import React, { useState, useRef, useEffect, useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ImageBackground, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useOnboarding } from '../context/OnboardingContext';
import * as Haptics from 'expo-haptics';
import { getExerciseImage, getMuscleIcon } from '../utils/muscleImages';

export default function WorkoutDetailsScreen({ navigation, route }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { prefs } = useOnboarding();
    const plan = prefs.generatedPlan;
    const hasPlan = !!plan;
    const passedActiveDay = route?.params?.activeDay;

    const activeDayIdx = React.useMemo(() => {
        if (passedActiveDay !== undefined) return passedActiveDay;

        if (!prefs?.generatedPlanDate) return 0;
        const start = new Date(prefs.generatedPlanDate);
        start.setHours(0, 0, 0, 0);
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        const diffDays = Math.floor(Math.abs(now - start) / (1000 * 60 * 60 * 24));
        return Math.max(0, diffDays % 7);
    }, [prefs?.generatedPlanDate, passedActiveDay]);

    const [expandedWorkouts, setExpandedWorkouts] = useState({ [activeDayIdx]: true });
    const scrollViewRef = useRef(null);
    const [itemLayouts, setItemLayouts] = useState({});
    const [hasScrolled, setHasScrolled] = useState(false);

    // Watch for route param changes and force target expansion + scroll reset
    useEffect(() => {
        setExpandedWorkouts(prev => ({ ...prev, [activeDayIdx]: true }));
        setHasScrolled(false);
    }, [activeDayIdx]);

    useEffect(() => {
        if (!hasScrolled && itemLayouts[activeDayIdx] !== undefined) {
            const timer = setTimeout(() => {
                // Scroll down to the workout card
                scrollViewRef.current?.scrollTo({ y: itemLayouts[activeDayIdx] - 10, animated: true });
                setHasScrolled(true);
            }, 300);
            return () => clearTimeout(timer);
        }
    }, [activeDayIdx, itemLayouts, hasScrolled]);

    const toggleWorkout = (index) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setExpandedWorkouts(prev => ({
            ...prev,
            [index]: !prev[index]
        }));
    };

    let workoutDaysData = [];

    // Duration Scaling (Slice max exercises per day)
    let maxExercises = 6;
    if (prefs.workoutDuration === 'quick') maxExercises = 3;
    if (prefs.workoutDuration === 'short') maxExercises = 4;
    if (prefs.workoutDuration === 'standard') maxExercises = 5;

    if (hasPlan && plan.workoutPlan && plan.workoutPlan.length > 0) {
        workoutDaysData = [...plan.workoutPlan].map(day => ({
            ...day,
            exercises: day.exercises ? day.exercises.slice(0, maxExercises) : []
        }));
    }

    const EXP_MAP = {
        beginner: 'Beginner',
        intermediate: 'Intermediate',
        advanced: 'Advanced'
    };
    const DURATION_MAP = {
        quick: '20 minutes',
        short: '30 minutes',
        standard: '40 minutes',
        long: '50 minutes',
    };

    const displayExp = EXP_MAP[prefs.experience] || 'Intermediate';
    const displayDur = DURATION_MAP[prefs.workoutDuration] || '40 minutes';



    const headerImg = workoutDaysData[0] && workoutDaysData[0].exercises?.length > 0
        ? getExerciseImage(workoutDaysData[0].exercises[0].muscleGroup)
        : getExerciseImage('default');

    return (
        <View style={styles.container}>
            <ImageBackground
                source={{ uri: headerImg }}
                style={styles.backgroundImage}
            >
                <LinearGradient
                    colors={theme.isDarkMode ? ['rgba(5,19,23,0.6)', 'rgba(5,19,23,0.85)', '#051317'] : ['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.7)', '#F2F4F7']}
                    style={styles.overlay}
                >
                    <SafeAreaView style={{ flex: 1 }} edges={['top', 'left', 'right']}>
                        {/* HEADER */}
                        <View style={styles.header}>
                            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconButton}>
                                <Ionicons name="chevron-back" size={24} color={theme.textPrimary} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView ref={scrollViewRef} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                            {/* TITLE AREA */}
                            <View style={styles.titleArea}>
                                <CustomText style={styles.title}>Current workout</CustomText>

                                {/* METADATA ROWS */}
                                <View style={styles.metaRow}>
                                    <Ionicons name="flash-outline" size={20} color={theme.textSecondary} style={{ width: 20, textAlign: 'center' }} />
                                    <CustomText style={styles.metaText}>{displayExp}</CustomText>
                                </View>

                                <View style={styles.metaRow}>
                                    <Ionicons name="time-outline" size={20} color={theme.textSecondary} style={{ width: 20, textAlign: 'center' }} />
                                    <CustomText style={styles.metaText}>{displayDur}</CustomText>
                                </View>
                            </View>

                            <View style={styles.divider} />

                            {/* WORKOUT SECTIONS */}
                            {workoutDaysData.length > 0 ? (
                                workoutDaysData.map((workout, index) => {
                                    const isExpanded = !!expandedWorkouts[index];
                                    const exerciseCount = workout.exercises ? workout.exercises.length : 0;

                                    // Calculate Date
                                    const workoutDateStr = (() => {
                                        if (!prefs?.generatedPlanDate) return '';
                                        const d = new Date(prefs.generatedPlanDate);
                                        d.setDate(d.getDate() + index);
                                        return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
                                    })();

                                    return (
                                        <View key={index} style={{ marginBottom: 32 }} onLayout={(e) => {
                                            const layoutY = e.nativeEvent.layout.y;
                                            setItemLayouts(prev => ({ ...prev, [index]: layoutY }));
                                        }}>
                                            <TouchableOpacity
                                                style={styles.workoutHeader}
                                                activeOpacity={0.7}
                                                onPress={() => toggleWorkout(index)}
                                            >
                                                <View style={{ flex: 1 }}>
                                                    <CustomText style={styles.workoutDayLabel}>Day {index + 1}</CustomText>
                                                    <CustomText style={styles.workoutTitle} numberOfLines={1}>
                                                        {workout.title || (workoutDateStr ? workoutDateStr : `Day ${index + 1}`)}
                                                    </CustomText>
                                                </View>
                                                <View style={{ alignItems: 'flex-end' }}>
                                                    <Ionicons name={isExpanded ? "chevron-down" : "chevron-forward"} size={16} color={theme.textSecondary} />
                                                    {workoutDateStr && !workout.title && (
                                                        <CustomText style={styles.workoutDateSmall}>{workoutDateStr}</CustomText>
                                                    )}
                                                </View>
                                            </TouchableOpacity>
                                            <CustomText style={styles.exerciseCount}>{exerciseCount} Exercises</CustomText>

                                            {isExpanded && (
                                                <View style={styles.exerciseList}>
                                                    {workout.exercises?.map((ex, exIndex) => {
                                                        // 1. Dynamic Location Fallback
                                                        const targetLoc = prefs.location || 'large_gym';
                                                        const exName = ex.locationAlternatives && ex.locationAlternatives[targetLoc]
                                                            ? ex.locationAlternatives[targetLoc]
                                                            : ex.name;

                                                        // 2. Dynamic Sets Scaling
                                                        const targetExp = prefs.experience || 'intermediate';
                                                        const exSets = ex.setsScaling && ex.setsScaling[targetExp]
                                                            ? ex.setsScaling[targetExp]
                                                            : ex.sets || 3;

                                                        return (
                                                            <View key={exIndex} style={styles.exerciseRow}>
                                                                <View style={styles.exerciseImageContainer}>
                                                                    <Image 
                                                                        source={{ uri: ex.gifUrl ? ex.gifUrl : getExerciseImage(ex.muscleGroup) }} 
                                                                        style={[styles.exerciseImage, ex.gifUrl && { backgroundColor: '#fff', resizeMode: 'contain' }]} 
                                                                    />
                                                                    {!ex.gifUrl && (
                                                                        <View style={styles.exerciseInsetIcon}>
                                                                            <Image source={{ uri: getMuscleIcon(ex.muscleGroup) }} style={styles.insetImage} tintColor={theme.primary} />
                                                                        </View>
                                                                    )}
                                                                </View>

                                                                <View style={styles.exerciseInfo}>
                                                                    <CustomText style={styles.exerciseTitle}>{exName}</CustomText>
                                                                    <CustomText style={styles.exerciseMeta}>
                                                                        {exSets} sets of {ex.reps}
                                                                    </CustomText>
                                                                </View>
                                                            </View>
                                                        );
                                                    })}
                                                </View>
                                            )}
                                        </View>
                                    );
                                })
                            ) : (
                                <CustomText style={{ color: theme.textPrimary, textAlign: 'center', marginTop: 40, opacity: 0.5 }}>
                                    No generated plan found.
                                </CustomText>
                            )}

                            {/* Extra space for footer */}
                            <View style={{ height: 120 }} />

                        </ScrollView>
                    </SafeAreaView>

                    {/* DUAL STICKY FOOTER BUTTONS */}
                    <View style={styles.footer}>
                        <TouchableOpacity style={styles.primaryButton} activeOpacity={0.8} onPress={() => {
                            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                            const activeWorkout = workoutDaysData[activeDayIdx] || workoutDaysData[0];
                            navigation.navigate('ActiveSession', { workout: activeWorkout });
                        }}>
                            <CustomText style={styles.primaryButtonText}>START TODAY'S WORKOUT</CustomText>
                        </TouchableOpacity>
                    </View>

                </LinearGradient>
            </ImageBackground>
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    backgroundImage: { width: '100%', height: '100%' },
    overlay: {
        flex: 1,
    },

    // Header
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 8,
    },
    iconButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: theme.isDarkMode ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.8)',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: theme.border,
    },

    scrollContent: { paddingBottom: 40 },

    // Title Area
    titleArea: {
        paddingHorizontal: 24,
        marginTop: 180,
    },
    title: {
        fontSize: 48,
        color: theme.textPrimary,
        fontWeight: '900',
        lineHeight: 52,
        marginBottom: 24,
        fontFamily: 'Lexend_900Black',
        letterSpacing: -1.5,
        textShadowColor: 'rgba(0, 0, 0, 0.4)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 4,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
    },
    metaText: {
        color: theme.textPrimary,
        fontSize: 15,
        marginLeft: 16,
        fontFamily: 'Lexend_400Regular',
        textShadowColor: 'rgba(0, 0, 0, 0.3)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    },

    divider: {
        height: 1,
        backgroundColor: theme.border,
        marginHorizontal: 24,
        marginTop: 16,
        marginBottom: 24,
    },

    // Workout Section
    workoutHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
        backgroundColor: theme.cardBg,
        borderRadius: 24,
        marginHorizontal: 20,
        borderWidth: 1,
        borderColor: theme.border,
    },
    workoutTitle: {
        color: theme.textPrimary,
        fontSize: 18,
        fontWeight: '700',
        letterSpacing: -0.5,
        fontFamily: 'Lexend_700Bold',
    },
    workoutDayLabel: {
        color: theme.primary,
        fontSize: 12,
        fontFamily: 'Lexend_600SemiBold',
        marginBottom: 2,
        textTransform: 'uppercase',
        letterSpacing: 1
    },
    workoutDateSmall: {
        color: theme.textSecondary,
        fontSize: 11,
        fontFamily: 'Lexend_400Regular',
        marginTop: 4
    },
    exerciseCount: {
        color: theme.textSecondary,
        fontSize: 14,
        paddingHorizontal: 40,
        marginTop: 8,
        fontFamily: 'Lexend_400Regular'
    },

    // Exercise List
    exerciseList: {
        marginTop: 24,
    },
    exerciseRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
        paddingHorizontal: 24,
    },
    exerciseImageContainer: {
        width: 72,
        height: 72,
        borderRadius: 16,
        backgroundColor: theme.surface,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
        borderWidth: 1,
        borderColor: theme.border,
    },
    exerciseImage: {
        width: '90%',
        height: '90%',
        resizeMode: 'contain',
    },
    exerciseInsetIcon: {
        position: 'absolute',
        bottom: -6,
        right: -6,
        width: 32,
        height: 32,
        backgroundColor: theme.background,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: theme.border,
    },
    insetImage: {
        width: 20,
        height: 20,
    },
    exerciseInfo: {
        flex: 1,
    },
    exerciseTitle: {
        color: theme.textPrimary,
        fontSize: 16,
        fontWeight: '500',
        marginBottom: 4,
        fontFamily: 'Lexend_500Medium'
    },
    exerciseMeta: {
        color: theme.textSecondary,
        fontSize: 14,
        fontFamily: 'Lexend_400Regular'
    },

    // Footer
    footer: {
        position: 'absolute',
        bottom: 0, left: 0, right: 0,
        paddingHorizontal: 20,
        paddingBottom: 40,
        paddingTop: 32,
        backgroundColor: theme.isDarkMode ? 'rgba(5,19,23,0.95)' : 'rgba(255,255,255,0.95)',
        borderTopStartRadius: 36,
        borderTopEndRadius: 36,
        borderTopWidth: 1,
        borderColor: theme.border,
    },
    primaryButton: {
        backgroundColor: theme.primary,
        borderRadius: 30,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 18,
    },
    primaryButtonText: {
        color: theme.onPrimary,
        fontSize: 16,
        fontWeight: '800',
        letterSpacing: 0.5,
        fontFamily: 'Lexend_700Bold'
    }
});
