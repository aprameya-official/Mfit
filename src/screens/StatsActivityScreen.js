import React, { useState, useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useTheme } from '../context/ThemeContext';
import { PrimaryButton } from '../components/Buttons';

const levels = [
    { title: 'Sedentary', subtitle: 'Little or no exercise', icon: 'bed-outline', color: '#78909C' },
    { title: 'Light', subtitle: 'Exercise 1-3 days/week', icon: 'walk-outline', color: '#29B6F6' },
    { title: 'Moderate', subtitle: 'Exercise 3-5 days/week', icon: 'bicycle-outline', color: '#66BB6A' },
    { title: 'Very Active', subtitle: 'Hard exercise 6-7 days', icon: 'barbell-outline', color: '#FFA726' },
    { title: 'Athlete', subtitle: 'Professional training', icon: 'trophy-outline', color: '#EF5350' },
];

export default function StatsActivityScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [selected, setSelected] = useState('Moderate');

    return (
        <View style={styles.container}>
            <SafeAreaView style={{ flex: 1 }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="chevron-back" size={22} color={theme.textPrimary} />
                    </TouchableOpacity>
                    <CustomText style={styles.headerTitle}>Stats & Activity</CustomText>
                    <View style={{ width: 40 }} />
                </View>
                <View style={styles.progressWrap}>
                    <View style={styles.progressBar}>
                        <LinearGradient colors={theme.gradient.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.progressFill, { width: '66%' }]} />
                    </View>
                </View>
                <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
                    <CustomText style={styles.title}>Your body stats</CustomText>
                    <CustomText style={styles.subtitle}>Help us calibrate your personalized plan.</CustomText>

                    <View style={styles.inputRow}>
                        <View style={styles.inputBox}>
                            <Ionicons name="resize-outline" size={18} color={theme.primary} />
                            <CustomText style={styles.inputLabel}>HEIGHT</CustomText>
                            <CustomText style={styles.inputValue}>175</CustomText>
                            <CustomText style={styles.inputUnit}>cm</CustomText>
                        </View>
                        <View style={styles.inputBox}>
                            <Ionicons name="scale-outline" size={18} color={theme.primary} />
                            <CustomText style={styles.inputLabel}>WEIGHT</CustomText>
                            <CustomText style={styles.inputValue}>72</CustomText>
                            <CustomText style={styles.inputUnit}>kg</CustomText>
                        </View>
                    </View>

                    <CustomText style={styles.sectionLabel}>ACTIVITY LEVEL</CustomText>
                    {levels.map(l => {
                        const active = selected === l.title;
                        return (
                            <TouchableOpacity key={l.title} style={[styles.levelCard, active && styles.levelActive]} onPress={() => setSelected(l.title)}>
                                <LinearGradient colors={active ? [l.color + '25', l.color + '08'] : [theme.glass, theme.glass]} style={styles.levelIcon}>
                                    <Ionicons name={l.icon} size={22} color={active ? l.color : theme.textTertiary} />
                                </LinearGradient>
                                <View style={{ flex: 1, marginLeft: 14 }}>
                                    <CustomText style={[styles.levelTitle, active && { color: theme.textPrimary }]}>{l.title}</CustomText>
                                    <CustomText style={styles.levelSub}>{l.subtitle}</CustomText>
                                </View>
                                {active && (
                                    <View style={[styles.levelCheck, { backgroundColor: l.color }]}>
                                        <Ionicons name="checkmark" size={14} color={theme.textPrimary} />
                                    </View>
                                )}
                            </TouchableOpacity>
                        );
                    })}
                    <View style={{ height: 100 }} />
                </ScrollView>
                <View style={styles.footer}>
                    <PrimaryButton text="Continue" icon="arrow-forward" onPress={() => navigation.push('DietaryPreferences')} />
                </View>
            </SafeAreaView>
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, height: 48 },
    backBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: theme.glass, borderWidth: 1, borderColor: theme.border, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { color: theme.textPrimary, fontSize: 16, fontWeight: '700' },
    progressWrap: { paddingHorizontal: 24, paddingTop: 12 },
    progressBar: { height: 4, backgroundColor: theme.border, borderRadius: 2, overflow: 'hidden' },
    progressFill: { height: 4, borderRadius: 2 },
    body: { paddingHorizontal: 24, paddingTop: 24 },
    title: { fontSize: 28, fontWeight: '800', color: theme.textPrimary, letterSpacing: -0.5 },
    subtitle: { fontSize: 14, color: theme.textSecondary, marginTop: 8 },
    inputRow: { flexDirection: 'row', gap: 12, marginTop: 28 },
    inputBox: {
        flex: 1, backgroundColor: theme.surface, borderRadius: 16, padding: 20, alignItems: 'center',
        borderWidth: 1, borderColor: theme.border,
    },
    inputLabel: { fontSize: 10, color: theme.textTertiary, fontWeight: '700', letterSpacing: 1, marginTop: 8 },
    inputValue: { fontSize: 36, fontWeight: '800', color: theme.textPrimary, marginTop: 4 },
    inputUnit: { fontSize: 12, color: theme.textSecondary, marginTop: 2 },
    sectionLabel: { fontSize: 11, color: theme.textTertiary, fontWeight: '700', letterSpacing: 1.5, marginTop: 32, marginBottom: 14 },
    levelCard: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface,
        borderRadius: 16, padding: 16, marginBottom: 10, borderWidth: 1.5, borderColor: theme.border,
    },
    levelActive: { borderColor: theme.primary, backgroundColor: 'rgba(0,230,118,0.05)' },
    levelIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
    levelTitle: { fontSize: 15, fontWeight: '700', color: theme.textSecondary },
    levelSub: { fontSize: 12, color: theme.textTertiary, marginTop: 2 },
    levelCheck: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    footer: { paddingHorizontal: 24, paddingBottom: 16 },
});
