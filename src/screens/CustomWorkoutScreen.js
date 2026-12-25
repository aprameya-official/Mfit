import React, { useMemo, useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Dimensions, TextInput, Modal, FlatList, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import CustomText from '../components/CustomText';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeExerciseDB } from '../services/exerciseDbService';
import { useOnboarding } from '../context/OnboardingContext';
import { getMuscleIcon } from '../utils/muscleImages';

export default function CustomWorkoutScreen({ navigation }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { updatePrefs } = useOnboarding();

    const [workoutName, setWorkoutName] = useState('My Custom Workout');
    const [exercises, setExercises] = useState([]);
    
    // Search Modal State
    const [isSearchVisible, setIsSearchVisible] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [exerciseDb, setExerciseDb] = useState([]);
    const [filteredExercises, setFilteredExercises] = useState([]);
    const [isLoadingDb, setIsLoadingDb] = useState(false);

    useEffect(() => {
        const loadDb = async () => {
            setIsLoadingDb(true);
            const db = await initializeExerciseDB();
            if (db && Array.isArray(db)) {
                setExerciseDb(db);
                setFilteredExercises(db);
            }
            setIsLoadingDb(false);
        };
        loadDb();
    }, []);

    useEffect(() => {
        if (!searchQuery.trim()) {
            setFilteredExercises(exerciseDb);
            return;
        }
        const q = searchQuery.toLowerCase();
        const results = exerciseDb.filter(ex => ex.name.toLowerCase().includes(q) || ex.target.toLowerCase().includes(q));
        setFilteredExercises(results);
    }, [searchQuery, exerciseDb]);

    const handleAddExercise = (ex) => {
        setExercises([...exercises, {
            name: ex.name,
            sets: 3,
            reps: 12,
            rest: '60 Sec',
            muscleGroup: ex.bodyPart,
            gifUrl: ex.gifUrl || null,
            exerciseDbData: ex
        }]);
        setIsSearchVisible(false);
        setSearchQuery('');
    };

    const handleSaveAndStart = () => {
        if (exercises.length === 0) {
            alert('Add at least one exercise to save the workout.');
            return;
        }
        
        const customWorkout = {
            title: workoutName,
            exercises: exercises
        };
        
        // Navigate directly to session
        navigation.navigate('ActiveSession', { workout: customWorkout });
    };

    return (
        <View style={styles.container}>
            <SafeAreaView style={{ flex: 1 }} edges={['top']}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconButton}>
                        <Ionicons name="chevron-back" size={24} color={theme.textPrimary} />
                    </TouchableOpacity>
                    <CustomText style={styles.headerTitle}>Custom Workout</CustomText>
                    <View style={{ width: 44 }} />
                </View>

                <ScrollView contentContainerStyle={styles.content}>
                    <View style={styles.nameContainer}>
                        <CustomText style={styles.label}>Workout Name</CustomText>
                        <TextInput
                            style={styles.input}
                            value={workoutName}
                            onChangeText={setWorkoutName}
                            placeholderTextColor={theme.textTertiary}
                        />
                    </View>

                    <CustomText style={styles.sectionTitle}>EXERCISES</CustomText>

                    {exercises.length === 0 ? (
                        <View style={styles.emptyState}>
                            <Ionicons name="barbell-outline" size={48} color={theme.textTertiary} />
                            <CustomText style={styles.emptyText}>No exercises added yet.</CustomText>
                            <CustomText style={styles.emptySub}>Build your perfect workout by adding exercises from the library.</CustomText>
                        </View>
                    ) : (
                        <View style={styles.exerciseList}>
                            {exercises.map((ex, index) => (
                                <View key={index} style={styles.exerciseRow}>
                                    <View style={styles.exInfo}>
                                        <CustomText style={styles.exName}>{ex.name}</CustomText>
                                        <CustomText style={styles.exMeta}>{ex.sets} Sets • {ex.reps} Reps</CustomText>
                                    </View>
                                    <TouchableOpacity onPress={() => {
                                        const newEx = [...exercises];
                                        newEx.splice(index, 1);
                                        setExercises(newEx);
                                    }} style={styles.removeBtn}>
                                        <Ionicons name="trash-outline" size={20} color="#EF5350" />
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </View>
                    )}

                    <TouchableOpacity style={styles.addButton} onPress={() => setIsSearchVisible(true)}>
                        <Ionicons name="add" size={24} color={theme.primary} />
                        <CustomText style={styles.addButtonText}>ADD EXERCISE</CustomText>
                    </TouchableOpacity>
                </ScrollView>

                <View style={styles.footer}>
                    <TouchableOpacity style={[styles.primaryButton, exercises.length === 0 && { opacity: 0.5 }]} disabled={exercises.length === 0} onPress={handleSaveAndStart}>
                        <CustomText style={styles.primaryButtonText}>SAVE & START WORKOUT</CustomText>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>

            {/* SEARCH MODAL */}
            <Modal visible={isSearchVisible} animationType="slide" presentationStyle="pageSheet">
                <View style={[styles.modalContainer, { backgroundColor: theme.background }]}>
                    <View style={styles.modalHeader}>
                        <TouchableOpacity onPress={() => setIsSearchVisible(false)} style={styles.modalClose}>
                            <Ionicons name="close" size={24} color={theme.textPrimary} />
                        </TouchableOpacity>
                        <CustomText style={styles.modalTitle}>Add Exercise</CustomText>
                        <View style={{ width: 40 }} />
                    </View>
                    
                    <View style={styles.searchContainer}>
                        <Ionicons name="search" size={20} color={theme.textSecondary} style={styles.searchIcon} />
                        <TextInput
                            style={[styles.searchInput, { color: theme.textPrimary }]}
                            placeholder={isLoadingDb ? "Loading exercises..." : "Search exercises or muscles..."}
                            placeholderTextColor={theme.textTertiary}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            editable={!isLoadingDb}
                        />
                        {searchQuery.length > 0 && (
                            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearBtn}>
                                <Ionicons name="close-circle" size={20} color={theme.textSecondary} />
                            </TouchableOpacity>
                        )}
                    </View>

                    <FlatList
                        data={filteredExercises}
                        keyExtractor={(item) => item.id.toString()}
                        contentContainerStyle={styles.searchList}
                        initialNumToRender={20}
                        maxToRenderPerBatch={20}
                        windowSize={5}
                        removeClippedSubviews={true}
                        renderItem={({ item }) => (
                            <TouchableOpacity style={styles.searchItem} onPress={() => handleAddExercise(item)}>
                                <View style={styles.searchItemIcon}>
                                    <Image source={{ uri: getMuscleIcon(item.bodyPart) }} style={{ width: 24, height: 24, tintColor: theme.primary }} />
                                </View>
                                <View style={styles.searchItemInfo}>
                                    <CustomText style={styles.searchItemName}>{item.name}</CustomText>
                                    <CustomText style={styles.searchItemTarget}>{item.target.toUpperCase()} • {item.equipment.toUpperCase()}</CustomText>
                                </View>
                                <Ionicons name="add-circle-outline" size={24} color={theme.primary} />
                            </TouchableOpacity>
                        )}
                        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: theme.border }} />}
                        ListEmptyComponent={() => (
                            <CustomText style={{ color: theme.textTertiary, textAlign: 'center', marginTop: 40 }}>No exercises found.</CustomText>
                        )}
                    />
                </View>
            </Modal>
        </View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
    iconButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: theme.surface, alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 18, fontFamily: 'Manrope_700Bold', color: theme.textPrimary },
    content: { padding: 20, paddingBottom: 100 },
    nameContainer: { marginBottom: 32 },
    label: { fontSize: 12, fontFamily: 'Manrope_700Bold', color: theme.textSecondary, marginBottom: 8, letterSpacing: 1 },
    input: { backgroundColor: theme.surface, borderRadius: 16, padding: 16, fontSize: 18, fontFamily: 'Manrope_600SemiBold', color: theme.textPrimary, borderWidth: 1, borderColor: theme.border },
    sectionTitle: { fontSize: 12, fontFamily: 'Manrope_700Bold', color: theme.textSecondary, marginBottom: 16, letterSpacing: 1 },
    emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, backgroundColor: theme.surface, borderRadius: 24, borderWidth: 1, borderColor: theme.border, borderStyle: 'dashed' },
    emptyText: { fontSize: 18, fontFamily: 'Manrope_600SemiBold', color: theme.textPrimary, marginTop: 16 },
    emptySub: { fontSize: 14, fontFamily: 'Manrope_400Regular', color: theme.textSecondary, textAlign: 'center', marginTop: 8, paddingHorizontal: 32 },
    addButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: theme.primary + '15', paddingVertical: 16, borderRadius: 20, marginTop: 24, borderWidth: 1, borderColor: theme.primary + '30' },
    addButtonText: { color: theme.primary, fontSize: 14, fontFamily: 'Manrope_700Bold', marginLeft: 8 },
    footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20, backgroundColor: theme.background, borderTopWidth: 1, borderColor: theme.border },
    primaryButton: { backgroundColor: theme.primary, paddingVertical: 18, borderRadius: 30, alignItems: 'center' },
    primaryButtonText: { color: theme.onPrimary, fontSize: 16, fontFamily: 'Manrope_700Bold' },
    exerciseList: { gap: 12 },
    exerciseRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: theme.surface, borderRadius: 16, borderWidth: 1, borderColor: theme.border },
    exInfo: { flex: 1 },
    exName: { fontSize: 16, fontFamily: 'Manrope_600SemiBold', color: theme.textPrimary, marginBottom: 4, textTransform: 'capitalize' },
    exMeta: { fontSize: 13, fontFamily: 'Manrope_400Regular', color: theme.textSecondary },
    removeBtn: { padding: 8 },
    
    // Modal Styles
    modalContainer: { flex: 1 },
    modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderColor: theme.border },
    modalClose: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
    modalTitle: { fontSize: 18, fontFamily: 'Manrope_700Bold', color: theme.textPrimary },
    searchContainer: { flexDirection: 'row', alignItems: 'center', margin: 20, paddingHorizontal: 16, backgroundColor: theme.surface, borderRadius: 16, borderWidth: 1, borderColor: theme.border, height: 50 },
    searchIcon: { marginRight: 12 },
    searchInput: { flex: 1, fontSize: 16, fontFamily: 'Manrope_400Regular' },
    clearBtn: { padding: 4 },
    searchList: { paddingHorizontal: 20, paddingBottom: 40 },
    searchItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16 },
    searchItemIcon: { width: 48, height: 48, borderRadius: 12, backgroundColor: theme.surface, alignItems: 'center', justifyContent: 'center', marginRight: 16, borderWidth: 1, borderColor: theme.border },
    searchItemInfo: { flex: 1 },
    searchItemName: { fontSize: 16, fontFamily: 'Manrope_600SemiBold', color: theme.textPrimary, marginBottom: 4, textTransform: 'capitalize' },
    searchItemTarget: { fontSize: 12, fontFamily: 'Manrope_400Regular', color: theme.textSecondary }
});
