import React, { useMemo } from 'react';
import CustomText from '../components/CustomText';
import { TouchableOpacity, Text, StyleSheet, View, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { Colors } from '../theme/colors';
import { useTheme } from '../context/ThemeContext';

export function PrimaryButton({ text, onPress, loading, icon, style, disabled }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    return (
        <TouchableOpacity onPress={onPress} activeOpacity={0.85} disabled={loading || disabled} style={style}>
            <LinearGradient
                colors={theme.gradient.primary}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.primary}
            >
                {loading ? (
                    <ActivityIndicator color={theme.onPrimary} />
                ) : (
                    <View style={styles.primaryInner}>
                        {icon && <Ionicons name={icon} size={20} color={theme.onPrimary} style={{ marginRight: 8 }} />}
                        <CustomText style={styles.primaryText}>{text}</CustomText>
                    </View>
                )}
            </LinearGradient>
        </TouchableOpacity>
    );
}

export function SecondaryButton({ text, onPress, icon }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    return (
        <TouchableOpacity style={styles.secondary} onPress={onPress} activeOpacity={0.7}>
            {icon && <Ionicons name={icon} size={18} color={theme.textPrimary} style={{ marginRight: 10 }} />}
            <CustomText style={styles.secondaryText}>{text}</CustomText>
        </TouchableOpacity>
    );
}

export function SocialButton({ text, iconName, onPress }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    return (
        <TouchableOpacity style={styles.social} onPress={onPress} activeOpacity={0.7}>
            <Ionicons name={iconName || 'logo-google'} size={20} color={theme.textPrimary} />
            <CustomText style={styles.socialText}>{text}</CustomText>
        </TouchableOpacity>
    );
}

export function GlassCard({ children, style }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    return (
        <View style={[styles.glassCard, style]}>
            {children}
        </View>
    );
}

export function CircularProgress({ size = 120, strokeWidth = 10, progress = 0.75, color, trackColor, children }) {
    const { theme } = useTheme();
    const resolvedColor = color || theme.primary;
    const resolvedTrackColor = trackColor || theme.glass;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const clampedProgress = Math.max(0, Math.min(1, progress));
    const strokeDashoffset = circumference * (1 - clampedProgress);

    return (
        <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ position: 'absolute' }}>
                <Svg width={size} height={size}>
                    <Circle
                        stroke={resolvedTrackColor}
                        fill="none"
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        strokeWidth={strokeWidth}
                    />
                    {clampedProgress > 0 && (
                        <Circle
                            stroke={resolvedColor}
                            fill="none"
                            cx={size / 2}
                            cy={size / 2}
                            r={radius}
                            strokeWidth={strokeWidth}
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeDashoffset}
                            strokeLinecap="round"
                            rotation="-90"
                            originX={size / 2}
                            originY={size / 2}
                        />
                    )}
                </Svg>
            </View>
            <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                {children}
            </View>
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    primary: {
        borderRadius: 16,
        height: 58,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        shadowColor: theme.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    primaryInner: { flexDirection: 'row', alignItems: 'center' },
    primaryText: {
        color: theme.onPrimary,
        fontSize: 16,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
    secondary: {
        borderRadius: 16,
        height: 58,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        flexDirection: 'row',
        borderWidth: 1.5,
        borderColor: theme.borderLight,
        backgroundColor: theme.glass,
    },
    secondaryText: { color: theme.textPrimary, fontSize: 16, fontWeight: '600' },
    social: {
        backgroundColor: theme.glassLight,
        borderRadius: 16,
        height: 58,
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        flexDirection: 'row',
        borderWidth: 1,
        borderColor: theme.border,
    },
    socialText: { color: theme.textPrimary, fontSize: 15, fontWeight: '500', marginLeft: 12 },
    glassCard: {
        backgroundColor: theme.glass,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: theme.border,
        padding: 20,
        overflow: 'hidden',
    },
});
