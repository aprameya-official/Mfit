import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import CustomText from '../components/CustomText';
import {
    View, StyleSheet, TouchableOpacity, TextInput,
    ScrollView, Animated, Dimensions, Alert, Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Colors } from '../theme/colors';
import { useTheme } from '../context/ThemeContext';

const { width: SCREEN_W } = Dimensions.get('window');

export default function ActiveSessionScreen({ navigation, route }) {
    const { theme } = useTheme();
    const s = useMemo(() => getStyles(theme), [theme]);
    const workout = route.params?.workout;
    const workoutName = workout?.title || 'Active Session';
    const rawExercises = workout?.exercises || [];
    const exercises = rawExercises.length > 0
        ? rawExercises
        : [{ name: 'Free Workout', sets: 4, reps: '10-12', targetMuscles: ['full-body'] }];
    const totalExercises = exercises.length;

    // ── Helpers ──
    const parseRepsCount = (rStr) => {
        if (!rStr) return 10;
        // Handles: "10", "10-12", "15kg x 10", "Bodyweight x 15", "20 reps"
        const str = String(rStr);
        // If format is "Xkg x Y" or "Bodyweight x Y", take Y
        const xMatch = str.match(/x\s*(\d+)/i);
        if (xMatch) return parseInt(xMatch[1], 10);
        // Otherwise take the first number
        const m = str.match(/\d+/);
        return m ? parseInt(m[0], 10) : 10;
    };

    const parseWeightFromExercise = (ex) => {
        if (!ex) return '';
        // Priority 1: suggestedWeight field (from AI plan)
        if (ex.suggestedWeight) {
            const m = String(ex.suggestedWeight).match(/[\d.]+/);
            if (m) return m[0];
        }
        // Priority 2: Parse weight from reps string like "15kg x 10"
        if (ex.reps) {
            const rStr = String(ex.reps);
            const wMatch = rStr.match(/([\d.]+)\s*(?:kg|lbs|lb)/i);
            if (wMatch) return wMatch[1];
        }
        return '';
    };

    // ── Build initial per-exercise sets data ──
    const buildSetsData = useCallback(() => {
        return exercises.map((ex) => {
            const numSets = parseInt(ex.sets, 10) || 4;
            const reps = parseRepsCount(ex.reps);
            const weight = parseWeightFromExercise(ex);
            return Array.from({ length: numSets }, (_, i) => ({
                setNumber: i + 1,
                weight: weight,
                reps: String(reps),
                completed: false,
            }));
        });
    }, []);

    // ── State ──
    const [seconds, setSeconds] = useState(0);
    const [isRunning, setIsRunning] = useState(true);
    const [currentExIdx, setCurrentExIdx] = useState(0);
    const [setsData, setSetsData] = useState(() => buildSetsData());
    const [restCountdown, setRestCountdown] = useState(0);
    const [isResting, setIsResting] = useState(false);

    const scrollRef = useRef(null);
    const fadeAnim = useRef(new Animated.Value(1)).current;

    const currentEx = exercises[currentExIdx];
    const currentSets = setsData[currentExIdx] || [];
    const nextUncompletedIdx = currentSets.findIndex(s => !s.completed);
    const allCurrentSetsComplete = nextUncompletedIdx === -1;
    const totalCompletedSets = setsData.reduce((acc, exSets) => acc + exSets.filter(s => s.completed).length, 0);
    const totalAllSets = setsData.reduce((acc, exSets) => acc + exSets.length, 0);

    // Muscle groups for logging
    const muscleGroups = [...new Set(exercises.map(e => e.muscleGroup).filter(Boolean))];
    const fallbackMuscles = muscleGroups.length > 0 ? muscleGroups : (route.params?.muscleGroups || ['full-body']);

    // ── Timer ──
    useEffect(() => {
        let iv;
        if (isRunning) iv = setInterval(() => setSeconds(s => s + 1), 1000);
        return () => clearInterval(iv);
    }, [isRunning]);

    // ── Rest Timer ──
    useEffect(() => {
        let iv;
        if (isResting && restCountdown > 0) {
            iv = setInterval(() => {
                setRestCountdown(prev => {
                    if (prev <= 1) { setIsResting(false); return 0; }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(iv);
    }, [isResting, restCountdown]);

    const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

    // ── Update a set field ──
    const updateSetField = (exIdx, setIdx, field, value) => {
        setSetsData(prev => {
            const next = prev.map(a => a.map(s => ({ ...s })));
            next[exIdx][setIdx][field] = value;
            return next;
        });
    };

    // ── Complete a set ──
    const handleCompleteSet = (setIdx) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        updateSetField(currentExIdx, setIdx, 'completed', true);
        // Start rest timer
        const restSec = parseInt(currentEx.rest) || 60;
        setRestCountdown(restSec);
        setIsResting(true);
    };

    // ── Navigate exercises ──
    const moveToExercise = (idx) => {
        if (idx < 0 || idx >= totalExercises) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        Animated.timing(fadeAnim, { toValue: 0, duration: 120, useNativeDriver: true }).start(() => {
            setCurrentExIdx(idx);
            setIsResting(false);
            setRestCountdown(0);
            Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }).start();
        });
    };

    // ── Finish workout ──
    const handleFinishWorkout = () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setIsRunning(false);
        const completedExercises = exercises.map((ex, idx) => {
            const exSets = setsData[idx].filter(s => s.completed);
            return {
                ...ex,
                sets: exSets.map(s => ({
                    setNumber: s.setNumber,
                    weight: parseFloat(s.weight) || 0,
                    reps: parseInt(s.reps, 10) || 0,
                })),
            };
        });
        const totalReps = completedExercises.reduce((sum, ex) =>
            sum + (ex.sets || []).reduce((s2, set) => s2 + set.reps, 0), 0);
        const totalWeight = completedExercises.reduce((sum, ex) =>
            sum + (ex.sets || []).reduce((s2, set) => s2 + (set.weight * set.reps), 0), 0);

        const allMuscles = new Set();
        completedExercises.forEach(ex => {
            (ex.targetMuscles || []).forEach(m => allMuscles.add(m));
            if (ex.muscleGroup) allMuscles.add(ex.muscleGroup);
        });

        navigation.replace('WorkoutSuccess', {
            workoutName,
            durationMin: Math.max(1, Math.round(seconds / 60)),
            caloriesBurned: Math.round((seconds / 60) * (totalWeight > 0 ? 8 : 5)),
            exercisesCount: completedExercises.filter(e => e.sets.length > 0).length,
            exercisesList: completedExercises,
            reps: totalReps,
            weightLifted: totalWeight,
            muscleGroups: allMuscles.size > 0 ? Array.from(allMuscles) : fallbackMuscles,
        });
    };

    const confirmFinish = () => {
        const remaining = totalAllSets - totalCompletedSets;
        if (remaining > 0) {
            Alert.alert('Finish Early?', `You have ${remaining} set${remaining > 1 ? 's' : ''} remaining.`, [
                { text: 'Keep Going', style: 'cancel' },
                { text: 'Finish', onPress: handleFinishWorkout },
            ]);
        } else {
            handleFinishWorkout();
        }
    };

    const isLastExercise = currentExIdx === totalExercises - 1;
    const remainingExercises = exercises.slice(currentExIdx + 1);
    const aiWeight = parseWeightFromExercise(currentEx);

    // ── RENDER ──
    return (
        <View style={s.container}>
            <SafeAreaView style={{ flex: 1 }}>

                {/* ─── Header ─── */}
                <View style={s.header}>
                    <TouchableOpacity onPress={() => {
                        Alert.alert('End Workout?', 'Your progress will be lost.', [
                            { text: 'Cancel', style: 'cancel' },
                            { text: 'End', style: 'destructive', onPress: () => navigation.goBack() },
                        ]);
                    }} style={s.hBtn}>
                        <Ionicons name="close" size={20} color={theme.textPrimary} />
                    </TouchableOpacity>
                    <View style={{ flex: 1, alignItems: 'center' }}>
                        <CustomText style={s.hSub}>ACTIVE SESSION</CustomText>
                        <CustomText style={s.hTitle} numberOfLines={1}>{workoutName}</CustomText>
                    </View>
                    <TouchableOpacity onPress={confirmFinish} style={s.hBtn}>
                        <Ionicons name="flag" size={18} color={theme.primary} />
                    </TouchableOpacity>
                </View>

                {/* ─── Timer + Progress ─── */}
                <View style={s.timerBar}>
                    <View style={s.timerLeft}>
                        <Ionicons name="time-outline" size={15} color={theme.primary} />
                        <CustomText style={s.timerVal}>{fmt(seconds)}</CustomText>
                    </View>
                    <TouchableOpacity onPress={() => setIsRunning(!isRunning)} style={s.playBtn}>
                        <Ionicons name={isRunning ? "pause" : "play"} size={12} color={theme.onPrimary} />
                    </TouchableOpacity>
                    <CustomText style={s.setsCount}>{totalCompletedSets}/{totalAllSets} sets</CustomText>
                </View>
                <View style={s.progBg}>
                    <LinearGradient colors={theme.gradient.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                        style={[s.progFill, { width: `${totalAllSets > 0 ? (totalCompletedSets / totalAllSets) * 100 : 0}%` }]}
                    />
                </View>

                {/* ─── Exercise Pill Tabs ─── */}
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={s.pillScroll}
                    style={{ flexGrow: 0 }}
                >
                    {exercises.map((ex, idx) => {
                        const active = idx === currentExIdx;
                        const done = setsData[idx]?.every(st => st.completed);
                        return (
                            <TouchableOpacity key={idx} style={[s.pill, active && s.pillActive, done && s.pillDone]} onPress={() => moveToExercise(idx)}>
                                {done && <Ionicons name="checkmark-circle" size={12} color={theme.primary} style={{ marginRight: 3 }} />}
                                <CustomText style={[s.pillText, active && s.pillTextActive]} numberOfLines={1}>
                                    {ex.name || `Ex ${idx + 1}`}
                                </CustomText>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>

                {/* ─── Main Content ─── */}
                <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
                    <ScrollView ref={scrollRef} contentContainerStyle={s.mainScroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

                        {/* Exercise Info */}
                        <View style={s.exCard}>
                            {currentEx.gifUrl ? (
                                <Image source={{ uri: currentEx.gifUrl }} style={{ width: '100%', height: 180, borderRadius: 12, marginBottom: 16, resizeMode: 'contain', backgroundColor: 'white' }} />
                            ) : null}
                            <CustomText style={s.exProg}>EXERCISE {currentExIdx + 1} OF {totalExercises}</CustomText>
                            <CustomText style={s.exName} numberOfLines={2}>{currentEx.name || 'Exercise'}</CustomText>
                            <View style={s.chipRow}>
                                {currentEx.muscleGroup && (
                                    <View style={s.chip}><Ionicons name="body-outline" size={11} color={theme.primary} /><CustomText style={s.chipText}>{String(currentEx.muscleGroup).toUpperCase()}</CustomText></View>
                                )}
                                <View style={s.chipDark}><Ionicons name="layers-outline" size={11} color={theme.textSecondary} /><CustomText style={s.chipDarkText}>{currentSets.length} sets</CustomText></View>
                                <View style={s.chipDark}><Ionicons name="repeat-outline" size={11} color={theme.textSecondary} /><CustomText style={s.chipDarkText}>{currentEx.reps || '10-12'}</CustomText></View>
                                {aiWeight ? (
                                    <View style={s.chip}><Ionicons name="barbell-outline" size={11} color={theme.primary} /><CustomText style={s.chipText}>{aiWeight} kg</CustomText></View>
                                ) : null}
                            </View>
                            {currentEx.notes && (
                                <View style={s.notesRow}>
                                    <Ionicons name="bulb-outline" size={12} color="#FFB74D" />
                                    <CustomText style={s.notesText}>{currentEx.notes}</CustomText>
                                </View>
                            )}
                        </View>

                        {/* Hero View: Rest Timer or Current Set Focus */}
                        {isResting && restCountdown > 0 ? (
                            <View style={s.heroRestCard}>
                                <View style={s.heroRestBgPulse} />
                                <Ionicons name="hourglass" size={32} color={theme.primary} style={{ marginBottom: 12 }} />
                                <CustomText style={s.heroRestLabel}>RECOVERY PHASE</CustomText>
                                <CustomText style={s.heroRestTime}>{fmt(restCountdown)}</CustomText>
                                <TouchableOpacity onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setIsResting(false); setRestCountdown(0); }} style={s.heroSkipBtn}>
                                    <CustomText style={s.heroSkipText}>SKIP REST</CustomText>
                                    <Ionicons name="play-forward" size={14} color={theme.textPrimary} style={{ marginLeft: 6 }} />
                                </TouchableOpacity>
                            </View>
                        ) : (nextUncompletedIdx !== -1) ? (
                            <View style={s.heroFocusCard}>
                                <CustomText style={s.heroFocusHeader}>SET {currentSets[nextUncompletedIdx].setNumber} FOCUS</CustomText>
                                <View style={s.heroFocusRow}>
                                    <View style={s.heroFocusBlock}>
                                        <CustomText style={s.heroFocusVal}>{currentSets[nextUncompletedIdx].weight || aiWeight || '—'}</CustomText>
                                        <CustomText style={s.heroFocusUnit}>KG</CustomText>
                                    </View>
                                    <View style={s.heroFocusDivider} />
                                    <View style={s.heroFocusBlock}>
                                        <CustomText style={s.heroFocusVal}>{currentSets[nextUncompletedIdx].reps || '10'}</CustomText>
                                        <CustomText style={s.heroFocusUnit}>REPS</CustomText>
                                    </View>
                                </View>
                            </View>
                        ) : null}

                        {/* Sets Table */}
                        <View style={s.table}>
                            <View style={s.tHead}>
                                <CustomText style={s.tHeadTitle}>SET TRACKER</CustomText>
                            </View>
                            <View style={s.tColHeaders}>
                                <CustomText style={[s.th, { width: 40 }]}>SET</CustomText>
                                <CustomText style={[s.th, { flex: 1, textAlign: 'center' }]}>KG</CustomText>
                                <CustomText style={[s.th, { flex: 1, textAlign: 'center' }]}>REPS</CustomText>
                                <View style={{ width: 40 }} />
                            </View>
                            {currentSets.map((set, i) => {
                                const isNext = i === nextUncompletedIdx && !isResting;
                                return (
                                    <View key={i} style={[s.tRow, set.completed && s.tRowDone, isNext && s.tRowNext]}>
                                        <View style={[s.setNum, set.completed && s.setNumDone, isNext && s.setNumNext]}>
                                            {set.completed
                                                ? <Ionicons name="checkmark" size={13} color={theme.onPrimary} />
                                                : <CustomText style={[s.setNumT, isNext && { color: theme.onPrimary }]}>{set.setNumber}</CustomText>
                                            }
                                        </View>
                                        <View style={{ flex: 1, alignItems: 'center' }}>
                                            <TextInput
                                                style={[s.inp, set.completed && s.inpDone]}
                                                keyboardType="numeric"
                                                value={String(set.weight)}
                                                onChangeText={(v) => {
                                                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                                    updateSetField(currentExIdx, i, 'weight', v);
                                                }}
                                                placeholder={aiWeight || '—'}
                                                placeholderTextColor={theme.textTertiary}
                                                editable={!set.completed}
                                                returnKeyType="done"
                                            />
                                        </View>
                                        <View style={{ flex: 1, alignItems: 'center' }}>
                                            <TextInput
                                                style={[s.inp, set.completed && s.inpDone]}
                                                keyboardType="numeric"
                                                value={String(set.reps)}
                                                onChangeText={(v) => {
                                                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                                    updateSetField(currentExIdx, i, 'reps', v);
                                                }}
                                                placeholder="—"
                                                placeholderTextColor={theme.textTertiary}
                                                editable={!set.completed}
                                                returnKeyType="done"
                                            />
                                        </View>
                                        <TouchableOpacity style={s.checkBtn} disabled={set.completed} onPress={() => handleCompleteSet(i)}>
                                            <Ionicons name={set.completed ? "checkmark-circle" : "checkmark-circle-outline"} size={22} color={set.completed ? theme.primary : theme.textTertiary} />
                                        </TouchableOpacity>
                                    </View>
                                );
                            })}
                        </View>

                        {/* Up Next — ALL remaining exercises */}
                        {remainingExercises.length > 0 && (
                            <View style={s.upNext}>
                                <CustomText style={s.upNextTitle}>UP NEXT ({remainingExercises.length})</CustomText>
                                {remainingExercises.map((ex, i) => {
                                    const idx = currentExIdx + 1 + i;
                                    const exDone = setsData[idx]?.every(st => st.completed);
                                    const exWeight = parseWeightFromExercise(ex);
                                    return (
                                        <TouchableOpacity key={i} style={s.upNextRow} onPress={() => moveToExercise(idx)} activeOpacity={0.7}>
                                            <View style={[s.upNextNum, exDone && { backgroundColor: theme.primary }]}>
                                                {exDone
                                                    ? <Ionicons name="checkmark" size={12} color={theme.onPrimary} />
                                                    : <CustomText style={s.upNextNumT}>{idx + 1}</CustomText>
                                                }
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <CustomText style={s.upNextName} numberOfLines={1}>{ex.name || 'Exercise'}</CustomText>
                                                <CustomText style={s.upNextMeta}>
                                                    {ex.sets || 3} sets • {ex.reps || '10-12'}{exWeight ? ` • ${exWeight}kg` : ''}
                                                </CustomText>
                                            </View>
                                            <Ionicons name="chevron-forward" size={16} color={theme.textTertiary} />
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        )}

                        <View style={{ height: 100 }} />
                    </ScrollView>
                </Animated.View>

                {/* ─── Footer ─── */}
                <View style={s.footer}>
                    {allCurrentSetsComplete ? (
                        isLastExercise ? (
                            <TouchableOpacity style={s.fBtn} onPress={confirmFinish} activeOpacity={0.8}>
                                <LinearGradient colors={theme.gradient.primary} style={s.fBtnGrad}>
                                    <Ionicons name="trophy" size={18} color={theme.onPrimary} style={{ marginRight: 8 }} />
                                    <CustomText style={s.fBtnText}>FINISH WORKOUT</CustomText>
                                </LinearGradient>
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity style={s.fBtn} onPress={() => moveToExercise(currentExIdx + 1)} activeOpacity={0.8}>
                                <LinearGradient colors={theme.gradient.primary} style={s.fBtnGrad}>
                                    <Ionicons name="arrow-forward" size={18} color={theme.onPrimary} style={{ marginRight: 8 }} />
                                    <CustomText style={s.fBtnText}>NEXT EXERCISE</CustomText>
                                </LinearGradient>
                            </TouchableOpacity>
                        )
                    ) : (
                        <TouchableOpacity
                            style={s.fBtn}
                            onPress={() => { if (nextUncompletedIdx !== -1) handleCompleteSet(nextUncompletedIdx); }}
                            activeOpacity={0.8}
                            disabled={isResting}
                        >
                            <LinearGradient
                                colors={isResting ? ['rgba(255,149,0,0.7)', 'rgba(255,149,0,0.5)'] : theme.gradient.primary}
                                style={s.fBtnGrad}
                            >
                                <Ionicons name={isResting ? "hourglass-outline" : "checkmark"} size={18} color={isResting ? "#FFF" : theme.onPrimary} style={{ marginRight: 8 }} />
                                <CustomText style={[s.fBtnText, isResting && { color: theme.textPrimary }]}>
                                    {isResting ? `RESTING... ${restCountdown}s` : `COMPLETE SET ${nextUncompletedIdx + 1}`}
                                </CustomText>
                            </LinearGradient>
                        </TouchableOpacity>
                    )}
                </View>

            </SafeAreaView>
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },

    // Header
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, height: 48 },
    hBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: theme.glass, alignItems: 'center', justifyContent: 'center' },
    hSub: { fontSize: 9, fontWeight: '800', color: theme.primary, letterSpacing: 1.5 },
    hTitle: { fontSize: 14, fontWeight: '800', color: theme.textPrimary, marginTop: 1 },

    // Timer
    timerBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 8, backgroundColor: theme.glass },
    timerLeft: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    timerVal: { fontSize: 18, fontWeight: '900', color: theme.textPrimary, fontVariant: ['tabular-nums'] },
    playBtn: { width: 26, height: 26, borderRadius: 13, backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center' },
    setsCount: { fontSize: 12, fontWeight: '700', color: theme.textSecondary },

    // Progress
    progBg: { height: 2, backgroundColor: theme.glass },
    progFill: { height: 2 },

    // Exercise Pills
    pillScroll: { paddingHorizontal: 14, paddingVertical: 8, gap: 6 },
    pill: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: theme.glass, borderWidth: 1, borderColor: theme.border, height: 32 },
    pillActive: { backgroundColor: 'rgba(57,255,20,0.12)', borderColor: theme.primary },
    pillDone: { borderColor: 'rgba(57,255,20,0.25)' },
    pillText: { fontSize: 11, fontWeight: '700', color: theme.textSecondary, maxWidth: 100 },
    pillTextActive: { color: theme.textPrimary },

    // Main
    mainScroll: { paddingHorizontal: 14, paddingTop: 8 },

    // Exercise Card
    exCard: { backgroundColor: theme.cardBg, borderRadius: 18, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: theme.border },
    exProg: { fontSize: 10, fontWeight: '800', color: theme.textTertiary, letterSpacing: 1, marginBottom: 4 },
    exName: { fontSize: 20, fontWeight: '900', color: theme.textPrimary, lineHeight: 26, marginBottom: 10 },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    chip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(57,255,20,0.1)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(57,255,20,0.2)' },
    chipText: { fontSize: 9, fontWeight: '800', color: theme.primary },
    chipDark: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: theme.glass, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
    chipDarkText: { fontSize: 9, fontWeight: '700', color: theme.textSecondary },
    notesRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.border },
    notesText: { fontSize: 11, color: theme.textSecondary, flex: 1, lineHeight: 16 },

    // Rest Focus Card
    heroRestCard: { alignItems: 'center', justifyContent: 'center', backgroundColor: theme.surface, borderRadius: 24, paddingVertical: 40, marginBottom: 20, borderWidth: 1, borderColor: 'rgba(57,255,20,0.2)' },
    heroRestBgPulse: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(57,255,20,0.05)', borderRadius: 24 },
    heroRestLabel: { fontSize: 13, fontWeight: '800', color: theme.primary, letterSpacing: 3, marginBottom: 8 },
    heroRestTime: { fontSize: 56, fontWeight: '900', color: theme.textPrimary, fontVariant: ['tabular-nums'], letterSpacing: -1, marginBottom: 24 },
    heroSkipBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.glassLight, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 30, borderWidth: 1, borderColor: theme.borderLight },
    heroSkipText: { fontSize: 12, fontWeight: '800', color: theme.textPrimary, letterSpacing: 1 },

    // Focus Target Card
    heroFocusCard: { backgroundColor: theme.surface, borderRadius: 24, padding: 24, marginBottom: 20, borderWidth: 1, borderColor: theme.borderLight },
    heroFocusHeader: { fontSize: 12, fontWeight: '800', color: theme.textSecondary, letterSpacing: 2, textAlign: 'center', marginBottom: 20 },
    heroFocusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
    heroFocusBlock: { alignItems: 'center', width: '40%' },
    heroFocusVal: { fontSize: 44, fontWeight: '900', color: theme.textPrimary, letterSpacing: -1 },
    heroFocusUnit: { fontSize: 13, fontWeight: '800', color: theme.textTertiary, letterSpacing: 2, marginTop: 4 },
    heroFocusDivider: { width: 1, height: 60, backgroundColor: theme.glassLight },

    // Table
    table: { backgroundColor: theme.glass, borderRadius: 18, borderWidth: 1, borderColor: theme.border, marginBottom: 14, overflow: 'hidden' },
    tHead: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.border, backgroundColor: theme.glass },
    tHeadTitle: { fontSize: 11, fontWeight: '800', color: theme.textSecondary, letterSpacing: 1.5 },
    tColHeaders: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.border },
    th: { fontSize: 9, fontWeight: '800', color: theme.textTertiary, letterSpacing: 1 },
    tRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.border },
    tRowDone: { opacity: 0.6 },
    tRowNext: { backgroundColor: 'rgba(57,255,20,0.08)', borderColor: 'rgba(57,255,20,0.1)', borderWidth: 1, borderRadius: 12, marginHorizontal: 4, marginVertical: 4 },
    setNum: { width: 26, height: 26, borderRadius: 13, backgroundColor: theme.glass, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
    setNumDone: { backgroundColor: theme.primary },
    setNumNext: { backgroundColor: theme.primary, shadowColor: theme.primary, shadowOpacity: 0.5, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
    setNumT: { fontSize: 12, fontWeight: '800', color: theme.textSecondary },
    inp: { fontSize: 18, fontWeight: '800', color: theme.textPrimary, textAlign: 'center', paddingVertical: 6, paddingHorizontal: 8, minWidth: 65, borderRadius: 10, backgroundColor: theme.glass },
    inpDone: { color: theme.textSecondary, backgroundColor: 'transparent' },
    checkBtn: { width: 44, alignItems: 'center', justifyContent: 'center', height: 44 },

    // Up Next
    upNext: { marginBottom: 14 },
    upNextTitle: { fontSize: 10, fontWeight: '800', color: theme.textTertiary, letterSpacing: 1, marginBottom: 8, marginLeft: 2 },
    upNextRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.glass, borderRadius: 14, padding: 12, marginBottom: 6, borderWidth: 1, borderColor: theme.border },
    upNextNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: theme.glass, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
    upNextNumT: { fontSize: 11, fontWeight: '800', color: theme.textSecondary },
    upNextName: { fontSize: 14, fontWeight: '700', color: theme.textPrimary, marginBottom: 2 },
    upNextMeta: { fontSize: 11, color: theme.textSecondary, fontWeight: '600' },

    // Footer
    footer: { paddingHorizontal: 14, paddingBottom: 10, paddingTop: 6, backgroundColor: theme.background, borderTopWidth: 1, borderTopColor: theme.border },
    fBtn: { borderRadius: 26, overflow: 'hidden' },
    fBtnGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 15 },
    fBtnText: { fontSize: 13, fontWeight: '900', color: theme.onPrimary, letterSpacing: 0.5 },
});
