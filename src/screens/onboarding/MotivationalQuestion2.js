import { useTheme } from '../../context/ThemeContext';
import React, { useMemo } from 'react';
import CustomText from '../../components/CustomText';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OnboardingLayout from '../../components/OnboardingLayout';
import GreenButton from '../../components/GreenButton';

const GREEN = '#7BFF00';

export default function MotivationalQuestion2({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    return (
        <OnboardingLayout
            navigation={navigation}
            step={null}
            showBack={true}
            backgroundImage="https://images.unsplash.com/photo-1704223523501-aaac6f3a7971?w=900&auto=format&fit=crop"
            bottomContent={
                <View style={styles.btnRow}>
                    <GreenButton
                        label="NO"
                        outlined
                        onPress={() => navigation.navigate('OnboardingReviews')}
                        style={{ flex: 1, marginRight: 12 }}
                    />
                    <GreenButton
                        label="YES"
                        onPress={() => navigation.navigate('OnboardingReviews')}
                        style={{ flex: 1 }}
                    />
                </View>
            }
        >
            {/* Progress bar */}
            <View style={styles.progressRow}>
                {Array.from({ length: 13 }).map((_, i) => (
                    <View
                        key={i}
                        style={[
                            styles.seg,
                            { backgroundColor: i < 11 ? GREEN : 'rgba(255,255,255,0.12)' },
                            i < 12 && { marginRight: 4 },
                        ]}
                    />
                ))}
            </View>

            {/* Hero area */}
            <View style={styles.heroArea}>
                {/* Icon removed for immersive look */}
            </View>

            <CustomText style={styles.title}>READY TO BECOME YOUR BEST SELF?</CustomText>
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
    heroArea: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        color: theme.textPrimary,
        fontSize: 32,
        fontWeight: '800',
        lineHeight: 42,
        marginBottom: 24,
        textAlign: 'center',
    },
    btnRow: {
        flexDirection: 'row',
    },
});
