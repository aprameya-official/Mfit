import {aiAvailable} from '../services/geminiService'
import React, { useState, useMemo, useEffect } from 'react';
import CustomText from '../components/CustomText';
import {
    View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, ActivityIndicator, Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { useTheme } from '../context/ThemeContext';
import { useOnboarding } from '../context/OnboardingContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { useFoodLog } from '../context/FoodLogContext';
import { usePhysiqueLog } from '../context/PhysiqueContext';
import { generateProgressInsights } from '../services/geminiService';
import Body from 'react-native-body-highlighter';

const { width } = Dimensions.get('window');
const DAY_LABELS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const DAY_LABELS_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_NAMES_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const MUSCLE_COLORS = {
    chest: '#FF7043', back: '#5C6BC0', shoulders: '#29B6F6', legs: '#66BB6A',
    arms: '#AB47BC', biceps: '#AB47BC', triceps: '#FF7043', core: '#FFCA28',
    abs: '#FFCA28', glutes: '#EF5350', hamstrings: '#66BB6A', quads: '#26A69A',
    calves: '#8D6E63', forearms: '#78909C', traps: '#5C6BC0',
};

const getLocalDateString = (d) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

export default function ProgressScreen({ navigation, route }) {
    const { prefs } = useOnboarding();
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const {
        getLogsForWeek, getLogsForMonth, getLogsForYear,
        getWeekRange, getLogsInRange,
        calculateStreak, getStats, getMuscleFrequency,
    } = useWorkoutLog();
    const { getDailyTotals, getWeightHistory, getLatestWeight } = useFoodLog();
    const { getPhysiqueHistory } = usePhysiqueLog();

    const [period, setPeriod] = useState('week');
    const [offset, setOffset] = useState(0);
    const [selectedDate, setSelectedDate] = useState(null); // null = show full period, string = filter to that date/range
    const [bodySide, setBodySide] = useState('front'); // 'front' | 'back'
    const [aiInsights, setAiInsights] = useState(null);
    const [isGeneratingInsight, setIsGeneratingInsight] = useState(false);

    // Reset date/offset when tab is pressed
    useEffect(() => {
        if (route?.params?.reset) {
            setOffset(0);
            setSelectedDate(null);
        }
    }, [route?.params?.reset]);

    // ─── Reference date based on offset and period ───
    const todayStr = getLocalDateString(new Date());
    const refDate = useMemo(() => {
        const d = new Date();
        if (period === 'week') d.setDate(d.getDate() + offset * 7);
        if (period === 'month') d.setFullYear(d.getFullYear() + offset);
        if (period === 'year') d.setFullYear(d.getFullYear() + offset * 12);
        return d;
    }, [offset, period]);

    const weekRange = useMemo(() => getWeekRange(refDate), [refDate, getWeekRange]);

    // ─── Navigation label for the calendar header ───
    const navLabel = useMemo(() => {
        if (period === 'week') {
            const s = new Date(weekRange.start);
            const e = new Date(weekRange.end);
            return `${s.getDate()} ${MONTH_NAMES[s.getMonth()]} - ${e.getDate()} ${MONTH_NAMES[e.getMonth()]}`;
        }
        if (period === 'month') {
            return `${refDate.getFullYear()}`;
        }
        const startY = refDate.getFullYear() - 5;
        return `${startY} - ${startY + 11}`;
    }, [period, refDate, weekRange]);

    // ─── Week days array (for week view) ───
    const weekDays = useMemo(() => {
        const start = new Date(weekRange.start);
        return Array.from({ length: 7 }, (_, i) => {
            const d = new Date(start);
            d.setDate(start.getDate() + i);
            const fullStr = getLocalDateString(d);
            return {
                label: DAY_LABELS[i],
                date: d.getDate(),
                full: fullStr,
                isToday: fullStr === todayStr,
                isFuture: fullStr > todayStr,
            };
        });
    }, [weekRange, todayStr]);

    // ─── Month grid array (for month view) ───
    const monthsGridView = useMemo(() => {
        if (period !== 'month') return [];
        const year = refDate.getFullYear();
        const currentMonthStr = todayStr.substring(0, 7);
        return MONTH_NAMES.map((name, i) => {
            const mStr = String(i + 1).padStart(2, '0');
            const start = `${year}-${mStr}-01`;
            const end = `${year}-${mStr}-${String(new Date(year, i + 1, 0).getDate()).padStart(2, '0')}`;
            const monthLogs = getLogsInRange(start, end);
            const isCurrent = (new Date().getFullYear() === year && new Date().getMonth() === i);
            const val = `${year}-${mStr}`;
            return { name, value: val, logCount: monthLogs.length, isCurrent, isFuture: val > currentMonthStr };
        });
    }, [period, refDate, getLogsInRange, todayStr]);

    // ─── Year grid array (for year view) ───
    const yearsGridView = useMemo(() => {
        if (period !== 'year') return [];
        const startY = refDate.getFullYear() - 5;
        const cells = [];
        const currentYear = new Date().getFullYear();
        for (let i = 0; i < 12; i++) {
            const yStr = `${startY + i}`;
            const yearLogs = getLogsInRange(`${yStr}-01-01`, `${yStr}-12-31`);
            const isCurrent = (currentYear === (startY + i));
            cells.push({ name: yStr, value: yStr, logCount: yearLogs.length, isCurrent, isFuture: (startY + i) > currentYear });
        }
        return cells;
    }, [period, refDate, getLogsInRange]);

    // ─── Period logs (ignores daily selection) ───
    const periodLogs = useMemo(() => {
        if (period === 'week') return getLogsForWeek(refDate);
        if (period === 'month') return getLogsForYear(refDate);

        const startY = refDate.getFullYear() - 5;
        const endY = startY + 11;
        return getLogsInRange(`${startY}-01-01`, `${endY}-12-31`);
    }, [period, refDate, getLogsForWeek, getLogsForYear, getLogsInRange]);

    // ─── Filtered logs (respects daily selection) ───
    const filteredLogs = useMemo(() => {
        if (selectedDate) {
            if (period === 'year') {
                return getLogsInRange(selectedDate + '-01-01', selectedDate + '-12-31');
            } else if (period === 'month') {
                const parts = selectedDate.split('-');
                const y = parts[0];
                const m = parts[1];
                const lastDay = new Date(y, m, 0).getDate();
                return getLogsInRange(selectedDate + '-01', `${selectedDate}-${lastDay}`);
            } else { // week
                return getLogsInRange(selectedDate, selectedDate);
            }
        }
        return periodLogs;
    }, [period, selectedDate, getLogsInRange, periodLogs]);

    const stats = useMemo(() => getStats(filteredLogs), [filteredLogs, getStats]);
    const streak = useMemo(() => calculateStreak(), [calculateStreak]);
    const muscles = useMemo(() => getMuscleFrequency(periodLogs), [periodLogs, getMuscleFrequency]);

    // ─── Workout dates set for calendar dots ───
    const workoutDates = useMemo(() => new Set(filteredLogs.map(l => l.date)), [filteredLogs]);

    // ─── Muscle Burn & Recovery Logic ───
    const bodyStatusDateStr = useMemo(() => {
        if (selectedDate && selectedDate.length === 10) return selectedDate;
        return todayStr;
    }, [selectedDate, todayStr]);

    const recentLogsForBody = useMemo(() => {
        const d = new Date(bodyStatusDateStr);
        const endStr = getLocalDateString(d);
        d.setDate(d.getDate() - 5);
        const startStr = getLocalDateString(d);
        return getLogsInRange(startStr, endStr);
    }, [bodyStatusDateStr, getLogsInRange]);

    const bodyData = useMemo(() => {
        const muscleMap = {};
        const targetD = new Date(bodyStatusDateStr);

        const mapMuscleGroupToSVG = (group) => {
            const g = group.toLowerCase().trim();
            const map = {
                'chest': ['chest'],
                'back': ['upper-back', 'lower-back', 'trapezius'],
                'shoulders': ['deltoids'],
                'arms': ['biceps', 'triceps', 'forearm'],
                'legs': ['quadriceps', 'hamstring', 'calves', 'gluteal', 'adductors'],
                'core': ['abs', 'obliques'],
                'abs': ['abs'],
                'abdominals': ['abs'],
                'full body': ['chest', 'upper-back', 'deltoids', 'quadriceps', 'hamstring', 'abs', 'biceps', 'triceps']
            };
            return map[g] || [g];
        };

        recentLogsForBody.forEach(log => {
            // Strictly compare YYYY-MM-DD strings instead of raw JS Dates which shift by timezone
            if (log.date > bodyStatusDateStr) return; // Future

            let diffDays = 0;
            if (log.date === bodyStatusDateStr) {
                diffDays = 0;
            } else {
                const targetD = new Date(bodyStatusDateStr + 'T00:00:00');
                const logD = new Date(log.date + 'T00:00:00');
                diffDays = Math.floor((targetD - logD) / (1000 * 60 * 60 * 24));
            }

            let intensity = 0;
            if (diffDays <= 1) intensity = 3; // Sore (0-1 days ago)
            else if (diffDays <= 3) intensity = 2; // Recovering (2-3 days ago)
            else if (diffDays <= 5) intensity = 1; // Ready (4-5 days ago)

            if (intensity > 0 && log.muscleGroups) {
                log.muscleGroups.forEach(slug => {
                    const svgMuscles = mapMuscleGroupToSVG(slug);
                    svgMuscles.forEach(m => {
                        muscleMap[m] = Math.max(muscleMap[m] || 0, intensity);
                    });
                });
            }
        });

        return Object.keys(muscleMap).map(slug => ({
            slug,
            intensity: muscleMap[slug]
        }));
    }, [recentLogsForBody, bodyStatusDateStr]);

    // ─── Chart Data (Adapts to period and selection) ───
    const chartData = useMemo(() => {
        if (period === 'year' && (!selectedDate || selectedDate.length === 4)) {
            // View: 12 months block
            const yearStr = selectedDate || refDate.getFullYear().toString();
            return MONTH_NAMES.map((name, i) => {
                const mStr = String(i + 1).padStart(2, '0');
                const logs = filteredLogs.filter(l => l.date.startsWith(`${yearStr}-${mStr}`));
                return { label: name.slice(0, 1), value: logs.reduce((s, l) => s + (l.durationMin || 0), 0), isActive: logs.length > 0 };
            });
        }
        if (period === 'month' || (period === 'year' && selectedDate && selectedDate.length === 7)) {
            // View: 4-5 weeks of a month
            const parts = selectedDate ? selectedDate.split('-') : [refDate.getFullYear(), refDate.getMonth() + 1];
            const labels = ['W1', 'W2', 'W3', 'W4', 'W5'];
            const data = [0, 0, 0, 0, 0];
            filteredLogs.forEach(l => {
                const day = parseInt(l.date.split('-')[2], 10);
                const w = Math.min(Math.floor((day - 1) / 7), 4);
                data[w] += (l.durationMin || 0);
            });
            return labels.map((lbl, i) => ({ label: lbl, value: data[i], isActive: data[i] > 0 }));
        }

        // View: Week days (7 days)
        return weekDays.map(day => {
            const dayLogs = filteredLogs.filter(l => l.date === day.full);
            return { label: day.label.slice(0, 1), value: dayLogs.reduce((s, l) => s + (l.durationMin || 0), 0), isActive: dayLogs.length > 0 };
        });
    }, [period, filteredLogs, refDate, weekDays, selectedDate]);

    const maxChartVal = Math.max(...chartData.map(d => d.value), 1);

    // ─── Top exercises ───
    const topExercises = useMemo(() => {
        const freq = {};
        const workoutPlan = prefs?.generatedPlan?.workoutPlan || [];
        const loc = prefs?.location || 'large_gym';

        periodLogs.forEach(l => {
            if (l.exercisesList && Array.isArray(l.exercisesList) && l.exercisesList.length > 0) {
                l.exercisesList.forEach(ex => {
                    const name = (ex.locationAlternatives && ex.locationAlternatives[loc]) || ex.name || 'Exercise';
                    freq[name] = (freq[name] || 0) + 1;
                });
            } else {
                // Fallback for old logs: match workoutName against the active AI plan to extract exercises
                const matchedDay = workoutPlan.find(d => d.title === l.workoutName);
                if (matchedDay && matchedDay.exercises) {
                    matchedDay.exercises.forEach(ex => {
                        const name = (ex.locationAlternatives && ex.locationAlternatives[loc]) || ex.name || 'Exercise';
                        freq[name] = (freq[name] || 0) + 1;
                    });
                } else {
                    const name = l.workoutName || 'Workout';
                    freq[name] = (freq[name] || 0) + 1;
                }
            }
        });
        return Object.entries(freq)
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);
    }, [periodLogs, prefs]);

    const userWeight = prefs?.weight || 0;

    // ─── Weekly Summary (This week vs Last week) ───
    const weeklySummary = useMemo(() => {
        const thisWeekLogs = getLogsForWeek(new Date());
        const lastWeekDate = new Date();
        lastWeekDate.setDate(lastWeekDate.getDate() - 7);
        const lastWeekLogs = getLogsForWeek(lastWeekDate);
        const thisStats = getStats(thisWeekLogs);
        const lastStats = getStats(lastWeekLogs);
        // Nutrition: avg calories this week
        const today = new Date();
        let thisWeekCals = 0, thisWeekDays = 0;
        let lastWeekCals = 0, lastWeekDays = 0;
        for (let i = 0; i < 7; i++) {
            const d1 = new Date(today); d1.setDate(d1.getDate() - i);
            const d1s = getLocalDateString(d1);
            const t1 = getDailyTotals(d1s);
            if (t1.calories > 0) { thisWeekCals += t1.calories; thisWeekDays++; }
            const d2 = new Date(today); d2.setDate(d2.getDate() - 7 - i);
            const d2s = getLocalDateString(d2);
            const t2 = getDailyTotals(d2s);
            if (t2.calories > 0) { lastWeekCals += t2.calories; lastWeekDays++; }
        }
        return {
            thisWorkouts: thisStats.workouts, lastWorkouts: lastStats.workouts,
            thisMinutes: thisStats.minutes, lastMinutes: lastStats.minutes,
            thisAvgCal: thisWeekDays > 0 ? Math.round(thisWeekCals / thisWeekDays) : 0,
            lastAvgCal: lastWeekDays > 0 ? Math.round(lastWeekCals / lastWeekDays) : 0,
        };
    }, [getLogsForWeek, getStats, getDailyTotals]);

    // ─── Nutrition Progress (last 7 days) ───
    const nutritionData = useMemo(() => {
        const today = new Date();
        const days = [];
        let totalCal = 0, totalP = 0, totalC = 0, totalF = 0, activeDays = 0;
        for (let i = 6; i >= 0; i--) {
            const d = new Date(today); d.setDate(d.getDate() - i);
            const ds = getLocalDateString(d);
            const t = getDailyTotals(ds);
            const dayLabel = DAY_LABELS[d.getDay() === 0 ? 6 : d.getDay() - 1].slice(0, 1);
            days.push({ label: dayLabel, calories: t.calories, protein: t.protein, carbs: t.carbs, fat: t.fat });
            if (t.calories > 0) {
                totalCal += t.calories; totalP += t.protein; totalC += t.carbs; totalF += t.fat;
                activeDays++;
            }
        }
        const avgCal = activeDays > 0 ? Math.round(totalCal / activeDays) : 0;
        const avgP = activeDays > 0 ? Math.round(totalP / activeDays) : 0;
        const avgC = activeDays > 0 ? Math.round(totalC / activeDays) : 0;
        const avgF = activeDays > 0 ? Math.round(totalF / activeDays) : 0;
        const macroTotal = avgP + avgC + avgF;
        return {
            days, avgCal, avgP, avgC, avgF,
            pctP: macroTotal > 0 ? Math.round((avgP / macroTotal) * 100) : 0,
            pctC: macroTotal > 0 ? Math.round((avgC / macroTotal) * 100) : 0,
            pctF: macroTotal > 0 ? Math.round((avgF / macroTotal) * 100) : 0,
        };
    }, [getDailyTotals]);

    // ─── Exercise PRs (per-exercise weight records with improvement %) ───
    // ─── Exercise PRs (per-exercise weight records with improvement %) ───
    const exercisePRs = useMemo(() => {
        const allLogs = getLogsInRange('2020-01-01', todayStr);
        const loc = prefs?.location || 'large_gym';
        // Track per-exercise total weight over time
        const exerciseHistory = {}; // { name: [{ date, weight }] }
        allLogs.forEach(l => {
            if (l.exercisesList && Array.isArray(l.exercisesList) && l.exercisesList.length > 0) {
                l.exercisesList.forEach(ex => {
                    const name = (ex.locationAlternatives && ex.locationAlternatives[loc]) || ex.name || 'Exercise';

                    // Find the max weight lifted in any set for this exercise in this session
                    let maxSetWeight = 0;
                    if (ex.sets && Array.isArray(ex.sets)) {
                        ex.sets.forEach(set => {
                            const w = parseFloat(set.weight) || 0;
                            if (w > maxSetWeight) maxSetWeight = w;
                        });
                    }

                    // Strict PR logic: We only count the heaviest single lift
                    const finalWeight = maxSetWeight;

                    if (finalWeight > 0) {
                        if (!exerciseHistory[name]) exerciseHistory[name] = [];
                        exerciseHistory[name].push({ date: l.date, weight: finalWeight });
                    }
                });
            }
        });

        // Get top PRs with improvement
        return Object.entries(exerciseHistory)
            .map(([name, records]) => {
                records.sort((a, b) => a.date.localeCompare(b.date));
                const maxWeight = Math.max(...records.map(r => r.weight));
                const firstWeight = records[0]?.weight || 0;
                const improvement = firstWeight > 0 && maxWeight > firstWeight
                    ? Math.round(((maxWeight - firstWeight) / firstWeight) * 100)
                    : 0;
                return { name, maxWeight, improvement, sessions: records.length };
            })
            .filter(pr => pr.maxWeight > 0)
            .sort((a, b) => b.maxWeight - a.maxWeight) // Sort by absolute heaviest weight
            .slice(0, 5);
    }, [getLogsInRange, todayStr, prefs]);

    // ─── Detailed Muscle Recovery Data (per-muscle % with status) ───
    const muscleDetailData = useMemo(() => {
        const muscleInfo = {};
        recentLogsForBody.forEach(log => {
            if (log.date > bodyStatusDateStr) return;

            let diffDays = 0;
            if (log.date === bodyStatusDateStr) {
                diffDays = 0;
            } else {
                const targetD = new Date(bodyStatusDateStr + 'T00:00:00');
                const logD = new Date(log.date + 'T00:00:00');
                diffDays = Math.floor((targetD - logD) / (1000 * 60 * 60 * 24));
            }
            if (log.muscleGroups) {
                log.muscleGroups.forEach(slug => {
                    const existing = muscleInfo[slug];
                    if (!existing || diffDays < existing.daysSince) {
                        muscleInfo[slug] = { daysSince: diffDays };
                    }
                });
            }
        });
        // Burn intensity: 0 days = 100% burn, 1 day = 75% burn, 2 days = 50%, 3 days = 25%, 4+ = recovered
        return Object.entries(muscleInfo)
            .map(([slug, info]) => {
                const burnPct = Math.max(0, 100 - Math.round((info.daysSince / 4) * 100));
                let status, color;
                if (info.daysSince <= 1) { status = 'Burning'; color = '#FF3B30'; }
                else if (info.daysSince <= 3) { status = 'Recovering'; color = '#FF9500'; }
                else { status = 'Recovered'; color = theme.primary; }
                const barPct = status === 'Recovered' ? 100 : burnPct;
                return { slug, name: slug.charAt(0).toUpperCase() + slug.slice(1), barPct, status, color, daysSince: info.daysSince };
            })
            .sort((a, b) => b.barPct - a.barPct);
    }, [recentLogsForBody, bodyStatusDateStr]);

    // ─── Volume History (weekly total weight lifted, last 8 weeks) ───
    const volumeHistory = useMemo(() => {
        const weeks = [];
        for (let w = 7; w >= 0; w--) {
            const refDate = new Date();
            refDate.setDate(refDate.getDate() - w * 7);
            const range = getWeekRange(refDate);
            const weekLogs = getLogsInRange(range.start, range.end);
            const totalVol = weekLogs.reduce((s, l) => s + (l.weightLifted || 0), 0);
            const totalSessions = weekLogs.length;
            weeks.push({ label: w === 0 ? 'Now' : `${w}w`, volume: totalVol, sessions: totalSessions });
        }
        return weeks;
    }, [getLogsInRange, getWeekRange]);

    // ─── Body Composition Insights ───
    const bodyInsights = useMemo(() => {
        const weight = getLatestWeight(prefs?.weight || 70);
        const heightCm = prefs?.height || 170;
        const age = prefs?.age || 25;
        const gender = prefs?.gender || 'male';
        const heightM = heightCm / 100;
        const bmi = (weight / (heightM * heightM)).toFixed(1);
        let bmiCategory = 'Normal';
        if (bmi < 18.5) bmiCategory = 'Underweight';
        else if (bmi >= 25 && bmi < 30) bmiCategory = 'Overweight';
        else if (bmi >= 30) bmiCategory = 'Obese';
        // Mifflin-St Jeor TDEE estimate
        let bmr = gender === 'female'
            ? 10 * weight + 6.25 * heightCm - 5 * age - 161
            : 10 * weight + 6.25 * heightCm - 5 * age + 5;
        const activityLevel = prefs?.activityLevel || 'Moderate';
        const multipliers = { 'Sedentary': 1.2, 'Light': 1.375, 'Moderate': 1.55, 'Very Active': 1.725, 'Athlete': 1.9 };
        const tdee = Math.round(bmr * (multipliers[activityLevel] || 1.55));
        // Total weight lifted all time
        const allLogs = getLogsInRange('2020-01-01', todayStr);
        const totalWeightLifted = allLogs.reduce((s, l) => s + (l.weightLifted || 0), 0);
        const totalWorkouts = allLogs.length;
        return { bmi, bmiCategory, tdee, totalWeightLifted, totalWorkouts };
    }, [prefs, getLogsInRange, todayStr, getLatestWeight]);

    // ─── Consistency Heatmap (last 12 weeks) ───
    const heatmapData = useMemo(() => {
        const today = new Date();
        const weeks = [];
        for (let w = 11; w >= 0; w--) {
            const week = [];
            for (let d = 0; d < 7; d++) {
                const date = new Date(today);
                date.setDate(date.getDate() - (w * 7 + (6 - d)));
                const ds = getLocalDateString(date);
                const dayLogs = getLogsInRange(ds, ds);
                week.push({ date: ds, count: dayLogs.length });
            }
            weeks.push(week);
        }
        return weeks;
    }, [getLogsInRange]);

    const weightHistoryData = useMemo(() => {
        const fullHistory = getWeightHistory();
        return fullHistory.slice(-7).map(entry => {
            const d = new Date(entry.date);
            return {
                label: DAY_LABELS[d.getDay() === 0 ? 6 : d.getDay() - 1].slice(0, 1),
                value: entry.kg,
                date: entry.date
            };
        });
    }, [getWeightHistory]);

    // ─── Physique Scan History ───
    const physiqueHistoryData = useMemo(() => {
        const fullHistory = getPhysiqueHistory() || [];
        // Sort chronologically for the chart
        const sorted = [...fullHistory].sort((a, b) => new Date(a.date) - new Date(b.date));
        return sorted;
    }, [getPhysiqueHistory]);

    const handleGenerateInsight = async () => {
        setIsGeneratingInsight(true);
        try {
            const insights = await generateProgressInsights(
                prefs,
                stats,
                weeklySummary,
                filteredLogs.slice(0, 5),
                nutritionData,
                muscles.slice(0, 5)
            );
            setAiInsights(insights);
        } catch (e) {
            console.error(e);
            setAiInsights([{ icon: '⚠️', title: 'Log More Data', detail: 'Log workouts and meals this week so the AI can give you real, personalized insights.', rating: 'warn' }]);
        } finally {
            setIsGeneratingInsight(false);
        }
    };

    const RATING_COLORS = { good: '#4CAF50', warn: '#FFC107', bad: '#FF5252' };

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <SafeAreaView style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>

                    {/* ─── Streak Cards + This Week vs Last Week ─── */}
                    <View style={styles.streakRow}>
                        <LinearGradient colors={['rgba(255,112,67,0.15)', 'rgba(255,112,67,0.02)']} style={styles.streakCard}>
                            <View style={styles.streakIconWrap}>
                                <Ionicons name="flame" size={22} color="#FF7043" />
                            </View>
                            <CustomText style={styles.streakValue}>{streak.dailyStreak}</CustomText>
                            <CustomText style={styles.streakLabel}>Daily Streak</CustomText>
                        </LinearGradient>
                        <LinearGradient colors={['rgba(255,202,40,0.15)', 'rgba(255,202,40,0.02)']} style={styles.streakCard}>
                            <View style={styles.streakIconWrap}>
                                <Ionicons name="refresh" size={22} color={theme.primary} />
                            </View>
                            <CustomText style={styles.streakValue}>{streak.weekStreak}</CustomText>
                            <CustomText style={styles.streakLabel}>Best Streak</CustomText>
                        </LinearGradient>
                    </View>


                    {/* ─── Period Toggle ─── */}
                    <View style={styles.toggleRow}>
                        {['week', 'month', 'year'].map(p => (
                            <TouchableOpacity
                                key={p}
                                style={[styles.toggleBtn, period === p && styles.toggleActive]}
                                onPress={() => { setPeriod(p); setOffset(0); setSelectedDate(null); }}
                            >
                                <CustomText style={[styles.toggleText, period === p && styles.toggleTextActive]}>
                                    {p.toUpperCase()}
                                </CustomText>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* ─── Calendar / Date Selection ─── */}
                    <View style={styles.calendarCard}>
                        <View style={styles.calNavRow}>
                            <TouchableOpacity onPress={() => { setOffset(o => o - 1); setSelectedDate(null); }}>
                                <Ionicons name="chevron-back" size={20} color={theme.textSecondary} />
                            </TouchableOpacity>
                            <CustomText style={styles.calNavLabel}>{navLabel}</CustomText>
                            <TouchableOpacity onPress={() => { setOffset(o => o + 1); setSelectedDate(null); }} disabled={offset >= 0}>
                                <Ionicons name="chevron-forward" size={20} color={offset >= 0 ? 'transparent' : theme.textSecondary} />
                            </TouchableOpacity>
                        </View>

                        {/* WEEK VIEW */}
                        {period === 'week' && (
                            <View style={styles.calDayRow}>
                                {weekDays.map((d, i) => (
                                    <TouchableOpacity
                                        key={i}
                                        style={[styles.calDay, d.isFuture && { opacity: 0.2 }]}
                                        activeOpacity={0.7}
                                        disabled={d.isFuture}
                                        onPress={() => setSelectedDate(prev => prev === d.full ? null : d.full)}
                                    >
                                        <CustomText style={styles.calDayLabel}>{d.label}</CustomText>
                                        <View style={[
                                            styles.calDateCircle,
                                            d.isToday && styles.calDateToday,
                                            workoutDates.has(d.full) && !d.isToday && !selectedDate && styles.calDateWorked,
                                            selectedDate === d.full && styles.calDateSelected,
                                        ]}>
                                            <CustomText style={[
                                                styles.calDateText,
                                                d.isToday && styles.calDateTextToday,
                                                selectedDate === d.full && styles.calDateTextSelected,
                                            ]}>{d.date}</CustomText>
                                        </View>
                                        {workoutDates.has(d.full) && (
                                            <View style={styles.calDot} />
                                        )}
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}

                        {/* MONTH VIEW — 12 month summary cards */}
                        {period === 'month' && (
                            <View style={styles.yearGrid}>
                                {monthsGridView.map((m, i) => {
                                    const isSelected = selectedDate === m.value;
                                    return (
                                        <TouchableOpacity
                                            key={i}
                                            activeOpacity={0.7}
                                            disabled={m.isFuture}
                                            onPress={() => setSelectedDate(prev => prev === m.value ? null : m.value)}
                                            style={[
                                                styles.yearMonthCell,
                                                m.isFuture && { opacity: 0.2 },
                                                m.isCurrent && !selectedDate && styles.yearMonthCurrent,
                                                m.logCount > 0 && !m.isCurrent && !isSelected && styles.yearMonthActive,
                                                isSelected && styles.calDateSelected,
                                            ]}
                                        >
                                            <CustomText style={[
                                                styles.yearMonthName,
                                                m.isCurrent && !selectedDate && { color: theme.onPrimary, fontWeight: '800' },
                                                isSelected && { color: theme.onPrimary, fontWeight: '800' },
                                            ]}>{m.name}</CustomText>
                                            {m.logCount > 0 && (
                                                <CustomText style={[
                                                    styles.yearMonthCount,
                                                    m.isCurrent && !selectedDate && { color: theme.onPrimary },
                                                    isSelected && { color: theme.onPrimary },
                                                ]}>{m.logCount}</CustomText>
                                            )}
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        )}

                        {/* YEAR VIEW — 12 year summary cards */}
                        {period === 'year' && (
                            <View style={styles.yearGrid}>
                                {yearsGridView.map((y, i) => {
                                    const isSelected = selectedDate === y.value;
                                    return (
                                        <TouchableOpacity
                                            key={i}
                                            activeOpacity={0.7}
                                            disabled={y.isFuture}
                                            onPress={() => setSelectedDate(prev => prev === y.value ? null : y.value)}
                                            style={[
                                                styles.yearMonthCell,
                                                y.isFuture && { opacity: 0.2 },
                                                y.isCurrent && !selectedDate && styles.yearMonthCurrent,
                                                y.logCount > 0 && !y.isCurrent && !isSelected && styles.yearMonthActive,
                                                isSelected && styles.calDateSelected,
                                            ]}
                                        >
                                            <CustomText style={[
                                                styles.yearMonthName,
                                                y.isCurrent && !selectedDate && { color: theme.onPrimary, fontWeight: '800' },
                                                isSelected && { color: theme.onPrimary, fontWeight: '800' },
                                                { fontSize: 13 }
                                            ]}>{y.name}</CustomText>
                                            {y.logCount > 0 && (
                                                <CustomText style={[
                                                    styles.yearMonthCount,
                                                    y.isCurrent && !selectedDate && { color: theme.onPrimary },
                                                    isSelected && { color: theme.onPrimary },
                                                ]}>{y.logCount}</CustomText>
                                            )}
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        )}
                    </View>

                    {/* ─── Stats Grid ─── */}
                    <View style={styles.statsGrid}>
                        <StatCard icon="grid" label="Workouts" value={stats.workouts} color="#5C6BC0" navigable />
                        <StatCard icon="fitness" label="Exercises" value={stats.exercises} color={theme.primary} />
                        <StatCard icon="time" label="Min" value={stats.minutes} color="#29B6F6" />
                        <StatCard icon="flame" label="Calories" value={stats.calories} color="#FF7043" />
                        <StatCard icon="repeat" label="Reps" value={stats.reps} color="#AB47BC" />
                        <StatCard icon="barbell" label="Weight" value={`${getLatestWeight(userWeight)}kg`} color="#FFCA28" />
                    </View>

                    {/* ─── Activity Chart ─── */}
                    <CustomText style={styles.sectionTitle}>Activity</CustomText>
                    <View style={styles.chartCard}>
                        <View style={styles.chartArea}>
                            {chartData.map((d, i) => {
                                const h = d.value > 0 ? Math.max(10, (d.value / maxChartVal) * 80) : 4;
                                const isActive = d.isActive;
                                return (
                                    <View key={i} style={styles.barWrap}>
                                        <View style={[styles.barOuter, { height: h + 10 }]}>
                                            <LinearGradient
                                                colors={isActive ? theme.gradient.primary : [theme.glassLight, theme.glassLight]}
                                                style={[styles.barFill, { height: h }]}
                                            />
                                        </View>
                                        <CustomText style={[styles.barDayLabel, isActive && { color: theme.primary }]}>
                                            {d.label}
                                        </CustomText>
                                    </View>
                                );
                            })}
                        </View>
                        <View style={styles.chartPeriodRow}>
                            {['WEEK', 'MONTH', 'YEAR'].map(p => (
                                <TouchableOpacity
                                    key={p}
                                    style={[styles.chartPeriodBtn, period === p.toLowerCase() && styles.chartPeriodActive]}
                                    onPress={() => { setPeriod(p.toLowerCase()); setOffset(0); setSelectedDate(null); }}
                                >
                                    <CustomText style={[styles.chartPeriodText, period === p.toLowerCase() && styles.chartPeriodTextActive]}>{p}</CustomText>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>

                    {/* ─── Muscle Burn & Recovery ─── */}
                    <View style={styles.sectionHeaderRow}>
                        <CustomText style={styles.sectionTitle}>Muscle Status</CustomText>
                        <View style={styles.bodyToggle}>
                            <TouchableOpacity style={[styles.bodyToggleBtn, bodySide === 'front' && styles.bodyToggleBtnActive]} onPress={() => setBodySide('front')}>
                                <CustomText style={[styles.bodyToggleText, bodySide === 'front' && { color: theme.onPrimary }]}>Front</CustomText>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.bodyToggleBtn, bodySide === 'back' && styles.bodyToggleBtnActive]} onPress={() => setBodySide('back')}>
                                <CustomText style={[styles.bodyToggleText, bodySide === 'back' && { color: theme.onPrimary }]}>Back</CustomText>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {/* Body Map — Clean, No Overlays */}
                    <LinearGradient colors={['rgba(57,255,20,0.06)', 'rgba(57,255,20,0.01)']} style={styles.msBodyCard}>
                        <View style={styles.bodyVisContainer}>
                            <Body
                                data={bodyData}
                                gender="male"
                                side={bodySide}
                                scale={0.95}
                                colors={[theme.primary, '#FF9500', '#FF3B30']}
                                defaultFill="#1F2421"
                            />
                        </View>
                        {/* Legend Row */}
                        <View style={styles.msLegendRow}>
                            <View style={styles.msLegendItem}>
                                <LinearGradient colors={['#FF3B30', '#FF3B3060']} style={styles.msLegendDot} />
                                <CustomText style={styles.msLegendText}>Sore</CustomText>
                            </View>
                            <View style={styles.msLegendItem}>
                                <LinearGradient colors={['#FF9500', '#FF950060']} style={styles.msLegendDot} />
                                <CustomText style={styles.msLegendText} numberOfLines={1} adjustsFontSizeToFit>Recovering</CustomText>
                            </View>
                            <View style={styles.msLegendItem}>
                                <LinearGradient colors={[theme.primary, theme.primary + '60']} style={styles.msLegendDot} />
                                <CustomText style={styles.msLegendText}>Ready</CustomText>
                            </View>
                        </View>
                    </LinearGradient>

                    {/* Summary Stats Row */}
                    <View style={styles.msSummaryRow}>
                        <LinearGradient colors={['rgba(255,59,48,0.15)', 'rgba(255,59,48,0.03)']} style={styles.msSumCard}>
                            <CustomText style={[styles.msSumVal, { color: '#FF3B30' }]}>{muscleDetailData.filter(m => m.status === 'Burning').length}</CustomText>
                            <CustomText style={styles.msSumLabel}>Sore</CustomText>
                        </LinearGradient>
                        <LinearGradient colors={['rgba(255,149,0,0.15)', 'rgba(255,149,0,0.03)']} style={styles.msSumCard}>
                            <CustomText style={[styles.msSumVal, { color: '#FF9500' }]}>{muscleDetailData.filter(m => m.status === 'Recovering').length}</CustomText>
                            <CustomText style={styles.msSumLabel} numberOfLines={1} adjustsFontSizeToFit>Recovering</CustomText>
                        </LinearGradient>
                        <LinearGradient colors={['rgba(57,255,20,0.15)', 'rgba(57,255,20,0.03)']} style={styles.msSumCard}>
                            <CustomText style={[styles.msSumVal, { color: theme.primary }]}>{muscleDetailData.filter(m => m.status === 'Recovered').length}</CustomText>
                            <CustomText style={styles.msSumLabel}>Ready</CustomText>
                        </LinearGradient>
                    </View>

                    {/* Detailed Muscle Recovery List */}
                    {muscleDetailData.length > 0 && (
                        <LinearGradient colors={theme.gradient.card} style={styles.msDetailCard}>
                            <CustomText style={styles.msDetailTitle}>Recovery Details</CustomText>
                            {muscleDetailData.map((m, i) => {
                                const recoveryPct = Math.min(100, Math.round((m.daysSince / 4) * 100));
                                const timeLabel = m.daysSince === 0 ? 'Today' : m.daysSince === 1 ? 'Yesterday' : `${m.daysSince}d ago`;
                                return (
                                    <View key={m.slug} style={[styles.msDetailRow, i < muscleDetailData.length - 1 && styles.msDetailBorder]}>
                                        <View style={styles.msDetailLeft}>
                                            <LinearGradient colors={[m.color + '30', m.color + '08']} style={styles.msDetailIcon}>
                                                <Ionicons name={m.status === 'Burning' ? 'flame' : m.status === 'Recovering' ? 'timer-outline' : 'checkmark-circle'} size={16} color={m.color} />
                                            </LinearGradient>
                                            <View style={{ flex: 1 }}>
                                                <View style={styles.msNameRow}>
                                                    <CustomText style={styles.msMuscleName}>{m.name}</CustomText>
                                                    <View style={[styles.msStatusBadge, { backgroundColor: m.color + '18' }]}>
                                                        <CustomText style={[styles.msStatusText, { color: m.color }]} numberOfLines={1} adjustsFontSizeToFit>{m.status === 'Burning' ? 'SORE' : m.status === 'Recovering' ? 'RECOVERING' : 'READY'}</CustomText>
                                                    </View>
                                                </View>
                                                <CustomText style={styles.msTimeLabel}>Last trained: {timeLabel}</CustomText>
                                                <View style={styles.msBarBg}>
                                                    <LinearGradient
                                                        colors={[m.color, m.color + '60']}
                                                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                                                        style={[styles.msBarFill, { width: `${recoveryPct}%` }]}
                                                    />
                                                </View>
                                                <View style={styles.msBarLabels}>
                                                    <CustomText style={styles.msBarLabelText}>Sore</CustomText>
                                                    <CustomText style={[styles.msBarLabelText, { color: m.color }]}>{recoveryPct}%</CustomText>
                                                    <CustomText style={styles.msBarLabelText}>Ready</CustomText>
                                                </View>
                                            </View>
                                        </View>
                                    </View>
                                );
                            })}
                        </LinearGradient>
                    )}
                    {/* ─── Nutrition Progress ─── */}
                    <CustomText style={styles.sectionTitle}>Nutrition (7-Day Avg)</CustomText>
                    <View style={styles.biPremiumContainer}>
                        {/* Macro Split Bar */}
                        <LinearGradient colors={['rgba(41, 182, 246, 0.12)', 'rgba(41, 182, 246, 0.02)']} style={[styles.biPremiumCard, { minHeight: 0, padding: 18 }]}>
                            <CustomText style={{ fontSize: 11, fontWeight: '800', color: theme.textTertiary, letterSpacing: 1, marginBottom: 14 }}>MACRO BREAKDOWN</CustomText>
                            <View style={styles.macroSplitBar}>
                                <View style={[styles.macroSegment, { backgroundColor: '#29B6F6', width: `${nutritionData.pctP}%` }]} />
                                <View style={[styles.macroSegment, { backgroundColor: theme.primary, width: `${nutritionData.pctC}%` }]} />
                                <View style={[styles.macroSegment, { backgroundColor: '#FF7043', width: `${nutritionData.pctF}%` }]} />
                            </View>
                            <View style={[styles.macroLegendRow, { marginTop: 12 }]}>
                                <View style={styles.macroLegendItem}>
                                    <View style={[styles.macroLegendDot, { backgroundColor: '#29B6F6' }]} />
                                    <CustomText style={styles.macroLegendText}>{nutritionData.pctP}% Protein</CustomText>
                                </View>
                                <View style={styles.macroLegendItem}>
                                    <View style={[styles.macroLegendDot, { backgroundColor: theme.primary }]} />
                                    <CustomText style={styles.macroLegendText}>{nutritionData.pctC}% Carbs</CustomText>
                                </View>
                                <View style={styles.macroLegendItem}>
                                    <View style={[styles.macroLegendDot, { backgroundColor: '#FF7043' }]} />
                                    <CustomText style={styles.macroLegendText}>{nutritionData.pctF}% Fat</CustomText>
                                </View>
                            </View>
                        </LinearGradient>

                        {/* Averages */}
                        <View style={[styles.biGridRow, { marginTop: 12 }]}>
                            <View style={[styles.biStatChipPremium, { backgroundColor: theme.glass }]}>
                                <Ionicons name="flame" size={16} color="#FF7043" />
                                <View style={{ marginLeft: 8 }}>
                                    <CustomText style={[styles.biSmallValPremium, { color: theme.textPrimary }]}>{nutritionData.avgCal}</CustomText>
                                    <CustomText style={styles.biSmallLabelPremium}>kcal avg</CustomText>
                                </View>
                            </View>
                            <View style={{ width: 12 }} />
                            <View style={[styles.biStatChipPremium, { backgroundColor: 'rgba(41,182,246,0.1)' }]}>
                                <Ionicons name="egg" size={16} color="#29B6F6" />
                                <View style={{ marginLeft: 8 }}>
                                    <CustomText style={[styles.biSmallValPremium, { color: '#29B6F6' }]}>{nutritionData.avgP}g</CustomText>
                                    <CustomText style={styles.biSmallLabelPremium}>Protein</CustomText>
                                </View>
                            </View>
                        </View>
                        <View style={[styles.biGridRow, { marginTop: 12 }]}>
                            <View style={[styles.biStatChipPremium, { backgroundColor: 'rgba(57,255,20,0.08)' }]}>
                                <Ionicons name="nutrition" size={16} color={theme.primary} />
                                <View style={{ marginLeft: 8 }}>
                                    <CustomText style={[styles.biSmallValPremium, { color: theme.primary }]}>{nutritionData.avgC}g</CustomText>
                                    <CustomText style={styles.biSmallLabelPremium}>Carbs</CustomText>
                                </View>
                            </View>
                            <View style={{ width: 12 }} />
                            <View style={[styles.biStatChipPremium, { backgroundColor: 'rgba(255,112,67,0.1)' }]}>
                                <Ionicons name="water" size={16} color="#FF7043" />
                                <View style={{ marginLeft: 8 }}>
                                    <CustomText style={[styles.biSmallValPremium, { color: '#FF7043' }]}>{nutritionData.avgF}g</CustomText>
                                    <CustomText style={styles.biSmallLabelPremium}>Fat</CustomText>
                                </View>
                            </View>
                        </View>
                    </View>

                    {/* ─── Top Exercises ─── */}
                    <CustomText style={styles.sectionTitle}>Exercises</CustomText>
                    <LinearGradient colors={['rgba(57,255,20,0.10)', 'rgba(57,255,20,0.02)']} style={[styles.biPremiumCard, { minHeight: 0, padding: 18 }]}>
                        {topExercises.length === 0 ? (
                            <View style={styles.emptyState}>
                                <Ionicons name="barbell-outline" size={36} color={theme.textTertiary} />
                                <CustomText style={styles.emptyText}>Complete workouts to see your exercise breakdown</CustomText>
                            </View>
                        ) : (
                            topExercises.map((ex, i) => (
                                <View key={ex.name} style={[styles.exerciseRow, i < topExercises.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.borderLight, paddingBottom: 14 }]}>
                                    <LinearGradient colors={['rgba(57,255,20,0.25)', 'rgba(57,255,20,0.08)']} style={styles.exerciseRank}>
                                        <CustomText style={[styles.exerciseRankText, { color: theme.primary }]}>{i + 1}</CustomText>
                                    </LinearGradient>
                                    <CustomText style={styles.exerciseName}>{ex.name}</CustomText>
                                    <View style={{ alignItems: 'flex-end' }}>
                                        <CustomText style={[styles.exerciseCount, { fontSize: 18, fontWeight: '800' }]}>{ex.count}</CustomText>
                                        <CustomText style={{ fontSize: 9, color: theme.textTertiary, fontWeight: '600' }}>sessions</CustomText>
                                    </View>
                                </View>
                            ))
                        )}
                    </LinearGradient>

                    {/* ─── Exercise PRs ─── */}
                    <CustomText style={styles.sectionTitle}>Personal Records</CustomText>
                    <LinearGradient colors={['rgba(255, 202, 40, 0.12)', 'rgba(255, 202, 40, 0.02)']} style={[styles.biPremiumCard, { minHeight: 0, padding: 18 }]}>
                        {exercisePRs.length === 0 ? (
                            <View style={styles.emptyState}>
                                <Ionicons name="trophy-outline" size={36} color={theme.textTertiary} />
                                <CustomText style={styles.emptyText}>Complete workouts to track your PRs</CustomText>
                            </View>
                        ) : (
                            exercisePRs.map((pr, i) => (
                                <View key={pr.name} style={[styles.prExRow, i < exercisePRs.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.borderLight, paddingBottom: 14 }]}>
                                    <LinearGradient colors={['rgba(255,202,40,0.25)', 'rgba(255,202,40,0.08)']} style={styles.prExRank}>
                                        <Ionicons name="trophy" size={14} color="#FFCA28" />
                                    </LinearGradient>
                                    <View style={{ flex: 1 }}>
                                        <CustomText style={styles.prExName} numberOfLines={1}>{pr.name}</CustomText>
                                        <CustomText style={styles.prExSub}>{pr.sessions} sessions</CustomText>
                                    </View>
                                    <View style={{ alignItems: 'flex-end' }}>
                                        <CustomText style={[styles.prExWeight, { fontSize: 18 }]}>{pr.maxWeight} kg</CustomText>
                                        {pr.improvement > 0 && (
                                            <View style={styles.prExImprove}>
                                                <Ionicons name="trending-up" size={10} color={theme.primary} />
                                                <CustomText style={styles.prExImproveTxt}>+{pr.improvement}%</CustomText>
                                            </View>
                                        )}
                                    </View>
                                </View>
                            ))
                        )}
                    </LinearGradient>

                    {/* ─── Volume History ─── */}
                    <CustomText style={styles.sectionTitle}>Volume History</CustomText>
                    <LinearGradient colors={['rgba(171, 71, 188, 0.12)', 'rgba(126, 87, 194, 0.02)']} style={[styles.biPremiumCard, { minHeight: 0, padding: 16 }]}>
                        <View style={styles.chartArea}>
                            {volumeHistory.map((w, i) => {
                                const maxVol = Math.max(...volumeHistory.map(x => x.volume), 1);
                                const h = w.volume > 0 ? Math.max(8, (w.volume / maxVol) * 80) : 4;
                                return (
                                    <View key={i} style={[styles.barWrap]}>
                                        {w.volume > 0 && (
                                            <View style={styles.barLabelContainer}>
                                                <CustomText style={styles.barTopValLabel} numberOfLines={1}>
                                                    {w.volume >= 1000 ? (w.volume / 1000).toFixed(1) + 'k' : w.volume}
                                                </CustomText>
                                                <CustomText style={styles.barTopUnitLabel}>kg</CustomText>
                                            </View>
                                        )}
                                        <View style={[styles.barOuter, { height: h + 20, width: 28, borderRadius: 14, backgroundColor: theme.glass }]}>
                                            <View style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 0 }}>
                                                <LinearGradient
                                                    colors={w.volume > 0 ? ['#AB47BC', '#7E57C2'] : [theme.glassLight, theme.glassLight]}
                                                    style={[styles.barFill, { height: h, width: 28, borderRadius: 14 }]}
                                                />
                                            </View>
                                        </View>
                                        <CustomText style={[styles.barDayLabel, { marginTop: 10 }, w.volume > 0 && { color: '#AB47BC', fontWeight: 'bold' }]}>
                                            {w.label}
                                        </CustomText>
                                    </View>
                                );
                            })}
                        </View>
                    </LinearGradient>

                    {/* ─── Body Insights ─── */}
                    <CustomText style={styles.sectionTitle}>Body Insights</CustomText>
                    <View style={styles.biPremiumContainer}>
                        {/* Top Main Cards */}
                        <View style={styles.biGridRow}>
                            <LinearGradient colors={['rgba(41, 182, 246, 0.15)', 'rgba(41, 182, 246, 0.02)']} style={styles.biPremiumCard}>
                                <View style={styles.biCardHeader}>
                                    <Ionicons name="body" size={20} color="#29B6F6" />
                                    <View style={[styles.biBadge, { backgroundColor: bodyInsights.bmiCategory === 'Normal' ? 'rgba(57,255,20,0.2)' : 'rgba(255,149,0,0.2)' }]}>
                                        <CustomText style={[styles.biBadgeText, { color: bodyInsights.bmiCategory === 'Normal' ? '#39FF14' : '#FF9500' }]}>{bodyInsights.bmiCategory}</CustomText>
                                    </View>
                                </View>
                                <View style={styles.biCardBody}>
                                    <CustomText style={styles.biValuePremium}>{bodyInsights.bmi}</CustomText>
                                    <CustomText style={styles.biLabelPremium}>Current BMI</CustomText>
                                </View>
                            </LinearGradient>

                            <View style={{ width: 12 }} />

                            <LinearGradient colors={['rgba(255, 202, 40, 0.15)', 'rgba(255, 202, 40, 0.02)']} style={styles.biPremiumCard}>
                                <View style={styles.biCardHeader}>
                                    <Ionicons name="flash" size={20} color="#FFCA28" />
                                </View>
                                <View style={styles.biCardBody}>
                                    <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                                        <CustomText style={styles.biValuePremium}>{bodyInsights.tdee}</CustomText>
                                        <CustomText style={styles.biUnitPremium}> kcal</CustomText>
                                    </View>
                                    <CustomText style={styles.biLabelPremium}>Daily TDEE</CustomText>
                                </View>
                            </LinearGradient>
                        </View>

                        {/* Bottom Stats Row */}
                        <View style={[styles.biGridRow, { marginTop: 12 }]}>
                            <View style={[styles.biStatChipPremium, { backgroundColor: 'rgba(171, 71, 188, 0.1)' }]}>
                                <Ionicons name="barbell" size={16} color="#AB47BC" />
                                <View style={{ marginLeft: 8 }}>
                                    <CustomText style={[styles.biSmallValPremium, { color: '#AB47BC' }]}>{bodyInsights.totalWeightLifted > 1000 ? `${(bodyInsights.totalWeightLifted / 1000).toFixed(1)}k` : bodyInsights.totalWeightLifted} kg</CustomText>
                                    <CustomText style={styles.biSmallLabelPremium}>Volume Lifted</CustomText>
                                </View>
                            </View>

                            <View style={{ width: 12 }} />

                            <View style={[styles.biStatChipPremium, { backgroundColor: 'rgba(57, 255, 20, 0.1)' }]}>
                                <Ionicons name="fitness" size={16} color={theme.primary} />
                                <View style={{ marginLeft: 8 }}>
                                    <CustomText style={[styles.biSmallValPremium, { color: theme.primary }]}>{bodyInsights.totalWorkouts}</CustomText>
                                    <CustomText style={styles.biSmallLabelPremium}>Total Workouts</CustomText>
                                </View>
                            </View>
                        </View>
                    </View>

                    {/* ─── Weight History ─── */}
                    <CustomText style={styles.sectionTitle}>Weight Progress</CustomText>
                    <LinearGradient colors={['rgba(255, 171, 0, 0.12)', 'rgba(255, 171, 0, 0.02)']} style={[styles.biPremiumCard, { minHeight: 0, padding: 16, marginBottom: 16 }]}>
                        {weightHistoryData.length < 2 ? (
                            <View style={styles.emptyState}>
                                <Ionicons name="stats-chart-outline" size={36} color={theme.textTertiary} />
                                <CustomText style={styles.emptyText}>Log weight for at least 2 days to see your progress trend</CustomText>
                            </View>
                        ) : (
                            <View>
                                <View style={[styles.chartArea, { height: 100 }]}>
                                    {weightHistoryData.map((d, i) => {
                                        const minW = Math.min(...weightHistoryData.map(x => x.value)) * 0.95;
                                        const maxW = Math.max(...weightHistoryData.map(x => x.value)) * 1.05;
                                        const h = ((d.value - minW) / (maxW - minW)) * 80 + 10;
                                        return (
                                            <View key={i} style={styles.barWrap}>
                                                <CustomText style={{ fontSize: 9, fontWeight: '800', color: theme.textPrimary, marginBottom: 4 }}>{d.value}</CustomText>
                                                <View style={[styles.barOuter, { height: h, width: 6, backgroundColor: '#FFCA2820', borderRadius: 3, overflow: 'visible' }]}>
                                                    <LinearGradient colors={['#FFCA28', '#FF8F00']} style={{ height: '100%', width: '100%', borderRadius: 3 }} />
                                                </View>
                                                <CustomText style={styles.barDayLabel}>{d.label}</CustomText>
                                            </View>
                                        );
                                    })}
                                </View>
                                <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 12, gap: 16 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        <Ionicons name="trending-down" size={14} color={theme.primary} />
                                        <CustomText style={{ fontSize: 11, fontWeight: '700', color: theme.textSecondary }}>Trend: {(weightHistoryData[weightHistoryData.length - 1].value - weightHistoryData[0].value).toFixed(1)}kg</CustomText>
                                    </View>
                                </View>
                            </View>
                        )}
                    </LinearGradient>

                    {aiAvailable()&&<>{/* ─── Physique History (AI Vision) ─── */}
                    <View style={styles.sectionHeaderRow}>
                        <CustomText style={styles.sectionTitle}>Physique History</CustomText>
                        <TouchableOpacity onPress={() => navigation.navigate('PhysiqueScanner')}>
                            <Ionicons name="camera-outline" size={24} color={theme.primary} />
                        </TouchableOpacity>
                    </View>
                    
                    <LinearGradient colors={['rgba(171, 71, 188, 0.12)', 'rgba(126, 87, 194, 0.02)']} style={[styles.biPremiumCard, { minHeight: 0, padding: 16, marginBottom: 16 }]}>
                        {physiqueHistoryData.length === 0 ? (
                            <View style={styles.emptyState}>
                                <Ionicons name="body-outline" size={36} color={theme.textTertiary} />
                                <CustomText style={styles.emptyText}>Tap the camera icon to analyze your first physique photo.</CustomText>
                            </View>
                        ) : (
                            <View>
                                {/* Horizontal Image Gallery */}
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
                                    {[...physiqueHistoryData].reverse().map((scan) => (
                                        <View key={scan.id} style={styles.physiqueScanItem}>
                                            <View style={styles.physiqueImageWrap}>
                                                <Image source={{ uri: scan.uri }} style={styles.physiqueThumbnail} />
                                                <View style={styles.physiqueScoreBadge}>
                                                    <CustomText style={styles.physiqueScoreText}>{scan.muscleDefinitionScore}/10</CustomText>
                                                </View>
                                            </View>
                                            <CustomText style={styles.physiqueDate}>{scan.date}</CustomText>
                                            <CustomText style={styles.physiqueBf}>{scan.estimatedBodyFatPct}% BF</CustomText>
                                        </View>
                                    ))}
                                </ScrollView>

                                {/* Body Fat Trend Chart */}
                                {physiqueHistoryData.length > 1 && (
                                    <View>
                                        <CustomText style={[styles.sectionTitle, { fontSize: 11, marginBottom: 12 }]}>Body Fat Trend</CustomText>
                                        <View style={[styles.chartArea, { height: 80 }]}>
                                            {physiqueHistoryData.slice(-7).map((d, i, arr) => {
                                                const minBf = Math.min(...arr.map(x => x.estimatedBodyFatPct)) * 0.9;
                                                const maxBf = Math.max(...arr.map(x => x.estimatedBodyFatPct)) * 1.1;
                                                const h = maxBf === minBf ? 40 : ((d.estimatedBodyFatPct - minBf) / (maxBf - minBf)) * 60 + 10;
                                                
                                                // Inverse chart semantics: Lower body fat is usually "better" visually, so maybe we show the absolute value
                                                // But let's build standard bars for now
                                                return (
                                                    <View key={d.id} style={styles.barWrap}>
                                                        <CustomText style={{ fontSize: 9, fontWeight: '800', color: theme.textPrimary, marginBottom: 4 }}>{d.estimatedBodyFatPct}%</CustomText>
                                                        <View style={[styles.barOuter, { height: h, width: 6, backgroundColor: '#AB47BC20', borderRadius: 3, overflow: 'visible' }]}>
                                                            <LinearGradient colors={['#AB47BC', '#7E57C2']} style={{ height: '100%', width: '100%', borderRadius: 3 }} />
                                                        </View>
                                                    </View>
                                                );
                                            })}
                                        </View>
                                    </View>
                                )}
                            </View>
                        )}
                    </LinearGradient>

                    </>}{/* ─── Consistency Heatmap ─── */}
                    <CustomText style={styles.sectionTitle}>Consistency</CustomText>
                    <LinearGradient colors={['rgba(57,255,20,0.08)', 'rgba(57,255,20,0.01)']} style={[styles.biPremiumCard, { minHeight: 0, padding: 16, marginBottom: 16 }]}>
                        <View style={styles.heatmapGrid}>
                            <View style={styles.heatmapLabels}>
                                {['M', '', 'W', '', 'F', '', 'S'].map((l, i) => (
                                    <CustomText key={i} style={styles.heatmapDayLabel}>{l}</CustomText>
                                ))}
                            </View>
                            {heatmapData.map((week, wi) => (
                                <View key={wi} style={styles.heatmapCol}>
                                    {week.map((day, di) => {
                                        const bg = day.count === 0 ? theme.glassLight
                                            : day.count === 1 ? 'rgba(57,255,20,0.3)'
                                                : theme.primary;
                                        return <View key={di} style={[styles.heatmapCell, { backgroundColor: bg }]} />;
                                    })}
                                </View>
                            ))}
                        </View>
                        <View style={styles.heatmapLegend}>
                            <CustomText style={styles.heatmapLegendText}>Less</CustomText>
                            <View style={[styles.heatmapLegendCell, { backgroundColor: theme.glassLight }]} />
                            <View style={[styles.heatmapLegendCell, { backgroundColor: 'rgba(57,255,20,0.3)' }]} />
                            <View style={[styles.heatmapLegendCell, { backgroundColor: theme.primary }]} />
                            <CustomText style={styles.heatmapLegendText}>More</CustomText>
                        </View>
                    </LinearGradient>

                    {aiAvailable()&&<>{/* ─── AI Progress Insights ─── */}
                    <View style={styles.insightCard}>
                        <View style={styles.insightHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                <Ionicons name="sparkles" size={16} color={theme.primary} />
                                <CustomText style={styles.insightTitle}>AI Coach Insights</CustomText>
                            </View>
                            {aiInsights ? (
                                <TouchableOpacity onPress={handleGenerateInsight}>
                                    <Ionicons name="refresh" size={16} color={theme.textTertiary} />
                                </TouchableOpacity>
                            ) : null}
                        </View>
                        {isGeneratingInsight ? (
                            <View style={styles.insightLoading}>
                                <ActivityIndicator color={theme.primary} />
                                <CustomText style={styles.insightLoadingText}>Analyzing your progress...</CustomText>
                            </View>
                        ) : aiInsights ? (
                            <View>
                                {aiInsights.map((item, idx) => (
                                    <View key={idx} style={[styles.insightRow, idx < aiInsights.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border, paddingBottom: 12, marginBottom: 12 }]}>
                                        <View style={[styles.insightRatingDot, { backgroundColor: RATING_COLORS[item.rating] || RATING_COLORS.warn }]} />
                                        <View style={{ flex: 1 }}>
                                            <CustomText style={styles.insightItemTitle}>{item.icon} {item.title}</CustomText>
                                            <CustomText style={styles.insightItemDetail}>{item.detail}</CustomText>
                                        </View>
                                    </View>
                                ))}
                            </View>
                        ) : (
                            <TouchableOpacity style={styles.insightBtn} onPress={handleGenerateInsight}>
                                <LinearGradient colors={[theme.primary + '20', theme.primary + '08']} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 12 }} />
                                <CustomText style={styles.insightBtnText}>✨ Reveal Weekly Insight</CustomText>
                            </TouchableOpacity>
                        )}
                    </View>

                    </>}<View style={{ height: 120 }} />
                </ScrollView>
            </SafeAreaView>
        </View>
    );
}

/* ─── Stat Card Component ─── */
function StatCard({ icon, label, value, color, navigable }) {
    const { theme } = useTheme();
    const styles = getStyles(theme);
    return (
        <LinearGradient colors={[color + '20', color + '05']} style={styles.statCard}>
            <View style={styles.statIconRow}>
                <LinearGradient colors={[color + '25', color + '08']} style={styles.statIcon}>
                    <Ionicons name={icon} size={18} color={color} />
                </LinearGradient>
                {navigable && <Ionicons name="chevron-forward" size={14} color={theme.textTertiary} />}
            </View>
            <CustomText style={styles.statValue}>{value}</CustomText>
            <CustomText style={styles.statLabel}>{label}</CustomText>
        </LinearGradient>
    );
}

/* ─── Styles ─── */
const getStyles = (theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    body: { paddingHorizontal: 20, paddingTop: 16 },

    // Streak
    streakRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
    streakCard: {
        flex: 1, borderRadius: 20, padding: 18,
        borderWidth: 1, borderColor: theme.border,
    },
    streakIconWrap: { position: 'absolute', top: 16, right: 16 },
    streakValue: { fontSize: 28, fontWeight: '800', color: theme.textPrimary, marginBottom: 4 },
    streakLabel: { fontSize: 12, color: theme.textSecondary },

    // Toggle
    toggleRow: {
        flexDirection: 'row', backgroundColor: theme.cardBg, borderRadius: 14,
        padding: 4, marginBottom: 16, borderWidth: 1, borderColor: theme.border,
    },
    toggleBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 12 },
    toggleActive: { backgroundColor: theme.primary },
    toggleText: { fontSize: 12, fontWeight: '700', color: theme.textSecondary, letterSpacing: 1 },
    toggleTextActive: { color: theme.onPrimary },

    // Calendar
    calendarCard: {
        backgroundColor: theme.cardBg, borderRadius: 18, padding: 18,
        borderWidth: 1, borderColor: theme.border, marginBottom: 16,
    },
    calNavRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    calNavLabel: { color: theme.textPrimary, fontSize: 14, fontWeight: '700' },
    calDayRow: { flexDirection: 'row', justifyContent: 'space-between' },
    calDay: { alignItems: 'center', flex: 1 },
    calDayLabel: { fontSize: 10, fontWeight: '700', color: theme.textTertiary, marginBottom: 10, letterSpacing: 0.5 },
    calDateCircle: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    calDateToday: { backgroundColor: theme.textPrimary },
    calDateWorked: { backgroundColor: theme.primary + '20', borderWidth: 1, borderColor: theme.primary },
    calDateText: { color: theme.textSecondary, fontSize: 14, fontWeight: '600' },
    calDateTextToday: { color: theme.onPrimary, fontWeight: '800' },
    calDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: theme.primary, marginTop: 4 },
    calDateSelected: { backgroundColor: theme.primary },
    calDateTextSelected: { color: theme.onPrimary, fontWeight: '800' },

    // Month grid
    monthHeaderRow: { flexDirection: 'row', marginBottom: 8 },
    monthHeaderText: { flex: 1, textAlign: 'center', fontSize: 10, fontWeight: '700', color: theme.textTertiary },
    monthGrid: { flexDirection: 'row', flexWrap: 'wrap' },
    monthCell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 2 },
    monthDateCircle: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
    monthDateText: { color: theme.textSecondary, fontSize: 12, fontWeight: '600' },

    // Year grid
    yearGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
    yearMonthCell: {
        width: '31%', paddingVertical: 12, alignItems: 'center', marginBottom: 12,
        backgroundColor: theme.glassLight, borderRadius: 12,
    },
    yearMonthCurrent: { backgroundColor: theme.primary },
    yearMonthActive: { backgroundColor: 'rgba(57,255,20,0.12)', borderWidth: 1, borderColor: theme.primary },
    yearMonthName: { color: theme.textSecondary, fontSize: 12, fontWeight: '700' },
    yearMonthCount: { color: theme.primary, fontSize: 10, fontWeight: '700', marginTop: 2 },

    // Stats
    statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 },
    statCard: {
        width: (width - 50) / 2, borderRadius: 20, padding: 16,
        borderWidth: 1, borderColor: theme.border,
    },
    statIconRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
    statIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    statValue: { fontSize: 24, fontWeight: '800', color: theme.textPrimary, marginBottom: 2 },
    statLabel: { fontSize: 12, color: theme.textSecondary },

    // Section
    sectionTitle: { fontSize: 13, fontWeight: '800', color: theme.textPrimary, letterSpacing: 1, textTransform: 'uppercase', marginTop: 16, marginBottom: 12, fontFamily: 'Manrope_700Bold' },

    // Chart
    chartCard: {
        backgroundColor: theme.cardBg, borderRadius: 20, padding: 16,
        borderWidth: 1, borderColor: theme.border,
    },
    chartSummaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
    chartLabel: { color: theme.textSecondary, fontSize: 12 },
    chartBigValue: { color: theme.primary, fontSize: 28, fontWeight: '800' },
    chartArea: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 160 },
    barWrap: { alignItems: 'center', flex: 1, justifyContent: 'flex-end' },
    barLabelContainer: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 8, justifyContent: 'center', width: 44 },
    barTopValLabel: { color: theme.textPrimary, fontSize: 11, fontWeight: '800' },
    barTopUnitLabel: { color: theme.textSecondary, fontSize: 8, fontWeight: '600', marginLeft: 1 },
    barOuter: { width: 28, justifyContent: 'flex-end', borderRadius: 14, overflow: 'hidden' },
    barFill: { width: '100%', borderRadius: 6 },
    barDayLabel: { fontSize: 10, color: theme.textTertiary, fontWeight: '700', marginTop: 8 },
    chartPeriodRow: { flexDirection: 'row', marginTop: 16, gap: 6 },
    chartPeriodBtn: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10 },
    chartPeriodActive: { backgroundColor: theme.primary },
    chartPeriodText: { fontSize: 10, fontWeight: '700', color: theme.textTertiary, letterSpacing: 1 },
    chartPeriodTextActive: { color: theme.onPrimary },

    // Muscle / Body
    sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, marginBottom: 14 },
    bodyToggle: { flexDirection: 'row', backgroundColor: theme.glassLight, borderRadius: 20, padding: 4 },
    bodyToggleBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
    bodyToggleBtnActive: { backgroundColor: '#FF3B30' },
    bodyToggleText: { fontSize: 13, fontWeight: '700', color: theme.textPrimary },
    bodyVisContainer: { height: 400, alignItems: 'center', justifyContent: 'center', width: '100%' },

    // Muscle Status — Body Card
    msBodyCard: {
        borderRadius: 24, paddingVertical: 16, paddingHorizontal: 20, marginBottom: 12,
        borderWidth: 1, borderColor: theme.border,
    },
    msLegendRow: { flexDirection: 'row', justifyContent: 'center', gap: 20, marginTop: 8, paddingBottom: 8 },
    msLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    msLegendDot: { width: 10, height: 10, borderRadius: 5 },
    msLegendText: { color: theme.textSecondary, fontSize: 12, fontWeight: '700' },

    // Muscle Status — Summary Row
    msSummaryRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
    msSumCard: {
        flex: 1, borderRadius: 20, padding: 16, alignItems: 'center',
        borderWidth: 1, borderColor: theme.border,
    },
    msSumVal: { fontSize: 28, fontWeight: '900', marginBottom: 2 },
    msSumLabel: { fontSize: 9, fontWeight: '800', color: theme.textTertiary, letterSpacing: 0.5, textTransform: 'uppercase' },

    // Muscle Status — Detail Card
    msDetailCard: {
        borderRadius: 24, padding: 20, marginBottom: 16,
        borderWidth: 1, borderColor: theme.border,
    },
    msDetailTitle: { fontSize: 11, fontWeight: '800', color: theme.textTertiary, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 16 },
    msDetailRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 14 },
    msDetailBorder: { borderBottomWidth: 1, borderBottomColor: theme.borderLight },
    msDetailLeft: { flexDirection: 'row', flex: 1, alignItems: 'flex-start' },
    msDetailIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12, marginTop: 2 },
    msNameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
    msMuscleName: { fontSize: 15, fontWeight: '800', color: theme.textPrimary, textTransform: 'capitalize' },
    msStatusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    msStatusText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
    msTimeLabel: { fontSize: 11, fontWeight: '600', color: theme.textTertiary, marginBottom: 8 },
    msBarBg: { height: 6, backgroundColor: theme.glass, borderRadius: 3, overflow: 'hidden' },
    msBarFill: { height: '100%', borderRadius: 3 },
    msBarLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
    msBarLabelText: { fontSize: 9, fontWeight: '600', color: theme.textTertiary },

    // Keep old styles for backward compat
    legendRow: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginTop: 10 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    legendDot: { width: 10, height: 10, borderRadius: 5 },
    legendText: { color: theme.textSecondary, fontSize: 12, fontWeight: '600' },
    muscleCard: {
        backgroundColor: theme.cardBg, borderRadius: 20, padding: 16,
        borderWidth: 1, borderColor: theme.border,
    },
    muscleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
    muscleName: { width: 90, color: theme.textSecondary, fontSize: 13, fontWeight: '600' },
    muscleBarOuter: { flex: 1, height: 8, borderRadius: 4, backgroundColor: theme.glassLight, marginHorizontal: 10, overflow: 'hidden' },
    muscleBarFill: { height: 8, borderRadius: 4 },
    musclePct: { width: 36, textAlign: 'right', color: theme.textSecondary, fontSize: 13, fontWeight: '700' },

    // Calorie
    calorieCard: {
        backgroundColor: theme.cardBg, borderRadius: 20, padding: 16, alignItems: 'center',
        borderWidth: 1, borderColor: theme.border,
    },
    calorieLabel: { fontSize: 13, color: theme.textSecondary },
    calorieValue: { fontSize: 42, fontWeight: '800', color: theme.primary, marginVertical: 4 },
    calorieUnit: { fontSize: 13, color: theme.textTertiary },

    // Exercise
    exerciseCard: {
        backgroundColor: theme.cardBg, borderRadius: 20, padding: 16,
        borderWidth: 1, borderColor: theme.border,
    },
    exerciseRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
    exerciseRank: {
        width: 28, height: 28, borderRadius: 8, backgroundColor: theme.glassLight,
        alignItems: 'center', justifyContent: 'center', marginRight: 14,
    },
    exerciseRankText: { color: theme.textSecondary, fontSize: 12, fontWeight: '700' },
    exerciseName: { flex: 1, color: theme.textPrimary, fontSize: 14, fontWeight: '600' },
    exerciseCount: { color: theme.primary, fontSize: 14, fontWeight: '700' },

    // Empty
    emptyState: { alignItems: 'center', paddingVertical: 24 },
    emptyText: { color: theme.textTertiary, fontSize: 13, marginTop: 10, textAlign: 'center' },

    // Weekly Summary
    weeklySummaryCard: {
        backgroundColor: theme.cardBg, borderRadius: 20, padding: 16,
        borderWidth: 1, borderColor: theme.border, marginBottom: 16,
    },
    wkRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'stretch' },
    wkItem: { flex: 1, alignItems: 'center' },
    wkDivider: { width: 1, backgroundColor: theme.border, marginVertical: 4 },
    wkIconWrap: {
        width: 36, height: 36, borderRadius: 12, backgroundColor: theme.glassLight,
        alignItems: 'center', justifyContent: 'center', marginBottom: 8,
    },
    wkValue: { fontSize: 22, fontWeight: '800', color: theme.textPrimary },
    wkLabel: { fontSize: 10, fontWeight: '700', color: theme.textTertiary, marginTop: 2, letterSpacing: 0.5 },
    wkCompare: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 6 },
    wkCompareText: { fontSize: 10, fontWeight: '700' },

    // Nutrition Progress
    nutritionCard: {
        backgroundColor: theme.cardBg, borderRadius: 20, padding: 16,
        borderWidth: 1, borderColor: theme.border,
    },
    nutritionSubtitle: { fontSize: 11, fontWeight: '700', color: theme.textTertiary, letterSpacing: 0.5, marginBottom: 12 },
    nutChartArea: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 90, marginBottom: 20 },
    nutBarWrap: { flex: 1, alignItems: 'center' },
    nutBarOuter: { width: 20, justifyContent: 'flex-end', alignItems: 'center' },
    nutBarFill: { width: 16, borderRadius: 4 },
    nutBarLabel: { fontSize: 10, fontWeight: '700', color: theme.textTertiary, marginTop: 6 },
    macroSplitRow: { marginBottom: 16 },
    macroSplitBar: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: 10 },
    macroSegment: { height: 8 },
    macroLegendRow: { flexDirection: 'row', justifyContent: 'space-around' },
    macroLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    macroLegendDot: { width: 8, height: 8, borderRadius: 4 },
    macroLegendText: { fontSize: 10, fontWeight: '700', color: theme.textSecondary },
    avgChipRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
    avgChip: {
        flex: 1, alignItems: 'center', backgroundColor: theme.glassLight,
        borderRadius: 12, paddingVertical: 10,
    },
    avgChipValue: { fontSize: 16, fontWeight: '800', color: theme.textPrimary },
    avgChipLabel: { fontSize: 9, fontWeight: '700', color: theme.textTertiary, marginTop: 2, letterSpacing: 0.5 },

    // Exercise PRs
    prExRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
    prExRank: {
        width: 32, height: 32, borderRadius: 10, backgroundColor: '#FFCA28' + '15',
        alignItems: 'center', justifyContent: 'center', marginRight: 12,
    },
    prExName: { fontSize: 14, fontWeight: '700', color: theme.textPrimary },
    prExSub: { fontSize: 10, color: theme.textTertiary, fontWeight: '600', marginTop: 1 },
    prExWeight: { fontSize: 14, fontWeight: '800', color: '#FFCA28' },
    prExImprove: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: 2 },
    prExImproveTxt: { fontSize: 10, fontWeight: '700', color: theme.primary },

    // Muscle Detail Recovery
    muscleDetailRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: theme.border },
    statusBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
    statusBadgeText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },

    // Premium Body Insights Grid
    biPremiumContainer: { marginTop: 4 },
    biGridRow: { flexDirection: 'row', justifyContent: 'space-between' },
    biPremiumCard: {
        flex: 1, borderRadius: 24, padding: 18,
        borderWidth: 1, borderColor: theme.border,
        minHeight: 145, justifyContent: 'space-between'
    },
    biCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    biBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    biBadgeText: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
    biCardBody: { marginTop: 16 },
    biValuePremium: { fontSize: 34, fontWeight: '800', color: theme.textPrimary },
    biUnitPremium: { fontSize: 14, fontWeight: '600', color: theme.textTertiary, paddingBottom: 4 },
    biLabelPremium: { fontSize: 12, fontWeight: '600', color: theme.textTertiary, letterSpacing: 0.5, marginTop: 4 },

    biStatChipPremium: {
        flex: 1, flexDirection: 'row', alignItems: 'center',
        borderRadius: 20, padding: 16,
        borderWidth: 1, borderColor: theme.border
    },
    biSmallValPremium: { fontSize: 16, fontWeight: '800' },
    biSmallLabelPremium: { fontSize: 11, fontWeight: '600', color: theme.textTertiary, marginTop: 2 },

    // Consistency Heatmap
    heatmapCard: { backgroundColor: theme.cardBg, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: theme.border, marginBottom: 16, },
    heatmapGrid: { flexDirection: 'row', gap: 3 },
    heatmapLabels: { justifyContent: 'space-between', marginRight: 4 },
    heatmapDayLabel: { fontSize: 8, fontWeight: '700', color: theme.textTertiary, height: 14, lineHeight: 14 },
    heatmapCol: { flex: 1, gap: 3 },
    heatmapCell: { aspectRatio: 1, borderRadius: 3, width: '100%' },
    heatmapLegend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 10 },
    heatmapLegendText: { fontSize: 9, fontWeight: '600', color: theme.textTertiary },
    heatmapLegendCell: { width: 12, height: 12, borderRadius: 3 },

    // AI Insights
    insightCard: { backgroundColor: theme.cardBg, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: theme.border, marginBottom: 16 },
    insightHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
    insightTitle: { fontSize: 13, fontWeight: '800', color: theme.textPrimary, textTransform: 'uppercase', letterSpacing: 1 },
    insightLoading: { alignItems: 'center', paddingVertical: 16, gap: 8 },
    insightLoadingText: { color: theme.textTertiary, fontSize: 12 },
    insightRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    insightRatingDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
    insightItemTitle: { fontSize: 13, fontWeight: '800', color: theme.textPrimary, marginBottom: 3 },
    insightItemDetail: { fontSize: 12, color: theme.textSecondary, lineHeight: 18 },
    insightBtn: { backgroundColor: theme.primary + '15', paddingVertical: 14, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: theme.primary + '40', overflow: 'hidden' },
    insightBtnText: { color: theme.primary, fontSize: 13, fontWeight: '700' },

    // Physique History
    physiqueScanItem: { marginRight: 16, width: 80 },
    physiqueImageWrap: { width: 80, height: 106, borderRadius: 12, overflow: 'hidden', marginBottom: 8, borderWidth: 1, borderColor: theme.border },
    physiqueThumbnail: { width: '100%', height: '100%', resizeMode: 'cover' },
    physiqueScoreBadge: { position: 'absolute', bottom: 6, right: 6, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
    physiqueScoreText: { color: theme.textPrimary, fontSize: 9, fontWeight: '700' },
    physiqueDate: { fontSize: 9, color: theme.textTertiary, textAlign: 'center', fontFamily: 'Manrope_400Regular' },
    physiqueBf: { fontSize: 11, color: theme.textPrimary, fontWeight: '700', textAlign: 'center', marginTop: 2 },
});
