import { useCompanion } from '../services/companion';
import { nextPlan } from '../utils/companion';
import React, { useState, useCallback } from 'react';
import { View, ScrollView, Pressable, ImageBackground, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Storage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { useLocalKey } from '../context/local';
import { useOnboarding } from '../context/OnboardingContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { useFoodLog } from '../context/FoodLogContext';
import { dayKey, history } from '../utils/training';
import { Page, Label, Button, Row, Reveal, line } from './ui';
export function Plan({ navigation: n }) {
  const { theme: t } = useTheme(),
    { prefs, updatePrefs } = useOnboarding(),
    { logs, calculateStreak } = useWorkoutLog();
  const { getDailyTotals, getWaterForDate } = useFoodLog();
  const [selected, choose] = useState(null);
  const key = useLocalKey('session');
  const [draft, setDraft] = useState(null),
    [today, setToday] = useState(dayKey());
  useFocusEffect(
    useCallback(() => {
      let live = true;
      setToday(dayKey());
      Storage.getItem(key)
        .then((s) => {
          if (live) setDraft(JSON.parse(s));
        })
        .catch(() => setDraft(null));
      return () => {
        live = false;
      };
    }, [key]),
  );
  useCompanion();
  const { days, next } = nextPlan(prefs, logs);

  React.useEffect(() => choose(null), [prefs.resetAt, prefs.generatedPlanDate]);
  const index = selected != null && selected < days.length ? selected : next;
  const day = days[index];
  const completed = logs.some((l) => l.date === today && l.workoutName === day.title);
  const pending = draft?.exercises?.length && !logs.some((l) => l.id === draft.id);
  const totals = getDailyTotals(today);
  return (
    <Page
      title="My plan"
      trailing={
        <>
          <Button
            label="Training settings"
            icon="options-outline"
            onPress={() => n.navigate('PlanSettings')}
          />
          <Button
            label="Plan menu"
            icon="ellipsis-horizontal"
            onPress={() => n.navigate('Exchange', { days })}
          />
          <Button
            label="Choose workout mode"
            icon="layers-outline"
            onPress={() => n.navigate('Workout')}
          />
        </>
      }
      footer={
        <Button
          primary
          icon={pending ? 'play-circle' : 'play'}
          onPress={() => {
            choose(null);
            n.navigate('ActiveSession', pending ? { resume: true } : { workout: day });
          }}
        >
          {pending ? 'Resume ' + draft.title : 'Start workout'}
        </Button>
      }
    >
      <View style={line}>
        <Ionicons name="flame" color={t.primary} size={17} />
        <Label size={13} bold>
          {calculateStreak().weekStreak} week streak
        </Label>
        <View style={{ flex: 1 }} />
        <Label muted size={12}>
          {days.length} training days
        </Label>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          gap: 4,
          flexGrow: 1,
          padding: 4,
          borderRadius: 17,
          backgroundColor: t.surface,
        }}
      >
        {days.map((d, i) => (
          <Pressable
            key={i}
            accessibilityRole="tab"
            accessibilityState={{ selected: i === index }}
            onPress={() => choose(i)}
            style={{
              flex: 1,
              alignItems: 'center',
              paddingVertical: 11,
              minWidth: 61,
              borderRadius: 13,
              backgroundColor: index === i ? t.primary : t.surface,
            }}
          >
            <Label size={12} bold color={index === i ? t.onPrimary : t.textSecondary}>
              DAY {i + 1}
            </Label>
          </Pressable>
        ))}
      </ScrollView>
      <Reveal key={index}>
        <View
          style={{
            borderRadius: 24,
            overflow: 'hidden',
            backgroundColor: t.surface,
            borderWidth: 1,
            borderColor: t.border,
          }}
        >
          <ImageBackground
            imageStyle={{ width: '100%', height: '100%' }}
            source={require('../../assets/training.png')}
          >
            <LinearGradient
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0.1 }}
              colors={['#070d0ef5', '#070d0f90', '#080e0f10']}
              style={{ minHeight: 146, padding: 18, justifyContent: 'center', gap: 6 }}
            >
              <View style={{ width: '72%', gap: 5 }}>
                <Label size={11} bold color="#BCF969" style={{ letterSpacing: 1.35 }}>
                  {completed
                    ? 'COMPLETED TODAY'
                    : index === next
                      ? 'UP NEXT'
                      : 'TRAINING DAY ' + (index + 1)}
                </Label>
                <Label size={25} bold color="#fff">
                  {day.title}
                </Label>
                <Label size={13} color="#e3eae9">
                  {day.exercises.length} exercises ·{' '}
                  {day.exercises.reduce((s, e) => s + (parseInt(e.sets) || 3), 0)} sets
                </Label>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Customize day"
                style={{
                  position: 'absolute',
                  top: 12,
                  right: 12,
                  width: 44,
                  height: 44,
                  borderRadius: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#080e0fb0',
                }}
                onPress={() => n.navigate('Routine', { routine: day, copy: true })}
              >
                <Ionicons name="create-outline" size={21} color="#fff" />
              </Pressable>
            </LinearGradient>
          </ImageBackground>
          <View style={{ paddingHorizontal: 15, paddingVertical: 5 }}>
            {day.exercises.map((ex, i) => {
              const previous = history(logs, ex.name)[0]?.sets[0];
              return (
                <Row
                  key={i}
                  ex={ex}
                  subtitle={[
                    (ex.sets || 3) + ' sets',
                    /^\d+(-\d+)?$/.test(ex.reps) ? ex.reps + ' reps' : ex.reps || '10 reps',
                    previous?.weight
                      ? previous.weight + ' kg last time'
                      : ex.muscleGroup || ex.targetMuscles?.[0],
                  ]
                    .filter(Boolean)
                    .join('   ·   ')}
                  onPress={() => n.navigate('ExerciseDetail', { exercise: ex })}
                />
              );
            })}
          </View>
        </View>
      </Reveal>
      <View style={line}>
        <Button style={{ flex: 1 }} icon="flash" onPress={() => n.navigate('FastWorkout')}>
          Fast workout
        </Button>
        <Button style={{ flex: 1 }} icon="add" onPress={() => n.navigate('Routine')}>
          New routine
        </Button>
      </View>
      <Button icon="albums" onPress={() => n.navigate('Workout')}>
        Programs & saved routines
      </Button>
      <View style={line}>
        <Label style={{ flex: 1 }} bold size={19}>
          Today
        </Label>
        <Button onPress={() => n.navigate('Diet')}>Nutrition</Button>
      </View>
      <View style={line}>
        {[
          ['restaurant', 'FoodSearch', Math.round(totals.calories) + ' kcal'],
          ['water', 'WaterLogging', Number(getWaterForDate(today) || 0).toFixed(2) + ' L'],
          ['scale', 'WeightLogging', 'Weight'],
        ].map(([icon, to, text]) => (
          <Pressable
            key={to}
            onPress={() => n.navigate(to)}
            style={{ flex: 1, gap: 9, padding: 14, backgroundColor: t.surface, borderRadius: 18 }}
          >
            <Ionicons name={icon} color={t.primary} size={21} />
            <Label bold size={12}>
              {text}
            </Label>
          </Pressable>
        ))}
      </View>
      <Button onPress={() => n.navigate('Exchange', { days })}>Save or share plan</Button>
      <Button
        onPress={() => {
          updatePrefs({ resetAt: new Date().toISOString() });
          choose(0);
        }}
      >
        Restart rotation at day 1
      </Button>
      <Button onPress={() => n.navigate('Overview')}>Daily overview</Button>
    </Page>
  );
}
export function Settings({ navigation: n }) {
  const { prefs, updatePrefs } = useOnboarding();
  const [p, set] = useState({
    location: prefs.location || 'large',
    workoutDays: prefs.workoutDays || 3,
    goal: prefs.goal || 'fitness',
    experience: prefs.experience || 'beginner',
    workoutDuration: prefs.workoutDuration || 'standard',
  });
  return (
    <Page
      title="Training settings"
      back={() => n.goBack()}
      footer={
        <Button
          primary
          onPress={() => {
            updatePrefs({ ...p, localPlan: true });
            n.goBack();
          }}
        >
          Use this plan
        </Button>
      }
    >
      <Label muted>
        Choose your weekly rotation. Rest days are flexible. Your history and saved routines stay intact.
      </Label>
      {Object.entries({
        workoutDays: ['Sessions a week', [1, 2, 3, 4, 5, 6, 7]],
        location: ['Equipment', ['large', 'small', 'home', 'bodyweight']],
        experience: ['Experience', ['beginner', 'intermediate', 'advanced', 'expert']],
        goal: ['Focus', ['fitness', 'stronger', 'lean', 'bulk']],
        workoutDuration: ['Session', ['quick', 'short', 'standard', 'long']],
      }).map(([field, [title, options]]) => (
        <View key={field} style={{ gap: 12 }}>
          <Label bold size={18}>
            {title}
          </Label>
          <View style={{ ...line, flexWrap: 'wrap', gap: 6 }}>
            {options.map((k) => (
              <Button key={k} active={p[field] === k} onPress={() => set({ ...p, [field]: k })}>
                {{
                  large: 'Full gym',
                  small: 'Dumbbells & bench',
                  home: 'Dumbbells',
                  bodyweight: 'Bodyweight',
                  stronger: 'Strength',
                  bulk: 'Build muscle',
                  lean: 'Endurance',
                  fitness: 'General fitness',
                  quick: '3 exercises',
                  short: '4 exercises',
                  long: '6 exercises',
                  standard: '5 exercises',
                }[k] || String(k).replace(/^./, (c) => c.toUpperCase())}
              </Button>
            ))}
          </View>
        </View>
      ))}
      {prefs.generatedPlan?.workoutPlan?.length > 0 && (
        <Button
          onPress={() => {
            updatePrefs({ localPlan: false });
            n.goBack();
          }}
        >
          Use my generated plan
        </Button>
      )}
    </Page>
  );
}
