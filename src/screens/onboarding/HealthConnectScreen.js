import { useTheme } from '../../context/ThemeContext';
import React, { useMemo } from 'react';
import CustomText from '../../components/CustomText';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import OnboardingLayout from '../../components/OnboardingLayout';
import GreenButton from '../../components/GreenButton';

const GREEN = '#7BFF00';

export default function HealthConnectScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    return (
        <OnboardingLayout
            navigation={navigation}
            step={null}
            showBack={true}
            title="Connect to Apple Health"
            subtitle="Sync your daily activities between Mfit and the Health app for more complete insights"
        >
            {/* Progress bar */}
            <View style={styles.progressRow}>
                {Array.from({ length: 13 }).map((_, i) => (
                    <View
                        key={i}
                        style={[
                            styles.seg,
                            { backgroundColor: i < 7 ? GREEN : 'rgba(255,255,255,0.06)' },
                            i < 12 && { marginRight: 4 },
                        ]}
                    />
                ))}
            </View>

            {/* Central Infographic Area */}
            <View style={styles.centerArea}>

                {/* Floating Tags Top */}
                <View style={[styles.tag, { position: 'absolute', top: 40, left: 60, transform: [{ rotate: '-2deg' }] }]}>
                    <CustomText style={styles.tagText}>Walking</CustomText>
                </View>
                <View style={[styles.tag, { position: 'absolute', top: 75, left: 20, transform: [{ rotate: '3deg' }] }]}>
                    <CustomText style={styles.tagText}>Running</CustomText>
                </View>
                <View style={[styles.tag, { position: 'absolute', top: 75, left: 100, transform: [{ rotate: '-1deg' }] }]}>
                    <CustomText style={styles.tagText}>Progress</CustomText>
                </View>

                {/* Main Icons and Connectors */}
                <View style={styles.iconContainer}>
                    {/* SVG Connector Arrows */}
                    <View style={StyleSheet.absoluteFill}>
                        <Svg width="100%" height="100%" viewBox="0 0 200 150">
                            {/* Top Arrow (Left to Right) */}
                            <Path
                                d="M 80 40 C 130 40, 150 40, 150 70"
                                stroke="#A0BEC3"
                                strokeWidth="1.5"
                                fill="none"
                            />
                            {/* Arrowhead top */}
                            <Path d="M 147 65 L 150 71 L 153 65 Z" fill="#A0BEC3" />

                            {/* Bottom Arrow (Right to Left) */}
                            <Path
                                d="M 120 110 C 70 110, 50 110, 50 80"
                                stroke="#A0BEC3"
                                strokeWidth="1.5"
                                fill="none"
                            />
                            {/* Arrowhead bottom */}
                            <Path d="M 47 86 L 50 80 L 53 86 Z" fill="#A0BEC3" />
                        </Svg>
                    </View>

                    {/* Apple Health Icon */}
                    <View style={[styles.appIcon, { backgroundColor: theme.textPrimary, top: 20, left: 20 }]}>
                        <Ionicons name="heart" size={38} color="#FF2D55" />
                    </View>

                    {/* App Icon */}
                    <View style={[styles.appIcon, { backgroundColor: GREEN, top: 55, left: 110 }]}>
                        <Ionicons name="barbell" size={38} color={theme.onPrimary} />
                    </View>
                </View>

                {/* Floating Tags Bottom */}
                <View style={[styles.tag, { position: 'absolute', bottom: 70, right: 90, transform: [{ rotate: '1deg' }] }]}>
                    <CustomText style={styles.tagText}>Strength</CustomText>
                </View>
                <View style={[styles.tag, { position: 'absolute', bottom: 70, right: 10, transform: [{ rotate: '-2deg' }] }]}>
                    <CustomText style={styles.tagText}>Calories</CustomText>
                </View>
                <View style={[styles.tag, { position: 'absolute', bottom: 35, right: 50, transform: [{ rotate: '2deg' }] }]}>
                    <CustomText style={styles.tagText}>Workouts</CustomText>
                </View>

            </View>

            {/* Buttons */}
            <View style={styles.btnRow}>
                <GreenButton
                    label="NOT NOW"
                    outlined
                    onPress={() => navigation.navigate('OnboardingAge')}
                    style={styles.btnSecondary}
                />
                <GreenButton
                    label="CONNECT"
                    onPress={() => navigation.navigate('OnboardingAge')}
                    style={styles.btnPrimary}
                />
            </View>
        </OnboardingLayout>
    );
}

const getStyles = (theme) => StyleSheet.create({
    progressRow: {
        flexDirection: 'row',
        height: 3,
        marginBottom: 16,
        marginTop: -8,
    },
    seg: { flex: 1, borderRadius: 2 },
    centerArea: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    tag: {
        backgroundColor: theme.glass,
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 8,
    },
    tagText: {
        color: theme.textSecondary,
        fontSize: 13,
    },
    iconContainer: {
        width: 200,
        height: 150,
        position: 'relative',
    },
    appIcon: {
        width: 76,
        height: 76,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'absolute',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
    },
    btnRow: {
        flexDirection: 'row',
        paddingBottom: 24,
    },
    btnSecondary: {
        flex: 0.4,
        marginRight: 12,
        backgroundColor: theme.glass,
        borderWidth: 0,
    },
    btnPrimary: {
        flex: 0.6,
    }
});
