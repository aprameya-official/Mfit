import React, { useState, useEffect, useMemo, useRef } from 'react';
import CustomText from '../components/CustomText';
import { View, StyleSheet, TouchableOpacity, Dimensions, Image, ScrollView, ActivityIndicator, Alert, Animated, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { analyzePhysiqueImage } from '../services/geminiService';
import { useAuth } from '../context/AuthContext';
import { useOnboarding } from '../context/OnboardingContext';
import { usePhysiqueLog } from '../context/PhysiqueContext';
import * as Haptics from 'expo-haptics';

const { width, height } = Dimensions.get('window');

export default function PhysiqueAnalysisScreen({ route, navigation }) {
    const { base64Image, uri } = route.params;
    const { theme, isDarkMode } = useTheme();
    const isDark = isDarkMode;
    const styles = useMemo(() => getStyles(theme, isDark), [theme, isDark]);
    const { prefs } = useOnboarding();
    const { logPhysiqueScan } = usePhysiqueLog();

    const [isAnalyzing, setIsAnalyzing] = useState(true);
    const [analysisResult, setAnalysisResult] = useState(null);
    const [errorMsg, setErrorMsg] = useState(null);

    const scanAnim = useRef(new Animated.Value(0)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(40)).current;

    useEffect(() => {
        analyzeImage();
    }, []);

    useEffect(() => {
        if (isAnalyzing) {
            Animated.loop(
                Animated.sequence([
                    Animated.timing(scanAnim, { toValue: height, duration: 2500, useNativeDriver: true }),
                    Animated.timing(scanAnim, { toValue: 0, duration: 2500, useNativeDriver: true })
                ])
            ).start();
        } else if (analysisResult) {
            Animated.parallel([
                Animated.timing(fadeAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
                Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true })
            ]).start();
        }
    }, [isAnalyzing, analysisResult]);

    const analyzeImage = async () => {
        setIsAnalyzing(true);
        setErrorMsg(null);
        try {
            const userStats = {
                weight: prefs?.weight,
                gender: prefs?.gender?.toLowerCase(),
                age: prefs?.age
            };
            const result = await analyzePhysiqueImage(base64Image, userStats);
            setAnalysisResult(result);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } catch (error) {
            console.error('Analysis failed:', error);
            setErrorMsg('Failed to analyze the image. Please try again with clear lighting.');
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleSave = async () => {
        if (!analysisResult) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        
        await logPhysiqueScan({
            uri,
            ...analysisResult
        });

        Alert.alert('Success', 'Physique scan saved to your history.', [
            { text: 'View Progress', onPress: () => navigation.navigate('Dashboard', { screen: 'Progress' }) },
            { text: 'Done', style: 'cancel', onPress: () => navigation.navigate('Dashboard') }
        ]);
    };

    const handleRetake = () => {
        navigation.replace('PhysiqueScanner');
    };

    if (isAnalyzing) {
        return (
            <View style={styles.loadingContainer}>
                <Image source={{ uri }} style={styles.backgroundBlur} blurRadius={10} />
                <View style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? 'rgba(5,19,23,0.8)' : 'rgba(255,255,255,0.6)' }]} />
                
                <Animated.View style={[styles.laserLine, { transform: [{ translateY: scanAnim }] }]} />

                <BlurView 
                    tint={isDark ? "dark" : "light"}
                    intensity={Platform.OS === 'ios' ? 80 : 100}
                    style={styles.loadingBox}
                >
                    <ActivityIndicator size="large" color={theme.primary} style={{ marginBottom: 24 }} />
                    <CustomText style={styles.loadingTitle}>Analyzing Physique</CustomText>
                    <CustomText style={styles.loadingSub}>Gemini AI is processing your scan for body measurements...</CustomText>
                </BlurView>
            </View>
        );
    }

    if (errorMsg) {
        return (
            <View style={styles.loadingContainer}>
                <Image source={{ uri }} style={styles.backgroundBlur} blurRadius={15} />
                <View style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? 'rgba(5,19,23,0.9)' : 'rgba(0,0,0,0.6)' }]} />
                
                <View style={styles.errorBox}>
                    <Ionicons name="warning" size={48} color={theme.error} style={{ marginBottom: 16 }} />
                    <CustomText style={styles.errorTitle}>Analysis Failed</CustomText>
                    <CustomText style={styles.errorMsg}>{errorMsg}</CustomText>
                    <TouchableOpacity style={[styles.btn, { backgroundColor: theme.primary, marginTop: 24 }]} onPress={handleRetake}>
                        <CustomText style={[styles.btnText, { color: theme.onPrimary }]}>Retake Photo</CustomText>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.btn, styles.outlineBtn, { marginTop: 12, borderColor: theme.border }]} onPress={() => navigation.navigate('Dashboard')}>
                        <CustomText style={[styles.btnText, { color: theme.textPrimary }]}>Cancel</CustomText>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.navigate('Dashboard')} style={styles.backBtn}>
                    <Ionicons name="close" size={24} color={theme.textPrimary} />
                </TouchableOpacity>
                <CustomText style={styles.headerTitle}>Scan Results</CustomText>
                <View style={{ width: 44 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <View style={styles.heroSection}>
                    <Image source={{ uri }} style={styles.heroImage} />
                    <LinearGradient
                        colors={['transparent', theme.background]}
                        style={styles.heroGradient}
                    />
                    <Animated.View style={[styles.mainMetrics, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
                        <BlurView 
                            tint={isDark ? "dark" : "light"}
                            intensity={40}
                            style={[styles.metricBubble, { borderColor: isDark ? 'rgba(57,255,20,0.3)' : 'rgba(0,0,0,0.08)' }]}
                        >
                            <View style={styles.metricHeader}>
                                <Ionicons name="water-outline" size={16} color={theme.primary} />
                                <CustomText style={styles.metricLabel}>Body Fat</CustomText>
                            </View>
                            <CustomText style={[styles.metricVal, { color: theme.textPrimary }]}>{analysisResult.estimatedBodyFatPct}%</CustomText>
                        </BlurView>
                        
                        <BlurView 
                            tint={isDark ? "dark" : "light"}
                            intensity={40}
                            style={[styles.metricBubble, { borderColor: isDark ? 'rgba(57,255,20,0.3)' : 'rgba(0,0,0,0.08)' }]}
                        >
                            <View style={styles.metricHeader}>
                                <Ionicons name="barbell-outline" size={16} color={theme.primary} />
                                <CustomText style={styles.metricLabel}>Muscle Score</CustomText>
                            </View>
                            <CustomText style={[styles.metricVal, { color: theme.textPrimary }]}>{analysisResult.muscleDefinitionScore}<CustomText style={{fontSize: 14, color: theme.textSecondary}}>/10</CustomText></CustomText>
                        </BlurView>
                    </Animated.View>
                </View>

                <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
                    <View style={[styles.disclaimerBox, { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)' }]}>
                        <Ionicons name="information-circle-outline" size={18} color={theme.textSecondary} />
                        <CustomText style={styles.disclaimerText}>
                            AI estimates operate on visual markers and are not medical-grade data. Follow trends over time.
                        </CustomText>
                    </View>

                    <View style={styles.section}>
                        <CustomText style={styles.sectionTitle}>Visual Insights</CustomText>
                        <View style={[styles.insightsCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                            {analysisResult.visualInsights.map((insight, idx) => (
                                <View key={idx} style={[styles.insightRow, idx === analysisResult.visualInsights.length - 1 && { borderBottomWidth: 0 }]}>
                                    <View style={[styles.insightDotWrap, { backgroundColor: theme.primary + '15' }]}>
                                        <View style={[styles.insightDot, { backgroundColor: theme.primary }]} />
                                    </View>
                                    <CustomText style={styles.insightText}>{insight}</CustomText>
                                </View>
                            ))}
                        </View>
                    </View>

                    <View style={styles.section}>
                        <LinearGradient
                            colors={isDark ? ['rgba(57,255,20,0.12)', 'transparent'] : ['rgba(45,184,10,0.08)', 'transparent']}
                            style={[styles.focusBox, { borderColor: isDark ? 'rgba(57,255,20,0.25)' : 'rgba(0,0,0,0.08)' }]}
                        >
                            <View style={[styles.focusIconWrap, { backgroundColor: theme.primary }]}>
                                <Ionicons name="flash" size={18} color={isDark ? '#000' : '#FFF'} />
                            </View>
                            <View style={{ flex: 1 }}>
                                <CustomText style={styles.focusTitle}>Focus Area</CustomText>
                                <CustomText style={styles.focusText}>{analysisResult.focusRecommendation}</CustomText>
                            </View>
                        </LinearGradient>
                    </View>

                    <View style={styles.actions}>
                        <TouchableOpacity style={[styles.actionBtn, styles.outlineBtn, { borderColor: theme.border, backgroundColor: theme.surface }]} onPress={handleRetake}>
                            <Ionicons name="camera-reverse" size={20} color={theme.textPrimary} style={{ marginRight: 8 }} />
                            <CustomText style={[styles.btnText, { color: theme.textPrimary }]}>Retake</CustomText>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: theme.primary }]} onPress={handleSave}>
                            <Ionicons name="save" size={20} color={theme.onPrimary} style={{ marginRight: 8 }} />
                            <CustomText style={[styles.btnText, { color: theme.onPrimary }]}>Save Scan</CustomText>
                        </TouchableOpacity>
                    </View>
                    <View style={{ height: 40 }} />
                </Animated.View>
            </ScrollView>
        </SafeAreaView>
    );
}

const getStyles = (theme, isDark) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    
    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.border
    },
    backBtn: {
        width: 40, height: 40, borderRadius: 20, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
        alignItems: 'center', justifyContent: 'center'
    },
    headerTitle: { color: theme.textPrimary, fontSize: 18, fontFamily: 'Lexend_600SemiBold', letterSpacing: -0.3 },

    scrollContent: { paddingBottom: 40 },

    heroSection: {
        width: '100%',
        aspectRatio: 3/4,
        position: 'relative',
        backgroundColor: theme.surface
    },
    heroImage: {
        width: '100%', height: '100%',
        resizeMode: 'cover'
    },
    heroGradient: {
        position: 'absolute', bottom: 0, left: 0, right: 0, height: '50%'
    },
    
    mainMetrics: {
        position: 'absolute', bottom: 10, left: 20, right: 20,
        flexDirection: 'row', gap: 12
    },
    metricBubble: {
        flex: 1, borderRadius: 24, padding: 18, 
        borderWidth: 1, overflow: 'hidden',
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
        shadowOpacity: isDark ? 0.2 : 0.05, shadowRadius: 10, elevation: 2
    },
    metricHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
    metricLabel: { color: theme.textSecondary, fontSize: 13, fontFamily: 'Lexend_500Medium', marginLeft: 6 },
    metricVal: { fontSize: 28, fontFamily: 'Lexend_700Bold', letterSpacing: -0.5 },

    disclaimerBox: {
        flexDirection: 'row', marginHorizontal: 20, marginTop: 12,
        padding: 14, borderRadius: 14, 
        alignItems: 'center'
    },
    disclaimerText: {
        flex: 1, color: theme.textSecondary, fontSize: 12, fontFamily: 'Lexend_400Regular',
        lineHeight: 18, marginLeft: 10
    },

    section: { paddingHorizontal: 20, marginTop: 32 },
    sectionTitle: { color: theme.textPrimary, fontSize: 18, fontFamily: 'Lexend_600SemiBold', marginBottom: 16 },
    
    insightsCard: {
        borderRadius: 24, borderWidth: 1, overflow: 'hidden'
    },
    insightRow: { 
        flexDirection: 'row', alignItems: 'center', 
        paddingVertical: 16, paddingHorizontal: 16,
        borderBottomWidth: 1, borderBottomColor: theme.border
    },
    insightDotWrap: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
    insightDot: { width: 8, height: 8, borderRadius: 4 },
    insightText: { flex: 1, color: theme.textPrimary, fontSize: 14, fontFamily: 'Lexend_400Regular', lineHeight: 22 },

    focusBox: {
        flexDirection: 'row', padding: 20, borderRadius: 24, borderWidth: 1, alignItems: 'center', overflow: 'hidden'
    },
    focusIconWrap: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
    focusTitle: { color: theme.primary, fontSize: 13, fontFamily: 'Lexend_600SemiBold', marginBottom: 4, letterSpacing: 0.5, textTransform: 'uppercase' },
    focusText: { color: theme.textPrimary, fontSize: 15, fontFamily: 'Lexend_500Medium', lineHeight: 22 },

    actions: { flexDirection: 'row', paddingHorizontal: 20, marginTop: 40, gap: 16 },
    actionBtn: {
        flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 16, borderRadius: 24,
    },
    outlineBtn: { borderWidth: 1 },
    btnText: { fontSize: 15, fontFamily: 'Lexend_600SemiBold' },

    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.background },
    backgroundBlur: { ...StyleSheet.absoluteFillObject, resizeMode: 'cover' },
    laserLine: {
        position: 'absolute', top: 0, left: 0, right: 0, height: 4,
        backgroundColor: theme.primary,
        shadowColor: theme.primary, shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 1, shadowRadius: 10, elevation: 15, zIndex: 20
    },
    loadingBox: {
        padding: 32, borderRadius: 28,
        alignItems: 'center', maxWidth: '85%', elevation: 12, borderWidth: 1, 
        borderColor: isDark ? 'rgba(57,255,20,0.2)' : 'rgba(0,0,0,0.06)',
        overflow: 'hidden'
    },
    loadingTitle: { color: theme.textPrimary, fontSize: 20, fontFamily: 'Lexend_600SemiBold', marginBottom: 8 },
    loadingSub: { color: theme.textSecondary, fontSize: 14, textAlign: 'center', lineHeight: 22 },
    
    errorBox: {
        backgroundColor: theme.surface, padding: 32, borderRadius: 24,
        alignItems: 'center', maxWidth: '85%', elevation: 10, borderWidth: 1, borderColor: theme.border
    },
    errorTitle: { color: theme.textPrimary, fontSize: 20, fontFamily: 'Lexend_700Bold', marginBottom: 8 },
    errorMsg: { color: theme.textSecondary, fontSize: 15, textAlign: 'center', lineHeight: 22 },
    btn: { paddingHorizontal: 24, paddingVertical: 14, borderRadius: 20, width: '100%', alignItems: 'center' },
});
