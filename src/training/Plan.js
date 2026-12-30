import { routine, workout as encodeWorkout } from '../sync/records';
import { useAccountSync } from '../sync/AccountSync';
import { round } from '../nutrition/model';
import Kip from '../components/Kip';
import { Ring } from '../nutrition/ui';
import Mode from './Mode';
import GuestImport from './GuestImport';
import Sheet from './Sheet';
import WorkoutList from './WorkoutList';
import { useCompanion } from '../services/companion';
import { nextPlan } from '../utils/companion';
import React, { useState, useCallback } from 'react';
import { Alert, View, ScrollView, Pressable, ImageBackground } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Storage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { useLocalKey } from '../context/local';
import { useOnboarding } from '../context/OnboardingContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { useFoodLog } from '../context/FoodLogContext';
import { dayKey, offset } from '../utils/training';
import { Page, Label, Button, Reveal, line } from './ui';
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
  const { status } = useAccountSync();
  const rotation = nextPlan(prefs, logs);
  const [week, setWeek] = useState(0);
  const monday = offset(today, 7 * week - ((new Date(today + 'T12:00:00').getDay() + 6) % 7));
  const scheduled = Object.entries(prefs.schedule || {})
    .filter(([date, d]) => d.work && date >= monday && date <= offset(monday, 6))
    .sort(([a], [b]) => a.localeCompare(b));
  const outsidePlan = week !== 0 && !scheduled.length;
  const days = outsidePlan
    ? [{ title: 'No workouts scheduled', exercises: [], duration: 0 }]
    : scheduled.length
      ? scheduled.map(([date, d]) => ({ ...routine(d.work), scheduledDate: date }))
      : rotation.days;
  const next = scheduled.length
    ? Math.max(
        0,
        scheduled.findIndex(([date]) => date >= today),
      )
    : rotation.next;

  React.useEffect(() => choose(null), [prefs.resetAt, prefs.generatedPlanDate]);
  const index = selected != null && selected < days.length ? selected : next;
  const day = days[index];
  const completed = logs.find(
    (l) =>
      (!l.fromFlow ||
        day.exercises.every((e, i) => prefs.schedule?.[day.scheduledDate]?.log?.[i] >= e.sets)) &&
      l.date === (day.scheduledDate || today) &&
      l.workoutName === day.title,
  );
  const pending = !!draft?.exercises?.length && !logs.some((l) => l.id === draft.id);
  const [mode, setMode] = useState(false),
    [menu, setMenu] = useState(false),
    [tip, setTip] = useState(0);
  const totals = getDailyTotals(today);
  const weekly = logs.filter((l) => l.date >= offset(today, -6) && l.date <= today);
  function save(result) {
    if (day.scheduledDate) {
      const date = day.scheduledDate,
        work = encodeWorkout(result);
      if (Object.values(prefs.schedule[date].log || {}).some(Boolean))
        return Alert.alert(
          'Sets already logged',
          'Customize an upcoming workout to keep your training history intact.',
        );
      if (!work)
        return Alert.alert(
          'Choose a library exercise',
          'This workout contains a movement that cannot be added to the shared plan.',
        );
      return updatePrefs({
        schedule: { ...prefs.schedule, [date]: { ...prefs.schedule[date], work, log: undefined } },
      });
    }
    updatePrefs({
      generatedPlan: {
        ...prefs.generatedPlan,
        workoutPlan: days.map((d, i) => (i === index ? result : d)),
      },
      localPlan: false,
    });
  }
  function start(workout) {
    n.navigate('ActiveSession', { workout });
  }
  const tips = [
    ['This week', weekly.length + ' of ' + days.length + ' sessions in 7 days', 'Progress'],
    ['See your muscle recovery', 'Check in after training', 'Recovery'],
    ['Take your plan anywhere', 'Share a copy with a training partner', 'Exchange'],
  ];
  return (
    <Page
      title="Today"
      titleLabel="Choose workout mode"
      onTitle={() => setMode(true)}
      trailing={
        <View style={{ ...line, backgroundColor: t.surface, borderRadius: 28, gap: 0 }}>
          <Button
            style={{ backgroundColor: 'transparent', borderWidth: 0 }}
            label="Training settings"
            icon="options-outline"
            onPress={() => n.navigate('PlanSettings')}
          />
          <Button
            style={{ backgroundColor: 'transparent', borderWidth: 0 }}
            label="Plan menu"
            icon="ellipsis-vertical"
            onPress={() => setMenu(true)}
          />
        </View>
      }
      footer={
        <Button
          primary
          icon={pending ? 'play-circle' : 'play'}
          onPress={() =>
            pending
              ? n.navigate('ActiveSession', { resume: true })
              : day.exercises.length
                ? start(day)
                : n.navigate('Workout')
          }
        >
          {pending
            ? 'Resume ' + draft.title
            : day.exercises.length
              ? 'Start workout'
              : 'Browse workouts'}
        </Button>
      }
    >
      <View style={{ ...line, justifyContent: 'space-between' }}>
        <Label muted>
          {outsidePlan
            ? 'Tap the week to return to today'
            : day.scheduledDate
              ? day.scheduledDate + ' · ' + day.time
              : 'Training plan'}
        </Label>
        <Button label="Account sync settings" onPress={() => n.navigate('FoodSettings')}>
          {status}
        </Button>
      </View>
      {!!Object.values(prefs.schedule || {}).some((d) => d.work) && (
        <View style={{ ...line, justifyContent: 'space-between' }}>
          <Button
            label="Previous planned week"
            icon="chevron-back"
            onPress={() => {
              choose(null);
              setWeek(week - 1);
            }}
          />
          <Button
            onPress={() => {
              choose(null);
              setWeek(0);
            }}
          >
            {week === 0 ? 'This week' : 'Week of ' + monday}
          </Button>
          <Button
            label="Next planned week"
            icon="chevron-forward"
            onPress={() => {
              choose(null);
              setWeek(week + 1);
            }}
          />
        </View>
      )}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          borderRadius: 25,
          backgroundColor: t.isDarkMode ? '#0b2933' : t.surface,
        }}
      >
        {days.map((d, i) => {
          const done = logs.some(
            (l) =>
              (d.scheduledDate ? l.date === d.scheduledDate : l.date >= offset(today, -6)) &&
              l.workoutName === d.title,
          );
          return (
            <Pressable
              accessibilityRole="tab"
              accessibilityLabel={'Day ' + (i + 1)}
              key={i}
              accessibilityState={{ selected: index === i }}
              style={{
                flex: 1,
                minWidth: 57,
                minHeight: 46,
                borderRadius: 26,
                backgroundColor:
                  i === index ? (t.isDarkMode ? '#1d4656' : t.primary) : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              onPress={() => choose(i)}
            >
              {done && i !== index ? (
                <Ionicons name="checkmark" size={20} color={t.primary} />
              ) : (
                <Label
                  bold
                  size={11}
                  color={i === index && !t.isDarkMode ? t.onPrimary : t.textPrimary}
                >
                  {d.scheduledDate
                    ? new Date(d.scheduledDate + 'T12:00:00').toLocaleDateString('en-GB', {
                        weekday: 'short',
                        day: 'numeric',
                      })
                    : 'DAY ' + (i + 1)}
                </Label>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
      {completed ? (
        <Pressable
          onPress={() => n.navigate('WorkoutSuccess', { entry: completed })}
          style={{ borderRadius: 22, overflow: 'hidden', backgroundColor: t.surface }}
        >
          <LinearGradient colors={['#124444', '#0b2834']} style={{ ...line, padding: 16 }}>
            <View style={{ flex: 1 }}>
              <Label color="#8BE7C9" size={12} bold>
                {completed.date === today ? 'COMPLETED TODAY' : 'COMPLETED'}
              </Label>
              <Label color="white" size={23} bold>
                {day.title}
              </Label>
            </View>
            <Kip pose={12} size={106} />
          </LinearGradient>
          <View style={{ ...line, padding: 15, justifyContent: 'space-between' }}>
            {[
              [completed.durationMin, 'Minutes'],
              [completed.totalSets, 'Sets'],
              [completed.weightLifted, 'Volume (kg)'],
            ].map(([v, k]) => (
              <View key={k} style={{ gap: 3 }}>
                <Label bold size={17}>
                  {v}
                </Label>
                <Label muted size={11}>
                  {k}
                </Label>
              </View>
            ))}
          </View>
        </Pressable>
      ) : (
        <LinearGradient
          colors={t.gradient.green}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 24,
            padding: 16,
            gap: 10,
            borderWidth: 1,
            borderColor: t.primary + '26',
          }}
        >
          <Pressable
            accessibilityRole="button"
            onPress={() => n.navigate(tips[tip][2], tip === 2 ? { days } : undefined)}
            style={{ ...line, gap: 15 }}
          >
            <Ring size={60} value={weekly.length} target={days.length} color={t.primary}>
              <Ionicons
                name={['barbell', 'body', 'paper-plane'][tip]}
                size={24}
                color={t.primary}
              />
            </Ring>
            <Reveal key={tip} style={{ flex: 1, gap: 4 }}>
              <Label bold size={16}>
                {tips[tip][0]}
              </Label>
              <Label muted size={13}>
                {tips[tip][1]}
              </Label>
            </Reveal>
            <Ionicons name="arrow-forward" size={19} color={t.primary} />
          </Pressable>
          <View style={{ ...line, alignSelf: 'center', gap: 5 }}>
            {tips.map((v, i) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={'Show tip ' + (i + 1)}
                key={i}
                hitSlop={{ top: 9, bottom: 9, left: 2, right: 2 }}
                onPress={() => setTip(i)}
                style={{
                  height: 4,
                  borderRadius: 4,
                  width: i === tip ? 24 : 14,
                  backgroundColor: i === tip ? t.primary : t.borderLight,
                }}
              />
            ))}
          </View>
        </LinearGradient>
      )}
      <Reveal style={{ gap: 10 }}>
        <View style={{ ...line, justifyContent: 'space-between' }}>
          <Label bold size={19}>
            Daily check-in
          </Label>
          <Button icon="body-outline" onPress={() => n.navigate('Recovery')}>
            Recovery
          </Button>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Nutrition overview"
          onPress={() => n.navigate('Fuel')}
          style={{ ...line, backgroundColor: t.surface, borderRadius: 25, padding: 16 }}
        >
          <View style={{ flex: 1, gap: 9 }}>
            <Label bold size={21}>
              {Math.round(totals.calories)} kcal
            </Label>
            <View style={{ ...line, flexWrap: 'wrap' }}>
              {['protein', 'carbs', 'fat'].map((name) => (
                <View key={name}>
                  <Label bold size={15}>
                    {round(totals[name] || 0)} g
                  </Label>
                  <Label size={12} muted>
                    {name[0].toUpperCase() + name.slice(1)}
                  </Label>
                </View>
              ))}
            </View>
          </View>
          <Kip pose={10} size={76} />
        </Pressable>
      </Reveal>
      <Reveal key={index} style={{ gap: 7 }}>
        <View style={line}>
          <Label size={23} bold style={{ flex: 1 }}>
            {day.title}
          </Label>
          <Button
            label="Customize day"
            icon="create-outline"
            onPress={() => n.navigate('Routine', { routine: day, copy: true })}
          />
        </View>
        {day.exercises.length ? (
          <WorkoutList day={day} save={save} start={start} n={n} />
        ) : (
          <Label muted>
            {outsidePlan ? 'Choose another week or browse workouts.' : 'Recovery day'}
          </Label>
        )}
      </Reveal>
      <GuestImport />
      {mode && <Mode n={n} current="Dashboard" close={() => setMode(false)} />}
      {menu && (
        <Sheet title="My plan" close={() => setMenu(false)}>
          {[
            ['PlanSettings', 'Training settings', 'options-outline'],
            ['Exchange', 'Save or share plan', 'share-outline'],
            ['Notifications', 'Workout reminders', 'notifications-outline'],
            ['Overview', 'Daily overview', 'calendar-outline'],
          ].map(([path, title, icon]) => (
            <Button
              key={path}
              icon={icon}
              onPress={() => {
                setMenu(false);
                n.navigate(path, path === 'Exchange' ? { days } : undefined);
              }}
            >
              {title}
            </Button>
          ))}
          <Button
            icon="refresh"
            onPress={() => {
              setMenu(false);
              updatePrefs({ resetAt: new Date().toISOString() });
              choose(0);
            }}
          >
            Restart rotation at day 1
          </Button>
        </Sheet>
      )}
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
        <Button onPress={() => n.navigate('Fuel')}>Nutrition</Button>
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
        Choose your weekly rotation. Rest days are flexible. Your history and saved routines stay
        intact.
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
