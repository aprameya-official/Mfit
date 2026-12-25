import { View, Text, TouchableOpacity, StyleSheet, StatusBar, ImageBackground } from 'react-native';
import CustomText from '../components/CustomText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRoute } from '@react-navigation/native';
import { useEffect, useMemo } from 'react';
import { useOnboarding } from '../context/OnboardingContext';
import { useTheme } from '../context/ThemeContext';

const TOTAL_STEPS = 14;
const BG = '#0B1517';
const GREEN = '#7BFF00';
const GRAY_SEG = 'rgba(255,255,255,0.12)';

export default function OnboardingLayout({
    navigation,
    step,          // 1-13 or null for non-numbered screens
    title,
    subtitle,
    children,
    bottomContent,
    showSkip,
    onSkip,
    showBack = true,
    headerRight,
    backgroundImage, // Optional: URL or require()
}) {
    const insets = useSafeAreaInsets();
    const route = useRoute();
    const { updatePrefs } = useOnboarding();
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const BG_DYNAMIC = theme.background;

    useEffect(() => {
        if (route.name) {
            updatePrefs({ lastOnboardingScreen: route.name });
        }
    }, [route.name]);

    const renderContent = () => (
        <View style={{ flex: 1, paddingHorizontal: 20 }}>
            {/* Header Row */}
            <View style={styles.headerRow}>
                {showBack ? (
                    <TouchableOpacity
                        style={styles.backBtn}
                        onPress={() => navigation.goBack()}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="chevron-back" size={22} color={theme.textPrimary} />
                    </TouchableOpacity>
                ) : (
                    <View style={{ width: 44 }} />
                )}

                {step ? (
                    <CustomText style={styles.stepText}>{step}/{TOTAL_STEPS}</CustomText>
                ) : (
                    <View />
                )}

                {showSkip ? (
                    <TouchableOpacity style={styles.skipBtn} onPress={onSkip} activeOpacity={0.7}>
                        <CustomText style={styles.skipText}>Skip</CustomText>
                        <Ionicons name="play-skip-forward" size={14} color={theme.textPrimary} style={{ marginLeft: 4 }} />
                    </TouchableOpacity>
                ) : headerRight ? (
                    headerRight
                ) : (
                    <View style={{ width: 44 }} />
                )}
            </View>

            {/* Segmented Progress Bar */}
            {step && (
                <View style={styles.progressRow}>
                    {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
                        <View
                            key={i}
                            style={[
                                styles.segment,
                                { backgroundColor: i < step ? theme.primary : theme.borderLight },
                                i < TOTAL_STEPS - 1 && { marginRight: 4 },
                            ]}
                        />
                    ))}
                </View>
            )}

            {/* Title */}
            {title ? <CustomText style={[styles.title, backgroundImage && { textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 }]}>{title}</CustomText> : null}
            {subtitle ? <CustomText style={styles.subtitle}>{subtitle}</CustomText> : null}

            {/* Main Content */}
            <View style={styles.content}>{children}</View>

            {/* Bottom CTA area */}
            {bottomContent && (
                <View style={[styles.bottom, { paddingBottom: insets.bottom + 16 }]}>
                    {bottomContent}
                </View>
            )}
        </View>
    );

    if (backgroundImage) {
        return (
            <View style={styles.container}>
                <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
                <ImageBackground
                    source={typeof backgroundImage === 'string' ? { uri: backgroundImage } : backgroundImage}
                    style={StyleSheet.absoluteFillObject}
                    resizeMode="cover"
                >
                    <LinearGradient
                        colors={['rgba(11, 21, 23, 0.4)', 'rgba(11, 21, 23, 0.8)', BG_DYNAMIC]}
                        style={StyleSheet.absoluteFillObject}
                        locations={[0, 0.4, 0.9]}
                    />
                    <View style={{ flex: 1, paddingTop: insets.top + 8 }}>
                        {renderContent()}
                    </View>
                </ImageBackground>
            </View>
        );
    }

    return (
        <View style={[styles.container, { paddingTop: insets.top + 8, paddingHorizontal: 0, backgroundColor: theme.background }]}>
            <StatusBar barStyle={theme.statusBarStyle} backgroundColor={BG_DYNAMIC} />
            {renderContent()}
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.background,
        paddingHorizontal: 20,
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: 48,
        marginBottom: 8,
    },
    backBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: theme.glassLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    stepText: {
        color: theme.textPrimary,
        fontSize: 16,
        fontWeight: '600',
    },
    skipBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.glassLight,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
    },
    skipText: {
        color: theme.textPrimary,
        fontSize: 14,
        fontWeight: '600',
    },
    progressRow: {
        flexDirection: 'row',
        height: 3,
        marginBottom: 20,
    },
    segment: {
        flex: 1,
        borderRadius: 2,
    },
    title: {
        color: theme.textPrimary,
        fontSize: 30,
        fontWeight: '700',
        lineHeight: 38,
        marginBottom: 8,
    },
    subtitle: {
        color: theme.textSecondary,
        fontSize: 15,
        lineHeight: 22,
        marginBottom: 8,
    },
    content: {
        flex: 1,
    },
    bottom: {
        paddingTop: 12,
    },
});
