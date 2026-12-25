import React, { useState, useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions, Image, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useTheme } from '../context/ThemeContext';
import { PrimaryButton } from '../components/Buttons';
import { useOnboarding } from '../context/OnboardingContext';

const { width } = Dimensions.get('window');
const goals = [
    { title: 'Improve Fitness', value: 'fitness', image: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?q=80&w=600&auto=format&fit=crop' },
    { title: 'Get Stronger', value: 'stronger', image: 'https://images.unsplash.com/photo-1532384661798-58b53a4fbe37?w=900&auto=format&fit=crop' },
    { title: 'Get Lean', value: 'lean', image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=600&auto=format&fit=crop' },
    { title: 'Bulk Up', value: 'bulk', image: 'https://images.unsplash.com/photo-1603287681836-b174ce5074c2?w=900&auto=format&fit=crop' },
];

const durations = [
    { title: 'Quick', subtitle: 'Up to 20 mins', value: 'quick', icon: 'timer-outline' },
    { title: 'Short', subtitle: '20-40 mins', value: 'short', icon: 'stopwatch-outline' },
    { title: 'Standard', subtitle: '40-60 mins', value: 'standard', icon: 'time-outline' },
    { title: 'Long', subtitle: '60+ mins', value: 'long', icon: 'hourglass-outline' },
];

export default function GoalSelectionScreen({ navigation, route }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { prefs, updatePrefs } = useOnboarding();

    // Check if opened from settings
    const isSettings = route?.name === 'GoalSelection'; // AppNavigator registers it as "GoalSelection" in AppStack

    const [goal, setGoal] = useState(prefs.goal || 'fitness');
    const [workoutDays, setWorkoutDays] = useState(parseInt(prefs.workoutDays) || 4);
    const [workoutDuration, setWorkoutDuration] = useState(prefs.workoutDuration || 'standard');
    const [goalWeight, setGoalWeight] = useState(prefs.goalWeight?.toString() || '');

    // Sync state if prefs populates after mount
    React.useEffect(() => {
        if (prefs?.goal) setGoal(prefs.goal);
        if (prefs?.workoutDays) setWorkoutDays(parseInt(prefs.workoutDays));
        if (prefs?.workoutDuration) setWorkoutDuration(prefs.workoutDuration);
        if (prefs?.goalWeight) setGoalWeight(prefs.goalWeight.toString());
    }, [prefs]);

    const handleAction = () => {
        updatePrefs({
            goal,
            workoutDays,
            workoutDuration,
            goalWeight: goalWeight.toString().replace(/[^0-9.]/g, '')
        });
        if (isSettings) {
            navigation.goBack();
        } else {
            navigation.push('StatsActivity'); // Ensure StatsActivity handles new plan regen if needed
        }
    };

    return (
        <View style={styles.container}>
            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="chevron-back" size={22} color={theme.textPrimary} />
                    </TouchableOpacity>
                    <CustomText style={styles.headerTitle}>{isSettings ? 'Goals & Targets' : 'Profile Setup'}</CustomText>
                    <View style={{ width: 40 }} />
                </View>
                {!isSettings && (
                    <View style={styles.progressWrap}>
                        <View style={styles.progressRow}>
                            <CustomText style={styles.stepLabel}>Step 1 of 3</CustomText>
                        </View>
                        <View style={styles.progressBar}>
                            <LinearGradient colors={theme.gradient.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.progressFill, { width: '33%' }]} />
                        </View>
                    </View>
                )}
                <ScrollView style={{ flex: 1 }} contentContainerStyle={[styles.body, isSettings && { paddingTop: 8 }]} showsVerticalScrollIndicator={false}>
                    {!isSettings && (
                        <>
                            <CustomText style={styles.title}>Let's get to{'\n'}know you</CustomText>
                            <CustomText style={styles.subtitle}>We need a few details to create your personalized fitness plan.</CustomText>
                        </>
                    )}

                    <CustomText style={styles.sectionLabel}>PRIMARY GOAL</CustomText>
                    <View style={styles.goalListContainer}>
                        {goals.map(g => {
                            const active = goal === g.value;
                            return (
                                <TouchableOpacity key={g.value} style={[styles.goalListCard, active && styles.goalListActive]} onPress={() => setGoal(g.value)} activeOpacity={0.8}>
                                    <View style={styles.goalTextArea}>
                                        <CustomText style={styles.goalListLabel}>{g.title}</CustomText>
                                    </View>
                                    <View style={styles.goalImageArea}>
                                        <Image source={{ uri: g.image }} style={styles.goalPhysiqueImage} resizeMode="cover" />
                                        <View style={styles.goalGradientOverlay} />
                                    </View>
                                    {active && <View style={styles.goalListCheckBadge}><Ionicons name="checkmark" size={12} color={theme.onPrimary} /></View>}
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <CustomText style={styles.sectionLabel}>GOAL WEIGHT (KG)</CustomText>
                    <View style={styles.inputWrapper}>
                        <Ionicons name="scale-outline" size={20} color={theme.textTertiary} />
                        <TextInput
                            style={styles.input}
                            value={goalWeight}
                            onChangeText={setGoalWeight}
                            placeholder="e.g. 70"
                            keyboardType="numeric"
                            placeholderTextColor={theme.textTertiary}
                        />
                    </View>

                    <CustomText style={styles.sectionLabel}>WORKOUT DAYS PER WEEK</CustomText>
                    <View style={styles.stepperCard}>
                        <TouchableOpacity style={styles.stepperBtn} onPress={() => setWorkoutDays(Math.max(1, workoutDays - 1))}>
                            <Ionicons name="remove" size={22} color={theme.textSecondary} />
                        </TouchableOpacity>
                        <View style={styles.stepperCenter}>
                            <CustomText style={styles.stepperValue}>{workoutDays}</CustomText>
                            <CustomText style={styles.stepperUnit}>days</CustomText>
                        </View>
                        <TouchableOpacity style={styles.stepperBtn} onPress={() => setWorkoutDays(Math.min(7, workoutDays + 1))}>
                            <Ionicons name="add" size={22} color={theme.textSecondary} />
                        </TouchableOpacity>
                    </View>

                    <CustomText style={styles.sectionLabel}>IDEAL WORKOUT DURATION</CustomText>
                    <View style={styles.durationGrid}>
                        {durations.map(d => {
                            const isSelected = workoutDuration === d.value;
                            return (
                                <TouchableOpacity key={d.value} style={[styles.durationCard, isSelected && styles.durationCardActive]} onPress={() => setWorkoutDuration(d.value)} activeOpacity={0.8}>
                                    <View style={styles.durationIconWrap}>
                                        <Ionicons name={d.icon} size={24} color={isSelected ? theme.primary : theme.textTertiary} />
                                    </View>
                                    <View style={styles.durationTextArea}>
                                        <CustomText style={[styles.durationTitle, isSelected && { color: theme.primary }]}>{d.title}</CustomText>
                                        <CustomText style={styles.durationSubtitle}>{d.subtitle}</CustomText>
                                    </View>
                                    {isSelected && <View style={styles.checkBadge}><Ionicons name="checkmark" size={12} color={theme.onPrimary} /></View>}
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <View style={{ height: 100 }} />
                </ScrollView>
                <View style={styles.footer}>
                    <PrimaryButton
                        text={isSettings ? "Save Changes" : "Continue"}
                        icon={isSettings ? "checkmark" : "arrow-forward"}
                        onPress={handleAction}
                    />
                </View>
            </SafeAreaView>
        </View>
    );
}

const cardW = (width - 24 * 2 - 12) / 2;
const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, height: 48 },
    backBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: theme.glass, borderWidth: 1, borderColor: theme.border, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { color: theme.textPrimary, fontSize: 16, fontWeight: '700' },
    progressWrap: { paddingHorizontal: 24, paddingTop: 12 },
    progressRow: { marginBottom: 8 },
    stepLabel: { color: theme.textSecondary, fontSize: 12, fontWeight: '600' },
    progressBar: { height: 4, backgroundColor: theme.border, borderRadius: 2, overflow: 'hidden' },
    progressFill: { height: 4, borderRadius: 2 },
    body: { paddingHorizontal: 24, paddingTop: 24 },
    title: { fontSize: 30, fontWeight: '800', color: theme.textPrimary, letterSpacing: -0.5, lineHeight: 36 },
    subtitle: { fontSize: 14, color: theme.textSecondary, marginTop: 12, lineHeight: 20 },
    sectionLabel: { fontSize: 11, color: theme.textTertiary, fontWeight: '700', letterSpacing: 1.5, marginTop: 32, marginBottom: 14 },
    goalListContainer: { marginTop: 8 },
    goalListCard: {
        backgroundColor: theme.surface, borderRadius: 20, flexDirection: 'row', alignItems: 'center', marginBottom: 12, height: 120, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent',
    },
    goalListActive: { borderColor: theme.primary },
    goalTextArea: { flex: 1.2, paddingLeft: 24, paddingVertical: 24, zIndex: 10 },
    goalListLabel: { color: theme.textPrimary, fontSize: 16, fontWeight: '700', textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 },
    goalImageArea: { flex: 1, height: '100%', alignItems: 'flex-end', justifyContent: 'center', position: 'relative' },
    goalPhysiqueImage: { width: '100%', height: '100%' },
    goalGradientOverlay: {
        position: 'absolute', top: 0, bottom: 0, left: 0, width: 60, backgroundColor: 'transparent', shadowColor: theme.surface, shadowOffset: { width: -30, height: 0 }, shadowOpacity: 1, shadowRadius: 15, elevation: 10,
    },
    goalListCheckBadge: { position: 'absolute', top: 12, right: 12, width: 20, height: 20, borderRadius: 10, backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center' },
    inputWrapper: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, borderRadius: 16, paddingHorizontal: 16, height: 56
    },
    input: { flex: 1, color: theme.textPrimary, fontSize: 16, fontWeight: '500', marginLeft: 12 },
    stepperCard: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: theme.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: theme.border,
    },
    stepperBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: theme.glassLight, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.border },
    stepperCenter: { alignItems: 'center' },
    stepperValue: { fontSize: 40, fontWeight: '800', color: theme.primary },
    stepperUnit: { fontSize: 12, color: theme.textSecondary, marginTop: 2 },
    durationGrid: { gap: 12 },
    durationCard: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, borderRadius: 16, padding: 16, borderWidth: 2, borderColor: 'transparent',
    },
    durationCardActive: { borderColor: theme.primary, backgroundColor: 'rgba(0,230,118,0.06)' },
    durationIconWrap: { width: 48, height: 48, borderRadius: 12, backgroundColor: theme.glassLight, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    durationTextArea: { flex: 1 },
    durationTitle: { color: theme.textPrimary, fontSize: 16, fontWeight: '700', marginBottom: 2 },
    durationSubtitle: { color: theme.textTertiary, fontSize: 13 },
    checkBadge: { width: 20, height: 20, borderRadius: 10, backgroundColor: theme.primary, alignItems: 'center', justifyContent: 'center' },
    footer: { paddingHorizontal: 24, paddingBottom: 16 },
});
