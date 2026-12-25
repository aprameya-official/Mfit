import React, { useEffect, useRef, useState, useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useTheme } from '../context/ThemeContext';

const steps = [
    { label: 'Analyzing body metrics', icon: 'body-outline' },
    { label: 'Mapping fitness goals', icon: 'flag-outline' },
    { label: 'Building workout plan', icon: 'barbell-outline' },
    { label: 'Optimizing nutrition', icon: 'nutrition-outline' },
];

export default function AILoadingScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [currentStep, setCurrentStep] = useState(0);
    const progress = useRef(new Animated.Value(0)).current;
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const fadeAnims = useRef(steps.map(() => new Animated.Value(0))).current;

    useEffect(() => {
        Animated.loop(Animated.sequence([
            Animated.timing(pulseAnim, { toValue: 1.15, duration: 1200, useNativeDriver: true }),
            Animated.timing(pulseAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
        ])).start();

        Animated.timing(progress, { toValue: 1, duration: 6500, useNativeDriver: false }).start();

        steps.forEach((_, i) => {
            setTimeout(() => {
                setCurrentStep(i);
                Animated.timing(fadeAnims[i], { toValue: 1, duration: 400, useNativeDriver: true }).start();
            }, i * 1500);
        });

        const timer = setTimeout(() => navigation.replace('Dashboard'), 7000);
        return () => clearTimeout(timer);
    }, []);

    const progressWidth = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
    const pctText = progress.interpolate({ inputRange: [0, 1], outputRange: ['0', '100'] });

    return (
        <View style={styles.container}>
            <View style={styles.glow} />
            <SafeAreaView style={styles.safe}>
                <View style={styles.center}>
                    <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                        <LinearGradient colors={['rgba(0,230,118,0.2)', 'rgba(0,230,118,0.03)']} style={styles.brainOuter}>
                            <LinearGradient colors={[theme.surface, theme.background]} style={styles.brainInner}>
                                <Ionicons name="sparkles" size={44} color={theme.primary} />
                            </LinearGradient>
                        </LinearGradient>
                    </Animated.View>

                    <CustomText style={styles.title}>Creating Your Plan</CustomText>
                    <CustomText style={styles.subtitle}>Our AI is analyzing your profile to build a personalized fitness journey.</CustomText>

                    <View style={styles.progressBox}>
                        <View style={styles.progressTrack}>
                            <Animated.View style={[styles.progressFill, { width: progressWidth }]}>
                                <LinearGradient colors={theme.gradient.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
                            </Animated.View>
                        </View>
                    </View>

                    <View style={styles.stepsContainer}>
                        {steps.map((step, i) => (
                            <Animated.View key={i} style={[styles.stepRow, { opacity: fadeAnims[i] }]}>
                                <View style={[styles.stepDot, i <= currentStep && { backgroundColor: theme.primary }]}>
                                    <Ionicons name={i < currentStep ? 'checkmark' : step.icon} size={16} color={i <= currentStep ? theme.onPrimary : theme.textTertiary} />
                                </View>
                                <CustomText style={[styles.stepText, i <= currentStep && { color: theme.textPrimary }]}>{step.label}</CustomText>
                            </Animated.View>
                        ))}
                    </View>
                </View>
            </SafeAreaView>
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    glow: { position: 'absolute', top: '20%', alignSelf: 'center', width: 300, height: 300, borderRadius: 150, backgroundColor: theme.primary, opacity: 0.04 },
    safe: { flex: 1, justifyContent: 'center' },
    center: { alignItems: 'center', paddingHorizontal: 40 },
    brainOuter: { width: 120, height: 120, borderRadius: 36, alignItems: 'center', justifyContent: 'center', padding: 3 },
    brainInner: { width: '100%', height: '100%', borderRadius: 33, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.border },
    title: { fontSize: 26, fontWeight: '800', color: theme.textPrimary, textAlign: 'center', marginTop: 32, letterSpacing: -0.3 },
    subtitle: { fontSize: 14, color: theme.textSecondary, textAlign: 'center', marginTop: 12, lineHeight: 20 },
    progressBox: { width: '100%', marginTop: 32 },
    progressTrack: { width: '100%', height: 6, backgroundColor: theme.border, borderRadius: 3, overflow: 'hidden' },
    progressFill: { height: 6, borderRadius: 3 },
    stepsContainer: { marginTop: 36, alignSelf: 'flex-start', width: '100%' },
    stepRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
    stepDot: {
        width: 32, height: 32, borderRadius: 10, backgroundColor: theme.glass,
        borderWidth: 1, borderColor: theme.border, alignItems: 'center', justifyContent: 'center', marginRight: 14,
    },
    stepText: { fontSize: 14, color: theme.textTertiary, fontWeight: '500' },
});
