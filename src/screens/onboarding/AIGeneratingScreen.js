import { useTheme } from '../../context/ThemeContext';
import React, { useEffect, useRef, useState , useMemo } from 'react';
import CustomText from '../../components/CustomText';
import { View, Text, StyleSheet, Animated, Easing, StatusBar, Dimensions, TouchableOpacity } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useOnboarding } from '../../context/OnboardingContext';
import { generatePlan } from '../../services/geminiService';
import { LinearGradient } from 'expo-linear-gradient';

const GREEN = '#7BFF00';
const BG = '#0B1517';
const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

const STEPS = [
    { pct: 12, text: 'Analyzing your body profile' },
    { pct: 28, text: 'Calculating your optimal macros' },
    { pct: 42, text: 'Building your workout plan' },
    { pct: 58, text: 'Designing your meal plan' },
    { pct: 72, text: 'Optimizing for your schedule' },
    { pct: 85, text: 'Personalizing recovery days' },
    { pct: 95, text: 'Finalizing your custom AI plan' },
    { pct: 100, text: 'Your plan is ready!' },
];

// 22 rows x 44 cols dot map
const WORLD_MAP = [
    '00000000000000000000000000000000000000000000',
    '00000000000000000000000100000000000000000000',
    '00000001100000000000001111100000000111111000',
    '00000111110000000000011111111000001111111100',
    '00001111111000000000011111111100011111111110',
    '00001111111100000000111111111110111111111110',
    '00000111111110000000011111111111111111111110',
    '00000011111111000000111111111111111111111100',
    '00000001111111100001111111111001111111111000',
    '00000000011111110011111111110000111111111000',
    '00000000001111111111111111100000011111111000',
    '00000000000111111111111111000000011111110000',
    '00000000000001111111111100000000011111100000',
    '00000000000000111110000000000000111111100000',
    '00000000000001111100000000000000111111100000',
    '00000000000011111000000000000000011111000000',
    '00000000000011111000000000000000011100111000',
    '00000000000001110000000000000000001100111100',
    '00000000000000100000000000000000000000011100',
    '00000000000000000000000000000000000000000000',
    '00000000000000000000000000000000000000000000',
];

const ROWS = WORLD_MAP.length;
const COLS = WORLD_MAP[0].length;

const MAP_DOTS = [];
for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
        if (WORLD_MAP[r][c] === '1') {
            MAP_DOTS.push({ r, c });
        }
    }
}

// Increased pulse dots for more activity
const PULSE_DOTS = [
    { row: 4, col: 25 },
    { row: 15, col: 13 },
    { row: 6, col: 38 },
    { row: 9, col: 10 },
    { row: 12, col: 22 },
];

export default function AIGeneratingScreen({ navigation, route }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const insets = useSafeAreaInsets();
    
    // Core states
    const [stepIdx, setStepIdx] = useState(0);
    const [mapReady, setMapReady] = useState(false);
    const [userCount, setUserCount] = useState(0);

    const { prefs, updatePrefs } = useOnboarding();
    const [apiDone, setApiDone] = useState(false);
    const [animDone, setAnimDone] = useState(false);
    const [error, setError] = useState(null);
    const planRef = useRef(null);

    // Animations
    const progressAnim = useRef(new Animated.Value(0)).current;
    const pulseAnims = useRef(PULSE_DOTS.map(() => new Animated.Value(0.3))).current;
    const ringAnims = useRef(PULSE_DOTS.map(() => new Animated.Value(0))).current;
    
    // Entrance Animations
    const headlineTranslateY = useRef(new Animated.Value(30)).current;
    const headlineOpacity = useRef(new Animated.Value(0)).current;
    
    const mapScale = useRef(new Animated.Value(0.85)).current;
    const mapOpacity = useRef(new Animated.Value(0)).current;
    const mapFloat = useRef(new Animated.Value(0)).current;

    const loadPlan = async () => {
        setError(null);
        setApiDone(false);
        setAnimDone(false);
        setStepIdx(0);
        try {
            const plan = await generatePlan(prefs);
            planRef.current = plan;
            updatePrefs({
                localPlan:false, generatedPlan: plan,
                generatedPlanDate: new Date().toISOString(),
            });
            setApiDone(true);
        } catch (e) {
            console.error('Plan generation failed:', e.message);
            if (e.message.includes('429')) {
                setError('AI Rate Limit reached. Please wait about 60 seconds and then try again.');
            } else if (e.message.includes('blocked')) {
                setError('Content was blocked by the AI. Please adjust your profile and try again.');
            } else if (e.message.includes('parse') || e.message.includes('truncated')) {
                setError('AI response was incomplete. Please try again.');
            } else if (e.message.includes('403')) {
                setError('API key is invalid or expired. Please contact support.');
            } else {
                setError('Failed to generate your plan. Please check your connection and try again.');
            }
        }
    };

    // Call Gemini API on mount
    useEffect(() => {
        loadPlan();
    }, []);

    // Navigate when BOTH the API call and animation are done
    useEffect(() => {
        if (apiDone && animDone && !error) {
            if (route.params?.fromDashboard) {
                navigation.reset({
                    index: 0,
                    routes: [{ name: 'Dashboard' }],
                });
            } else {
                navigation.replace('OnboardingPlanReady');
            }
        }
    }, [apiDone, animDone, error]);

    useEffect(() => {
        setTimeout(() => setMapReady(true), 100);

        // -- User Counter Animation --
        let startObj = { val: 0 };
        const countTarget = 94328;
        const countAnim = Animated.timing(new Animated.Value(0), {
            toValue: countTarget,
            duration: 2500,
            easing: Easing.out(Easing.exp),
            useNativeDriver: true, // We will manually update state inside a listener
        });
        
        // We can't interpolate integers directly internally into Text efficiently without Native animated text,
        // so we use a fast setInterval/requestAnimationFrame instead for pure state
        let currentCount = 0;
        const countInterval = setInterval(() => {
            currentCount += (countTarget - currentCount) * 0.1;
            if (countTarget - currentCount < 1) {
                currentCount = countTarget;
                clearInterval(countInterval);
            }
            setUserCount(Math.floor(currentCount));
        }, 30);


        // -- Entrance Animations --
        Animated.parallel([
            Animated.timing(headlineTranslateY, { toValue: 0, duration: 800, easing: Easing.out(Easing.exp), useNativeDriver: true }),
            Animated.timing(headlineOpacity, { toValue: 1, duration: 800, useNativeDriver: true }),
            Animated.timing(mapScale, { toValue: 1, duration: 1000, easing: Easing.out(Easing.back(1.5)), useNativeDriver: true }),
            Animated.timing(mapOpacity, { toValue: 1, duration: 800, useNativeDriver: true }),
        ]).start();

        // -- Breathing Map Animation --
        const mapLoop = Animated.loop(
            Animated.sequence([
                Animated.timing(mapFloat, { toValue: 1, duration: 3000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
                Animated.timing(mapFloat, { toValue: 0, duration: 3000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            ])
        );
        mapLoop.start();

        // -- Step progression --
        const interval = setInterval(() => {
            if (error) return; // Pause text progression on error

            setStepIdx((prev) => {
                if (prev >= STEPS.length - 1) {
                    clearInterval(interval);
                    if (!error) setTimeout(() => setAnimDone(true), 600);
                    return prev;
                }
                return prev + 1;
            });
        }, 1800);

        // Progress bar animation
        const progressAction = Animated.timing(progressAnim, {
            toValue: 100,
            duration: STEPS.length * 1800,
            easing: Easing.linear,
            useNativeDriver: false,
        });

        if (!error) progressAction.start();
        else progressAction.stop();

        // Pulse animations
        const pLoops = pulseAnims.map((anim, i) => {
            const l = Animated.loop(
                Animated.sequence([
                    Animated.delay(i * 250),
                    Animated.timing(anim, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
                    Animated.timing(anim, { toValue: 0.3, duration: 800, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
                ])
            );
            l.start();
            return l;
        });

        // Ring animations
        const rLoops = ringAnims.map((anim, i) => {
            const l = Animated.loop(
                Animated.sequence([
                    Animated.delay(i * 350),
                    Animated.timing(anim, { toValue: 1, duration: 1600, easing: Easing.out(Easing.ease), useNativeDriver: true }),
                    Animated.timing(anim, { toValue: 0, duration: 0, useNativeDriver: true }),
                ])
            );
            l.start();
            return l;
        });

        return () => {
            clearInterval(countInterval);
            clearInterval(interval);
            progressAction.stop();
            mapLoop.stop();
            pLoops.forEach(l => l.stop());
            rLoops.forEach(l => l.stop());
        };
    }, [error]);

    const step = STEPS[stepIdx];

    const mapWidth = SCREEN_W - 32;
    const dotSpacing = mapWidth / COLS;
    const dotRadius = (dotSpacing * 0.6) / 2;
    const mapHeight = dotSpacing * ROWS;

    return (
        <View style={[styles.container, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
            <StatusBar barStyle="light-content" backgroundColor={BG} />

            <Animated.View style={{ opacity: headlineOpacity, transform: [{ translateY: headlineTranslateY }] }}>
                <CustomText style={styles.headline}>
                    +{userCount.toLocaleString()} users{'\n'}worldwide{'\n'}chose <CustomText style={styles.greenText}>Mfit</CustomText>
                </CustomText>
            </Animated.View>

            <View style={styles.mapWrap}>
                {mapReady && (
                    <Animated.View style={{ 
                        width: mapWidth, height: mapHeight, position: 'relative',
                        opacity: mapOpacity,
                        transform: [
                            { scale: mapScale },
                            { translateY: mapFloat.interpolate({ inputRange: [0, 1], outputRange: [-5, 5] }) }
                        ]
                    }}>
                        <Svg width={mapWidth} height={mapHeight}>
                            {MAP_DOTS.map((dot, idx) => (
                                <Circle
                                    key={idx}
                                    cx={dot.c * dotSpacing + dotSpacing / 2}
                                    cy={dot.r * dotSpacing + dotSpacing / 2}
                                    r={dotRadius}
                                    fill="rgba(160, 190, 195, 0.25)"
                                />
                            ))}
                        </Svg>

                        {/* Animated overlay to simulate radar scan */}
                        <Animated.View style={[StyleSheet.absoluteFill, { zIndex: -1, opacity: 0.1 }]}>
                            <Animated.View style={{ width: '200%', height: '100%', position: 'absolute', backgroundColor: theme.primary, opacity: 0.15, transform: [{ rotate: '45deg' }, { translateX: mapFloat.interpolate({ inputRange: [0, 1], outputRange: [-100, 100] }) }] }} />
                        </Animated.View>

                        {PULSE_DOTS.map((dot, i) => {
                            const x = dot.col * dotSpacing + dotSpacing / 2;
                            const y = dot.row * dotSpacing + dotSpacing / 2;

                            const ringScale = ringAnims[i].interpolate({ inputRange: [0, 1], outputRange: [1, 3] });
                            const ringOpacity = ringAnims[i].interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.6, 0.2, 0] });

                            return (
                                <View key={i} style={{ position: 'absolute', left: x - 6, top: y - 6, width: 12, height: 12 }}>
                                    <Animated.View
                                        style={{
                                            position: 'absolute', width: 12, height: 12, borderRadius: 6,
                                            borderWidth: 1.5, borderColor: GREEN, opacity: ringOpacity, transform: [{ scale: ringScale }],
                                        }}
                                    />
                                    <Animated.View
                                        style={{
                                            width: 12, height: 12, borderRadius: 6, backgroundColor: GREEN, opacity: pulseAnims[i],
                                        }}
                                    />
                                </View>
                            );
                        })}
                    </Animated.View>
                )}
            </View>

            <View style={{ flex: 1 }} />

            <View style={styles.progressWrap}>
                <View style={styles.progressRow}>
                    <CustomText style={styles.pctText}>{error ? '!' : `${step.pct}%`}</CustomText>
                    <CustomText style={[styles.statusText, error && styles.errorText]}>
                        {error || step.text}
                    </CustomText>
                </View>

                {error ? (
                    <TouchableOpacity style={styles.retryBtn} onPress={loadPlan} activeOpacity={0.8}>
                        <Ionicons name="refresh" size={18} color={theme.onPrimary} />
                        <CustomText style={styles.retryText}>Retry Generation</CustomText>
                    </TouchableOpacity>
                ) : (
                    <View style={styles.progressBar}>
                        <Animated.View
                            style={[
                                styles.progressFill,
                                {
                                    width: progressAnim.interpolate({
                                        inputRange: [0, 100],
                                        outputRange: ['0%', '100%'],
                                    }),
                                },
                            ]}
                        />
                    </View>
                )}
            </View>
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
        fontSize: 28,
        fontWeight: '800',
        lineHeight: 38,
    },
    greenText: { color: GREEN },
    mapWrap: {
        flex: 2,
        justifyContent: 'center',
        alignItems: 'center',
    },
    progressWrap: { marginTop: 16 },
    progressRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    pctText: {
        color: theme.textPrimary,
        fontSize: 26,
        fontWeight: '800',
        marginRight: 12,
    },
    statusText: {
        color: theme.textSecondary,
        fontSize: 14,
        flex: 1,
    },
    progressBar: {
        height: 4,
        backgroundColor: theme.glassLight,
        borderRadius: 2,
        overflow: 'hidden',
    },
    progressFill: {
        height: 4,
        backgroundColor: GREEN,
        borderRadius: 2,
    },
    errorText: {
        color: '#FF4B4B',
        fontWeight: '600',
    },
    retryBtn: {
        backgroundColor: GREEN,
        borderRadius: 12,
        height: 50,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 8,
    },
    retryText: {
        color: theme.onPrimary,
        fontSize: 16,
        fontWeight: '700',
        marginLeft: 8,
    },
});
