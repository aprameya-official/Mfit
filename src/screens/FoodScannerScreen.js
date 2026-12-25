import React, { useState, useEffect, useRef, useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, StyleSheet, TouchableOpacity, Dimensions, Animated, ActivityIndicator, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { Camera, CameraView } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { analyzeFoodRealtime } from '../services/geminiService';

const { width, height } = Dimensions.get('window');
const SCAN_SIZE = width - 80;

export default function FoodScannerScreen({ navigation }) {
    const { theme, isDarkMode } = useTheme();
    const isDark = isDarkMode;
    const styles = useMemo(() => getStyles(theme, isDark), [theme, isDark]);
    const [hasPermission, setHasPermission] = useState(null);
    const [isScanning, setIsScanning] = useState(false);
    const [torchOn, setTorchOn] = useState(false);
    const [realtimeResult, setRealtimeResult] = useState(null);
    const cameraRef = useRef(null);
    const laserAnim = useRef(new Animated.Value(0)).current;
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const isMounted = useRef(true);

    useEffect(() => {
        isMounted.current = true;
        (async () => {
            const { status } = await Camera.requestCameraPermissionsAsync();
            setHasPermission(status === 'granted');
        })();

        // Laser scan animation
        Animated.loop(
            Animated.sequence([
                Animated.timing(laserAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
                Animated.timing(laserAnim, { toValue: 0, duration: 2000, useNativeDriver: true }),
            ])
        ).start();

        // Pulse animation for capture button
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 1.08, duration: 1200, useNativeDriver: true }),
                Animated.timing(pulseAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
            ])
        ).start();

        // Real-time analysis loop
        const interval = setInterval(async () => {
            if (cameraRef.current && !isScanning && isMounted.current) {
                try {
                    const photo = await cameraRef.current.takePictureAsync({
                        quality: 0.1,
                        base64: true,
                        skipProcessing: true
                    });
                    const result = await analyzeFoodRealtime(photo.base64);
                    if (isMounted.current && !isScanning) {
                        setRealtimeResult(result.name ? result : null);
                    }
                } catch (e) {
                    // Fail silently for real-time
                }
            }
        }, 2500);

        return () => {
            isMounted.current = false;
            clearInterval(interval);
        };
    }, [isScanning]);

    const handleCapture = async () => {
        if (!cameraRef.current || isScanning) return;
        setIsScanning(true);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

        try {
            const photo = await cameraRef.current.takePictureAsync({
                quality: 0.5,
                base64: true,
                skipProcessing: true
            });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            navigation.replace('NutritionalAnalysis', {
                base64Image: photo.base64,
                uri: photo.uri
            });
        } catch (error) {
            console.error('Camera capture failed:', error);
            setIsScanning(false);
        }
    };

    // Permission loading
    if (hasPermission === null) {
        return (
            <View style={styles.permContainer}>
                <ActivityIndicator color={theme.primary} size="large" />
                <CustomText style={styles.permText}>Requesting camera access...</CustomText>
            </View>
        );
    }

    // Permission denied
    if (hasPermission === false) {
        return (
            <View style={styles.permContainer}>
                <SafeAreaView style={{ alignItems: 'center' }}>
                    <View style={styles.permIconWrap}>
                        <Ionicons name="camera-outline" size={48} color={theme.textTertiary} />
                    </View>
                    <CustomText style={styles.permTitle}>Camera Access Required</CustomText>
                    <CustomText style={styles.permSubtitle}>Enable camera access in your device settings to scan food items.</CustomText>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.permBtn}>
                        <CustomText style={styles.permBtnText}>Go Back</CustomText>
                    </TouchableOpacity>
                </SafeAreaView>
            </View>
        );
    }

    const laserTranslateY = laserAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0, SCAN_SIZE - 8]
    });

    return (
        <View style={styles.container}>
            <CameraView
                style={StyleSheet.absoluteFillObject}
                facing="back"
                ref={cameraRef}
                enableTorch={torchOn}
            >
                {/* Dark overlay with cutout feel */}
                <LinearGradient
                    colors={isDark
                        ? ['rgba(5,19,23,0.85)', 'rgba(5,19,23,0.3)', 'rgba(5,19,23,0.85)']
                        : ['rgba(0,0,0,0.6)', 'rgba(0,0,0,0.15)', 'rgba(0,0,0,0.6)']
                    }
                    style={StyleSheet.absoluteFill}
                />

                <SafeAreaView style={styles.safe}>
                    {/* ── HEADER ── */}
                    <View style={styles.header}>
                        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
                            <Ionicons name="chevron-back" size={20} color="#fff" />
                        </TouchableOpacity>

                        <View style={styles.headerPill}>
                            <View style={styles.headerDot} />
                            <CustomText style={styles.headerTitle}>AI Food Scanner</CustomText>
                        </View>

                        <TouchableOpacity
                            style={[styles.headerBtn, torchOn && styles.headerBtnActive]}
                            onPress={() => setTorchOn(!torchOn)}
                        >
                            <Ionicons name={torchOn ? "flash" : "flash-outline"} size={18} color={torchOn ? theme.onPrimary : '#fff'} />
                        </TouchableOpacity>
                    </View>

                    {/* ── SCANNER AREA ── */}
                    <View style={styles.centerArea}>
                        <View style={styles.scanFrame}>
                            {/* Corner brackets */}
                            <View style={[styles.corner, styles.cornerTL]} />
                            <View style={[styles.corner, styles.cornerTR]} />
                            <View style={[styles.corner, styles.cornerBL]} />
                            <View style={[styles.corner, styles.cornerBR]} />

                            {/* Animated Laser Line */}
                            <Animated.View style={[styles.scanLineWrap, { transform: [{ translateY: laserTranslateY }] }]}>
                                <LinearGradient
                                    colors={['transparent', theme.primary, 'transparent']}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                    style={styles.scanLine}
                                />
                                <View style={[styles.scanGlow, { backgroundColor: theme.primary }]} />
                            </Animated.View>
                        </View>

                        {/* ── STATUS BADGE ── */}
                        <View style={styles.statusBadge}>
                            <View style={[
                                styles.statusDot,
                                isScanning && { backgroundColor: '#FFA726' },
                                realtimeResult && !isScanning && { backgroundColor: theme.primary },
                            ]} />
                            <CustomText style={styles.statusText} numberOfLines={1}>
                                {isScanning
                                    ? 'Analyzing food...'
                                    : realtimeResult
                                        ? `${realtimeResult.name}  •  ~${realtimeResult.calories} kcal`
                                        : 'Point camera at food to identify'}
                            </CustomText>
                        </View>
                    </View>

                    {/* ── BOTTOM CONTROLS ── */}
                    <View style={styles.bottom}>
                        {/* Gallery button */}
                        <TouchableOpacity style={styles.sideBtn}>
                            <Ionicons name="images-outline" size={22} color="#fff" />
                        </TouchableOpacity>

                        {/* Capture button */}
                        <Animated.View style={{ transform: [{ scale: isScanning ? 1 : pulseAnim }] }}>
                            <TouchableOpacity
                                style={[styles.captureOuter, isScanning && styles.captureOuterScanning]}
                                onPress={handleCapture}
                                disabled={isScanning}
                                activeOpacity={0.7}
                            >
                                <LinearGradient
                                    colors={isScanning ? ['#FFA726', '#FB8C00'] : [theme.primary, theme.primaryDark]}
                                    style={styles.captureInner}
                                >
                                    {isScanning ? (
                                        <ActivityIndicator color={theme.onPrimary} size="small" />
                                    ) : (
                                        <Ionicons name="scan-outline" size={30} color={theme.onPrimary} />
                                    )}
                                </LinearGradient>
                            </TouchableOpacity>
                        </Animated.View>

                        {/* Spacer for balance */}
                        <View style={styles.sideBtn} />
                    </View>

                    {/* ── HINT TEXT ── */}
                    <CustomText style={styles.hintText}>
                        Tap the button to capture & analyze
                    </CustomText>
                </SafeAreaView>
            </CameraView>
        </View>
    );
}

const getStyles = (theme, isDark) => StyleSheet.create({
    container: { flex: 1, backgroundColor: '#000' },
    safe: { flex: 1 },

    // Permission screens
    permContainer: { flex: 1, backgroundColor: theme.background, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
    permIconWrap: { width: 96, height: 96, borderRadius: 32, backgroundColor: theme.surface, alignItems: 'center', justifyContent: 'center', marginBottom: 24, borderWidth: 1, borderColor: theme.border },
    permTitle: { color: theme.textPrimary, fontSize: 20, textAlign: 'center', marginBottom: 8, fontFamily: 'Lexend_600SemiBold' },
    permSubtitle: { color: theme.textSecondary, fontSize: 14, textAlign: 'center', lineHeight: 22, fontFamily: 'Lexend_400Regular' },
    permText: { color: theme.textSecondary, marginTop: 16, fontSize: 14, fontFamily: 'Lexend_400Regular' },
    permBtn: { marginTop: 32, backgroundColor: theme.primary, paddingHorizontal: 32, paddingVertical: 14, borderRadius: 24 },
    permBtnText: { color: theme.onPrimary, fontSize: 15, fontFamily: 'Lexend_600SemiBold' },

    // Header
    header: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12,
    },
    headerBtn: {
        width: 44, height: 44, borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    },
    headerBtnActive: {
        backgroundColor: theme.primary,
        borderColor: theme.primary,
    },
    headerPill: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: 18, paddingVertical: 10,
        borderRadius: 24,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    },
    headerDot: {
        width: 8, height: 8, borderRadius: 4,
        backgroundColor: theme.primary,
        marginRight: 10,
        shadowColor: theme.primary,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.9,
        shadowRadius: 6,
    },
    headerTitle: {
        color: '#fff', fontSize: 14,
        letterSpacing: 0.3, fontFamily: 'Lexend_600SemiBold',
    },

    // Center scanner
    centerArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    scanFrame: {
        width: SCAN_SIZE, height: SCAN_SIZE,
        borderRadius: 28,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.06)',
    },

    // Corners
    corner: {
        position: 'absolute', width: 36, height: 36,
        borderColor: theme.primary, borderWidth: 3,
    },
    cornerTL: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 28, borderRightWidth: 0, borderBottomWidth: 0 },
    cornerTR: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 28, borderLeftWidth: 0, borderBottomWidth: 0 },
    cornerBL: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 28, borderRightWidth: 0, borderTopWidth: 0 },
    cornerBR: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 28, borderLeftWidth: 0, borderTopWidth: 0 },

    // Laser
    scanLineWrap: { width: '100%', alignItems: 'center', position: 'absolute', top: 0, left: 0, paddingHorizontal: 20 },
    scanLine: { height: 3, width: '100%', borderRadius: 1.5 },
    scanGlow: { height: 30, width: '80%', marginTop: -15, opacity: 0.15, borderRadius: 20 },

    // Status
    statusBadge: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: 20, paddingVertical: 14,
        borderRadius: 28, marginTop: 28,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
        maxWidth: width - 60,
    },
    statusDot: {
        width: 8, height: 8, borderRadius: 4,
        backgroundColor: 'rgba(255,255,255,0.3)',
        marginRight: 12,
    },
    statusText: {
        color: '#fff', fontSize: 14,
        fontFamily: 'Lexend_500Medium', flex: 1,
    },

    // Bottom controls
    bottom: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingHorizontal: 40, paddingBottom: 8,
    },
    sideBtn: {
        width: 52, height: 52, borderRadius: 26,
        backgroundColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    },
    captureOuter: {
        width: 80, height: 80, borderRadius: 40,
        borderWidth: 4, borderColor: 'rgba(255,255,255,0.3)',
        padding: 4,
    },
    captureOuterScanning: {
        borderColor: 'rgba(255,167,38,0.5)',
    },
    captureInner: {
        flex: 1, borderRadius: 36,
        alignItems: 'center', justifyContent: 'center',
    },

    // Hint
    hintText: {
        color: 'rgba(255,255,255,0.4)', fontSize: 12,
        textAlign: 'center', paddingBottom: 16,
        fontFamily: 'Lexend_400Regular',
    },
});

