import { useTheme } from '../../context/ThemeContext';
import React, { useMemo } from 'react';
import CustomText from '../../components/CustomText';
import { View, Text, StyleSheet, ScrollView, Image, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import OnboardingLayout from '../../components/OnboardingLayout';
import GreenButton from '../../components/GreenButton';

const GREEN = '#7BFF00';
const RED = '#FF4545';
const { width: SW } = Dimensions.get('window');

// High quality unsplash URLs for realistic social proof avatars
const AVATARS = [
    'https://images.unsplash.com/photo-1621983266286-09645be8fd01?q=80&w=200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?q=80&w=200&auto=format&fit=crop',
    'https://plus.unsplash.com/premium_photo-1683147747348-ee460af049e6?q=80&w=200&auto=format&fit=crop',
];

export default function SocialProofScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    return (
        <OnboardingLayout
            navigation={navigation}
            step={null}
            showBack={true}
            bottomContent={
                <GreenButton label="NEXT" onPress={() => navigation.navigate('OnboardingMotivation1')} />
            }
        >
            {/* Progress bar */}
            <View style={styles.progressRow}>
                {Array.from({ length: 13 }).map((_, i) => (
                    <View
                        key={i}
                        style={[
                            styles.seg,
                            { backgroundColor: i < 8 ? GREEN : 'rgba(255,255,255,0.08)' },
                            i < 12 && { marginRight: 4 },
                        ]}
                    />
                ))}
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
                <CustomText style={styles.headline}>
                    With Mfit, sculpt your body{'\n'}and burn fat with precision.
                </CustomText>

                {/* Overlapping Avatar row */}
                <View style={styles.avatarRow}>
                    <View style={styles.avatarGroup}>
                        {AVATARS.map((uri, i) => (
                            <Image
                                key={i}
                                source={{ uri }}
                                style={[styles.avatar, { marginLeft: i > 0 ? -12 : 0, zIndex: 10 - i }]}
                            />
                        ))}
                    </View>
                    <CustomText style={styles.userCount}>+1,00,000 Mfit Users</CustomText>
                </View>

                {/* Comparison container */}
                <View style={styles.compContainer}>
                    {/* Left Card: OTHER PLAN */}
                    <View style={[styles.card, styles.cardDark]}>
                        <View style={styles.cardContent}>
                            <CustomText style={styles.cardTitle}>OTHER PLAN</CustomText>

                            <View style={styles.list}>
                                <View style={styles.listItem}>
                                    <Ionicons name="close" size={16} color={RED} style={styles.listIcon} />
                                    <CustomText style={styles.listTextDark}>Slow results</CustomText>
                                </View>
                                <View style={styles.listItem}>
                                    <Ionicons name="close" size={16} color={RED} style={styles.listIcon} />
                                    <CustomText style={styles.listTextDark}>Low energy</CustomText>
                                </View>
                                <View style={styles.listItem}>
                                    <Ionicons name="close" size={16} color={RED} style={styles.listIcon} />
                                    <CustomText style={styles.listTextDark}>Unfocused{'\n'}workouts</CustomText>
                                </View>
                            </View>
                        </View>

                        {/* Image aligned at bottom */}
                        <View style={styles.imageWrapper}>
                            <Image
                                source={{ uri: 'https://images.unsplash.com/photo-1541199249251-f713e6145474?q=80&w=600&auto=format&fit=crop' }}
                                style={styles.cardImage}
                                resizeMode="cover"
                            />
                        </View>
                    </View>

                    {/* Right Card: MFIT PLAN */}
                    <View style={[styles.card, styles.cardTeal]}>
                        <View style={styles.cardContent}>
                            <CustomText style={styles.cardTitle}>MFIT PLAN</CustomText>

                            <View style={styles.list}>
                                <View style={styles.listItem}>
                                    <Ionicons name="checkmark" size={16} color={GREEN} style={styles.listIcon} />
                                    <CustomText style={styles.listTextLight}>Efficient{'\n'}fat burning</CustomText>
                                </View>
                                <View style={styles.listItem}>
                                    <Ionicons name="checkmark" size={16} color={GREEN} style={styles.listIcon} />
                                    <CustomText style={styles.listTextLight}>More defined{'\n'}muscles</CustomText>
                                </View>
                                <View style={styles.listItem}>
                                    <Ionicons name="checkmark" size={16} color={GREEN} style={styles.listIcon} />
                                    <CustomText style={styles.listTextLight}>Get leaner in{'\n'}less time</CustomText>
                                </View>
                            </View>
                        </View>

                        {/* Image aligned at bottom */}
                        <View style={styles.imageWrapper}>
                            <Image
                                source={{ uri: 'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=600&auto=format&fit=crop' }}
                                style={styles.cardImage}
                                resizeMode="cover"
                            />
                        </View>
                    </View>
                </View>
            </ScrollView>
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
    headline: {
        color: theme.textPrimary,
        fontSize: 26,
        fontWeight: '600',
        lineHeight: 34,
        marginBottom: 32,
    },
    avatarRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 40,
        paddingLeft: 4,
    },
    avatarGroup: {
        flexDirection: 'row',
    },
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        borderWidth: 2,
        borderColor: theme.background, // Match app background color
    },
    userCount: {
        color: theme.textSecondary,
        fontSize: 15,
        marginLeft: 12,
        fontWeight: '400',
    },
    compContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        height: Math.max(SW * 1.05, 400), // Increased height for more breathing room
    },
    card: {
        width: '48%',
        borderRadius: 16,
        overflow: 'hidden',
        flexDirection: 'column',
    },
    cardDark: {
        backgroundColor: theme.surface, // Dark gray
    },
    cardTeal: {
        backgroundColor: theme.surface, // Deep Teal
    },
    cardContent: {
        paddingTop: 24,
        paddingHorizontal: 16,
        flex: 1, // Push image down
        paddingBottom: 10, // Buffer space before image
    },
    cardTitle: {
        color: theme.textPrimary,
        fontSize: 13,
        fontWeight: '800',
        letterSpacing: 0.5,
        textAlign: 'center',
        marginBottom: 24,
    },
    list: {
        zIndex: 10,
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 16, // slightly reduced gap to fit text better
    },
    listIcon: {
        marginTop: 2,
        marginRight: 8,
    },
    listTextDark: {
        color: 'rgba(255,255,255,0.45)', // Dimmed text for Other Plan
        fontSize: 14,
        lineHeight: 20,
        fontWeight: '500',
    },
    listTextLight: {
        color: theme.textPrimary, // Bright text for Mfit Plan
        fontSize: 14,
        lineHeight: 20,
        fontWeight: '500',
    },
    imageWrapper: {
        height: 130, // Slightly reduced to give text more room
        width: '100%',
        justifyContent: 'flex-end',
    },
    cardImage: {
        width: '100%',
        height: '100%',
        opacity: 0.85,
    },
});
