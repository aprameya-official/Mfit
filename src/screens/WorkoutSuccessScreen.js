import React, { useEffect, useRef, useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useTheme } from '../context/ThemeContext';
import { PrimaryButton } from '../components/Buttons';
import { useWorkoutLog } from '../context/WorkoutLogContext';

export default function WorkoutSuccessScreen({ navigation, route }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { logWorkout } = useWorkoutLog();
    const logged = useRef(false);

    const params = route?.params || {};
    const durationMin = params.durationMin || 45;
    const caloriesBurned = params.caloriesBurned || 450;
    const totalSets = params.exercises || 4;
    const workoutName = params.workoutName || 'Workout';
    const reps = params.reps || 48;
    const muscleGroups = params.muscleGroups || [];
    const weightLifted = params.weightLifted || 0;

    // Log the workout once on mount
    useEffect(() => {
        if (!logged.current) {
            logged.current = true;
            logWorkout({
                workoutName,
                durationMin,
                caloriesBurned,
                exercises: params.exercisesCount || totalSets,
                exercisesList: params.exercisesList || [],
                reps,
                weightLifted,
                muscleGroups,
            });
        }
    }, []);

    const stats = [
        { icon: 'time-outline', value: String(durationMin), label: 'MINUTES', color: '#29B6F6' },
        { icon: 'flame-outline', value: String(caloriesBurned), label: 'CALORIES', color: '#FF7043' },
        { icon: 'checkmark-done-outline', value: String(totalSets), label: 'EXERCISES', color: theme.primary },
    ];

    return (
        <View style={styles.container}>
            <View style={styles.glow} />
            <SafeAreaView style={styles.safe}>
                <View style={styles.center}>
                    <LinearGradient colors={['rgba(0,230,118,0.2)', 'rgba(0,230,118,0.03)']} style={styles.trophyOuter}>
                        <LinearGradient colors={[theme.surface, theme.background]} style={styles.trophyInner}>
                            <Ionicons name="trophy" size={52} color={theme.primary} />
                        </LinearGradient>
                    </LinearGradient>
                    <CustomText style={styles.title}>Workout{'\n'}Complete!</CustomText>
                    <CustomText style={styles.subtitle}>Amazing work! You crushed today's session. Keep the momentum going!</CustomText>
                    <View style={styles.statsRow}>
                        {stats.map((s, i) => (
                            <View key={i} style={styles.statCard}>
                                <Ionicons name={s.icon} size={18} color={s.color} />
                                <CustomText style={[styles.statValue, { color: s.color }]}>{s.value}</CustomText>
                                <CustomText style={styles.statLabel}>{s.label}</CustomText>
                            </View>
                        ))}
                    </View>
                </View>
                <View style={styles.footer}>
                    <PrimaryButton text="Back to Dashboard" icon="home-outline" onPress={() => navigation.navigate('Dashboard')} />
                </View>
            </SafeAreaView>
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    glow: { position: 'absolute', top: '20%', alignSelf: 'center', width: 350, height: 350, borderRadius: 175, backgroundColor: theme.primary, opacity: 0.04 },
    safe: { flex: 1 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
    trophyOuter: { width: 130, height: 130, borderRadius: 40, padding: 3, alignItems: 'center', justifyContent: 'center' },
    trophyInner: { width: '100%', height: '100%', borderRadius: 37, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.border },
    title: { fontSize: 36, fontWeight: '800', color: theme.textPrimary, textAlign: 'center', marginTop: 28, letterSpacing: -0.5, lineHeight: 42 },
    subtitle: { fontSize: 14, color: theme.textSecondary, marginTop: 12, textAlign: 'center', lineHeight: 20 },
    statsRow: { flexDirection: 'row', gap: 12, marginTop: 40, width: '100%' },
    statCard: {
        flex: 1, alignItems: 'center', backgroundColor: theme.surface, borderRadius: 18, paddingVertical: 20,
        borderWidth: 1, borderColor: theme.border,
    },
    statValue: { fontSize: 28, fontWeight: '800', marginTop: 8 },
    statLabel: { fontSize: 9, fontWeight: '700', color: theme.textTertiary, marginTop: 4, letterSpacing: 0.5 },
    footer: { paddingHorizontal: 24, paddingBottom: 16 },
});
