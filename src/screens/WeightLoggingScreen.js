import {dayKey} from '../utils/training'
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, TextInput, KeyboardAvoidingView, Platform, Keyboard, TouchableWithoutFeedback, Animated, Dimensions, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { useFoodLog } from '../context/FoodLogContext';
import { useOnboarding } from '../context/OnboardingContext';
import CustomText from '../components/CustomText';
import { PrimaryButton } from '../components/Buttons';
import * as Haptics from 'expo-haptics';

const { width: SCREEN_W } = Dimensions.get('window');
const SCALE_ITEM_WIDTH = 12;
const CENTER_OFFSET = SCREEN_W / 2;

// Professional Weight Theme
const WEIGHT_COLORS = ['#AB47BC', '#8E24AA']; // Purple theme for weight
const WEIGHT_TINT = 'rgba(171, 71, 188, 0.1)';

export default function WeightLoggingScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { prefs } = useOnboarding();
    const { getWeightForDate, logWeight, getWeightHistory } = useFoodLog();
    
    const todayStr = dayKey(new Date());
    const loggedToday = getWeightForDate(todayStr);
    
    const history = getWeightHistory();
    const startWeight = Number(prefs.weight) || 70;
    const goalWeight = Number(prefs.goalWeight) || 65;
                                const lastWeight = history.length > 0 ? history[history.length - 1].kg : startWeight;
    
    // Initial display value
    const initialWeight = loggedToday || lastWeight;
    const [weight, setWeight] = useState(initialWeight);

    // FlatList Ruler Setup
    // Range from 20 to 250kg
    const minWeight = 20;
    const maxWeight = 250;
    const steps = (maxWeight - minWeight) * 10; // 0.1kg steps
    const scaleData = useMemo(() => Array.from({ length: steps + 1 }, (_, i) => minWeight + i * 0.1), [steps]);
    
    const flatListRef = useRef(null);
    const scrollX = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Scroll to initial weight after mount
        const index = Math.round((initialWeight - minWeight) * 10);
        setTimeout(() => {
            flatListRef.current?.scrollToOffset({
                offset: index * SCALE_ITEM_WIDTH,
                animated: false
            });
        }, 100);
    }, []);

    const onScroll = Animated.event(
        [{ nativeEvent: { contentOffset: { x: scrollX } } }],
        { useNativeDriver: false, listener: (event) => {
            const offset = event.nativeEvent.contentOffset.x;
            const index = Math.round(offset / SCALE_ITEM_WIDTH);
            if (index >= 0 && index < scaleData.length) {
                const newWeight = parseFloat(scaleData[index].toFixed(1));
                if (newWeight !== weight) {
                    setWeight(newWeight);
                    Haptics.selectionAsync();
                }
            }
        }}
    );

    const handleSave = () => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        logWeight(weight, todayStr);
        navigation.goBack();
    };

    const diffToGoal = Math.abs(weight - goalWeight);
    const progressToGoal = Math.min(Math.abs(startWeight - weight) / Math.abs(startWeight - goalWeight), 1) || 0;

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="chevron-back" size={24} color={theme.textPrimary} />
                </TouchableOpacity>
                <CustomText style={styles.headerTitle}>Body Weight</CustomText>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                
                {/* Main Weight Display Card */}
                <View style={styles.inputCard}>
                    <CustomText style={styles.inputLabel}>CURRENT WEIGHT</CustomText>
                    
                    <View style={styles.weightDisplay}>
                        <CustomText style={styles.weightValue}>{weight.toFixed(1)}</CustomText>
                        <CustomText style={styles.weightUnit}>kg</CustomText>
                    </View>

                    {/* Horizontal Scale Ruler */}
                    <View style={styles.scaleContainer}>
                        <View style={styles.pointerContainer}>
                            <View style={styles.pointer} />
                        </View>
                        <Animated.FlatList
                            ref={flatListRef}
                            data={scaleData}
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            snapToInterval={SCALE_ITEM_WIDTH}
                            decelerationRate="fast"
                            onScroll={onScroll}
                            scrollEventThrottle={16}
                            initialNumToRender={40}
                            maxToRenderPerBatch={20}
                            windowSize={5}
                            removeClippedSubviews={true}
                            getItemLayout={(data, index) => ({
                                length: SCALE_ITEM_WIDTH,
                                offset: SCALE_ITEM_WIDTH * index,
                                index,
                            })}
                            contentContainerStyle={{
                                paddingHorizontal: CENTER_OFFSET - SCALE_ITEM_WIDTH / 2,
                                alignItems: 'flex-end',
                                paddingBottom: 25,
                            }}
                            keyExtractor={(item) => item.toString()}
                            renderItem={({ item, index }) => {
                                const isMajor = index % 10 === 0;
                                const isHalf = index % 5 === 0;
                                
                                return (
                                    <View style={[styles.scaleItem, { width: SCALE_ITEM_WIDTH }]}>
                                        <View style={[
                                            styles.scaleBar, 
                                            isMajor ? styles.majorBar : isHalf ? styles.halfBar : styles.minorBar,
                                            { backgroundColor: isMajor ? theme.primary : theme.textTertiary }
                                        ]} />
                                        {isMajor && (
                                            <CustomText style={styles.scaleText} numberOfLines={1}>
                                                {Math.round(item)}
                                            </CustomText>
                                        )}
                                    </View>
                                );
                            }}
                        />
                    </View>

                    {/* Goal Progress Visual */}
                    <View style={styles.goalSection}>
                        <View style={styles.goalHeader}>
                            <CustomText style={styles.goalLabel}>Goal: {goalWeight} kg</CustomText>
                            <CustomText style={styles.goalRemaining}>{diffToGoal.toFixed(1)} kg left</CustomText>
                        </View>
                        <View style={styles.progressTrack}>
                            <LinearGradient
                                colors={WEIGHT_COLORS}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={[styles.progressBar, { width: `${progressToGoal * 100}%` }]}
                            />
                        </View>
                    </View>
                </View>

                {/* History Section */}
                <View style={styles.historySection}>
                    <CustomText style={styles.sectionTitle}>Progress History</CustomText>
                    
                    {history.length === 0 ? (
                        <View style={styles.emptyHistory}>
                            <Ionicons name="stats-chart" size={40} color={theme.textTertiary} />
                            <CustomText style={styles.emptyText}>Start your journey by logging today's weight</CustomText>
                        </View>
                    ) : (
                        <View style={styles.historyList}>
                            {[...history].reverse().slice(0, 5).map((entry, idx) => {
                                const d = new Date(entry.date);
                                const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                                
                                // Calculate diff from previous entry if available
                                const prevEntry = history.find((h, i) => i === history.indexOf(entry) - 1);
                                const diff = prevEntry ? (entry.kg - prevEntry.kg).toFixed(1) : (entry.kg - startWeight).toFixed(1);
                                const diffNum = parseFloat(diff);
                                
                                return (
                                    <View key={idx} style={[styles.historyCard, idx === 4 && { marginBottom: 0 }]}>
                                        <View style={styles.historyInfo}>
                                            <CustomText style={styles.historyDate}>{dateStr}</CustomText>
                                            <View style={styles.historyWeightRow}>
                                                <CustomText style={styles.historyWeight}>{entry.kg}</CustomText>
                                                <CustomText style={styles.historyUnit}>kg</CustomText>
                                            </View>
                                        </View>
                                        <View style={[
                                            styles.trendPill, 
                                            { backgroundColor: diffNum === 0 ? theme.glass : (diffNum > 0 ? 'rgba(255, 82, 82, 0.1)' : 'rgba(76, 175, 80, 0.1)') }
                                        ]}>
                                            <Ionicons 
                                                name={diffNum === 0 ? 'remove' : (diffNum > 0 ? 'trending-up' : 'trending-down')} 
                                                size={14} 
                                                color={diffNum === 0 ? theme.textTertiary : (diffNum > 0 ? '#FF5252' : '#4CAF50')} 
                                            />
                                            <CustomText style={[
                                                styles.trendText,
                                                { color: diffNum === 0 ? theme.textTertiary : (diffNum > 0 ? '#FF5252' : '#4CAF50') }
                                            ]}>
                                                {diffNum === 0 ? 'No change' : `${diffNum > 0 ? '+' : ''}${diffNum} kg`}
                                            </CustomText>
                                        </View>
                                    </View>
                                );
                            })}
                        </View>
                    )}
                </View>

                <View style={{ height: 100 }} />
            </ScrollView>

            {/* Bottom Actions */}
            <View style={styles.bottomBar}>
                <PrimaryButton 
                    text="Update Weight" 
                    onPress={handleSave} 
                    gradient={WEIGHT_COLORS}
                    icon="checkmark-circle"
                />
            </View>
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
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: theme.textPrimary,
        fontFamily: 'Manrope_700Bold',
    },
    content: {
        paddingTop: 10,
    },
    inputCard: {
        backgroundColor: theme.cardBg,
        borderRadius: 32,
        marginHorizontal: 24,
        paddingTop: 32,
        paddingBottom: 24,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: theme.border,
        marginBottom: 35,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.05,
        shadowRadius: 20,
        elevation: 5,
    },
    inputLabel: {
        fontSize: 13,
        fontWeight: '800',
        color: theme.textTertiary,
        letterSpacing: 1.5,
        marginBottom: 10,
    },
    weightDisplay: {
        flexDirection: 'row',
        alignItems: 'baseline',
        marginBottom: 20,
    },
    weightValue: {
        fontSize: 80,
        fontWeight: '900',
        color: theme.textPrimary,
        fontFamily: 'Manrope_800ExtraBold',
        letterSpacing: -2,
    },
    weightUnit: {
        fontSize: 24,
        fontWeight: '700',
        color: theme.textSecondary,
        marginLeft: 8,
    },
    scaleContainer: {
        height: 120,
        width: '100%',
        marginBottom: 20,
    },
    pointerContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center',
        zIndex: 10,
        pointerEvents: 'none',
    },
    pointer: {
        width: 4,
        height: 50,
        backgroundColor: theme.primary,
        borderRadius: 2,
    },
    scaleItem: {
        alignItems: 'center',
        justifyContent: 'flex-end',
        position: 'relative',
    },
    scaleBar: {
        width: 2,
        borderRadius: 1,
        marginBottom: 8,
    },
    majorBar: {
        height: 40,
    },
    halfBar: {
        height: 28,
    },
    minorBar: {
        height: 16,
    },
    scaleText: {
        fontSize: 13,
        fontWeight: '700',
        color: theme.textSecondary,
        position: 'absolute',
        bottom: -22,
        width: 60,
        textAlign: 'center',
    },
    goalSection: {
        width: '100%',
        paddingHorizontal: 24,
        marginTop: 10,
    },
    goalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    goalLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: theme.textSecondary,
    },
    goalRemaining: {
        fontSize: 14,
        fontWeight: '700',
        color: theme.primary,
    },
    progressTrack: {
        height: 8,
        backgroundColor: theme.glass,
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressBar: {
        height: '100%',
    },
    historySection: {
        paddingHorizontal: 24,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: theme.textPrimary,
        marginBottom: 20,
        letterSpacing: 0.5,
    },
    historyList: {
        gap: 12,
    },
    historyCard: {
        backgroundColor: theme.cardBg,
        borderRadius: 20,
        padding: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: theme.border,
    },
    historyInfo: {
        flex: 1,
    },
    historyDate: {
        fontSize: 13,
        color: theme.textSecondary,
        fontWeight: '500',
        marginBottom: 4,
    },
    historyWeightRow: {
        flexDirection: 'row',
        alignItems: 'baseline',
    },
    historyWeight: {
        fontSize: 22,
        fontWeight: '800',
        color: theme.textPrimary,
    },
    historyUnit: {
        fontSize: 14,
        color: theme.textTertiary,
        marginLeft: 4,
    },
    trendPill: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        gap: 6,
    },
    trendText: {
        fontSize: 13,
        fontWeight: '700',
    },
    emptyHistory: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
        backgroundColor: theme.cardBg,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: theme.border,
        borderStyle: 'dashed',
    },
    emptyText: {
        fontSize: 15,
        color: theme.textTertiary,
        marginTop: 16,
        textAlign: 'center',
        paddingHorizontal: 40,
        lineHeight: 22,
    },
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingHorizontal: 24,
        paddingTop: 20,
        paddingBottom: Platform.OS === 'ios' ? 40 : 24,
        backgroundColor: theme.background,
        borderTopWidth: 1,
        borderColor: theme.border,
    }
});
