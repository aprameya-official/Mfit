import React, { useEffect, useRef, useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, StyleSheet, Animated, Dimensions, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

const { width, height } = Dimensions.get('window');

export default function SplashScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    
    // Animation Values
    const logoScale = useRef(new Animated.Value(2)).current;
    const logoOpacity = useRef(new Animated.Value(0)).current;
    
    const textTranslateY = useRef(new Animated.Value(30)).current;
    const textOpacity = useRef(new Animated.Value(0)).current;
    
    const subtitleOpacity = useRef(new Animated.Value(0)).current;
    const progressAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Master Sequence
        Animated.sequence([
            // 1. Logo emergence (Pulls back from huge, fades in)
            Animated.parallel([
                Animated.timing(logoScale, { toValue: 1, duration: 800, easing: Easing.out(Easing.exp), useNativeDriver: true }),
                Animated.timing(logoOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
            ]),
            // 2. Text slides up and fades in
            Animated.parallel([
                Animated.timing(textTranslateY, { toValue: 0, duration: 600, easing: Easing.out(Easing.back(1.5)), useNativeDriver: true }),
                Animated.timing(textOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
            ]),
            // 3. Subtitle fade in
            Animated.timing(subtitleOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
        ]).start();

        // Separate parallel animation for the progress bar giving a "loading AI" feel
        Animated.timing(progressAnim, { toValue: 1, duration: 2500, easing: Easing.linear, useNativeDriver: false }).start();

        // Navigate away at exactly 3.2s
        const timer = setTimeout(() => navigation.replace('OnboardingWelcome'), 3200);
        return () => clearTimeout(timer);
    }, [navigation]);

    const progressWidth = progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

    return (
        <View style={styles.container}>
            {/* Ambient Background Glows */}
            <View style={[styles.glow, { top: -height * 0.1, left: -width * 0.2, backgroundColor: theme.primary }]} />
            <View style={[styles.glow, { bottom: -height * 0.1, right: -width * 0.2, backgroundColor: '#29B6F6', opacity: 0.04 }]} />

            {/* Central Master Logo Group */}
            <View style={styles.centerGroup}>
                <Animated.View style={[styles.logoWrap, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}>
                    <LinearGradient colors={[theme.primary + '30', theme.primary + '05']} style={styles.logoOuterGlow}>
                        <LinearGradient colors={[theme.surface, theme.background]} style={styles.logoInnerBox}>
                            {/* Iconic "M" and fitness representation */}
                            <Ionicons name="flash" size={56} color={theme.primary} style={{ position: 'absolute', opacity: 0.2, right: 10, top: 10 }} />
                            <CustomText style={styles.mIconText}>M</CustomText>
                        </LinearGradient>
                    </LinearGradient>
                </Animated.View>

                {/* Animated Typography */}
                <Animated.View style={[styles.textWrap, { opacity: textOpacity, transform: [{ translateY: textTranslateY }] }]}>
                    <CustomText style={styles.brandTitle}>Mfit<CustomText style={{ color: theme.primary }}>.</CustomText></CustomText>
                </Animated.View>
                
                <Animated.View style={{ opacity: subtitleOpacity }}>
                    <View style={styles.subtitleBadge}>
                        <Ionicons name="sparkles" size={12} color={theme.primary} />
                        <CustomText style={styles.brandSubtitle}>AI-POWERED FITNESS</CustomText>
                    </View>
                </Animated.View>
            </View>

            {/* Bottom Progress loader */}
            <View style={styles.bottomArea}>
                <CustomText style={styles.loadingText}>Calibrating Engines...</CustomText>
                <View style={styles.progressTrack}>
                    <Animated.View style={[styles.progressFill, { width: progressWidth }]}>
                        <LinearGradient colors={theme.gradient.primary || ['#00E676', '#1DE9B6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
                    </Animated.View>
                </View>
            </View>
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background, alignItems: 'center', justifyContent: 'center' },
    glow: { position: 'absolute', width: width * 0.8, height: width * 0.8, borderRadius: width * 0.4, opacity: 0.08 },
    
    centerGroup: { alignItems: 'center', justifyContent: 'center', marginTop: -40 },
    logoWrap: { alignItems: 'center', justifyContent: 'center', zIndex: 10 },
    logoOuterGlow: { width: 140, height: 140, borderRadius: 40, alignItems: 'center', justifyContent: 'center', padding: 3 },
    logoInnerBox: {
        width: '100%', height: '100%', borderRadius: 37, alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: theme.border, position: 'relative', overflow: 'hidden'
    },
    mIconText: { fontSize: 72, fontFamily: 'Lexend_900Black', color: theme.textPrimary, letterSpacing: -2, marginTop: -4 },
    
    textWrap: { marginTop: 24, paddingHorizontal: 20 },
    brandTitle: { fontSize: 44, fontFamily: 'Lexend_900Black', color: theme.textPrimary, letterSpacing: -1 },
    
    subtitleBadge: {
        flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingHorizontal: 16, paddingVertical: 8,
        borderRadius: 20, backgroundColor: theme.glass, borderWidth: 1, borderColor: theme.border, gap: 6
    },
    brandSubtitle: { fontSize: 11, fontFamily: 'Lexend_700Bold', color: theme.textSecondary, letterSpacing: 2 },
    
    bottomArea: { position: 'absolute', bottom: height * 0.1, width: '65%', alignItems: 'center' },
    loadingText: { fontSize: 11, color: theme.textTertiary, fontFamily: 'Lexend_600SemiBold', letterSpacing: 1, marginBottom: 12 },
    progressTrack: { width: '100%', height: 4, backgroundColor: theme.border, borderRadius: 2, overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: 2 },
});
