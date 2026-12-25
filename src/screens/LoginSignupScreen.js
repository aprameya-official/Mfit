import { useTheme } from '../context/ThemeContext';
import React, { useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import GreenButton from '../components/GreenButton';

const { width: W } = Dimensions.get('window');
const GREEN = '#7BFF00';
const BG = '#0B1517';

export default function LoginSignupScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    return (
        <View style={styles.container}>
            <LinearGradient
                colors={['rgba(123, 255, 0, 0.05)', 'transparent']}
                style={styles.topGlow}
            />

            <SafeAreaView style={styles.safe}>
                <View style={styles.inner}>
                    <View style={styles.logoRow}>
                        <View style={styles.logoBox}>
                            <Ionicons name="flash" size={20} color={GREEN} />
                        </View>
                        <CustomText style={styles.logoText}>Mfit <CustomText style={{ color: GREEN }}>AI</CustomText></CustomText>
                    </View>

                    <View style={styles.hero}>
                        <CustomText style={styles.headline}>Elite results{'\n'}powered by <CustomText style={styles.greenText}>AI</CustomText></CustomText>
                        <CustomText style={styles.subheadline}>
                            Join the next generation of fitness. Personalized training and nutrition that actually works.
                        </CustomText>
                    </View>

                    <View style={styles.statsContainer}>
                        <View style={styles.statBox}>
                            <CustomText style={styles.statNumber}>120K+</CustomText>
                            <CustomText style={styles.statLabel}>ACTIVE USERS</CustomText>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statBox}>
                            <CustomText style={styles.statNumber}>4.9/5</CustomText>
                            <CustomText style={styles.statLabel}>APP RATING</CustomText>
                        </View>
                    </View>

                    <View style={styles.actions}>
                        <View style={styles.socialGrid}>
                            <TouchableOpacity style={styles.socialBtn} activeOpacity={0.7}>
                                <Ionicons name="logo-google" size={22} color={theme.textPrimary} />
                                <CustomText style={styles.socialBtnText}>Google</CustomText>
                            </TouchableOpacity>
                            <View style={{ width: 12 }} />
                            <TouchableOpacity style={styles.socialBtn} activeOpacity={0.7}>
                                <Ionicons name="logo-apple" size={22} color={theme.textPrimary} />
                                <CustomText style={styles.socialBtnText}>Apple</CustomText>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.orRow}>
                            <View style={styles.orLine} />
                            <CustomText style={styles.orText}>OR USE EMAIL</CustomText>
                            <View style={styles.orLine} />
                        </View>

                        <GreenButton
                            label="GET STARTED"
                            onPress={() => navigation.push('SignUp')}
                        />

                        <TouchableOpacity
                            onPress={() => navigation.navigate('Login')}
                            style={styles.loginBtn}
                        >
                            <CustomText style={styles.loginBtnText}>
                                ALREADY HAVE AN ACCOUNT? <CustomText style={{ color: GREEN }}>LOG IN</CustomText>
                            </CustomText>
                        </TouchableOpacity>
                    </View>
                </View>
            </SafeAreaView>
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    topGlow: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 400,
    },
    safe: { flex: 1 },
    inner: { flex: 1, paddingHorizontal: 24, paddingTop: 12 },
    logoRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    logoBox: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: theme.glass,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: theme.borderLight,
    },
    logoText: {
        fontSize: 18,
        fontWeight: '900',
        color: theme.textPrimary,
        marginLeft: 10,
        letterSpacing: -0.5,
    },
    hero: { marginTop: 60 },
    headline: {
        fontSize: 48,
        fontWeight: '800',
        color: theme.textPrimary,
        lineHeight: 54,
        letterSpacing: -1.5,
    },
    greenText: { color: GREEN },
    subheadline: {
        fontSize: 16,
        color: theme.textSecondary,
        marginTop: 20,
        lineHeight: 24,
        fontWeight: '500',
    },
    statsContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 40,
        backgroundColor: theme.glass,
        padding: 20,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: theme.border,
    },
    statBox: { flex: 1, alignItems: 'center' },
    statNumber: {
        fontSize: 20,
        fontWeight: '800',
        color: theme.textPrimary,
    },
    statLabel: {
        fontSize: 9,
        fontWeight: '800',
        color: theme.textTertiary,
        marginTop: 4,
        letterSpacing: 1,
    },
    statDivider: {
        width: 1,
        height: 30,
        backgroundColor: theme.glassLight,
    },
    actions: { flex: 1, justifyContent: 'flex-end', paddingBottom: 20 },
    socialGrid: { flexDirection: 'row' },
    socialBtn: {
        flex: 1,
        height: 56,
        borderRadius: 16,
        backgroundColor: theme.glass,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: theme.borderLight,
    },
    socialBtnText: {
        color: theme.textPrimary,
        fontSize: 14,
        fontWeight: '700',
        marginLeft: 8,
    },
    orRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 24,
    },
    orLine: {
        flex: 1,
        height: 1,
        backgroundColor: theme.glassLight,
    },
    orText: {
        color: theme.textTertiary,
        fontSize: 10,
        fontWeight: '800',
        marginHorizontal: 16,
        letterSpacing: 1,
    },
    loginBtn: {
        marginTop: 24,
        alignItems: 'center',
        paddingVertical: 12,
    },
    loginBtnText: {
        color: theme.textSecondary,
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 0.5,
    },
});
