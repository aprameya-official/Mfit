import React, { useState, useEffect, useRef, useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, StyleSheet, TouchableOpacity, Dimensions, Animated, ActivityIndicator, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { Camera, CameraView } from 'expo-camera';
import * as Haptics from 'expo-haptics';

const { width, height } = Dimensions.get('window');

// A simple vector-like silhouette could be drawn with SVG, but for simplicity we'll use a styled outline
// or an icon if available, but a custom shape using View borders works well for a high-tech feel.
const SILHOUETTE_WIDTH = width * 0.65;
const SILHOUETTE_HEIGHT = height * 0.6;

export default function PhysiqueScannerScreen({ navigation }) {
    const { theme, isDarkMode } = useTheme();
    const isDark = isDarkMode;
    const styles = useMemo(() => getStyles(theme, isDark), [theme, isDark]);
    const [hasPermission, setHasPermission] = useState(null);
    const [isScanning, setIsScanning] = useState(false);
    const [torchOn, setTorchOn] = useState(false);
    const cameraRef = useRef(null);
    const pulseAnim = useRef(new Animated.Value(1)).current;
    const scanAnim = useRef(new Animated.Value(0)).current;
    const isMounted = useRef(true);

    useEffect(() => {
        isMounted.current = true;
        (async () => {
            const { status } = await Camera.requestCameraPermissionsAsync();
            setHasPermission(status === 'granted');
        })();

        // Pulse animation for capture button
        Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 1.08, duration: 1200, useNativeDriver: true }),
                Animated.timing(pulseAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
            ])
        ).start();

        // Laser scan animation spanning the clear area height
        Animated.loop(
            Animated.sequence([
                Animated.timing(scanAnim, { toValue: SILHOUETTE_HEIGHT - 6, duration: 2500, useNativeDriver: true }),
                Animated.timing(scanAnim, { toValue: 0, duration: 2500, useNativeDriver: true })
            ])
        ).start();

        return () => {
            isMounted.current = false;
        };
    }, []);

    const handleCapture = async () => {
        if (!cameraRef.current || isScanning) return;
        setIsScanning(true);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

        try {
            // Take optimized photo for body analysis
            const photo = await cameraRef.current.takePictureAsync({
                quality: 0.5,
                base64: true,
                skipProcessing: true
            });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            
            // Navigate directly to Analysis screen with the photo
            navigation.replace('PhysiqueAnalysis', {
                base64Image: photo.base64,
                uri: photo.uri
            });
        } catch (error) {
            console.error('Physique capture failed:', error);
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
                    <CustomText style={styles.permSubtitle}>Enable camera access to scan your physique.</CustomText>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.permBtn}>
                        <CustomText style={styles.permBtnText}>Go Back</CustomText>
                    </TouchableOpacity>
                </SafeAreaView>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <CameraView
                style={StyleSheet.absoluteFillObject}
                facing="back"
                ref={cameraRef}
                enableTorch={torchOn}
            />
            {/* Darker overlay outside the silhouette */}
            <View style={styles.overlayContainer} pointerEvents="none">
                <View style={[styles.overlaySection, { height: (height - SILHOUETTE_HEIGHT) / 2 }]} />
                <View style={styles.overlayRow}>
                    <View style={[styles.overlaySection, { width: (width - SILHOUETTE_WIDTH) / 2 }]} />
                    
                    {/* THE CLEAR SCAN AREA (The Silhouette Guide) */}
                    <View style={styles.clearArea}>
                        {/* High-Tech Corner Brackets */}
                        <View style={[styles.cornerBracket, styles.tlBracket]} />
                        <View style={[styles.cornerBracket, styles.trBracket]} />
                        <View style={[styles.cornerBracket, styles.blBracket]} />
                        <View style={[styles.cornerBracket, styles.brBracket]} />

                        {/* Sweeping Laser Line */}
                        {!isScanning && (
                            <Animated.View style={[styles.laserLine, { transform: [{ translateY: scanAnim }] }]} />
                        )}

                        {/* Head/Shoulders Guide */}
                        <View style={styles.guideHead} />
                        <View style={styles.guideShoulders} />
                        <View style={styles.guideTorso} />
                        <View style={styles.guideLegs} />
                        
                        {/* Scanning indicator */}
                        {isScanning && (
                            <View style={styles.scanningOverlay}>
                                <View style={styles.scanningGlassplate}>
                                    <ActivityIndicator size="large" color={theme.primary} />
                                    <CustomText style={styles.scanningText}>Analyzing Physique...</CustomText>
                                </View>
                            </View>
                        )}
                    </View>
                    
                    <View style={[styles.overlaySection, { width: (width - SILHOUETTE_WIDTH) / 2 }]} />
                </View>
                <View style={[styles.overlaySection, { height: (height - SILHOUETTE_HEIGHT) / 2 }]} />
            </View>

            <SafeAreaView style={styles.safe} pointerEvents="box-none">
                {/* ── HEADER ── */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
                        <Ionicons name="close" size={24} color="#fff" />
                    </TouchableOpacity>

                    <View style={styles.headerPill}>
                        <Ionicons name="body" size={16} color={theme.primary} style={{ marginRight: 6 }} />
                        <CustomText style={styles.headerTitle}>Physique Scanner</CustomText>
                    </View>

                    <TouchableOpacity
                        style={[styles.headerBtn, torchOn && styles.headerBtnActive]}
                        onPress={() => setTorchOn(!torchOn)}
                    >
                        <Ionicons name={torchOn ? "flash" : "flash-off"} size={20} color={torchOn ? theme.onPrimary : '#fff'} />
                    </TouchableOpacity>
                </View>

                {/* ── ALIGNMENT HINT ── */}
                <View style={styles.hintContainer} pointerEvents="none">
                    <CustomText style={styles.hintTextMain}>Align body to guide</CustomText>
                    <CustomText style={styles.hintTextSub}>Ensure good lighting for accuracy</CustomText>
                </View>

                <View style={{ flex: 1 }} pointerEvents="none" />

                {/* ── BOTTOM CONTROLS ── */}
                <View style={styles.bottom} pointerEvents="box-none">
                    {/* Timer / Info button placeholder */}
                    <TouchableOpacity style={styles.sideBtn}>
                        <Ionicons name="timer-outline" size={24} color="#fff" />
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
                                colors={isScanning ? ['#4CAF50', '#2E7D32'] : [theme.primary, theme.primaryDark]}
                                style={styles.captureInner}
                            >
                                <View style={styles.captureCore} />
                            </LinearGradient>
                        </TouchableOpacity>
                    </Animated.View>

                    {/* Switch Camera button */}
                    <TouchableOpacity style={styles.sideBtn}>
                        <Ionicons name="camera-reverse-outline" size={24} color="#fff" />
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        </View>
    );
}

const getStyles = (theme, isDark) => StyleSheet.create({
    container: { flex: 1, backgroundColor: '#000' },
    safe: { flex: 1, justifyContent: 'space-between' },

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
        width: 48, height: 48, borderRadius: 24,
        backgroundColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    },
    headerBtnActive: {
        backgroundColor: theme.primary,
        borderColor: theme.primaryLight,
    },
    headerPill: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: 20, paddingVertical: 12,
        borderRadius: 30,
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    },
    headerTitle: {
        color: '#fff', fontSize: 15,
        letterSpacing: 0.5, fontFamily: 'Lexend_600SemiBold',
    },

    // Overlay System
    overlayContainer: {
        ...StyleSheet.absoluteFillObject,
    },
    overlayRow: {
        flexDirection: 'row',
        height: SILHOUETTE_HEIGHT,
    },
    overlaySection: {
        backgroundColor: 'rgba(0,0,0,0.65)',
    },
    clearArea: {
        width: SILHOUETTE_WIDTH,
        height: SILHOUETTE_HEIGHT,
        alignItems: 'center',
        justifyContent: 'flex-start',
        paddingTop: 30,
        overflow: 'hidden'
    },
    
    // Corner Brackets — refined with glow
    cornerBracket: {
        position: 'absolute', width: 36, height: 36,
        borderColor: theme.primary, borderWidth: 3,
    },
    tlBracket: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 14 },
    trBracket: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 14 },
    blBracket: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 14 },
    brBracket: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 14 },

    // Sweeping Laser
    laserLine: {
        position: 'absolute', top: 0, left: 0, right: 0, height: 3,
        backgroundColor: theme.primary,
        shadowColor: theme.primary, shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 1, shadowRadius: 12, elevation: 10,
        zIndex: 10
    },

    // Abstract Body Guide — refined, subtle, elegant
    guideHead: {
        width: 55, height: 70, borderRadius: 30,
        borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)',
        borderStyle: 'dashed',
        marginBottom: 8
    },
    guideShoulders: {
        width: 130, height: 35, borderRadius: 18,
        borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.15)',
        borderStyle: 'dashed',
        marginBottom: 4
    },
    guideTorso: {
        width: 110, height: 120, borderRadius: 12,
        borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.12)',
        borderStyle: 'dashed',
        marginBottom: 4
    },
    guideLegs: {
        width: 120, height: 170, borderRadius: 8,
        borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.1)',
        borderStyle: 'dashed',
    },

    scanningOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.55)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    scanningGlassplate: {
        padding: 28, borderRadius: 24,
        backgroundColor: 'rgba(15,33,37,0.85)',
        alignItems: 'center', borderWidth: 1,
        borderColor: 'rgba(57,255,20,0.2)'
    },
    scanningText: {
        color: '#fff', marginTop: 16, fontSize: 13,
        fontFamily: 'Lexend_600SemiBold', letterSpacing: 0.5
    },

    hintContainer: {
        alignItems: 'center',
        marginTop: 16,
    },
    hintTextMain: {
        color: '#fff', fontSize: 17,
        fontFamily: 'Lexend_600SemiBold', textShadowColor: 'rgba(0,0,0,0.8)',
        textShadowOffset: {width: 0, height: 2}, textShadowRadius: 4
    },
    hintTextSub: {
        color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 4,
        fontFamily: 'Lexend_400Regular', textShadowColor: 'rgba(0,0,0,0.8)',
        textShadowOffset: {width: 0, height: 1}, textShadowRadius: 2
    },

    // Bottom controls
    bottom: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingHorizontal: 40, paddingBottom: 40,
    },
    sideBtn: {
        width: 56, height: 56, borderRadius: 28,
        backgroundColor: 'rgba(255,255,255,0.08)',
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    },
    captureOuter: {
        width: 88, height: 88, borderRadius: 44,
        borderWidth: 4, borderColor: 'rgba(255,255,255,0.35)',
        padding: 5,
    },
    captureOuterScanning: {
        borderColor: 'rgba(57,255,20,0.5)',
    },
    captureInner: {
        flex: 1, borderRadius: 40,
        alignItems: 'center', justifyContent: 'center',
    },
    captureCore: {
        width: 28, height: 28, borderRadius: 14,
        backgroundColor: '#fff',
    }
});

