import { useTheme } from '../../context/ThemeContext';
import React, { useMemo } from 'react';
import CustomText from '../../components/CustomText';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Circle, Line, Defs, LinearGradient as SvgGradient, Stop, Rect as SvgRect } from 'react-native-svg';
import OnboardingLayout from '../../components/OnboardingLayout';
import GreenButton from '../../components/GreenButton';
import { useOnboarding } from '../../context/OnboardingContext';

const GREEN = '#7BFF00';
const BG = '#0B1517';
const { width: SCREEN_W } = Dimensions.get('window');
const CHART_W = SCREEN_W - 80;
const CHART_H = 200;
const CHART_PAD = 24;

export default function PredictionScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { prefs } = useOnboarding();
    const { weight: currentWeight, goalWeight, goal } = prefs;

    // Calculate realistic prediction
    const diff = goalWeight - currentWeight;
    const absDiff = Math.abs(diff);

    // Dynamic rate based on goal
    let rate = 0.5; // Default loss rate
    if (diff > 0) {
        // Gaining weight
        if (goal === 'bulk') rate = 0.4;
        else if (goal === 'stronger') rate = 0.3;
        else rate = 0.2;
    } else {
        // Losing weight
        if (goal === 'lean') rate = 0.7; // Slightly faster but safe
        else if (goal === 'fitness') rate = 0.5;
        else rate = 0.4;
    }

    const weeksNeeded = absDiff === 0
        ? 1
        : Math.max(1, Math.ceil(absDiff / rate));

    const daysNeeded = weeksNeeded * 7;
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + daysNeeded);

    const dateStr = targetDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const dateShort = targetDate.toLocaleDateString('en-US', { month: 'short' });

    // Chart data points (smooth curve from current to goal)
    const chartData = useMemo(() => {
        const points = 20;
        const data = [];
        for (let i = 0; i <= points; i++) {
            const t = i / points;
            // Ease-out curve for natural weight change
            const ease = 1 - Math.pow(1 - t, 2.5);
            const weight = currentWeight + (goalWeight - currentWeight) * ease;
            data.push(weight);
        }
        return data;
    }, [currentWeight, goalWeight]);

    // Calculate SVG path
    const svgPath = useMemo(() => {
        const minW = Math.min(currentWeight, goalWeight) - 2;
        const maxW = Math.max(currentWeight, goalWeight) + 2;
        const range = maxW - minW || 4; // avoid zero

        const points = chartData.map((w, i) => {
            const x = CHART_PAD + (i / (chartData.length - 1)) * (CHART_W - 2 * CHART_PAD);
            const y = CHART_H - CHART_PAD - ((w - minW) / range) * (CHART_H - 2 * CHART_PAD);
            return { x, y };
        });

        // Smooth bezier path
        let path = `M ${points[0].x} ${points[0].y}`;
        for (let i = 1; i < points.length; i++) {
            const prev = points[i - 1];
            const curr = points[i];
            const cpx = (prev.x + curr.x) / 2;
            path += ` C ${cpx} ${prev.y} ${cpx} ${curr.y} ${curr.x} ${curr.y}`;
        }

        // Area fill under the curve
        const lastX = points[points.length - 1].x;
        const lastY = points[points.length - 1].y;
        const firstX = points[0].x;
        const areaPath = path + ` L ${lastX} ${CHART_H - CHART_PAD} L ${firstX} ${CHART_H - CHART_PAD} Z`;

        return { linePath: path, areaPath, points, minW, maxW };
    }, [chartData]);

    // Dynamic motivational message
    let emoji = '🎯✨';
    let motivation = '';
    if (absDiff === 0) {
        motivation = "You're on track to maintain a strong and stable body. Let's refine performance and stay consistent!";
    } else if (diff < 0) {
        if (absDiff <= 3) {
            emoji = '💪🔥';
            motivation = `Losing ${absDiff}kg is very achievable! With consistent training and nutrition, you'll hit your target in about ${weeksNeeded} week${weeksNeeded > 1 ? 's' : ''}.`;
        } else if (absDiff <= 10) {
            emoji = '🎯💪';
            motivation = `A ${absDiff}kg cut is a great goal. At a safe rate of 0.5kg/week, you'll see real progress in ${weeksNeeded} weeks. Stay disciplined!`;
        } else {
            emoji = '🏋️‍♂️🔥';
            motivation = `Losing ${absDiff}kg is a serious commitment. We'll create a sustainable ${weeksNeeded}-week plan. Small wins lead to big changes!`;
        }
    } else {
        if (absDiff <= 3) {
            emoji = '💪✨';
            motivation = `Gaining ${absDiff}kg of lean mass is realistic in about ${weeksNeeded} weeks. Focus on progressive overload and nutrition!`;
        } else if (absDiff <= 8) {
            emoji = '🎯💪';
            motivation = `A ${absDiff}kg bulk takes dedication. At a clean +0.3kg/week, you'll reach your goal in ${weeksNeeded} weeks with proper training.`;
        } else {
            emoji = '🏋️‍♂️🔥';
            motivation = `Building ${absDiff}kg is a long-term project of ${weeksNeeded} weeks. But every session counts — let's start strong!`;
        }
    }

    const endDot = svgPath.points[svgPath.points.length - 1];
    const startDot = svgPath.points[0];

    return (
        <OnboardingLayout
            navigation={navigation}
            step={13}
            showBack={true}
            bottomContent={
                <GreenButton label="NEXT" onPress={() => navigation.navigate('OnboardingWorkoutDays')} />
            }
        >

            <View style={styles.center}>
                {/* Headline */}
                <CustomText style={styles.headline}>
                    We predict you will weigh{'\n'}
                    <CustomText style={styles.greenText}>{Number(goalWeight).toFixed(1)}kg</CustomText> by{' '}
                    <CustomText style={styles.greenText}>{dateStr}</CustomText>
                </CustomText>

                {/* Tooltip */}
                <View style={styles.tooltipWrap}>
                    <View style={styles.tooltip}>
                        <CustomText style={styles.tooltipText}>{Number(goalWeight).toFixed(1)} KG</CustomText>
                    </View>
                    <View style={styles.tooltipArrow} />
                </View>

                {/* SVG Chart */}
                <View style={styles.chartWrap}>
                    <Svg width={CHART_W} height={CHART_H}>
                        <Defs>
                            <SvgGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
                                <Stop offset="0" stopColor={GREEN} stopOpacity="0.35" />
                                <Stop offset="1" stopColor={GREEN} stopOpacity="0.02" />
                            </SvgGradient>
                        </Defs>

                        {/* Area fill */}
                        <Path d={svgPath.areaPath} fill="url(#areaFill)" />

                        {/* Line */}
                        <Path
                            d={svgPath.linePath}
                            stroke={GREEN}
                            strokeWidth={2.5}
                            fill="none"
                            strokeLinecap="round"
                        />

                        {/* Start dot */}
                        <Circle
                            cx={startDot.x}
                            cy={startDot.y}
                            r={5}
                            fill={theme.textTertiary}
                            stroke={theme.onPrimary}
                            strokeWidth={1.5}
                        />

                        {/* End dot */}
                        <Circle
                            cx={endDot.x}
                            cy={endDot.y}
                            r={5}
                            fill={theme.textTertiary}
                            stroke={theme.onPrimary}
                            strokeWidth={1.5}
                        />

                        {/* Vertical grid lines */}
                        <Line x1={CHART_PAD} y1={CHART_PAD} x2={CHART_PAD} y2={CHART_H - CHART_PAD} stroke={theme.borderLight} strokeWidth={1} />
                        <Line x1={CHART_W - CHART_PAD} y1={CHART_PAD} x2={CHART_W - CHART_PAD} y2={CHART_H - CHART_PAD} stroke={theme.borderLight} strokeWidth={1} />
                    </Svg>
                </View>

                {/* Date labels */}
                <View style={styles.dateRow}>
                    <CustomText style={styles.dateLabel}>Today</CustomText>
                    <CustomText style={styles.dateLabel}>{dateShort}</CustomText>
                </View>

                {/* Weight labels */}
                {absDiff > 0 && (
                    <View style={styles.weightInfoRow}>
                        <View style={styles.weightBadge}>
                            <View style={[styles.weightDot, { backgroundColor: theme.glassLight }]} />
                            <CustomText style={styles.weightBadgeText}>{Number(currentWeight).toFixed(1)} kg (now)</CustomText>
                        </View>
                        <View style={styles.weightBadge}>
                            <View style={[styles.weightDot, { backgroundColor: GREEN }]} />
                            <CustomText style={styles.weightBadgeText}>{Number(goalWeight).toFixed(1)} kg (goal)</CustomText>
                        </View>
                    </View>
                )}

                {/* Motivational card */}
                <View style={styles.card}>
                    <CustomText style={styles.emoji}>{emoji}</CustomText>
                    <CustomText style={styles.cardText}>{motivation}</CustomText>
                </View>
            </View>
        </OnboardingLayout>
    );
}

const getStyles = (theme) => StyleSheet.create({
    progressRow: {
        flexDirection: 'row',
        height: 3,
        marginBottom: 20,
    },
    seg: { flex: 1, borderRadius: 2 },
    center: {
        flex: 1,
    },
    headline: {
        color: theme.textPrimary,
        fontSize: 24,
        fontWeight: '600',
        textAlign: 'center',
        lineHeight: 34,
        marginTop: 4,
    },
    greenText: {
        color: GREEN,
        fontWeight: '800',
    },
    tooltipWrap: {
        alignSelf: 'flex-end',
        alignItems: 'center',
        marginRight: 32,
        marginTop: 16,
    },
    tooltip: {
        backgroundColor: theme.textPrimary,
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    tooltipText: {
        color: theme.onPrimary,
        fontSize: 14,
        fontWeight: '800',
        letterSpacing: 0.5,
    },
    tooltipArrow: {
        width: 10,
        height: 10,
        backgroundColor: theme.textPrimary,
        transform: [{ rotate: '45deg' }],
        marginTop: -5,
    },
    chartWrap: {
        alignItems: 'center',
        marginTop: -2,
    },
    dateRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        marginTop: 4,
    },
    dateLabel: {
        color: theme.textSecondary,
        fontSize: 14,
        fontWeight: '500',
    },
    weightInfoRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 20,
        marginTop: 12,
    },
    weightBadge: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    weightDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 6,
    },
    weightBadgeText: {
        color: theme.textSecondary,
        fontSize: 12,
    },
    card: {
        flexDirection: 'row',
        backgroundColor: theme.cardBg,
        borderRadius: 16,
        padding: 20,
        marginTop: 16,
        alignItems: 'flex-start',
    },
    emoji: {
        fontSize: 24,
        marginRight: 14,
    },
    cardText: {
        color: theme.textPrimary,
        fontSize: 14,
        lineHeight: 22,
        flex: 1,
    },
});
