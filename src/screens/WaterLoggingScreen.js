import {dayKey} from '../utils/training'
import React, { useState, useMemo, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Animated, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { useFoodLog } from '../context/FoodLogContext';
import { useOnboarding } from '../context/OnboardingContext';
import CustomText from '../components/CustomText';
import { CircularProgress } from '../components/Buttons';
import * as Haptics from 'expo-haptics';

const { width } = Dimensions.get('window');

// Premium Water Blue Theme
const WATER_COLORS = ['#29B6F6', '#0288D1'];
const WATER_TINT = 'rgba(41, 182, 246, 0.1)';

export default function WaterLoggingScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { prefs } = useOnboarding();
    const { getWaterForDate, logWater } = useFoodLog();
    
    const todayStr = dayKey(new Date());
    const consumedLiters = Number(getWaterForDate(todayStr)) || 0;
    
    // Water target from plan or default 2.5L
    const targetLiters = Number(prefs.generatedPlan?.dailyTargets?.waterLiters) || 3.0; // 3L logic default for premium
    const progress = Math.min(consumedLiters / targetLiters, 1);
    const leftToDrink = Math.max(targetLiters - consumedLiters, 0);
    const isGoalMet = consumedLiters >= targetLiters;

    const [animScale] = useState(new Animated.Value(1));
    const [waveAnim] = useState(new Animated.Value(0));

    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(waveAnim, { toValue: 1, duration: 3000, useNativeDriver: true }),
                Animated.timing(waveAnim, { toValue: 0, duration: 3000, useNativeDriver: true })
            ])
        ).start();
    }, []);

    const handleAddWater = (amountLiters) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        
        Animated.sequence([
            Animated.timing(animScale, { toValue: 1.05, duration: 100, useNativeDriver: true }),
            Animated.timing(animScale, { toValue: 1, duration: 150, useNativeDriver: true })
        ]).start();

        logWater(amountLiters, todayStr);
    };

    const handleUndo = () => {
        if (consumedLiters > 0) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            const amountToRemove = Math.min(0.25, consumedLiters);
            logWater(-amountToRemove, todayStr);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="chevron-back" size={24} color={theme.textPrimary} />
                </TouchableOpacity>
                <CustomText style={styles.headerTitle}>Hydration Tracking</CustomText>
                <TouchableOpacity onPress={handleUndo} style={styles.undoBtn}>
                    <Ionicons name="arrow-undo-outline" size={20} color={WATER_COLORS[0]} />
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                
                {/* Hero Top Section with Water Stats */}
                <View style={styles.topStatsRow}>
                    <View style={styles.statBox}>
                        <CustomText style={styles.statLabel}>Target</CustomText>
                        <CustomText style={styles.statValue}>{targetLiters.toFixed(1)} <CustomText style={styles.statUnit}>L</CustomText></CustomText>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statBox}>
                        <CustomText style={styles.statLabel}>Remaining</CustomText>
                        <CustomText style={[styles.statValue, { color: isGoalMet ? theme.primary : theme.textPrimary }]}>
                            {leftToDrink > 0 ? leftToDrink.toFixed(1) : '0'} <CustomText style={styles.statUnit}>L</CustomText>
                        </CustomText>
                    </View>
                </View>

                {/* Massive Animated Ring */}
                <Animated.View style={[styles.heroSection, { transform: [{ scale: animScale }] }]}>
                    <View style={styles.ringGlow}>
                        <CircularProgress
                            size={width * 0.75}
                            strokeWidth={24}
                            progress={progress}
                            color={isGoalMet ? theme.primary : WATER_COLORS[0]}
                            trackColor={theme.cardBg}
                        >
                            <Animated.View style={[styles.innerRingContent, {
                                transform: [
                                    { translateY: waveAnim.interpolate({ inputRange: [0, 1], outputRange: [-5, 5] }) }
                                ]
                            }]}>
                                {isGoalMet ? (
                                    <Ionicons name="checkmark-circle" size={48} color={theme.primary} style={{ marginBottom: 12 }} />
                                ) : (
                                    <Ionicons name="water" size={48} color={WATER_COLORS[0]} style={{ marginBottom: 12 }} />
                                )}
                                <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                                    <CustomText style={styles.consumedText}>{consumedLiters.toFixed(2)}</CustomText>
                                    <CustomText style={styles.unitText}>L</CustomText>
                                </View>
                                <CustomText style={styles.targetSubText}>
                                    {(progress * 100).toFixed(0)}% reached
                                </CustomText>
                            </Animated.View>
                        </CircularProgress>
                    </View>
                </Animated.View>

                {/* Quick Logging Action Panel */}
                <View style={styles.quickAddHeader}>
                    <CustomText style={styles.sectionTitle}>Add Water</CustomText>
                </View>
                
                <View style={styles.quickAddGrid}>
                    <TouchableOpacity style={styles.quickAddCard} onPress={() => handleAddWater(0.25)} activeOpacity={0.85}>
                        <LinearGradient colors={[WATER_TINT, 'transparent']} style={styles.quickAddGradient}>
                            <View style={styles.iconCircle}>
                                <Ionicons name="water-outline" size={24} color={WATER_COLORS[0]} />
                            </View>
                            <CustomText style={styles.quickAddValue}>250 ml</CustomText>
                            <CustomText style={styles.quickAddLabel}>Glass</CustomText>
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity style={[styles.quickAddCard, styles.cardFeatured]} onPress={() => handleAddWater(0.50)} activeOpacity={0.85}>
                        <LinearGradient colors={WATER_COLORS} style={styles.quickAddGradientFeatured}>
                            <View style={[styles.iconCircle, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                                <Ionicons name="pint" size={28} color="#FFF" />
                            </View>
                            <CustomText style={[styles.quickAddValue, { color: '#FFF' }]}>500 ml</CustomText>
                            <CustomText style={[styles.quickAddLabel, { color: 'rgba(255,255,255,0.8)' }]}>Bottle</CustomText>
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.quickAddCard} onPress={() => handleAddWater(1.0)} activeOpacity={0.85}>
                        <LinearGradient colors={[WATER_TINT, 'transparent']} style={styles.quickAddGradient}>
                            <View style={styles.iconCircle}>
                                <Ionicons name="flask" size={24} color={WATER_COLORS[0]} />
                            </View>
                            <CustomText style={styles.quickAddValue}>1.0 L</CustomText>
                            <CustomText style={styles.quickAddLabel}>Jug</CustomText>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>

                {/* Sleek Tip Display */}
                <View style={styles.factCard}>
                    <View style={styles.factIconWrap}>
                        <Ionicons name="sparkles" size={20} color={WATER_COLORS[0]} />
                    </View>
                    <View style={{ flex: 1, marginLeft: 16 }}>
                        <CustomText style={styles.factTitle}>Hydration Benefit</CustomText>
                        <CustomText style={styles.factText}>
                            Drinking water consistently boosts metabolism and enhances muscular recovery post-workout!
                        </CustomText>
                    </View>
                </View>

                <View style={{ height: 60 }} />
            </ScrollView>
        </SafeAreaView>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 15,
        paddingTop: 10,
    },
    backBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: theme.cardBg,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: theme.border,
    },
    undoBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: WATER_TINT,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: 'rgba(41, 182, 246, 0.2)',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: theme.textPrimary,
        fontFamily: 'Manrope_700Bold',
        letterSpacing: 0.5,
    },
    content: {
        paddingTop: 10,
    },
    topStatsRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginHorizontal: 24,
        paddingVertical: 20,
        backgroundColor: theme.cardBg,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: theme.border,
        marginBottom: 35,
    },
    statBox: {
        flex: 1,
        alignItems: 'center',
    },
    statDivider: {
        width: 1,
        height: 30,
        backgroundColor: theme.border,
    },
    statLabel: {
        fontSize: 13,
        color: theme.textSecondary,
        fontWeight: '600',
        marginBottom: 4,
        letterSpacing: 0.5,
    },
    statValue: {
        fontSize: 22,
        fontWeight: '800',
        color: theme.textPrimary,
    },
    statUnit: {
        fontSize: 14,
        color: theme.textTertiary,
    },
    heroSection: {
        alignItems: 'center',
        marginBottom: 45,
    },
    ringGlow: {borderRadius:200,
        shadowColor: WATER_COLORS[0],
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.15,
        shadowRadius: 30,
    },
    innerRingContent: {
        alignItems: 'center',
        justifyContent: 'center',
    },
    consumedText: {
        fontSize: 64,
        fontWeight: '900',
        color: theme.textPrimary,
        letterSpacing: -2,
        fontFamily: 'Manrope_800ExtraBold',
    },
    unitText: {
        fontSize: 28,
        color: theme.textSecondary,
        fontWeight: '700',
        marginLeft: 4,
    },
    targetSubText: {
        fontSize: 15,
        color: theme.textTertiary,
        fontWeight: '600',
        marginTop: 6,
        letterSpacing: 0.5,
    },
    quickAddHeader: {
        paddingHorizontal: 24,
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: theme.textPrimary,
        letterSpacing: 0.5,
    },
    quickAddGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        marginBottom: 35,
    },
    quickAddCard: {
        width: '31%',
        aspectRatio: 0.85,
        borderRadius: 24,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: theme.border,
        backgroundColor: theme.cardBg,
    },
    cardFeatured: {
        borderWidth: 0,
        shadowColor: WATER_COLORS[0],
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 15,
        elevation: 8,
    },
    quickAddGradient: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 10,
    },
    quickAddGradientFeatured: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 10,
    },
    iconCircle: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: WATER_TINT,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    quickAddValue: {
        fontSize: 18,
        fontWeight: '800',
        color: theme.textPrimary,
        marginBottom: 2,
    },
    quickAddLabel: {
        fontSize: 12,
        color: theme.textSecondary,
        fontWeight: '600',
        textAlign: 'center',
    },
    factCard: {
        flexDirection: 'row',
        backgroundColor: theme.cardBg,
        borderRadius: 20,
        padding: 20,
        marginHorizontal: 24,
        borderWidth: 1,
        borderColor: theme.border,
        alignItems: 'flex-start',
    },
    factIconWrap: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: WATER_TINT,
        alignItems: 'center',
        justifyContent: 'center',
    },
    factTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: theme.textPrimary,
        marginBottom: 6,
    },
    factText: {
        fontSize: 13,
        color: theme.textSecondary,
        lineHeight: 20,
        fontWeight: '500',
    }
});
