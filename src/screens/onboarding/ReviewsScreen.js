import { useTheme } from '../../context/ThemeContext';
import React, { useMemo } from 'react';
import CustomText from '../../components/CustomText';
import { View, Text, StyleSheet, ScrollView, ImageBackground, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import OnboardingLayout from '../../components/OnboardingLayout';
import GreenButton from '../../components/GreenButton';
import { useOnboarding } from '../../context/OnboardingContext';

const GREEN = '#7BFF00';
const GOLD = '#FFB800';

const testimonials = [
    {
        name: 'Ethan Miller',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop',
        text: '"Mfit keeps me consistent and motivated. The personalized workouts actually fit my routine perfectly!"',
    },
    {
        name: 'Sophia Chen',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=200&auto=format&fit=crop',
        text: '"Great workouts and literally like having a personal trainer in my pocket."',
    },
    {
        name: 'James Wilson',
        avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?q=80&w=200&auto=format&fit=crop',
        text: '"I\'ve never been so consistent with my fitness. Mfit makes it easy to stay on track!"',
    },
];

export default function ReviewsScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { prefs } = useOnboarding();
    const isAI = prefs.planType === 'ai';

    const handleCTA = () => {
        if (isAI) {
            navigation.navigate('OnboardingAIGenerating');
        } else {
            // Custom plan → go to Reminder screen
            navigation.navigate('OnboardingReminder');
        }
    };

    return (
        <OnboardingLayout
            navigation={navigation}
            step={null}
            showBack={true}
            bottomContent={
                <GreenButton
                    label={isAI ? 'CREATE MY AI PLAN' : 'CONTINUE'}
                    onPress={handleCTA}
                />
            }
        >
            {/* Progress bar */}
            <View style={styles.progressRow}>
                {Array.from({ length: 15 }).map((_, i) => (
                    <View
                        key={i}
                        style={[
                            styles.seg,
                            { backgroundColor: GREEN },
                            i < 14 && { marginRight: 4 },
                        ]}
                    />
                ))}
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
                <CustomText style={styles.headline}>That's it, we're all set!</CustomText>

                {/* Rating */}
                <View style={styles.ratingWrap}>
                    <CustomText style={styles.ratingNum}>4.8</CustomText>
                    <CustomText style={styles.ratingLabel}>+11,000 REAL RATINGS</CustomText>
                    <View style={styles.starsRow}>
                        {[1, 2, 3, 4, 5].map((s) => (
                            <Ionicons key={s} name="star" size={26} color={GOLD} style={{ marginHorizontal: 2 }} />
                        ))}
                    </View>
                </View>

                {/* Gym photo area with beautiful un-splash background */}
                <ImageBackground
                    source={{ uri: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=1200&auto=format&fit=crop' }}
                    style={styles.gymArea}
                    imageStyle={{ borderRadius: 16 }}
                >
                    <LinearGradient
                        colors={['rgba(11,21,23,0.3)', 'rgba(11,21,23,0.8)']}
                        style={styles.gymOverlay}
                    >
                        <Ionicons name="fitness" size={48} color={GREEN} />
                        <CustomText style={styles.madeFor}>MFIT WAS MADE FOR PEOPLE LIKE YOU</CustomText>
                    </LinearGradient>
                </ImageBackground>

                {/* Testimonials */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 24, paddingBottom: 20 }}>
                    {testimonials.map((t, i) => (
                        <View key={i} style={styles.testCard}>
                            <View style={styles.testHeader}>
                                <Image source={{ uri: t.avatar }} style={styles.testAvatar} />
                                <CustomText style={styles.testName}>{t.name}</CustomText>
                            </View>
                            <View style={styles.testStars}>
                                {[1, 2, 3, 4, 5].map((s) => (
                                    <Ionicons key={s} name="star" size={16} color={GOLD} style={{ marginRight: 2 }} />
                                ))}
                            </View>
                            <CustomText style={styles.testText}>{t.text}</CustomText>
                        </View>
                    ))}
                </ScrollView>
            </ScrollView>
        </OnboardingLayout>
    );
}

const getStyles = (theme) => StyleSheet.create({
    progressRow: {
        flexDirection: 'row',
        height: 3,
        marginBottom: 20,
    },
    seg: { flex: 1, borderRadius: 2 },
    headline: {
        color: theme.textPrimary,
        fontSize: 28,
        fontWeight: '700',
    },
    ratingWrap: {
        alignItems: 'center',
        marginTop: 24,
    },
    ratingNum: {
        color: theme.textPrimary,
        fontSize: 36,
        fontWeight: '800',
    },
    ratingLabel: {
        color: theme.textPrimary,
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 1,
        marginTop: 4,
    },
    starsRow: {
        flexDirection: 'row',
        marginTop: 8,
    },
    gymArea: {
        width: '100%',
        height: 160,
        borderRadius: 16,
        marginTop: 24,
        overflow: 'hidden',
    },
    gymOverlay: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 16,
    },
    madeFor: {
        color: theme.textPrimary,
        fontSize: 12,
        fontWeight: '800',
        letterSpacing: 1,
        marginTop: 12,
        textAlign: 'center',
    },
    testCard: {
        backgroundColor: theme.cardBg,
        borderRadius: 16,
        padding: 18,
        width: 280,
        marginRight: 12,
    },
    testHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    testAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        marginRight: 12,
        backgroundColor: theme.glassLight,
        borderWidth: 1,
        borderColor: theme.borderLight,
    },
    testName: {
        color: theme.textPrimary,
        fontSize: 16,
        fontWeight: '600',
    },
    testStars: {
        flexDirection: 'row',
        marginBottom: 8,
    },
    testText: {
        color: theme.textPrimary,
        fontSize: 14,
        lineHeight: 22,
        opacity: 0.9,
    },
});
