import { useTheme } from '../../context/ThemeContext';
import React, { useMemo } from 'react';
import CustomText from '../../components/CustomText';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import OnboardingLayout from '../../components/OnboardingLayout';
import GreenButton from '../../components/GreenButton';

const GREEN = '#7BFF00';

export default function MotivationalScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    return (
        <OnboardingLayout
            navigation={navigation}
            step={null}
            showBack={true}
            backgroundImage="https://images.unsplash.com/photo-1549476464-37392f717541?q=80&w=800&auto=format&fit=crop"
            bottomContent={
                <GreenButton label="NEXT" onPress={() => navigation.navigate('OnboardingHealthConnect')} />
            }
        >
            {/* Progress bar (non-numbered) */}
            <View style={styles.progressRow}>
                {Array.from({ length: 13 }).map((_, i) => (
                    <View
                        key={i}
                        style={[
                            styles.seg,
                            { backgroundColor: i < 7 ? GREEN : 'rgba(255,255,255,0.12)' },
                            i < 12 && { marginRight: 4 },
                        ]}
                    />
                ))}
            </View>

            <View style={styles.center}>
                <CustomText style={styles.headline}>Get lean. Get defined.</CustomText>
                <CustomText style={styles.sub}>
                    Mfit helps you burn fat and{'\n'}reveal sharp, visible muscle{'\n'}definition faster.
                </CustomText>

                {/* Mfit brand */}
                <View style={styles.brandRow}>
                    <Ionicons name="barbell" size={20} color={GREEN} />
                    <CustomText style={styles.brandText}> Mfit</CustomText>
                </View>

                {/* Comparison bars */}
                <View style={styles.barRow}>
                    {/* Without */}
                    <View style={styles.barCol}>
                        <View style={styles.barSmall} />
                        <CustomText style={styles.barLabel}>WITHOUT MFIT</CustomText>
                        <CustomText style={styles.barDesc}>Minimal{'\n'}change</CustomText>
                    </View>

                    {/* With Mfit */}
                    <View style={[styles.barCol, { marginLeft: 16 }]}>
                        <LinearGradient
                            colors={[theme.primary, '#2d8a00']}
                            style={styles.barTall}
                        />
                        <CustomText style={styles.barDesc}>3x sharper{'\n'}definition</CustomText>
                    </View>
                </View>

                <CustomText style={styles.motto}>CUT FAT, SHOW MUSCLE, LOOK YOUR BEST.</CustomText>
            </View>
        </OnboardingLayout>
    );
}

const getStyles = (theme) => StyleSheet.create({
    progressRow: {
        flexDirection: 'row',
        height: 3,
        marginBottom: 24,
    },
    seg: { flex: 1, borderRadius: 2 },
    center: {
        alignItems: 'center',
        marginTop: 16,
    },
    headline: {
        color: theme.textPrimary,
        fontSize: 28,
        fontWeight: '700',
        textAlign: 'center',
    },
    sub: {
        color: theme.textSecondary,
        fontSize: 14,
        lineHeight: 22,
        textAlign: 'center',
        marginTop: 12,
    },
    brandRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 28,
    },
    brandText: {
        color: theme.primary,
        fontSize: 20,
        fontWeight: '800',
    },
    barRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        marginTop: 12,
        height: 200,
    },
    barCol: {
        alignItems: 'center',
        width: 140,
    },
    barSmall: {
        width: 120,
        height: 60,
        backgroundColor: theme.glassLight,
        borderRadius: 12,
    },
    barTall: {
        width: 120,
        height: 160,
        borderRadius: 12,
    },
    barLabel: {
        color: theme.textPrimary,
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 0.5,
        marginTop: 12,
    },
    barDesc: {
        color: theme.textPrimary,
        fontSize: 13,
        textAlign: 'center',
        marginTop: 8,
    },
    motto: {
        color: theme.textPrimary,
        fontSize: 13,
        fontWeight: '800',
        letterSpacing: 1,
        marginTop: 24,
        textAlign: 'center',
    },
});
