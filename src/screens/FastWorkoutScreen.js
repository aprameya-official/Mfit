import React, { useMemo, useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Switch, Image, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import CustomText from '../components/CustomText';
import { generateFastWorkout } from '../services/exerciseDbService';
import { ActivityIndicator, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import Body from 'react-native-body-highlighter';

const { width } = Dimensions.get('window');

const DURATIONS = ['30 min', '40 min', '50 min', '60 min', 'Custom'];
const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];
const LOCATIONS = ['Large Gym', 'Small Gym', 'Home Gym', 'No equipment','Custom equipment'];

const MUSCLES = [
    { id: 'chest', label: 'Chest', slug: 'chest', side: 'front' },
    { id: 'back', label: 'Back', slug: 'upper-back', side: 'back' },
    { id: 'shoulders', label: 'Shoulders', slug: 'deltoids', side: 'front' },
    { id: 'biceps', label: 'Biceps', slug: 'biceps', side: 'front' },
    { id: 'triceps', label: 'Triceps', slug: 'triceps', side: 'back' },
    { id: 'quadriceps', label: 'Quadriceps', slug: 'quadriceps', side: 'front' },
    { id: 'glutes', label: 'Glutes', slug: 'gluteal', side: 'back' },
    { id: 'hamstrings', label: 'Hamstrings', slug: 'hamstring', side: 'back' },
    { id: 'abdominals', label: 'Abdominals', slug: 'abs', side: 'front' },
    { id: 'obliques', label: 'Obliques', slug: 'obliques', side: 'front' },
    { id: 'trapezius', label: 'Trapezius', slug: 'trapezius', side: 'back' },
    { id: 'forearms', label: 'Forearms', slug: 'forearm', side: 'front' },
    { id: 'adductors', label: 'Adductors', slug: 'adductors', side: 'front' },
    { id: 'abductors', label: 'Abductors', slug: 'abductors', side: 'back' },
    { id: 'calves', label: 'Calves', slug: 'calves', side: 'back' },
];

const ICON_SIZE = 90;

// Each muscle needs a specific vertical offset to center the highlighted region
// in the 90x90 clipped viewport. The Body SVG at scale=0.7 is ~140x280.
// Negative top = shift body upward to show lower regions.
const MUSCLE_OFFSETS = {
    chest:      { top: -20 },
    back:       { top: -20 },
    shoulders:  { top: -30 },
    trapezius:  { top: -35 },
    biceps:     { top: -45 },
    triceps:    { top: -45 },
    forearms:   { top: -75 },
    abdominals: { top: -60 },
    obliques:   { top: -60 },
    glutes:     { top: -100 },
    quadriceps: { top: -115 },
    hamstrings: { top: -115 },
    adductors:  { top: -115 },
    abductors:  { top: -115 },
    calves:     { top: -175 },
};

const MuscleIcon = React.memo(({ m, isSelected, theme }) => {
    const offset = MUSCLE_OFFSETS[m.id] || { top: 0 };

    const data = m.id === 'back' 
        ? [{ slug: 'upper-back', intensity: 2 }, { slug: 'lower-back', intensity: 2 }]
        : [{ slug: m.slug, intensity: 2 }];

    return (
        <View style={{
            width: ICON_SIZE,
            height: ICON_SIZE,
            overflow: 'hidden',
            alignItems: 'center',
            borderRadius: 12,
        }}>
            <View style={{ position: 'absolute', top: offset.top, alignItems: 'center' }}>
                <Body 
                    data={data}
                    gender="male"
                    side={m.side}
                    scale={0.7}
                    colors={['#1A2F35', theme.primary]}
                    defaultFill="#1A2F35"
                />
            </View>
        </View>
    );
});

export default function FastWorkoutScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);

    const [duration, setDuration] = useState('40 min');
    const [customDuration, setCustomDuration] = useState('45');
    const [difficulty, setDifficulty] = useState('Intermediate');
    const [gear,setGear]=useState(['bodyweight']);
    const [location, setLocation] = useState('Small Gym');
    
    const [isFullBody, setIsFullBody] = useState(false);
    const [selectedMuscles, setSelectedMuscles] = useState(['back']);
    
    const [isGenerating, setIsGenerating] = useState(false);

    const toggleFullBody = (val) => {
        setIsFullBody(val);
        if (val) {
            setSelectedMuscles(MUSCLES.map(m => m.id));
        } else {
            // Revert to a sensible default or keep as is? 
            // User might want to deselect all or keep some. 
            // Let's keep them and let them deselect.
        }
    };

    const toggleMuscle = (id) => {
        let newSelection;
        if (selectedMuscles.includes(id)) {
            newSelection = selectedMuscles.filter(m => m !== id);
            // If we manually deselect one, it's no longer "Full Body"
            setIsFullBody(false);
        } else {
            newSelection = [...selectedMuscles, id];
            // If we manually selected everything, turn on Full Body
            if (newSelection.length === MUSCLES.length) {
                setIsFullBody(true);
            }
        }
        setSelectedMuscles(newSelection);
    };

    const handleCreate = async () => {
        setIsGenerating(true);
        // Convert '40 min' or 'Custom' to number
        const durationMin = duration === 'Custom' ? parseInt(customDuration) : parseInt(duration);
        // Use muscle areas
        const focus = isFullBody ? 'full' : selectedMuscles.join(',');
        
        const workout = await generateFastWorkout(durationMin, focus,location,difficulty,gear);
        setIsGenerating(false);
        
        if (workout) {
            navigation.navigate('ActiveSession', { workout });
        } else {
            alert('Choose 5–120 minutes and at least one muscle. Try a different equipment or difficulty filter if no exercises match.');
        }
    };

    return (
        <View style={styles.container}>
            <SafeAreaView style={{ flex: 1 }} edges={['top']}>
                {/* HEADER */}
                <View style={styles.header}>
                    <TouchableOpacity style={styles.dropdownButton} onPress={() => navigation.goBack()}>
                        <Ionicons name="flash-outline" size={20} color={theme.textPrimary} style={{ marginRight: 8 }} />
                        <CustomText style={styles.dropdownText}>Fast Workout</CustomText>
                        <Ionicons name="chevron-down" size={16} color={theme.textPrimary} style={{ marginLeft: 8 }} />
                    </TouchableOpacity>
                    
                    <View style={styles.headerRight}>
                        <TouchableOpacity style={styles.iconButtonSmall} onPress={()=>navigation.navigate('PlanSettings')}>
                            <Ionicons name="options-outline" size={20} color={theme.textPrimary} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={()=>navigation.navigate('Diet')} style={[styles.iconButtonSmall, { backgroundColor: theme.primary, borderColor: theme.primary }]}>
                            <Ionicons name="nutrition-outline" size={20} color={theme.background} />
                        </TouchableOpacity>
                    </View>
                </View>

                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    
                    {/* DURATION */}
                    <CustomText style={styles.sectionTitle}>CREATE A NEW FAST WORKOUT</CustomText>
                    <View style={styles.columnContainer}>
                        {DURATIONS.map(d => (
                            <TouchableOpacity 
                                key={d}
                                style={[styles.fullWidthItem, duration === d && styles.gridItemActive]} 
                                onPress={() => setDuration(d)}
                            >
                                <CustomText style={[styles.gridItemText, duration === d && styles.gridItemTextActive]}>{d}</CustomText>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {duration === 'Custom' && (
                        <View style={styles.customInputRow}>
                            <CustomText style={styles.customInputLabel}>Minutes:</CustomText>
                            <TextInput
                                style={styles.customTextInput}
                                value={customDuration}
                                onChangeText={setCustomDuration}
                                keyboardType="numeric"
                                maxLength={3}
                                placeholderTextColor="#768E96"
                            />
                        </View>
                    )}

                    {/* DIFFICULTY */}
                    <CustomText style={[styles.sectionTitle, { marginTop: 18 }]}>DIFFICULTY</CustomText>
                    <View style={styles.columnContainer}>
                        {DIFFICULTIES.map(d => (
                            <TouchableOpacity 
                                key={d}
                                style={[styles.fullWidthItem, difficulty === d && styles.gridItemActive]} 
                                onPress={() => setDifficulty(d)}
                            >
                                <CustomText style={[styles.gridItemText, difficulty === d && styles.gridItemTextActive]}>{d}</CustomText>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* LOCATION */}
                    <CustomText style={[styles.sectionTitle, { marginTop: 18 }]}>WORKOUT LOCATION</CustomText>
                    <View style={[styles.gridContainer, { marginBottom: 32 }]}>
                        {LOCATIONS.map(loc => (
                            <TouchableOpacity 
                                key={loc}
                                style={[styles.gridItem, { flexBasis: '48%' }, location === loc && styles.gridItemActive]} 
                                onPress={() => setLocation(loc)}
                            >
                                <CustomText style={[styles.gridItemText, location === loc && styles.gridItemTextActive]}>{loc}</CustomText>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {location==='Custom equipment'&&<View style={[styles.gridContainer,{marginBottom:24}]}>
                    {['bodyweight','dumbbell','bench','barbell','cable','machine','plate','ball','dipBars','pullupBar','ezBar','incline bench'].map(g=><TouchableOpacity key={g} accessibilityRole="checkbox" accessibilityState={{checked:gear.includes(g)}} onPress={()=>setGear(gear.includes(g)?gear.filter(x=>x!==g):[...gear,g])} style={[styles.gridItem,gear.includes(g)&&styles.gridItemActive]}><CustomText style={[styles.gridItemText,gear.includes(g)&&styles.gridItemTextActive]}>{({dipBars:'Dip bars',pullupBar:'Pull-up bar',ezBar:'EZ bar'})[g]||g[0].toUpperCase()+g.slice(1)}</CustomText></TouchableOpacity>)}
                    </View>}
                    {/* MUSCLE FOCUS (Expands/Scrolls) */}
                    <View style={styles.muscleHeader}>
                        <CustomText style={styles.sectionTitleMuscle}>MUSCLE FOCUS</CustomText>
                        <View style={styles.switchContainer}>
                            <CustomText style={styles.switchLabel}>Full Body</CustomText>
                            <Switch 
                                value={isFullBody} 
                                onValueChange={toggleFullBody} 
                                trackColor={{ false: '#2C3A40', true: theme.primary }}
                                thumbColor={'#ffffff'}
                            />
                        </View>
                    </View>

                    <View style={styles.muscleGrid}>
                        {MUSCLES.map(m => {
                            const isSelected = selectedMuscles.includes(m.id);
                            return (
                                <TouchableOpacity 
                                    key={m.id}
                                    style={[styles.muscleCard, isSelected && styles.muscleCardActive]}
                                    onPress={() => toggleMuscle(m.id)}
                                >
                                    <MuscleIcon m={m} isSelected={isSelected} theme={theme} />
                                    <CustomText style={[styles.muscleText, isSelected && styles.muscleTextActive]}>{m.label}</CustomText>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    <TouchableOpacity style={styles.hideMusclesButton} onPress={() => {
                        setIsFullBody(false);
                        setSelectedMuscles([]);
                    }}>
                        <CustomText style={styles.hideMusclesText}>CLEAR ALL MUSCLES</CustomText>
                        <Ionicons name="close-circle-outline" size={14} color={theme.textSecondary} style={{ marginLeft: 4 }} />
                    </TouchableOpacity>

                    <View style={{ height: 120 }} />
                </ScrollView>

            </SafeAreaView>

            {/* STICKY FOOTER */}
            <View style={styles.footer}>
                <TouchableOpacity style={styles.createButton} onPress={handleCreate} disabled={isGenerating}>
                    {isGenerating ? (
                        <ActivityIndicator color={theme.background} />
                    ) : (
                        <CustomText style={styles.createButtonText}>CREATE FAST WORKOUT</CustomText>
                    )}
                </TouchableOpacity>
            </View>
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    
    // Header
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },
    dropdownButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24, borderWidth: 1, borderColor: theme.borderLight },
    dropdownText: { color: theme.textPrimary, fontSize: 15, fontFamily: 'Manrope_500Medium' },
    headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    iconButtonSmall: { width: 40, height: 40, borderRadius: 20, backgroundColor: theme.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.borderLight },

    scrollContent: { paddingHorizontal: 20, paddingBottom: 132 },
    
    // Sections
    sectionTitle: { color: theme.textPrimary, fontSize: 13, fontFamily: 'Manrope_700Bold', letterSpacing: 0.5, marginBottom: 16, textTransform: 'uppercase' },
    gridContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    columnContainer: { gap: 8,flexDirection:'row',flexWrap:'wrap' },
    gridItem: { flexBasis: '31%', backgroundColor: theme.surface, paddingVertical: 16, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.border },
    fullWidthItem: { minWidth:75,flexGrow:1,backgroundColor: theme.surface, paddingVertical: 13, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.border },
    gridItemActive: { backgroundColor: theme.primary+'1c', borderColor: theme.primary },
    gridItemText: { color: theme.textSecondary, fontSize: 14, fontFamily: 'Manrope_500Medium' },
    gridItemTextActive: { color: theme.textPrimary, fontFamily: 'Manrope_600SemiBold' },

    // Custom Input
    customInputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, marginTop: 12, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, borderWidth: 1, borderColor: theme.borderLight },
    customInputLabel: { color: theme.textSecondary, fontSize: 14, fontFamily: 'Manrope_500Medium', marginRight: 12 },
    customTextInput: { flex: 1, color: theme.textPrimary, fontSize: 16, fontFamily: 'Manrope_600SemiBold', padding: 0 },

    // Muscles
    muscleHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
    sectionTitleMuscle: { color: theme.textPrimary, fontSize: 13, fontFamily: 'Manrope_700Bold', letterSpacing: 0.5, textTransform: 'uppercase' },
    switchContainer: { flexDirection: 'row', alignItems: 'center' },
    switchLabel: { color: theme.textPrimary, fontSize: 14, fontFamily: 'Manrope_400Regular', marginRight: 12 },
    muscleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' },
    muscleCard: { width: "30.8%", backgroundColor: theme.surface, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingTop: 10, paddingBottom: 14, borderWidth: 1, borderColor: theme.border },
    muscleCardActive: { backgroundColor: theme.primary+'1c', borderColor: theme.primary },
    muscleText: { color: theme.textSecondary, fontSize: 12, fontFamily: 'Manrope_500Medium' },
    muscleTextActive: { color: theme.textPrimary, fontFamily: 'Manrope_600SemiBold' },

    // Footer
    footer: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 20, paddingBottom: 32, paddingTop: 24, backgroundColor: theme.background, borderTopWidth: 1, borderColor: 'rgba(26, 51, 59, 0.5)' },
    createButton: { backgroundColor: theme.primary, paddingVertical: 20, borderRadius: 17, alignItems: 'center', shadowColor: theme.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.09, shadowRadius: 10, elevation: 8 },
    createButtonText: { color: theme.onPrimary, fontSize: 15, fontFamily: 'Manrope_700Bold', letterSpacing: 0.5 },
    hideMusclesButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 16 },
    hideMusclesText: { color: theme.textSecondary, fontSize: 11, fontFamily: 'Manrope_700Bold', letterSpacing: 0.5 }
});
