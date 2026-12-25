import { useTheme } from '../context/ThemeContext';
import React, { useState, useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');
const VIDEO_HEIGHT = height * 0.65; // 65% of screen height

const TABS = [
    { id: 'TARGET', label: 'TARGET' },
    { id: 'INSTRUCTIONS', label: 'INSTRUCTIONS' },
    { id: 'EQUIPMENT', label: 'EQUIPMENT' },
    { id: 'ANALYTICS', label: 'ANALYTICS' },
];

export default function ExerciseDetailScreen({ route, navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    // Read exercise object passed from navigation, or fallback for safety
    const exercise = route.params?.exercise || {};
    const defaultTab = route.params?.defaultTab || 'TARGET';

    const [activeTab, setActiveTab] = useState(defaultTab);
    
    // DB mapping
    const dbData = exercise.exerciseDbData;

    // Provide default fallbacks if AI payload is old/missing details
    const details = {
        primaryMuscle: dbData?.target || dbData?.bodyPart || exercise.details?.primaryMuscle || exercise.muscleGroup || 'Full Body',
        secondaryMuscles: exercise.details?.secondaryMuscles || ['Core'],
        instructions: dbData?.instructions || exercise.details?.instructions || [
            "Maintain a neutral spine and engage your core throughout the movement.",
            "Control the eccentric (lowering) phase of the exercise to maximize muscle tension.",
            "Focus on the mind-muscle connection for the target area."
        ],
        equipmentName: dbData?.equipment || exercise.details?.equipmentName || 'Standard gym equipment'
    };

    const renderTargetTab = () => (
        <View style={styles.tabContent}>
            <CustomText style={styles.sectionHeader}>PRIMARY</CustomText>
            <View style={styles.muscleRow}>
                <View style={styles.anatomyIconBox}>
                    <Ionicons name="barbell" size={28} color={theme.onPrimary} />
                </View>
                <CustomText style={styles.muscleText}>{String(details.primaryMuscle).toUpperCase()}</CustomText>
            </View>

            {details.secondaryMuscles && details.secondaryMuscles.length > 0 && (
                <>
                    <View style={styles.divider} />
                    <CustomText style={styles.sectionHeader}>SECONDARY</CustomText>
                    {details.secondaryMuscles.map((muscle, idx) => (
                        <View key={idx} style={[styles.muscleRow, { marginBottom: 16 }]}>
                            <View style={styles.anatomyIconBoxSecondary}>
                                <Ionicons name="barbell" size={24} color={theme.onPrimary} />
                            </View>
                            <CustomText style={styles.muscleText}>{String(muscle).toUpperCase()}</CustomText>
                        </View>
                    ))}
                </>
            )}
        </View>
    );

    const renderInstructionsTab = () => (
        <View style={[styles.tabContent, { paddingRight: 16 }]}>
            {details.instructions.map((stepText, idx) => (
                <View key={idx}>
                    <View style={styles.instructionRow}>
                        <CustomText style={styles.stepNumber}>{idx + 1}</CustomText>
                        <CustomText style={styles.stepText}>{stepText}</CustomText>
                    </View>
                    {idx < details.instructions.length - 1 && <View style={styles.dividerLight} />}
                </View>
            ))}

            <View style={{ marginTop: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <CustomText style={styles.tipsHeader}>IMPORTANT TIPS</CustomText>
                <Ionicons name="chevron-down" size={20} color={theme.textSecondary} />
            </View>
        </View>
    );

    const renderEquipmentTab = () => (
        <View style={styles.tabContent}>
            <View style={styles.equipmentRow}>
                <View style={styles.equipmentImageWrapper}>
                    {/* Placeholder Equipment Image */}
                    <Image source={{ uri: 'https://images.unsplash.com/photo-1598289431512-b97b0917affc?q=80&w=200&auto=format&fit=crop' }} style={styles.equipmentImage} />
                </View>
                <CustomText style={styles.equipmentText}>{String(details.equipmentName).toUpperCase()}</CustomText>
            </View>
        </View>
    );

    const renderAnalyticsTab = () => (
        <View style={[styles.tabContent, { alignItems: 'center', justifyContent: 'center', paddingTop: 60 }]}>
            <Ionicons name="bar-chart-outline" size={64} color="rgba(57, 255, 20, 0.2)" style={{ marginBottom: 16 }} />
            <CustomText style={{ color: theme.textPrimary, fontSize: 18, fontFamily: 'Manrope_600SemiBold', marginBottom: 8 }}>Coming Soon</CustomText>
            <CustomText style={{ color: theme.textSecondary, fontSize: 14, fontFamily: 'Manrope_400Regular', textAlign: 'center', paddingHorizontal: 40 }}>
                Log your sets and reps to see your personal records and volume progression here.
            </CustomText>
        </View>
    );

    const insets = useSafeAreaInsets();

    return (
        <View style={styles.container}>
            {/* ANIMATED EXERCISE VIDEO - FIXED TO TOP AND FULL WIDTH */}
            <View style={[styles.videoContainer, { height: VIDEO_HEIGHT, backgroundColor: theme.surface }]}>
                {exercise.gifUrl ? (
                    <Image 
                        source={{ uri: exercise.gifUrl }}
                        style={[styles.videoPlayer, { resizeMode: 'contain' }]}
                    />
                ) : (
                    <LinearGradient
                        colors={theme.gradient.dark}
                        style={[styles.videoPlayer, { alignItems: 'center', justifyContent: 'center', paddingTop: 60 }]}
                    >
                        <View style={{ width: 100, height: 100, borderRadius: 50, backgroundColor: theme.primary + '15', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                            <Ionicons name="barbell" size={48} color={theme.primary} />
                        </View>
                        <CustomText style={{ color: theme.textPrimary, fontSize: 18, fontFamily: 'Manrope_600SemiBold', textAlign: 'center', paddingHorizontal: 40 }}>
                            {exercise.name || 'Exercise'}
                        </CustomText>
                        <CustomText style={{ color: theme.textTertiary, fontSize: 12, fontFamily: 'Manrope_400Regular', marginTop: 8 }}>
                            {details.equipmentName?.toUpperCase() || 'BODYWEIGHT'}
                        </CustomText>
                    </LinearGradient>
                )}
            </View>

            {/* FLOATING HEADER BUTTONS */}
            <View style={[styles.header, { top: insets.top || 40 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerIconBtn}>
                    <Ionicons name="close" size={20} color={theme.textPrimary} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.headerIconBtn}>
                    <Ionicons name="star-outline" size={20} color={theme.textPrimary} />
                </TouchableOpacity>
            </View>

            {/* SCROLLABLE OVERLAY */}
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                bounces={false}
            >
                {/* TRANSPARENT SPACER TO PUSH CONTENT DOWN */}
                <View style={{ height: VIDEO_HEIGHT - 60 }} />

                {/* SOLID CONTENT CONTAINER WITH ROUNDED TOP CORNERS */}
                <View style={styles.solidContentContainer}>

                    {/* TITLE AREA */}
                    <View style={styles.titleArea}>
                        <View style={styles.badgeRow}>
                            <View style={[styles.badge, { backgroundColor: theme.glass }]}>
                                <CustomText style={styles.badgeText}>{details.primaryMuscle?.toUpperCase() || 'ARMS'}</CustomText>
                            </View>
                            <View style={[styles.badge, { backgroundColor: 'rgba(33,120,42,0.4)' }]}>
                                <CustomText style={[styles.badgeText, { color: theme.textPrimary }]}>TRENDING</CustomText>
                            </View>
                        </View>
                        <CustomText style={styles.title}>{exercise.name || 'Exercise Name'}</CustomText>
                    </View>

                    {/* TABS PILL */}
                    <View style={styles.tabsWrapper}>
                        <View style={styles.tabsContainer}>
                            {TABS.map(tab => (
                                <TouchableOpacity
                                    key={tab.id}
                                    style={[styles.tabButton, activeTab === tab.id && styles.tabButtonActive]}
                                    onPress={() => setActiveTab(tab.id)}
                                    activeOpacity={0.8}
                                >
                                    <CustomText
                                        style={[styles.tabText, activeTab === tab.id && styles.tabTextActive]}
                                        numberOfLines={1}
                                        adjustsFontSizeToFit
                                    >
                                        {tab.label}
                                    </CustomText>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    {/* DYNAMIC CONTENT */}
                    <View style={styles.contentArea}>
                        {activeTab === 'TARGET' && renderTargetTab()}
                        {activeTab === 'INSTRUCTIONS' && renderInstructionsTab()}
                        {activeTab === 'EQUIPMENT' && renderEquipmentTab()}
                        {activeTab === 'ANALYTICS' && renderAnalyticsTab()}
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },

    // Header Overlay
    header: { position: 'absolute', left: 0, right: 0, zIndex: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20 },
    headerIconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: theme.background, alignItems: 'center', justifyContent: 'center' },

    // Video Area Underneath
    videoContainer: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: theme.surface },
    videoPlayer: { width: '100%', height: '100%' },

    // Scrollable Content
    scrollContent: { flexGrow: 1, paddingBottom: 60 },

    solidContentContainer: {
        backgroundColor: theme.background,
        flex: 1,
        borderTopLeftRadius: 36,
        borderTopRightRadius: 36,
        minHeight: height * 0.7
    },

    // Title Area
    titleArea: { paddingHorizontal: 20, paddingTop: 32, paddingBottom: 24 },
    badgeRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
    badge: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
    badgeText: { color: theme.textPrimary, fontSize: 11, fontFamily: 'Manrope_700Bold', letterSpacing: 0.5 },
    title: { color: theme.textPrimary, fontSize: 32, fontFamily: 'Manrope_600SemiBold', lineHeight: 40 },

    // Tabs Pill
    tabsWrapper: { paddingHorizontal: 20, marginBottom: 32 },
    tabsContainer: {
        flexDirection: 'row',
        backgroundColor: theme.glass,
        borderRadius: 30,
        padding: 4,
        alignItems: 'center',
        justifyContent: 'space-between'
    },
    tabButton: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderRadius: 26
    },
    tabButtonActive: { backgroundColor: theme.glassLight },
    tabText: { color: theme.textSecondary, fontSize: 9.5, fontFamily: 'Manrope_700Bold' },
    tabTextActive: { color: theme.textPrimary },

    // Content Area
    contentArea: { paddingHorizontal: 20 },
    tabContent: { flex: 1 },

    // Target Styles
    sectionHeader: { color: theme.textPrimary, fontSize: 13, fontFamily: 'Manrope_700Bold', marginBottom: 20, marginTop: 8 },
    muscleRow: { flexDirection: 'row', alignItems: 'center' },
    anatomyIconBox: { width: 64, height: 64, borderRadius: 16, backgroundColor: '#21782A', alignItems: 'center', justifyContent: 'center', marginRight: 20 },
    anatomyIconBoxSecondary: { width: 56, height: 56, borderRadius: 14, backgroundColor: '#21782A', alignItems: 'center', justifyContent: 'center', marginRight: 20, opacity: 0.9 },
    muscleText: { color: theme.textPrimary, fontSize: 16, fontFamily: 'Manrope_500Medium' },
    divider: { height: 1, backgroundColor: theme.glass, marginVertical: 24 },
    dividerLight: { height: 1, backgroundColor: theme.glass, marginVertical: 20 },

    // Instructions Styles
    instructionRow: { flexDirection: 'row', alignItems: 'flex-start' },
    stepNumber: { color: theme.textPrimary, fontSize: 18, fontFamily: 'Manrope_600SemiBold', width: 32, marginTop: -2 },
    stepText: { color: theme.textSecondary, fontSize: 15, fontFamily: 'Manrope_400Regular', lineHeight: 22, flex: 1 },
    tipsHeader: { color: theme.textPrimary, fontSize: 13, fontFamily: 'Manrope_700Bold' },

    // Equipment Styles
    equipmentRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
    equipmentImageWrapper: { width: 72, height: 72, borderRadius: 16, overflow: 'hidden', marginRight: 20, backgroundColor: theme.surface },
    equipmentImage: { width: '100%', height: '100%' },
    equipmentText: { color: theme.textPrimary, fontSize: 16, fontFamily: 'Manrope_500Medium' },
});
