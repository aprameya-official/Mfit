import { useTheme } from '../../context/ThemeContext';
import React, { useMemo } from 'react';
import CustomText from '../../components/CustomText';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import GreenButton from '../../components/GreenButton';
import { useAuth } from '../../context/AuthContext';

const GREEN = '#7BFF00';
const BG = '#0B1517';

export default function ReminderScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const insets = useSafeAreaInsets();
    const { completeOnboarding } = useAuth();

    const finish = async () => {
        await completeOnboarding();
        // If we are already in the AppStack, navigation won't trigger automatically.
        // We'll manually navigate back to Dashboard.
        navigation.reset({
            index: 0,
            routes: [{ name: 'Dashboard' }],
        });
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}>
            <CustomText style={styles.headline}>Be reminded of{'\n'}your workouts</CustomText>
            <CustomText style={styles.sub}>Receive a daily preview of your workouts</CustomText>

            <View style={{ flex: 1, justifyContent: 'center' }}>
                {/* Fake notification card */}
                <View style={styles.notifCard}>
                    <View style={styles.notifIcon}>
                        <Ionicons name="barbell" size={22} color={theme.onPrimary} />
                    </View>
                    <View style={styles.notifTextWrap}>
                        <View style={styles.notifHeaderRow}>
                            <CustomText style={styles.notifTitle}>Mfit</CustomText>
                            <CustomText style={styles.notifTime}>now</CustomText>
                        </View>
                        <CustomText style={styles.notifBody}>
                            Today's Workout:{'\n'}Chest Press · Machine Row ·{'\n'}Dumbbell Lateral Raise · Dumbb...
                        </CustomText>
                    </View>
                </View>

                <CustomText style={styles.example}>(An example of a workout reminder)</CustomText>
            </View>

            <CustomText style={styles.stat}>
                85% of who use workout reminders are more likely to stick to the plan
            </CustomText>

            <GreenButton label="YES" onPress={finish} />
            <View style={{ height: 12 }} />
            <GreenButton label="NO, THANKS" outlined onPress={finish} />
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.background,
        paddingHorizontal: 24,
    },
    headline: {
        color: theme.textPrimary,
        fontSize: 30,
        fontWeight: '700',
        lineHeight: 40,
    },
    sub: {
        color: theme.textSecondary,
        fontSize: 15,
        marginTop: 8,
    },
    notifCard: {
        flexDirection: 'row',
        backgroundColor: theme.cardBg,
        borderRadius: 18,
        padding: 16,
        alignItems: 'flex-start',
    },
    notifIcon: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: GREEN,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    notifTextWrap: {
        flex: 1,
    },
    notifHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    notifTitle: {
        color: theme.textPrimary,
        fontSize: 16,
        fontWeight: '700',
    },
    notifTime: {
        color: theme.textSecondary,
        fontSize: 13,
    },
    notifBody: {
        color: theme.textPrimary,
        fontSize: 13,
        lineHeight: 20,
    },
    example: {
        color: theme.textTertiary,
        fontSize: 13,
        textAlign: 'center',
        marginTop: 12,
    },
    stat: {
        color: theme.textPrimary,
        fontSize: 15,
        lineHeight: 24,
        marginBottom: 20,
    },
});
