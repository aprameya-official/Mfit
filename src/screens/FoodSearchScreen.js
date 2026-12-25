import {useLocalKey} from '../context/local'
import {aiAvailable} from '../services/geminiService'
import {dayKey} from '../utils/training'
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import CustomText from '../components/CustomText';
import { View, StyleSheet, TextInput, TouchableOpacity, FlatList, Dimensions, Alert, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useTheme } from '../context/ThemeContext';
import { useFoodLog } from '../context/FoodLogContext';
import { useOnboarding } from '../context/OnboardingContext';
import FOOD_DATABASE, { searchFoods, FOOD_CATEGORIES, loadCustomFoods, addCustomFood } from '../data/foodDatabase';
import { analyzeFood, generateSmartSwaps } from '../services/geminiService';

const { width } = Dimensions.get('window');

const SERVING_OPTIONS = [
    { label: '½ serving', multiplier: 0.5 },
    { label: '1 serving', multiplier: 1 },
    { label: '1½ servings', multiplier: 1.5 },
    { label: '2 servings', multiplier: 2 },
    { label: 'Custom (g)', multiplier: null },
];

export default function FoodSearchScreen({ navigation, route }) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const mealSlot = route.params?.mealSlot || 'snack';
    const date = route.params?.date || dayKey(new Date());
    const swapId = route.params?.swapId || null;
    const swapFoodObj = route.params?.swapFoodObj || null;

    // Manage suggestions in state since we might fetch them asynchronously
    const [aiSuggestions, setAiSuggestions] = useState(route.params?.aiSuggestions || []);

    const { logFood, swapFood } = useFoodLog();
    const { prefs } = useOnboarding();

    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('all');
    const [tab, setTab] = useState((aiSuggestions.length > 0 || (swapFoodObj && aiAvailable())) ? 'suggested' : 'search');
    const [selectedFood, setSelectedFood] = useState(null);
    const [selectedServing, setSelectedServing] = useState(1); // index
    const [customGrams, setCustomGrams] = useState('100');
    const [aiSearching, setAiSearching] = useState(false);
    const [aiResult, setAiResult] = useState(null);
    const foodKey=useLocalKey('customFoods')
    const [customFoods,setCustomFoods]=useState([])
    const [smartSwapLoading, setSmartSwapLoading] = useState(false);

    // Fetch smart swaps on mount if a swap object was provided
    useEffect(() => {
        if (aiAvailable() && swapFoodObj && aiSuggestions.length === 0) {
            let isMounted = true;
            const fetchSwaps = async () => {
                setSmartSwapLoading(true);
                try {
                    const swaps = await generateSmartSwaps(swapFoodObj, prefs);
                    if (isMounted) setAiSuggestions(swaps);
                } catch (error) {
                    console.error('Swap generation failed:', error);
                    if (isMounted) {
                        setAiSuggestions([]);
                        setTab('search'); // Switch to search tab so they can manually find a food
                        Alert.alert('AI Error', 'Failed to generate personalized smart swaps. You can still search for foods manually.');
                    }
                } finally {
                    if (isMounted) setSmartSwapLoading(false);
                }
            };
            fetchSwaps();
            return () => { isMounted = false; };
        }
    }, [swapFoodObj, prefs]);

    // Load custom foods from cache on mount
    useEffect(() => {
        loadCustomFoods(foodKey).then(setCustomFoods);
    }, []);

    const results = useMemo(() => {
        if (tab === 'suggested') {
            if (!query.trim()) return aiSuggestions;
            const q = query.toLowerCase().trim();
            return aiSuggestions.filter(f => f.name.toLowerCase().includes(q));
        }
        return searchFoods(query,category,customFoods);
    }, [query, category, tab, aiSuggestions,customFoods]);

    const handleSelectFood = useCallback((food) => {
        setSelectedFood(food);
        setSelectedServing(1);
        setCustomGrams('100');
    }, []);

    const handleAISearch = useCallback(async () => {
        if (!query.trim()) return;
        setAiSearching(true);
        setAiResult(null);
        try {
            const food = await analyzeFood(query.trim());
            setAiResult(food);
            // Save to custom foods cache for future searches
            setCustomFoods(await addCustomFood(foodKey,food,customFoods));
        } catch (error) {
            Alert.alert('AI Search Failed', 'Could not analyze this food. Please try again.');
            console.warn('[FoodSearch] AI error:', error.message);
        } finally {
            setAiSearching(false);
        }
    }, [query,customFoods]);

    const getMultiplier = () => {
        const opt = SERVING_OPTIONS[selectedServing];
        if (opt.multiplier !== null) return opt.multiplier;
        const g = parseFloat(customGrams) || 100;
        return g / 100;
    };

    const warnings = useMemo(() => {
        if (!selectedFood) return [];
        let mult = 1;
        const opt = SERVING_OPTIONS[selectedServing];
        if (opt.multiplier !== null) mult = opt.multiplier;
        else mult = (parseFloat(customGrams) || 100) / 100;

        const sugar = (selectedFood.sugar || 0) * mult;
        const sodium = (selectedFood.sodium || 0) * mult;
        const warns = [];
        if (sugar > 12) warns.push(`High Sugar (${Math.round(sugar)}g)`);
        if (sodium >= 400) warns.push(`High Sodium (${Math.round(sodium)}mg)`);
        if (selectedFood.harmfulIngredients && Array.isArray(selectedFood.harmfulIngredients)) {
            warns.push(...selectedFood.harmfulIngredients);
        }
        return [...new Set(warns)]; // ensure no duplicates
    }, [selectedFood, selectedServing, customGrams]);

    const handleConfirm = useCallback(() => {
        if (!selectedFood) return;
        const mult = getMultiplier();
        const entry = {
            date,
            mealSlot,
            name: selectedFood.name,
            calories: Math.round(selectedFood.calories * mult),
            protein: Math.round(selectedFood.protein * mult),
            carbs: Math.round(selectedFood.carbs * mult),
            fat: Math.round(selectedFood.fat * mult),
            fiber: Math.round((selectedFood.fiber || 0) * mult * 10) / 10,
            sugar: Math.round((selectedFood.sugar || 0) * mult * 10) / 10,
            sodium: Math.round((selectedFood.sodium || 0) * mult),
            calcium: Math.round((selectedFood.calcium || 0) * mult),
            vitaminD: Math.round((selectedFood.vitaminD || 0) * mult),
            vitaminC: Math.round((selectedFood.vitaminC || 0) * mult * 10) / 10,
            iron: Math.round((selectedFood.iron || 0) * mult * 10) / 10,
            potassium: Math.round((selectedFood.potassium || 0) * mult),
            magnesium: Math.round((selectedFood.magnesium || 0) * mult),
            zinc: Math.round((selectedFood.zinc || 0) * mult * 10) / 10,
            harmfulIngredients: selectedFood.harmfulIngredients || [],
            servingSize: SERVING_OPTIONS[selectedServing].label === 'Custom (g)' ? `${customGrams}g` : SERVING_OPTIONS[selectedServing].label,
            isAISuggested: tab === 'suggested',
        };

        if (swapId) {
            swapFood(swapId, date, entry);
        } else {
            logFood(entry);
        }
        navigation.goBack();
    }, [selectedFood, selectedServing, customGrams, date, mealSlot, swapId, logFood, swapFood, navigation, tab]);

    const renderFoodItem = useCallback(({ item }) => {
        const isSelected = selectedFood?.name === item.name;
        return (
            <TouchableOpacity
                style={[styles.foodRow, isSelected && styles.foodRowSelected]}
                activeOpacity={0.7}
                onPress={() => handleSelectFood(item)}
            >
                <View style={[styles.foodIconWrap, { backgroundColor: isSelected ? 'rgba(57,255,20,0.15)' : theme.surface }]}>
                    <Ionicons name={item.icon || 'restaurant'} size={18} color={isSelected ? theme.primary : theme.textSecondary} />
                </View>
                <View style={styles.foodInfo}>
                    <CustomText style={styles.foodName} numberOfLines={1}>{item.name}</CustomText>
                    <View style={styles.foodMacroRow}>
                        <CustomText style={styles.foodMacro}>P:{item.protein}g</CustomText>
                        <CustomText style={styles.foodMacroDot}>•</CustomText>
                        <CustomText style={styles.foodMacro}>C:{item.carbs}g</CustomText>
                        <CustomText style={styles.foodMacroDot}>•</CustomText>
                        <CustomText style={styles.foodMacro}>F:{item.fat}g</CustomText>
                    </View>
                </View>
                <View style={styles.foodCalWrap}>
                    <CustomText style={[styles.foodCal, isSelected && { color: theme.primary }]}>{item.calories}</CustomText>
                    <CustomText style={styles.foodCalUnit}>kcal</CustomText>
                </View>
            </TouchableOpacity>
        );
    }, [selectedFood, handleSelectFood]);

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <SafeAreaView edges={['top']} style={{ flex: 1 }}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                        <Ionicons name="chevron-back" size={22} color={theme.textPrimary} />
                    </TouchableOpacity>
                    <CustomText style={styles.title}>{swapId ? 'Swap Food' : 'Add Food'}</CustomText>
                    <View style={{ width: 40 }} />
                </View>

                {/* Search Bar */}
                <View style={styles.searchBar}>
                    <Ionicons name="search" size={18} color={theme.textTertiary} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search foods..."
                        placeholderTextColor={theme.textTertiary}
                        value={query}
                        onChangeText={(text) => {
                            setQuery(text);
                            setAiResult(null);
                            if (text.length > 0 && tab !== 'search') {
                                setTab('search');
                            }
                        }}
                        autoCorrect={false}
                    />
                    {query.length > 0 && (
                        <TouchableOpacity onPress={() => {
                            setQuery('');
                            setAiResult(null);
                        }}>
                            <Ionicons name="close-circle" size={18} color={theme.textTertiary} />
                        </TouchableOpacity>
                    )}
                </View>

                {/* Tabs */}
                <View style={styles.tabRow}>
                    {(aiSuggestions.length > 0 || smartSwapLoading) && (
                        <TouchableOpacity style={[styles.tabBtn, tab === 'suggested' && styles.tabBtnActive]} onPress={() => setTab('suggested')}>
                            <CustomText style={[styles.tabText, tab === 'suggested' && styles.tabTextActive]}>AI SUGGESTED</CustomText>
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity style={[styles.tabBtn, tab === 'search' && styles.tabBtnActive]} onPress={() => setTab('search')}>
                        <CustomText style={[styles.tabText, tab === 'search' && styles.tabTextActive]}>ALL FOODS</CustomText>
                    </TouchableOpacity>
                </View>

                {/* Category pills (only for search tab) */}
                {tab === 'search' && (
                    <FlatList
                        data={FOOD_CATEGORIES}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        keyExtractor={i => i.key}
                        style={styles.catList}
                        contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 4, paddingBottom: 12 }}
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                style={[styles.catPill, category === item.key && styles.catPillActive]}
                                onPress={() => setCategory(item.key)}
                            >
                                <Ionicons name={item.icon} size={14} color={category === item.key ? theme.onPrimary : theme.textSecondary} />
                                <CustomText style={[styles.catText, category === item.key && styles.catTextActive]}>{item.label}</CustomText>
                            </TouchableOpacity>
                        )}
                    />
                )}

                {/* Results */}
                <FlatList
                    data={results}
                    keyExtractor={(item, idx) => item.name + idx}
                    renderItem={renderFoodItem}
                    contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: selectedFood ? 260 : 100 }}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            {smartSwapLoading ? (
                                <View style={styles.loadingContainer}>
                                    <View style={styles.spinnerWrap}>
                                        <ActivityIndicator size="large" color={theme.primary} />
                                    </View>
                                    <CustomText style={styles.loadingTitle}>Analyzing Your Meal</CustomText>
                                    <CustomText style={styles.loadingSubtitle}>Finding perfect macro-matched alternatives that fit your preferences...</CustomText>

                                    {/* Skeleton items to show work is happening */}
                                    <View style={{ marginTop: 24, width: '100%', gap: 8 }}>
                                        {[1, 2, 3].map(i => (
                                            <View key={i} style={styles.skeletonRow}>
                                                <View style={styles.skeletonIcon} />
                                                <View style={styles.skeletonTextWrap}>
                                                    <View style={[styles.skeletonText, { width: '70%' }]} />
                                                    <View style={[styles.skeletonText, { width: '40%', height: 10, marginTop: 6 }]} />
                                                </View>
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            ) : aiSearching ? (
                                <>
                                    <ActivityIndicator size="large" color={theme.primary} />
                                    <CustomText style={styles.emptyText}>Analyzing "{query}" with AI...</CustomText>
                                </>
                            ) : aiResult ? (
                                <TouchableOpacity
                                    style={[styles.foodRow, styles.aiFoodRow]}
                                    activeOpacity={0.7}
                                    onPress={() => handleSelectFood(aiResult)}
                                >
                                    <View style={[styles.foodIconWrap, { backgroundColor: 'rgba(57,255,20,0.15)' }]}>
                                        <Ionicons name="sparkles" size={18} color={theme.primary} />
                                    </View>
                                    <View style={styles.foodInfo}>
                                        <CustomText style={styles.foodName} numberOfLines={1}>{aiResult.name}</CustomText>
                                        <View style={styles.foodMacroRow}>
                                            <CustomText style={styles.foodMacro}>P:{aiResult.protein}g</CustomText>
                                            <CustomText style={styles.foodMacroDot}>•</CustomText>
                                            <CustomText style={styles.foodMacro}>C:{aiResult.carbs}g</CustomText>
                                            <CustomText style={styles.foodMacroDot}>•</CustomText>
                                            <CustomText style={styles.foodMacro}>F:{aiResult.fat}g</CustomText>
                                        </View>
                                        <CustomText style={styles.aiLabel}>AI Analyzed</CustomText>
                                    </View>
                                    <View style={styles.foodCalWrap}>
                                        <CustomText style={[styles.foodCal, { color: theme.primary }]}>{aiResult.calories}</CustomText>
                                        <CustomText style={styles.foodCalUnit}>kcal</CustomText>
                                    </View>
                                </TouchableOpacity>
                            ) : query.trim().length > 1 ? (
                                <>
                                    <Ionicons name="search-outline" size={40} color={theme.textTertiary} />
                                    <CustomText style={styles.emptyText}>No foods found for "{query}"</CustomText>
                                    {aiAvailable()&&<><TouchableOpacity style={styles.aiSearchBtn} onPress={handleAISearch} activeOpacity={0.85}>
                                        <Ionicons name="sparkles" size={18} color={theme.onPrimary} />
                                        <CustomText style={styles.aiSearchText}>SEARCH WITH AI</CustomText>
                                    </TouchableOpacity>
                                    <CustomText style={styles.aiSearchHint}>AI will analyze nutritional data</CustomText></>}
                                </>
                            ) : (
                                <>
                                    <Ionicons name="search-outline" size={40} color={theme.textTertiary} />
                                    <CustomText style={styles.emptyText}>No foods found</CustomText>
                                </>
                            )}
                        </View>
                    }
                />

                {/* Portion Picker (shown when food selected) */}
                {selectedFood && (
                    <View style={styles.portionPanel}>
                        <View style={styles.portionHeader}>
                            <CustomText style={styles.portionTitle} numberOfLines={1}>{selectedFood.name}</CustomText>
                            <TouchableOpacity onPress={() => setSelectedFood(null)}>
                                <Ionicons name="close" size={20} color={theme.textSecondary} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.portionRow}>
                            {SERVING_OPTIONS.map((opt, i) => (
                                <TouchableOpacity
                                    key={i}
                                    style={[styles.servingBtn, selectedServing === i && styles.servingBtnActive]}
                                    onPress={() => setSelectedServing(i)}
                                >
                                    <CustomText style={[styles.servingText, selectedServing === i && styles.servingTextActive]}>{opt.label}</CustomText>
                                </TouchableOpacity>
                            ))}
                        </View>

                        {SERVING_OPTIONS[selectedServing].multiplier === null && (
                            <View style={styles.customRow}>
                                <TextInput
                                    style={styles.customInput}
                                    value={customGrams}
                                    onChangeText={setCustomGrams}
                                    keyboardType="numeric"
                                    placeholder="100"
                                    placeholderTextColor={theme.textTertiary}
                                />
                                <CustomText style={styles.customLabel}>grams</CustomText>
                            </View>
                        )}

                        <View style={styles.portionPreview}>
                            <View style={styles.previewItem}>
                                <CustomText style={styles.previewValue}>{Math.round(selectedFood.calories * getMultiplier())}</CustomText>
                                <CustomText style={styles.previewLabel}>kcal</CustomText>
                            </View>
                            <View style={styles.previewItem}>
                                <CustomText style={styles.previewValue}>{Math.round(selectedFood.protein * getMultiplier())}g</CustomText>
                                <CustomText style={styles.previewLabel}>Protein</CustomText>
                            </View>
                            <View style={styles.previewItem}>
                                <CustomText style={styles.previewValue}>{Math.round(selectedFood.carbs * getMultiplier())}g</CustomText>
                                <CustomText style={styles.previewLabel}>Carbs</CustomText>
                            </View>
                            <View style={styles.previewItem}>
                                <CustomText style={styles.previewValue}>{Math.round(selectedFood.fat * getMultiplier())}g</CustomText>
                                <CustomText style={styles.previewLabel}>Fat</CustomText>
                            </View>
                        </View>

                        {warnings.length > 0 && (
                            <View style={styles.warningsContainer}>
                                {warnings.map((w, i) => (
                                    <View key={i} style={styles.warningChip}>
                                        <Ionicons name="warning-outline" size={14} color="#FF7043" />
                                        <CustomText style={styles.warningText}>{w}</CustomText>
                                    </View>
                                ))}
                            </View>
                        )}

                        <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm} activeOpacity={0.85}>
                            <Ionicons name={swapId ? 'swap-horizontal' : 'add-circle'} size={20} color={theme.onPrimary} />
                            <CustomText style={styles.confirmText}>{swapId ? 'SWAP FOOD' : 'LOG FOOD'}</CustomText>
                        </TouchableOpacity>
                    </View>
                )}
            </SafeAreaView>
        </KeyboardAvoidingView>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, height: 48 },
    backBtn: { width: 40, height: 40, borderRadius: 12, backgroundColor: theme.glass, borderWidth: 1, borderColor: theme.border, alignItems: 'center', justifyContent: 'center' },
    title: { fontSize: 16, fontWeight: '700', color: theme.textPrimary },

    searchBar: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface,
        borderRadius: 16, marginHorizontal: 20, marginTop: 16, paddingHorizontal: 16,
        height: 50, borderWidth: 1, borderColor: theme.border,
    },
    searchInput: { flex: 1, color: theme.textPrimary, fontSize: 15, fontWeight: '500', marginLeft: 10 },

    tabRow: { flexDirection: 'row', paddingHorizontal: 20, marginTop: 24, gap: 10 },
    tabBtn: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 12, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border },
    tabBtnActive: { backgroundColor: theme.primary, borderColor: theme.primary },
    tabText: { fontSize: 11, fontWeight: '800', color: theme.textSecondary, letterSpacing: 0.5 },
    tabTextActive: { color: theme.onPrimary },

    catList: { flexGrow: 0, marginTop: 12, minHeight: 60 },
    catPill: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, height: 42,
        borderRadius: 21, backgroundColor: theme.surface, marginRight: 8, borderWidth: 1, borderColor: theme.border, gap: 6,
    },
    catPillActive: { backgroundColor: theme.primary, borderColor: theme.primary },
    catText: { fontSize: 13, fontWeight: '700', color: theme.textSecondary },
    catTextActive: { color: theme.onPrimary, fontWeight: '800' },

    foodRow: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface,
        borderRadius: 16, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: theme.border,
    },
    foodRowSelected: { borderColor: theme.primary, backgroundColor: 'rgba(57,255,20,0.05)' },
    foodIconWrap: {
        width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
    },
    foodInfo: { flex: 1, marginLeft: 12 },
    foodName: { fontSize: 14, fontWeight: '700', color: theme.textPrimary },
    foodMacroRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
    foodMacro: { fontSize: 11, fontWeight: '600', color: theme.textSecondary },
    foodMacroDot: { fontSize: 11, color: theme.textTertiary, marginHorizontal: 4 },
    foodCalWrap: { alignItems: 'flex-end', paddingLeft: 8 },
    foodCal: { fontSize: 18, fontWeight: '800', color: theme.textPrimary },
    foodCalUnit: { fontSize: 9, fontWeight: '700', color: theme.textTertiary, marginTop: -2 },

    emptyState: { alignItems: 'center', paddingTop: 60 },
    emptyText: { color: theme.textSecondary, fontSize: 14, marginTop: 12 },

    portionPanel: {
        position: 'absolute', bottom: 0, left: 0, right: 0,
        backgroundColor: theme.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28,
        paddingHorizontal: 24, paddingTop: 20, paddingBottom: 36,
        borderTopWidth: 1, borderColor: theme.border,
    },
    portionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    portionTitle: { fontSize: 16, fontWeight: '800', color: theme.textPrimary, flex: 1, marginRight: 12 },

    portionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
    servingBtn: {
        paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12,
        backgroundColor: theme.background, borderWidth: 1, borderColor: theme.border,
    },
    servingBtnActive: { backgroundColor: theme.primary, borderColor: theme.primary },
    servingText: { fontSize: 12, fontWeight: '700', color: theme.textSecondary },
    servingTextActive: { color: theme.onPrimary },

    customRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
    customInput: {
        width: 80, height: 44, borderRadius: 12, backgroundColor: theme.background,
        borderWidth: 1, borderColor: theme.border, color: theme.textPrimary, fontSize: 16,
        fontWeight: '700', textAlign: 'center',
    },
    customLabel: { color: theme.textSecondary, fontSize: 14, fontWeight: '600' },

    portionPreview: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16, paddingHorizontal: 4 },
    previewItem: { alignItems: 'center' },
    previewValue: { fontSize: 18, fontWeight: '800', color: theme.textPrimary },
    previewLabel: { fontSize: 10, fontWeight: '700', color: theme.textTertiary, marginTop: 2, letterSpacing: 0.3 },

    confirmBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        backgroundColor: theme.primary, borderRadius: 16, height: 52, gap: 8,
    },
    confirmText: { fontSize: 15, fontWeight: '800', color: theme.onPrimary, letterSpacing: 0.5 },

    warningsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 16 },
    warningChip: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: '#FF7043' + '15',
        paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, gap: 4,
        borderWidth: 1, borderColor: '#FF7043' + '30',
    },
    warningText: { fontSize: 11, fontWeight: '700', color: '#FF7043' },

    // AI Search styles
    aiFoodRow: { borderColor: theme.primary, backgroundColor: 'rgba(57,255,20,0.06)', width: '100%' },
    aiLabel: { fontSize: 9, fontWeight: '800', color: theme.primary, marginTop: 3, letterSpacing: 0.5, textTransform: 'uppercase' },
    aiSearchBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        backgroundColor: theme.primary, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 28,
        marginTop: 20, gap: 8,
    },
    aiSearchText: { fontSize: 14, fontWeight: '800', color: theme.onPrimary, letterSpacing: 0.5 },
    aiSearchHint: { fontSize: 11, fontWeight: '600', color: theme.textTertiary, marginTop: 8 },

    // Smart Swap Loading UI
    loadingContainer: { alignItems: 'center', width: '100%', paddingTop: 20 },
    spinnerWrap: {
        width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(57,255,20,0.05)',
        alignItems: 'center', justifyContent: 'center', marginBottom: 20,
        borderWidth: 1, borderColor: 'rgba(57,255,20,0.2)',
    },
    loadingTitle: { fontSize: 18, fontWeight: '800', color: theme.textPrimary, fontFamily: 'Manrope_700Bold', letterSpacing: -0.5 },
    loadingSubtitle: { fontSize: 13, color: theme.textSecondary, textAlign: 'center', marginTop: 8, paddingHorizontal: 20, lineHeight: 20 },
    skeletonRow: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: theme.glass,
        borderRadius: 16, padding: 14, width: '100%', borderWidth: 1, borderColor: theme.border,
    },
    skeletonIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: theme.glass },
    skeletonTextWrap: { flex: 1, marginLeft: 12, justifyContent: 'center' },
    skeletonText: { height: 14, borderRadius: 4, backgroundColor: theme.glass },
});
