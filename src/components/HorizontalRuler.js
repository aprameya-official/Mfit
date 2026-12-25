import { useTheme } from '../context/ThemeContext';
import React, { useRef, useState, useCallback , useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, ScrollView, StyleSheet, Dimensions } from 'react-native';

const { width: SCREEN_W } = Dimensions.get('window');
const TICK_SPACING = 8;
const MAJOR_EVERY = 5;

export default function HorizontalRuler({
    min = 30,
    max = 200,
    initial = 70,
    unit = 'kg',
    onValueChange,
}) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [selected, setSelected] = useState(initial);
    const scrollRef = useRef(null);
    const range = max - min;
    const totalTicks = range * 10; // 0.1 increments
    const centerOffset = SCREEN_W / 2;

    const onScroll = useCallback((e) => {
        const x = e.nativeEvent.contentOffset.x;
        // 1 tick = 0.1 unit. So 10 ticks = 1 unit.
        // val = (x / (spacing * 10)) + min
        const val = (x / (TICK_SPACING * 10)) + min;
        const clamped = Math.min(Math.max(val, min), max);
        const rounded = Number(clamped.toFixed(1));

        if (rounded !== selected) {
            setSelected(rounded);
            onValueChange?.(rounded);
        }
    }, [min, max, selected, onValueChange]);

    const initialOffset = (initial - min) * TICK_SPACING * 10;

    const ticks = [];
    for (let i = 0; i <= totalTicks; i++) {
        const val = min + i * 0.1;
        const isMajor = (i % 10 === 0) && (val % MAJOR_EVERY === 0);
        const isWhole = (i % 10 === 0);
        const isHalf = (i % 5 === 0);

        ticks.push(
            <View key={i} style={styles.tickCol}>
                <View
                    style={[
                        styles.tick,
                        isMajor ? styles.majorTick : isWhole ? styles.wholeTick : isHalf ? styles.halfTick : styles.minorTick,
                    ]}
                />
                {isMajor && <CustomText style={styles.tickLabel}>{val}</CustomText>}
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Big value display */}
            <View style={styles.displayRow}>
                <CustomText style={styles.bigValue}>{selected.toFixed(1)}</CustomText>
                <CustomText style={styles.unit}>{unit}</CustomText>
            </View>

            {/* Ruler */}
            <View style={styles.rulerWrap}>
                {/* Center green indicator */}
                <View style={styles.indicator} />
                <View style={styles.indicatorDot} />

                <ScrollView
                    ref={scrollRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    snapToInterval={TICK_SPACING}
                    decelerationRate="fast"
                    contentOffset={{ x: initialOffset, y: 0 }}
                    onScroll={onScroll}
                    scrollEventThrottle={16}
                    contentContainerStyle={{ paddingHorizontal: centerOffset }}
                >
                    <View style={styles.tickRow}>{ticks}</View>
                </ScrollView>
            </View>
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: {
        alignItems: 'center',
    },
    displayRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'center',
        marginBottom: 32,
        marginTop: 16,
    },
    bigValue: {
        color: theme.textPrimary,
        fontSize: 64,
        fontWeight: '800',
    },
    unit: {
        color: theme.textSecondary,
        fontSize: 22,
        fontWeight: '600',
        marginLeft: 8,
        marginBottom: 10,
    },
    rulerWrap: {
        height: 100,
        width: '100%',
        justifyContent: 'center',
    },
    indicator: {
        position: 'absolute',
        left: '50%',
        marginLeft: -1,
        width: 2,
        height: 50,
        backgroundColor: theme.primary,
        zIndex: 10,
        alignSelf: 'center',
    },
    indicatorDot: {
        position: 'absolute',
        left: '50%',
        marginLeft: -4,
        top: 15,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: theme.primary,
        zIndex: 11,
        shadowColor: theme.primary,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 10,
    },
    tickRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        height: 80,
    },
    tickCol: {
        width: TICK_SPACING,
        alignItems: 'center',
    },
    tick: {
        width: 1.5,
        borderRadius: 1,
    },
    majorTick: {
        height: 40,
        backgroundColor: theme.glassLight,
    },
    wholeTick: {
        height: 24,
        backgroundColor: theme.glassLight,
    },
    halfTick: {
        height: 16,
        backgroundColor: theme.glassLight,
    },
    minorTick: {
        height: 8,
        backgroundColor: theme.glassLight,
    },
    tickLabel: {
        color: theme.textSecondary,
        fontSize: 12,
        fontWeight: '600',
        marginTop: 6,
    },
});
