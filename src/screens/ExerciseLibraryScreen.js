import {aiAvailable} from '../services/geminiService'
import React, { useState, useRef, useMemo, useEffect } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ImageBackground, Image, Modal, TouchableWithoutFeedback, Dimensions, Alert, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../theme/colors';
import { useTheme } from '../context/ThemeContext';
import { useOnboarding } from '../context/OnboardingContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import Body from 'react-native-body-highlighter';
import { getExerciseImage, getMuscleIcon } from '../utils/muscleImages';

const { width } = Dimensions.get('window');

// Data from Workout Details (now Active Daily View)
const DAYS = [
    { id: 1, label: 'DAY 1' },
    { id: 2, label: 'DAY 2' },
    { id: 3, label: 'DAY 3' },
    { id: 4, label: 'DAY 4' },
    { id: 5, label: 'DAY 5' },
];

const TARGET_MUSCLES = [
    { id: 'chest', label: 'Chest', image: 'https://cdn-icons-png.flaticon.com/512/3220/3220645.png' },
    { id: 'back', label: 'Back', image: 'https://cdn-icons-png.flaticon.com/512/3220/3220645.png' },
];

const EXERCISES = [
    {
        id: '1',
        title: 'Chest Press Machine',
        sets: 4, reps: 12, weight: '12 kg',
        image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=200&auto=format&fit=crop',
    },
    {
        id: '2',
        title: 'Cable Crossover',
        sets: 4, reps: 15, weight: '10 kg',
        image: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=200&auto=format&fit=crop',
    }
];

// Standardized mapping
const DURATION_MAP = {
    quick: '20min',
    short: '30min',
    standard: '40min',
    long: '50min',
};

const EXP_MAP = {
    beginner: 'Beginner',
    intermediate: 'Intermediate',
    advanced: 'Advanced'
};

const LOCATION_MAP = {
    large_gym: 'Large Gym',
    small_gym: 'Small Gym',
    home_gym: 'Home Gym',
    bodyweight: 'Bodyweight'
};

const mapAIToSpecificMuscles = (aiGroup) => {
    const ag = aiGroup.toLowerCase();
    const map = {
        'chest': ['chest'],
        'back': ['upper-back', 'lower-back', 'trapezius'],
        'shoulders': ['deltoids'],
        'arms': ['biceps', 'triceps', 'forearm'],
        'legs': ['quadriceps', 'hamstring', 'calves', 'gluteal', 'adductors'],
        'core': ['abs', 'obliques'],
        'abdominals': ['abs'],
        'full body': ['chest', 'upper-back', 'deltoids', 'quadriceps', 'hamstring', 'abs', 'biceps', 'triceps']
    };
    return map[ag] || [ag];
};

import { PREBUILT_WORKOUTS } from '../data/prebuiltWorkouts';

// Data from previous ExerciseLibrary
const CUSTOM_FEATURES = [
    { id: 'fast', title: 'Create a New\nFast Workout', icon: 'flash' },
    { id: 'custom', title: 'Create a Custom\nWorkout', icon: 'add' },
    { id: 'my_workouts', title: 'My Workouts', icon: 'list' },
];

export default function ExerciseLibraryScreen({ navigation, route }) {
    const { prefs, updatePrefs } = useOnboarding();
    const { getLogsForWeek } = useWorkoutLog();
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [bodySide, setBodySide] = useState('front'); // 'front' | 'back'

    // Auto-select current workout day based on this week's completed workouts
    const thisWeekLogs = useMemo(() => getLogsForWeek(new Date().toISOString()), [getLogsForWeek]);
    const completedDaysThisWeek = thisWeekLogs.length;
    const actualDaysCount = prefs.workoutDays || 4;
    const autoSelectedDay = Math.min(completedDaysThisWeek + 1, actualDaysCount);
    const [selectedDay, setSelectedDay] = useState(autoSelectedDay);

    // Reset to current day when tab is pressed
    useEffect(() => {
        if (route?.params?.reset) {
            setSelectedDay(autoSelectedDay); // Safely resets to today's workout
        }
    }, [route?.params?.reset, autoSelectedDay]);

    // Update selected day when logs change
    useEffect(() => {
        setSelectedDay(Math.min(completedDaysThisWeek + 1, actualDaysCount));
    }, [completedDaysThisWeek, actualDaysCount]);

    // Dropdown Modal State
    const [dropdownType, setDropdownType] = useState(null);
    const [tempValue, setTempValue] = useState(null);
    const [customMusclesPerDay, setCustomMusclesPerDay] = useState({});
    const scrollViewRef = useRef(null);

    // Exercise Action Sheet State
    const [actionExercise, setActionExercise] = useState(null);
    const [editingRest, setEditingRest] = useState(null);

    const plan = prefs.generatedPlan;
    const hasPlan = !!plan;

    // Derived settings for the top badges
    const displayExp = EXP_MAP[prefs.experience] || 'Intermediate';
    const displayFreq = prefs.workoutDays ? `${prefs.workoutDays}` : '4';
    const displayDur = DURATION_MAP[prefs.workoutDuration] || '40-60 min';
    const displayLoc = LOCATION_MAP[prefs.location] || 'Large Gym';

    // AI Plan Mapping (actualDaysCount already defined above)

    // Duration Scaling — limit exercises per day
    let maxExercises = 6;
    if (prefs.workoutDuration === 'quick') maxExercises = 3;
    else if (prefs.workoutDuration === 'short') maxExercises = 4;
    else if (prefs.workoutDuration === 'standard') maxExercises = 5;

    let workoutDaysData = [];
    if (hasPlan && plan.workoutPlan && plan.workoutPlan.length > 0) {
        let basePlan = [...plan.workoutPlan].map(day => ({
            ...day,
            exercises: day.exercises ? day.exercises.slice(0, maxExercises) : []
        }));
        workoutDaysData = [...basePlan];
        while (workoutDaysData.length < actualDaysCount) {
            workoutDaysData.push(basePlan[workoutDaysData.length % basePlan.length]);
        }
        workoutDaysData = workoutDaysData.slice(0, actualDaysCount);
    } else {
        workoutDaysData = Array.from({ length: actualDaysCount }).map(() => ({}));
    }

    const activeIndex = Math.min(selectedDay - 1, workoutDaysData.length - 1);
    const activeWorkout = activeIndex >= 0 ? workoutDaysData[activeIndex] : null;

    // Derive target muscles
    let targetMuscles = [];
    if (customMusclesPerDay[selectedDay]) {
        targetMuscles = customMusclesPerDay[selectedDay].map(mId => ({
            id: mId,
            label: mId.charAt(0).toUpperCase() + mId.slice(1)
        }));
    } else if (activeWorkout && activeWorkout.exercises) {
        const uniqueMuscles = new Set();
        activeWorkout.exercises.forEach(ex => {
            if (ex.muscleGroup) {
                const specific = mapAIToSpecificMuscles(ex.muscleGroup);
                specific.forEach(s => uniqueMuscles.add(s));
            }
        });
        targetMuscles = Array.from(uniqueMuscles).map(m => ({
            id: m,
            label: m.charAt(0).toUpperCase() + m.slice(1)
        }));
    }

    if (targetMuscles.length === 0) {
        targetMuscles = [
            { id: 'chest', label: 'Chest' },
            { id: 'back', label: 'Back' }
        ];
    }

    // For "Muscles" modal badge label
    let displayMuscles = targetMuscles.length > 0 ? targetMuscles.map(m => m.label).join(', ') : 'Chest, Back';
    if (targetMuscles.length > 2) {
        displayMuscles = `${targetMuscles[0].label}, ${targetMuscles[1].label} +${targetMuscles.length - 2}`;
    }

    const openModal = (type) => {
        setDropdownType(type);
        if (type === 'experience') setTempValue(prefs.experience);
        if (type === 'frequency') setTempValue(prefs.workoutDays || 4);
        if (type === 'duration') setTempValue(prefs.workoutDuration);
        if (type === 'location') setTempValue(prefs.location);
        if (type === 'muscles') setTempValue(targetMuscles.map(m => m.id)); // Array of selected string ids
    };

    // Derived AI Targets (List of strings) -> e.g., ["chest", "back"]
    let aiTargetSlugs = [];
    if (activeWorkout && activeWorkout.targetMuscle) {
        aiTargetSlugs = mapAIToSpecificMuscles(activeWorkout.targetMuscle);
    } else if (activeWorkout && activeWorkout.exercises) {
        // Fallback: sniff from exercises
        const mSet = new Set();
        activeWorkout.exercises.forEach(ex => {
            if (ex.muscleGroup) {
                mapAIToSpecificMuscles(ex.muscleGroup).forEach(m => mSet.add(m));
            }
        });
        aiTargetSlugs = Array.from(mSet);
    }

    // Convert slugs to Body component format
    const bodyData = aiTargetSlugs.map(slug => ({
        slug: slug,
        intensity: 2, // Full highlight
    }));

    const handleApplyChange = (regenerateAll = true) => {
        if (!tempValue) return;

        if (dropdownType === 'experience') updatePrefs({ experience: tempValue });
        if (dropdownType === 'frequency') updatePrefs({ workoutDays: tempValue });
        if (dropdownType === 'duration') updatePrefs({ workoutDuration: tempValue });
        if (dropdownType === 'location') updatePrefs({ location: tempValue });
        if (dropdownType === 'muscles') {
            setCustomMusclesPerDay(prev => ({ ...prev, [selectedDay]: tempValue }));
        }

        setDropdownType(null);
    };

    // Modal Rendering Helpers
    const renderDualFooter = () => (
        <View style={styles.modalFooter}>
            <CustomText style={styles.applyChangeText}>Apply change to</CustomText>
            <TouchableOpacity style={styles.btnPrimary} onPress={() => handleApplyChange(false)} activeOpacity={0.8}>
                <CustomText style={styles.btnPrimaryText}>JUST THIS WORKOUT</CustomText>
            </TouchableOpacity>
            <TouchableOpacity style={styles.btnSecondary} onPress={() => handleApplyChange(true)} activeOpacity={0.8}>
                <CustomText style={styles.btnSecondaryText}>SET MY ENTIRE PLAN</CustomText>
            </TouchableOpacity>
        </View>
    );

    const renderRadioList = () => {
        const LOC_OPTS = [
            { value: 'large_gym', label: 'Large Gym' },
            { value: 'small_gym', label: 'Small Gym' },
            { value: 'home_gym', label: 'Home Gym' },
            { value: 'bodyweight', label: 'Bodyweight' },
            { value: 'custom', label: 'Custom' }
        ];
        return (
            <View style={{ marginBottom: 20 }}>
                {LOC_OPTS.map((opt) => (
                    <TouchableOpacity
                        key={opt.value}
                        style={styles.radioRow}
                        onPress={() => setTempValue(opt.value)}
                        activeOpacity={0.8}
                    >
                        <View style={styles.radioOuter}>
                            {tempValue === opt.value && <View style={styles.radioInner} />}
                        </View>
                        <CustomText style={styles.radioLabel}>{opt.label}</CustomText>
                    </TouchableOpacity>
                ))}
            </View>
        );
    };

    const renderPickerList = (options) => {
        // Simple vertical picker simulation
        return (
            <View style={styles.pickerContainer}>
                {options.map((opt) => {
                    const isActive = tempValue === opt.value;
                    return (
                        <TouchableOpacity
                            key={opt.value}
                            style={[styles.pickerRow, isActive && styles.pickerRowActive]}
                            onPress={() => setTempValue(opt.value)}
                            activeOpacity={0.8}
                        >
                            <CustomText style={[styles.pickerLabel, isActive && styles.pickerLabelActive]}>
                                {opt.label}
                            </CustomText>
                        </TouchableOpacity>
                    );
                })}
            </View>
        );
    };

    const renderDaysCounter = () => {
        return (
            <View style={styles.counterContainer}>
                <CustomText style={styles.counterDesc}>No Calendar. Train according to your{'\n'}own schedule</CustomText>

                <View style={styles.counterBody}>
                    <TouchableOpacity
                        style={styles.counterBtn}
                        onPress={() => setTempValue(Math.max(1, (tempValue || 4) - 1))}
                    >
                        <Ionicons name="remove" size={24} color={theme.textPrimary} />
                    </TouchableOpacity>

                    <CustomText style={styles.counterValue}>{tempValue || 4}</CustomText>

                    <TouchableOpacity
                        style={styles.counterBtn}
                        onPress={() => setTempValue(Math.min(7, (tempValue || 4) + 1))}
                    >
                        <Ionicons name="add" size={24} color={theme.textPrimary} />
                    </TouchableOpacity>
                </View>
                <CustomText style={styles.counterBottomLabel}>Days per week</CustomText>
            </View>
        );
    };

    const renderMuscleGrid = () => {
        const ALL_MUSCLES = [
            { id: 'chest', label: 'Chest', slug: 'chest', side: 'front', top: -25 },
            { id: 'back', label: 'Back', slug: 'upper-back', side: 'back', top: -25 },
            { id: 'shoulders', label: 'Shoulders', slug: 'deltoids', side: 'front', top: -35 },
            { id: 'biceps', label: 'Biceps', slug: 'biceps', side: 'front', top: -50 },
            { id: 'triceps', label: 'Triceps', slug: 'triceps', side: 'back', top: -50 },
            { id: 'quadriceps', label: 'Quadriceps', slug: 'quadriceps', side: 'front', top: -120 },
            { id: 'glutes', label: 'Glutes', slug: 'gluteal', side: 'back', top: -105 },
            { id: 'hamstrings', label: 'Hamstrings', slug: 'hamstring', side: 'back', top: -120 },
            { id: 'abdominals', label: 'Abdominals', slug: 'abs', side: 'front', top: -65 },
            { id: 'adductors', label: 'Adductors', slug: 'adductors', side: 'front', top: -120 },
            { id: 'abductors', label: 'Abductors', slug: 'abductors', side: 'back', top: -120 },
            { id: 'calves', label: 'Calves', slug: 'calves', side: 'back', top: -180 },
            { id: 'trapezius', label: 'Trapezius', slug: 'trapezius', side: 'back', top: -40 },
            { id: 'forearms', label: 'Forearms', slug: 'forearm', side: 'front', top: -80 },
            { id: 'obliques', label: 'Obliques', slug: 'obliques', side: 'front', top: -65 },
        ];

        const toggleMuscle = (id) => {
            let current = Array.isArray(tempValue) ? [...tempValue] : [];
            if (current.includes(id)) {
                current = current.filter(m => m !== id);
            } else {
                current.push(id);
            }
            setTempValue(current);
        };

        return (
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 400 }}>
                <View style={styles.muscleGrid}>
                    {ALL_MUSCLES.map(muscle => {
                        const isSelected = Array.isArray(tempValue) && tempValue.includes(muscle.id);
                        const bodyData = muscle.id === 'back'
                            ? [{ slug: 'upper-back', intensity: 2 }, { slug: 'lower-back', intensity: 2 }]
                            : [{ slug: muscle.slug, intensity: 2 }];

                        return (
                            <TouchableOpacity
                                key={muscle.id}
                                style={[styles.modalMuscleCard, isSelected && styles.modalMuscleCardActive]}
                                onPress={() => toggleMuscle(muscle.id)}
                                activeOpacity={0.9}
                            >
                                <View style={styles.muscleCheckbox}>
                                    {isSelected && <Ionicons name="checkmark" size={12} color={theme.onPrimary} />}
                                </View>
                                {/* Body Highlighter Icon */}
                                <View style={{ width: 110, height: 110, overflow: 'hidden', alignItems: 'center', position: 'absolute', top: 10, borderRadius: 12 }}>
                                    <View style={{ position: 'absolute', top: muscle.top, alignItems: 'center' }}>
                                        <Body
                                            data={bodyData}
                                            gender="male"
                                            side={muscle.side}
                                            scale={0.7}
                                            colors={['#1A2F35', theme.primary]}
                                            defaultFill="#1A2F35"
                                        />
                                    </View>
                                </View>
                                <CustomText style={[styles.modalMuscleLabel, isSelected && { color: theme.primary, fontWeight: 'bold' }]}>{muscle.label}</CustomText>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </ScrollView>
        );
    };

    const renderModalContent = () => {
        let title = '';
        let hasDualFooter = true;
        let isDoneHeader = false;

        if (dropdownType === 'location') title = 'Workout type';
        if (dropdownType === 'experience') title = 'Level';
        if (dropdownType === 'duration') title = 'Time';
        if (dropdownType === 'muscles') title = 'Edit target muscle';
        if (dropdownType === 'frequency') {
            title = 'Days of Week';
            hasDualFooter = false;
            isDoneHeader = true; // "Done" text instead of "X"
        }

        return (
            <View style={[styles.modalContent, !hasDualFooter && { height: Dimensions.get('window').height * 0.94 }]}>
                {/* Header */}
                <View style={styles.modalHeader}>
                    <CustomText style={styles.modalTitleLeft}>{title}</CustomText>
                    {isDoneHeader ? (
                        <TouchableOpacity onPress={() => handleApplyChange(true)} style={{ padding: 4 }}>
                            <CustomText style={styles.modalDoneText}>Done</CustomText>
                        </TouchableOpacity>
                    ) : (
                        <TouchableOpacity onPress={() => setDropdownType(null)} style={{ padding: 4 }}>
                            <Ionicons name="close" size={24} color={theme.textPrimary} />
                        </TouchableOpacity>
                    )}
                </View>

                {/* Body */}
                <View style={[styles.modalBody, !hasDualFooter && { flex: 1 }]}>
                    {dropdownType === 'location' && renderRadioList()}
                    {dropdownType === 'experience' && renderPickerList([
                        { value: 'beginner', label: 'Beginner' },
                        { value: 'intermediate', label: 'Intermediate' },
                        { value: 'advanced', label: 'Advanced' }
                    ])}
                    {dropdownType === 'duration' && renderPickerList([
                        { value: 'quick', label: '20min' },
                        { value: 'short', label: '30min' },
                        { value: 'standard', label: '40min' },
                        { value: 'long', label: '50min' }
                    ])}
                    {dropdownType === 'frequency' && renderDaysCounter()}
                    {dropdownType === 'muscles' && renderMuscleGrid()}
                </View>

                {/* Footer */}
                {hasDualFooter && renderDualFooter()}
            </View>
        );
    };

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <SafeAreaView style={{ flex: 1, paddingTop: 16 }} edges={['top', 'left', 'right']}>
                <ScrollView ref={scrollViewRef} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

                    {/* --- DAILY WORKOUT SECTION (AI PLAN) --- */}
                    {hasPlan ? (
                        <>
                            {/* DAY SELECTOR */}
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.daysScroll}
                                style={{ marginBottom: 32 }}
                            >
                                {workoutDaysData.map((wDay, idx) => {
                                    const dayNum = idx + 1;
                                    const isActive = selectedDay === dayNum;
                                    return (
                                        <TouchableOpacity
                                            key={dayNum}
                                            style={[styles.dayCircle, isActive && styles.dayCircleActive, idx < completedDaysThisWeek && !isActive && styles.dayCircleDone]}
                                            onPress={() => setSelectedDay(dayNum)}
                                        >
                                            {idx < completedDaysThisWeek ? (
                                                <Ionicons name="checkmark-circle" size={16} color={isActive ? theme.onPrimary : theme.primary} style={{ marginBottom: 4 }} />
                                            ) : null}
                                            <CustomText style={[styles.dayLabel, isActive && styles.dayLabelActive]}>DAY {dayNum}</CustomText>
                                            {idx >= completedDaysThisWeek && (
                                                <Ionicons name="barbell" size={12} color={isActive ? theme.onPrimary : theme.textTertiary} style={{ marginTop: 4 }} />
                                            )}
                                        </TouchableOpacity>
                                    )
                                })}
                            </ScrollView>

                            {/* WORKOUT SETTINGS (Interactive) */}
                            <CustomText style={styles.sectionTitle}>WORKOUT SETTINGS</CustomText>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.settingsScroll} style={{ marginBottom: 32 }}>
                                {/* Location */}
                                <TouchableOpacity style={styles.settingBadge} activeOpacity={0.7} onPress={() => openModal('location')}>
                                    <CustomText style={styles.settingText} numberOfLines={1}>{displayLoc}</CustomText>
                                    <Ionicons name="chevron-down" size={14} color={theme.textPrimary} style={{ marginLeft: 6 }} />
                                </TouchableOpacity>

                                {/* Experience */}
                                <TouchableOpacity style={styles.settingBadge} activeOpacity={0.7} onPress={() => openModal('experience')}>
                                    <CustomText style={styles.settingText} numberOfLines={1}>{displayExp}</CustomText>
                                    <Ionicons name="chevron-down" size={14} color={theme.textPrimary} style={{ marginLeft: 6 }} />
                                </TouchableOpacity>

                                {/* Duration */}
                                <TouchableOpacity style={styles.settingBadge} activeOpacity={0.7} onPress={() => openModal('duration')}>
                                    <CustomText style={styles.settingText}>{displayDur}</CustomText>
                                    <Ionicons name="chevron-down" size={14} color={theme.textPrimary} style={{ marginLeft: 6 }} />
                                </TouchableOpacity>

                                {/* Frequency */}
                                <TouchableOpacity style={styles.settingBadge} activeOpacity={0.7} onPress={() => openModal('frequency')}>
                                    <CustomText style={styles.settingText}>{displayFreq} Days</CustomText>
                                    <Ionicons name="chevron-down" size={14} color={theme.textPrimary} style={{ marginLeft: 6 }} />
                                </TouchableOpacity>

                                {/* Target Muscle (Badge length limited to prevent stretching) */}
                                <TouchableOpacity style={styles.settingBadge} activeOpacity={0.7} onPress={() => openModal('muscles')}>
                                    <CustomText style={[styles.settingText, { maxWidth: 100 }]} numberOfLines={1}>{displayMuscles}</CustomText>
                                    <Ionicons name="chevron-down" size={14} color={theme.textPrimary} style={{ marginLeft: 6 }} />
                                </TouchableOpacity>
                            </ScrollView>

                            {activeWorkout && (
                                <>
                                    {/* TARGET MUSCLES VISUALS */}
                                    <View style={[styles.exercisesHeader, { marginBottom: 16 }]}>
                                        <CustomText style={styles.sectionTitle}>TARGET MUSCLES</CustomText>
                                        <View style={styles.bodyToggle}>
                                            <TouchableOpacity
                                                style={[styles.bodyToggleBtn, bodySide === 'front' && styles.bodyToggleBtnActive]}
                                                onPress={() => setBodySide('front')}
                                            >
                                                <CustomText style={[styles.bodyToggleText, bodySide === 'front' && { color: theme.onPrimary }]}>Front</CustomText>
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                style={[styles.bodyToggleBtn, bodySide === 'back' && styles.bodyToggleBtnActive]}
                                                onPress={() => setBodySide('back')}
                                            >
                                                <CustomText style={[styles.bodyToggleText, bodySide === 'back' && { color: theme.onPrimary }]}>Back</CustomText>
                                            </TouchableOpacity>
                                        </View>
                                    </View>

                                    <View style={styles.bodyVisContainer}>
                                        <Body
                                            data={bodyData}
                                            gender="male"
                                            side={bodySide}
                                            scale={1.4}
                                            colors={[theme.surface, theme.primary]} // Empty/Rest: Dark, Active: Neon Green
                                            defaultFill={theme.surface} // The baseline color for unhighlighted muscles
                                        />
                                    </View>

                                    {/* EXERCISES LIST */}
                                    <View style={styles.exercisesHeader}>
                                        <CustomText style={styles.sectionTitle}>{activeWorkout.exercises?.length || 0} EXERCISES</CustomText>
                                        <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center' }} activeOpacity={0.7}>
                                            <CustomText style={styles.editText}>Edit</CustomText>
                                            <Ionicons name="pencil-outline" size={14} color={theme.textPrimary} style={{ marginLeft: 6 }} />
                                        </TouchableOpacity>
                                    </View>

                                    <View style={styles.exerciseList}>
                                        {activeWorkout.exercises?.map((ex, i) => {
                                            // Dynamic Location → swap exercise name
                                            const loc = prefs.location || 'large_gym';
                                            const exName = (ex.locationAlternatives && ex.locationAlternatives[loc])
                                                ? ex.locationAlternatives[loc]
                                                : ex.name;

                                            // Dynamic Level → swap set count
                                            const exp = prefs.experience || 'intermediate';
                                            const exSets = (ex.setsScaling && ex.setsScaling[exp])
                                                ? ex.setsScaling[exp]
                                                : (ex.sets || 3);

                                            return (
                                                <View key={i}>
                                                    <TouchableOpacity
                                                        style={styles.exerciseRow}
                                                        activeOpacity={0.7}
                                                        onPress={() => navigation.navigate('ExerciseDetail', {
                                                            exercise: { ...ex, name: exName },
                                                            defaultTab: 'TARGET'
                                                        })}
                                                    >
                                                        <View style={styles.exerciseImageContainer}>
                                                            {(() => {
                                                                const mg = (ex.bodyPart || ex.muscleGroup || 'chest').toLowerCase();
                                                                const MAP = {
                                                                    chest: { slug: 'chest', side: 'front', top: -8 },
                                                                    back: { slug: 'upper-back', side: 'back', top: -8, multi: [{ slug: 'upper-back', intensity: 2 }, { slug: 'lower-back', intensity: 2 }] },
                                                                    shoulders: { slug: 'deltoids', side: 'front', top: -12 },
                                                                    'upper arms': { slug: 'biceps', side: 'front', top: -18 },
                                                                    'lower arms': { slug: 'forearm', side: 'front', top: -30 },
                                                                    'upper legs': { slug: 'quadriceps', side: 'front', top: -48 },
                                                                    'lower legs': { slug: 'calves', side: 'back', top: -72 },
                                                                    waist: { slug: 'abs', side: 'front', top: -25 },
                                                                    cardio: { slug: 'chest', side: 'front', top: 0 },
                                                                    neck: { slug: 'trapezius', side: 'back', top: -10 },
                                                                };
                                                                const info = MAP[mg] || MAP.chest;
                                                                const bodyData = info.multi || [{ slug: info.slug, intensity: 2 }];
                                                                return (
                                                                    <View style={{ width: 72, height: 72, overflow: 'hidden', alignItems: 'center', borderRadius: 12 }}>
                                                                        <View style={{ position: 'absolute', top: info.top, alignItems: 'center' }}>
                                                                            <Body
                                                                                data={bodyData}
                                                                                gender="male"
                                                                                side={info.side}
                                                                                scale={0.45}
                                                                                colors={['#1A2F35', theme.primary]}
                                                                                defaultFill="#1A2F35"
                                                                            />
                                                                        </View>
                                                                    </View>
                                                                );
                                                            })()}
                                                        </View>

                                                        <View style={styles.exerciseInfo}>
                                                            <CustomText style={styles.exerciseTitle}>{exName}</CustomText>
                                                            <CustomText style={styles.exerciseMeta}>
                                                                {exSets} sets • {ex.reps} • {ex.rest || '60-90 Sec'} Rest
                                                            </CustomText>
                                                        </View>

                                                        <TouchableOpacity style={{ padding: 8 }} activeOpacity={0.7}
                                                            onPress={() => setActionExercise({ dayIndex: activeIndex, exIndex: i, name: exName })}
                                                        >
                                                            <Ionicons name="ellipsis-vertical" size={20} color={theme.textPrimary} />
                                                        </TouchableOpacity>
                                                    </TouchableOpacity>
                                                    {i < activeWorkout.exercises.length - 1 && <View style={styles.divider} />}
                                                </View>
                                            );
                                        })}
                                    </View>

                                    {/* Action Buttons */}
                                    <View style={styles.startWorkoutContainer}>
                                        <TouchableOpacity style={styles.startButton} activeOpacity={0.8} onPress={() => activeWorkout?.exercises?.length?navigation.navigate('ActiveSession', { workout: activeWorkout }):navigation.navigate('FastWorkout')}>
                                            <CustomText style={styles.startButtonText}>START WORKOUT</CustomText>
                                        </TouchableOpacity>
                                    </View>
                                </>
                            )}
                        </>
                    ) : (
                        // No AI Plan fallback
                        <View style={{ padding: 20, marginBottom: 20 }}>
                            <CustomText style={styles.sectionTitle}>YOUR DAILY WORKOUT</CustomText>
                            <TouchableOpacity
                                style={styles.ctaCard}
                                onPress={() => aiAvailable()?navigation.navigate('OnboardingAIGenerating', { fromDashboard: true }):navigation.navigate('PlanSettings')}
                            >
                                <LinearGradient colors={['rgba(57,255,20,0.2)', 'rgba(57,255,20,0.05)']} style={styles.ctaGrad}>
                                    <View style={styles.ctaContent}>
                                        <Ionicons name="sparkles" size={24} color={theme.primary} />
                                        <View style={{ marginLeft: 16, flex: 1 }}>
                                            <CustomText style={styles.ctaTitle}>{aiAvailable()?'Generate Your AI Plan':'Personalize my plan'}</CustomText>
                                            <CustomText style={styles.ctaSub}>Get personalized workouts tailored to your goals.</CustomText>
                                        </View>
                                        <Ionicons name="chevron-forward" size={20} color={theme.primary} />
                                    </View>
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* --- DISCOVERY SECTION --- */}

                    <CustomText style={styles.sectionTitle}>CUSTOM FEATURES</CustomText>

                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.horizontalScrollContent}
                        style={styles.horizontalList}
                    >
                        {CUSTOM_FEATURES.map((feature, index) => (
                            <TouchableOpacity
                                key={feature.id}
                                style={styles.featureCard}
                                activeOpacity={0.8}
                                onPress={() => {
                                    if (feature.id === 'my_workouts') {
                                        navigation.navigate('WorkoutDetails');
                                    } else if (feature.id === 'fast') {
                                        navigation.navigate('FastWorkout');
                                    } else if (feature.id === 'custom') {
                                        navigation.navigate('CustomWorkout');
                                    }
                                }}
                            >
                                <LinearGradient colors={['rgba(57,255,20,0.15)', 'rgba(57,255,20,0.03)']} style={styles.iconCircle}>
                                    <Ionicons name={feature.icon} size={20} color={theme.textPrimary} />
                                </LinearGradient>
                                <CustomText style={styles.featureTitle}>{feature.title}</CustomText>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>

                    <View style={{ height: 40 }} />
                </ScrollView>
            </SafeAreaView>

            {/* SETTINGS BOTTOM SHEET MODALS */}
            {
                dropdownType !== null && (
                    <Modal
                        visible={dropdownType !== null}
                        transparent={true}
                        animationType="slide"
                        onRequestClose={() => setDropdownType(null)}
                    >
                        <TouchableWithoutFeedback onPress={() => dropdownType !== 'frequency' && setDropdownType(null)}>
                            <View style={styles.modalOverlay}>
                                <TouchableWithoutFeedback>
                                    {renderModalContent()}
                                </TouchableWithoutFeedback>
                            </View>
                        </TouchableWithoutFeedback>
                    </Modal>
                )
            }

            {/* EXERCISE ACTION SHEET */}
            {
                actionExercise !== null && (
                    <Modal
                        visible={actionExercise !== null}
                        transparent={true}
                        animationType="slide"
                        onRequestClose={() => { setActionExercise(null); setEditingRest(null); }}
                    >
                        <TouchableWithoutFeedback onPress={() => { setActionExercise(null); setEditingRest(null); }}>
                            <View style={styles.modalOverlay}>
                                <TouchableWithoutFeedback>
                                    <View style={[styles.modalContent, { height: editingRest !== null ? Dimensions.get('window').height * 0.45 : Dimensions.get('window').height * 0.65 }]}>
                                        {/* Header */}
                                        <View style={styles.modalHeader}>
                                            <CustomText style={styles.modalTitleLeft} numberOfLines={1}>{actionExercise.name}</CustomText>
                                            <TouchableOpacity onPress={() => { setActionExercise(null); setEditingRest(null); }} style={{ padding: 4 }}>
                                                <Ionicons name="close" size={24} color={theme.textPrimary} />
                                            </TouchableOpacity>
                                        </View>

                                        {editingRest !== null ? (
                                            /* REST TIME EDITOR SUB-VIEW */
                                            <View style={styles.modalBody}>
                                                <CustomText style={{ color: theme.textSecondary, fontSize: 14, textAlign: 'center', marginBottom: 32, fontFamily: 'Manrope_400Regular' }}>Set rest time between sets</CustomText>
                                                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24 }}>
                                                    <TouchableOpacity style={styles.counterBtn} onPress={() => {
                                                        const curr = parseInt(editingRest) || 60;
                                                        setEditingRest(`${Math.max(15, curr - 15)} sec`);
                                                    }}>
                                                        <Ionicons name="remove" size={28} color={theme.textPrimary} />
                                                    </TouchableOpacity>
                                                    <CustomText style={{ color: theme.textPrimary, fontSize: 48, fontWeight: '700', minWidth: 140, textAlign: 'center' }}>{editingRest}</CustomText>
                                                    <TouchableOpacity style={styles.counterBtn} onPress={() => {
                                                        const curr = parseInt(editingRest) || 60;
                                                        setEditingRest(`${Math.min(300, curr + 15)} sec`);
                                                    }}>
                                                        <Ionicons name="add" size={28} color={theme.textPrimary} />
                                                    </TouchableOpacity>
                                                </View>
                                                <TouchableOpacity style={[styles.btnPrimary, { marginTop: 40 }]} activeOpacity={0.8} onPress={() => {
                                                    // Save rest time to the plan
                                                    if (plan && plan.workoutPlan) {
                                                        const updated = JSON.parse(JSON.stringify(plan));
                                                        if (updated.workoutPlan[actionExercise.dayIndex]?.exercises?.[actionExercise.exIndex]) {
                                                            updated.workoutPlan[actionExercise.dayIndex].exercises[actionExercise.exIndex].rest = editingRest;
                                                            updatePrefs({ generatedPlan: updated });
                                                        }
                                                    }
                                                    setEditingRest(null);
                                                    setActionExercise(null);
                                                }}>
                                                    <CustomText style={styles.btnPrimaryText}>SAVE REST TIME</CustomText>
                                                </TouchableOpacity>
                                            </View>
                                        ) : (
                                            /* ACTION LIST */
                                            <View style={styles.modalBody}>
                                                {/* Edit Rest Time */}
                                                <TouchableOpacity style={styles.actionRow} onPress={() => {
                                                    const ex = plan?.workoutPlan?.[actionExercise.dayIndex]?.exercises?.[actionExercise.exIndex];
                                                    setEditingRest(ex?.rest || '60 sec');
                                                }}>
                                                    <Ionicons name="time-outline" size={24} color={theme.textPrimary} />
                                                    <CustomText style={styles.actionLabel}>Edit Rest Time</CustomText>
                                                </TouchableOpacity>
                                                <View style={styles.actionDivider} />

                                                {/* Add to Super set */}
                                                <TouchableOpacity style={styles.actionRow} onPress={() => {
                                                    if (plan && plan.workoutPlan) {
                                                        const dayExercises = plan.workoutPlan[actionExercise.dayIndex]?.exercises;
                                                        if (dayExercises && actionExercise.exIndex < dayExercises.length - 1) {
                                                            const nextEx = dayExercises[actionExercise.exIndex + 1];
                                                            const nextName = (nextEx.locationAlternatives && nextEx.locationAlternatives[prefs.location || 'large_gym']) || nextEx.name;
                                                            Alert.alert('Superset Created', `${actionExercise.name} is now paired with ${nextName}. Perform both exercises back-to-back with no rest.`);
                                                        } else {
                                                            Alert.alert('Cannot Superset', 'This is the last exercise. Add another exercise first.');
                                                        }
                                                    }
                                                    setActionExercise(null);
                                                }}>
                                                    <Ionicons name="git-merge-outline" size={24} color={theme.textPrimary} />
                                                    <CustomText style={styles.actionLabel}>Add to Super set</CustomText>
                                                </TouchableOpacity>
                                                <View style={styles.actionDivider} />

                                                {/* Replace Exercise */}
                                                <TouchableOpacity style={styles.actionRow} onPress={() => {
                                                    if (plan && plan.workoutPlan) {
                                                        const updated = JSON.parse(JSON.stringify(plan));
                                                        const ex = updated.workoutPlan[actionExercise.dayIndex]?.exercises?.[actionExercise.exIndex];
                                                        if (ex && ex.locationAlternatives) {
                                                            const currentLoc = prefs.location || 'large_gym';
                                                            const locs = Object.keys(ex.locationAlternatives);
                                                            const currentIdx = locs.indexOf(currentLoc);
                                                            const nextLoc = locs[(currentIdx + 1) % locs.length];
                                                            const newName = ex.locationAlternatives[nextLoc];
                                                            ex.name = newName;
                                                            // Rotate to show a different exercise alternative
                                                            const temp = ex.locationAlternatives[currentLoc];
                                                            ex.locationAlternatives[currentLoc] = ex.locationAlternatives[nextLoc];
                                                            ex.locationAlternatives[nextLoc] = temp;
                                                            updatePrefs({ generatedPlan: updated });
                                                            Alert.alert('Exercise Replaced', `Swapped to: ${newName}`);
                                                        } else {
                                                            Alert.alert('No Alternatives', 'This exercise has no replacement options available.');
                                                        }
                                                    }
                                                    setActionExercise(null);
                                                }}>
                                                    <Ionicons name="sync-outline" size={24} color={theme.textPrimary} />
                                                    <CustomText style={styles.actionLabel}>Replace Exercise</CustomText>
                                                </TouchableOpacity>
                                                <View style={styles.actionDivider} />

                                                {/* Video and Instructions */}
                                                <TouchableOpacity style={styles.actionRow} onPress={() => {
                                                    const ex = plan?.workoutPlan?.[actionExercise.dayIndex]?.exercises?.[actionExercise.exIndex];
                                                    setActionExercise(null);
                                                    navigation.navigate('ExerciseDetail', {
                                                        exercise: { ...ex, name: actionExercise.name },
                                                        defaultTab: 'INSTRUCTIONS'
                                                    });
                                                }}>
                                                    <Ionicons name="videocam-outline" size={24} color={theme.textPrimary} />
                                                    <CustomText style={styles.actionLabel}>Video and instructions</CustomText>
                                                </TouchableOpacity>
                                                <View style={styles.actionDivider} />

                                                {/* Exercise History */}
                                                <TouchableOpacity style={styles.actionRow} onPress={() => {
                                                    Alert.alert('Exercise History', `No previous records for ${actionExercise.name} yet. Complete a workout session to start tracking!`);
                                                    setActionExercise(null);
                                                }}>
                                                    <Ionicons name="calendar-outline" size={24} color={theme.textPrimary} />
                                                    <CustomText style={styles.actionLabel}>Exercise History</CustomText>
                                                </TouchableOpacity>
                                                <View style={styles.actionDivider} />

                                                {/* Delete from Workout */}
                                                <TouchableOpacity style={styles.actionRow} onPress={() => {
                                                    Alert.alert(
                                                        'Delete Exercise',
                                                        `Remove ${actionExercise.name} from this workout?`,
                                                        [
                                                            { text: 'Cancel', style: 'cancel' },
                                                            {
                                                                text: 'Delete',
                                                                style: 'destructive',
                                                                onPress: () => {
                                                                    if (plan && plan.workoutPlan) {
                                                                        const updated = JSON.parse(JSON.stringify(plan));
                                                                        const dayEx = updated.workoutPlan[actionExercise.dayIndex]?.exercises;
                                                                        if (dayEx) {
                                                                            dayEx.splice(actionExercise.exIndex, 1);
                                                                            updatePrefs({ generatedPlan: updated });
                                                                        }
                                                                    }
                                                                    setActionExercise(null);
                                                                }
                                                            }
                                                        ]
                                                    );
                                                }}>
                                                    <Ionicons name="trash-outline" size={24} color="#FF4B6E" />
                                                    <CustomText style={[styles.actionLabel, { color: '#FF4B6E' }]}>Delete from workout</CustomText>
                                                </TouchableOpacity>
                                            </View>
                                        )}
                                    </View>
                                </TouchableWithoutFeedback>
                            </View>
                        </TouchableWithoutFeedback>
                    </Modal>
                )
            }
        </View >
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    scrollContent: { paddingBottom: 60 },

    sectionTitle: {
        fontSize: 13,
        fontWeight: '800',
        color: theme.textPrimary,
        letterSpacing: 1,
        marginLeft: 20,
        fontFamily: 'Manrope_700Bold',
        textTransform: 'uppercase'
    },
    sectionTitleUnderline: {
        fontSize: 13,
        fontWeight: '800',
        color: theme.textPrimary,
        letterSpacing: 0.5,
        textDecorationLine: 'underline',
        fontFamily: 'Manrope_700Bold'
    },

    horizontalList: { marginTop: 16, marginBottom: 32 },
    horizontalScrollContent: { paddingHorizontal: 20 },

    // Daily View Styles
    daysScroll: { paddingHorizontal: 20 },
    dayCircle: {
        width: 76, height: 76, borderRadius: 26, backgroundColor: 'rgba(57,255,20,0.04)',
        alignItems: 'center', justifyContent: 'center', marginRight: 10,
        borderWidth: 1, borderColor: theme.border
    },
    dayCircleActive: { borderColor: theme.primary, backgroundColor: 'rgba(57,255,20,0.12)' },
    dayCircleDone: { backgroundColor: 'rgba(57,255,20,0.06)', borderColor: 'rgba(57,255,20,0.25)' },
    dayLabel: { fontSize: 13, fontWeight: '800', color: theme.textSecondary, fontFamily: 'Manrope_700Bold', letterSpacing: 0.5 },
    dayLabelActive: { color: theme.textPrimary },

    settingsScroll: { paddingHorizontal: 20, marginTop: 16 },
    settingBadge: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 16, paddingVertical: 12,
        backgroundColor: 'rgba(57,255,20,0.06)', borderRadius: 20,
        marginRight: 10, borderWidth: 1, borderColor: theme.border
    },
    settingText: { color: theme.textSecondary, fontSize: 13, fontFamily: 'Manrope_500Medium' },

    musclesRow: { gap: 12, paddingBottom: 10 },
    muscleCard: { backgroundColor: theme.cardBg, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, alignItems: 'center', borderWidth: 1, borderColor: theme.border },
    muscleLabel: { color: theme.textSecondary, fontSize: 13, fontWeight: '700', marginBottom: 8 },
    muscleImage: { width: 44, height: 44, resizeMode: 'contain', opacity: 0.9 },

    // Body Highlighter styles
    bodyToggle: { flexDirection: 'row', backgroundColor: theme.glass, borderRadius: 20, padding: 4 },
    bodyToggleBtn: { paddingVertical: 6, paddingHorizontal: 16, borderRadius: 16 },
    bodyToggleBtnActive: { backgroundColor: theme.primary },
    bodyToggleText: { color: theme.textSecondary, fontSize: 13, fontWeight: '800' },
    bodyVisContainer: { alignItems: 'center', justifyContent: 'center', backgroundColor: theme.cardBg, borderRadius: 24, paddingVertical: 32, marginBottom: 24, minHeight: 460, borderWidth: 1, borderColor: theme.border },

    exercisesHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, paddingRight: 20 },
    editText: { color: theme.textPrimary, fontSize: 15, fontFamily: 'Manrope_400Regular' },

    exerciseList: { paddingHorizontal: 20 },
    exerciseRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16 },
    exerciseImageContainer: { width: 80, height: 80, borderRadius: 16, backgroundcolor: theme.textPrimary, marginRight: 16, alignItems: 'center', justifyContent: 'center', padding: 4 },
    exerciseImage: { width: '100%', height: '100%', borderRadius: 12, resizeMode: 'cover' },
    exerciseInsetIcon: { position: 'absolute', bottom: -8, right: -8, width: 36, height: 36, borderRadius: 10, backgroundColor: theme.background, alignItems: 'center', justifyContent: 'center' },
    insetImage: { width: 24, height: 24, resizeMode: 'contain' },
    exerciseInfo: { flex: 1 },
    exerciseTitle: { color: theme.textPrimary, fontSize: 16, fontWeight: '600', marginBottom: 6, fontFamily: 'Manrope_600SemiBold', textTransform: 'capitalize' },
    exerciseMeta: { color: theme.textSecondary, fontSize: 13, fontFamily: 'Manrope_400Regular', textTransform: 'capitalize' },
    divider: { height: 1, backgroundColor: theme.glass, marginVertical: 4 },

    startButton: { backgroundColor: theme.primary, borderRadius: 30, alignItems: 'center', justifyContent: 'center', paddingVertical: 20, width: '100%' },
    startButtonText: { color: theme.onPrimary, fontSize: 14, fontWeight: '800', letterSpacing: 0.5, fontFamily: 'Manrope_700Bold' },

    startWorkoutContainer: { paddingHorizontal: 20, marginTop: 16, marginBottom: 20 },

    featureCard: { width: 140, height: 160, backgroundColor: theme.cardBg, borderRadius: 24, padding: 20, marginRight: 10, justifyContent: 'space-between', borderWidth: 1, borderColor: theme.border },
    iconCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
    featureTitle: { fontSize: 14, fontWeight: '500', color: theme.textPrimary, lineHeight: 20, fontFamily: 'Manrope_500Medium' },

    sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingRight: 20, marginBottom: -4 },
    seeAllText: { color: theme.textSecondary, fontSize: 13, fontWeight: '500', fontFamily: 'Manrope_500Medium' },

    planCard: { width: 280, height: 380, marginRight: 16, borderRadius: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.5, shadowRadius: 20, elevation: 10 },
    planImage: { width: '100%', height: '100%' },
    planOverlay: { flex: 1, borderRadius: 24, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'space-between', padding: 20 },
    planTopRow: { alignItems: 'flex-end' },
    starCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
    planBottomInfo: { justifyContent: 'flex-end' },
    planBadge: { color: theme.textSecondary, fontSize: 14, marginBottom: 8, fontFamily: 'Manrope_400Regular' },
    planTitle: { color: theme.textPrimary, fontSize: 20, fontWeight: '700', marginBottom: 8, fontFamily: 'Manrope_700Bold' },
    planMeta: { color: theme.textSecondary, fontSize: 13, fontFamily: 'Manrope_400Regular' },

    ctaCard: { marginTop: 16, borderRadius: 20, overflow: 'hidden' },
    ctaGrad: { padding: 20 },
    ctaContent: { flexDirection: 'row', alignItems: 'center' },
    ctaTitle: { color: theme.onPrimary, fontSize: 17, fontWeight: '800' },
    ctaSub: { color: 'rgba(0,0,0,0.6)', fontSize: 13, marginTop: 2, fontWeight: '500' },

    // --------------
    // NEW MODAL UI STYLES
    // --------------
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
    modalContent: {
        backgroundColor: theme.background, // Match screenshot background
        borderTopLeftRadius: 32, borderTopRightRadius: 32,
        paddingTop: 24,
    },

    // Header
    modalHeader: { paddingHorizontal: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 },
    modalTitleLeft: { color: theme.textPrimary, fontSize: 17, fontWeight: '600', fontFamily: 'Manrope_600SemiBold' },
    modalDoneText: { color: theme.primary, fontSize: 16, fontWeight: '600', fontFamily: 'Manrope_600SemiBold' },

    modalBody: { paddingHorizontal: 24 },

    // Radio List (Workout Type)
    radioRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: theme.borderLight },
    radioOuter: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: theme.borderLight, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.primary },
    radioLabel: { color: theme.textPrimary, fontSize: 16, fontFamily: 'Manrope_500Medium' },

    // Picker List (Time/Level)
    pickerContainer: { alignItems: 'center', paddingVertical: 20, marginHorizontal: -24 },
    pickerRow: { width: '100%', paddingVertical: 16, alignItems: 'center' },
    pickerRowActive: { backgroundColor: theme.background }, // Dark pill background
    pickerLabel: { color: theme.textTertiary, fontSize: 24, fontFamily: 'Manrope_700Bold' },
    pickerLabelActive: { color: theme.textPrimary },

    // Days Counter
    counterContainer: { alignItems: 'center', flex: 1, justifyContent: 'center' },
    counterDesc: { color: theme.textPrimary, fontSize: 16, textAlign: 'center', fontFamily: 'Manrope_400Regular', lineHeight: 24, marginBottom: 80 },
    counterBody: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 40 },
    counterBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: theme.background, alignItems: 'center', justifyContent: 'center' },
    counterValue: { color: theme.textPrimary, fontSize: 80, fontWeight: '300', fontFamily: 'Manrope_300Light', minWidth: 100, textAlign: 'center' },
    counterBottomLabel: { color: theme.textSecondary, fontSize: 14, marginTop: 24, fontFamily: 'Manrope_400Regular' },

    // Muscle Grid
    muscleGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingBottom: 40 },
    modalMuscleCard: {
        width: (width - 48 - 16) / 2, // 2 columns - padding - gap
        height: 160, backgroundColor: theme.surface, borderRadius: 24,
        alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 16,
        marginBottom: 16, overflow: 'hidden',
        borderWidth: 1, borderColor: 'transparent'
    },
    modalMuscleCardActive: { bordercolor: theme.textPrimary },
    modalMuscleImg: { width: 120, height: 120, position: 'absolute', top: 10, resizeMode: 'contain' },
    modalMuscleLabel: { color: theme.textSecondary, fontSize: 14, fontFamily: 'Manrope_500Medium', marginTop: 'auto' },
    muscleCheckbox: {
        position: 'absolute', top: 16, left: 16, width: 22, height: 22,
        borderRadius: 6, backgroundColor: theme.glassLight,
        borderWidth: 1, borderColor: theme.borderLight,
        alignItems: 'center', justifyContent: 'center', zIndex: 10
    },

    // Dual Footer
    modalFooter: {
        backgroundColor: theme.surface,
        paddingHorizontal: 24, paddingTop: 24, paddingBottom: 40,
        borderTopLeftRadius: 32, borderTopRightRadius: 32,
        marginTop: 24
    },
    applyChangeText: { color: theme.textSecondary, fontSize: 13, textAlign: 'center', marginBottom: 16, fontFamily: 'Manrope_400Regular' },
    btnPrimary: { width: '100%', backgroundColor: theme.primary, borderRadius: 30, paddingVertical: 18, alignItems: 'center', marginBottom: 12 },
    btnPrimaryText: { color: theme.onPrimary, fontSize: 15, fontWeight: '800', fontFamily: 'Manrope_700Bold' },
    btnSecondary: { width: '100%', backgroundColor: theme.background, borderRadius: 30, paddingVertical: 18, alignItems: 'center' },
    btnSecondaryText: { color: theme.textSecondary, fontSize: 15, fontWeight: '800', fontFamily: 'Manrope_700Bold' },

    // Exercise Action Sheet
    actionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 22 },
    actionLabel: { color: theme.textPrimary, fontSize: 16, marginLeft: 20, fontFamily: 'Manrope_500Medium' },
    actionDivider: { height: 1, backgroundColor: theme.glass },
});
