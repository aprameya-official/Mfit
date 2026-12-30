import { MovementCard, useDemo } from '../training/MovementCards';
import Finish from '../training/Finish';
import Sheet from '../training/Sheet';
import { localize } from '../training/language';
import * as Speech from 'expo-speech';
import SetSheet from '../training/SetSheet';
import { useOnboarding } from '../context/OnboardingContext';
import { lookup } from '../services/exerciseDbService';
import { confirmAction } from '../training/confirm';
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  TextInput,
  Pressable,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  AppState,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Storage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { useLocalKey } from '../context/local';
import { useTheme } from '../context/ThemeContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { asRows, record, summary, valid, history } from '../utils/training';
import { Picker } from '../training/Library';
import { Button, Page, Label, Reveal, line } from '../training/ui';

const fmt = (ms) => Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0');
const modes = ['Normal', 'Warm-up', 'Drop', 'Superset'];
function elapsed(s, now) {
  return s.elapsed + (s.running ? Math.max(0, now - s.started) : 0);
}
export default function ActiveSessionScreen({ navigation: n, route }) {
  const demo = useDemo();
  const { theme: t } = useTheme(),
    { logs, logWorkout, setLive } = useWorkoutLog();
  const [wheel, selectWheel] = useState(null);
  const { prefs } = useOnboarding();
  const key = useLocalKey('session');
  const [session, set] = useState(null),
    [now, tick] = useState(Date.now),
    [adding, pick] = useState(false),
    [recordNote, notify] = useState(''),
    [saveError, error] = useState(false);
  const [review, showReview] = useState(null),
    [saving, setSaving] = useState(false),
    [minimized, minimize] = useState(false);
  const finished = useRef(false),
    scroll = useRef(null);
  const prepare = (ex) => ({
    ...ex,
    rows: asRows(ex, logs).map((r) => ({
      ...r,
      weight:
        r.weight && (session?.lb ?? prefs.lb)
          ? String(Math.round(Number(r.weight) * 2.20462 * 100) / 100)
          : r.weight,
    })),
    note: '',
  });
  useEffect(() => {
    let live = true;
    function fresh() {
      const w = route.params.workout;
      if (!live || !w?.exercises?.length) {
        if (live) n.goBack();
        return;
      }
      tick(Date.now());
      const at = Date.now() + (prefs.countdown ? 3000 : 0);
      set({
        lb: !!prefs.lb,
        title: w.title || 'Workout',
        id: new Date(at).toISOString(),
        exercises: w.exercises.map(prepare),
        elapsed: 0,
        started: at,
        running: true,
        restEnd: 0,
        index: 0,
      });
    }
    Storage.getItem(key)
      .then((raw) => {
        if (!live) return;
        const saved = JSON.parse(raw);
        if (!saved?.exercises?.length || logs.some((l) => l.id === saved.id)) return fresh();
        if (route.params.resume) return set(saved);
        confirmAction('Workout in progress', saved.title, [
          { text: 'Cancel', onPress: () => n.goBack() },
          { text: 'Resume', onPress: () => set(saved) },
          { text: 'Replace', style: 'destructive', onPress: fresh },
        ]);
      })
      .catch(() => {
        if (live) error(true);
      });
    const iv = setInterval(() => tick(Date.now()), 500);
    const app = AppState.addEventListener('change', () => tick(Date.now()));
    return () => {
      live = false;
      clearInterval(iv);
      app.remove();
    };
  }, []);
  useEffect(() => {
    if (session && !finished.current) setLive(session);
    if (!finished.current && session)
      Storage.setItem(key, JSON.stringify(session)).catch(() => error(true));
  }, [session]);
  useEffect(() => {
    if (recordNote) {
      const id = setTimeout(() => notify(''), 3000);
      return () => clearTimeout(id);
    }
  }, [recordNote]);
  useEffect(() => {
    if (!session?.restEnd || !prefs.sound || !session.running) return;
    const delay = session.restEnd - Date.now();
    if (delay <= 0) return;
    const alarm = setTimeout(() => {
      if (AppState.currentState === 'active' && !finished.current)
        Speech.speak(localize(prefs.language, 'Rest complete'), {
          language: { hi: 'hi-IN', es: 'es-ES' }[prefs.language] || 'en-US',
        });
    }, delay);
    return () => clearTimeout(alarm);
  }, [session?.restEnd, session?.running, prefs.sound, prefs.language]);
  if (!session)
    return (
      <Page title="Workout" back={() => n.goBack()}>
        {saveError && <Label>Unable to open your saved workout.</Label>}
      </Page>
    );
  const { index, exercises, running, restEnd } = session,
    ex = exercises[index];
  if (prefs.countdown && now < session.started && running && !session.elapsed)
    return (
      <Page title="Get ready" back={() => n.goBack()}>
        <Reveal
          key={Math.ceil((session.started - now) / 1000)}
          style={{ alignItems: 'center', paddingTop: 120 }}
        >
          <Label color={t.primary} bold size={94}>
            {Math.min(3, Math.ceil((session.started - now) / 1000))}
          </Label>
        </Reveal>
        <Button
          onPress={() => {
            const time = Date.now();
            tick(time);
            update({ started: time });
          }}
        >
          Skip
        </Button>
      </Page>
    );
  const rest = Math.max(0, Math.ceil((restEnd - now) / 1000));
  const update = (patch) => set((s) => ({ ...s, ...patch }));
  function edit(patch, more = {}) {
    set((s) => ({
      ...s,
      ...more,
      exercises: s.exercises.map((e, i) => (i === index ? { ...e, ...patch } : e)),
    }));
  }
  const row = (i, patch, more) =>
    edit({ rows: ex.rows.map((r, j) => (i === j ? { ...r, ...patch } : r)) }, more);
  const progress = exercises.flatMap((e) => e.rows);
  const count = progress.filter((r) => r.completed).length;
  const best = record(logs, ex.name);
  const previous = history(logs, ex.name)[0]?.sets;
  function complete(r, i) {
    if (r.completed) return row(i, { completed: false }, { restEnd: 0 });
    if (!valid(r)) {
      if (Platform.OS === 'web') return window.alert('Check reps and weight');
      Alert.alert(
        'Check this set',
        'Enter a whole number of reps or seconds and a non-negative weight. Leave weight blank for bodyweight.',
      );
      return;
    }
    minimize(false);
    const restSecs = parseInt(ex.rest ?? 60, 10);
    const paired = r.kind === 'Superset' && index + 1 < exercises.length;
    const skip = paired || r.kind === 'Drop' || count + 1 === progress.length;
    const next = paired ? index + 1 : index;
    row(
      i,
      { completed: true },
      {
        index: next,
        restExercise: ex.name,
        restEnd: skip ? 0 : Date.now() + (Number.isFinite(restSecs) ? restSecs : 60) * 1000,
      },
    );
    if (
      r.kind !== 'Warm-up' &&
      Number(r.weight) >
        Math.max(
          best * (session.lb ? 2.20462 : 1),
          ...exercises
            .filter((e) => e.name === ex.name)
            .flatMap((e) =>
              e.rows.filter((a) => a.completed && a.kind !== 'Warm-up').map((a) => Number(a.weight)),
            ),
        )
    )
      notify(ex.name + ' · ' + r.weight + (session.lb ? ' lb best' : ' kg best'));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }
  async function finish(entry, photo) {
    if (finished.current) return;
    setSaving(true);
    if (!entry.exercises) return;
    finished.current = true;
    let saved;
    try {
      saved = await logWorkout(entry);
    } catch {
      error(true);
      finished.current = false;
      setSaving(false);
      return;
    }
    setLive(null);
    Storage.removeItem(key).catch(() => error(true));
    n.replace('WorkoutSuccess', { entry: saved, photo });
  }
  function confirm() {
    const at = Date.now();
    const ms = elapsed(session, at);
    const entry = summary({ ...session, elapsed: ms });
    if (!entry.exercises) return;
    showReview({ entry, wasRunning: running });
    update({ running: false, elapsed: ms, started: at });
  }
  function cancelFinish() {
    update({ running: review.wasRunning, started: Date.now() });
    showReview(null);
  }
  const volume = progress.reduce(
    (v, r) =>
      v +
      (r.completed && valid(r) && !r.timed && r.kind !== 'Warm-up'
        ? Number(r.weight) * Number(r.reps)
        : 0),
    0,
  );
  const tipName = session.restExercise || ex.name;
  const cues = lookup(tipName)?.instructions;
  const cue = Array.isArray(cues) ? cues[0] : cues;
  const go = (i) => {
    update({ index: i });
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const next =
    exercises
      .map((_, i) => (index + i + 1) % exercises.length)
      .find((i) => i !== index && exercises[i].rows.some((r) => !r.completed)) ?? -1;
  const field = {
    color: t.textPrimary,
    backgroundColor: t.glassLight,
    borderRadius: 12,
    textAlign: 'center',
    height: 45,
    fontSize: 16,
    flex: 1,
    minWidth: 0,
  };
  const footer = (
    <View style={{ gap: 9 }}>
      {!!recordNote && (
        <Reveal>
          <Label bold color={t.primary}>
            ★ {recordNote}
          </Label>
        </Reveal>
      )}
      {rest > 0 && (
        <Button icon="timer-outline" active onPress={() => minimize(false)}>
          {'Rest · ' + fmt(rest * 1000)}
        </Button>
      )}
      <View style={line}>
        {next >= 0 && (
          <Button style={{ flex: 1 }} onPress={() => go(next)}>
            Next exercise
          </Button>
        )}
        <Button style={{ flex: 1 }} primary disabled={!count} onPress={confirm}>
          Finish workout
        </Button>
      </View>
    </View>
  );
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1 }}
    >
      <Page
        title={session.title}
        back={() => n.goBack()}
        scroll={false}
        footer={footer}
        trailing={
          <Button
            icon="trash-outline"
            label="Discard workout"
            onPress={() =>
              confirmAction('Discard session?', 'Completed sets in this session will be removed.', [
                { text: 'Cancel' },
                {
                  text: 'Discard',
                  style: 'destructive',
                  onPress: async () => {
                    setLive(null);
                    await Storage.removeItem(key);
                    n.goBack();
                  },
                },
              ])
            }
          />
        }
      >
        <View style={{ ...line, paddingHorizontal: 18 }}>
          <Button
            icon={running ? 'pause' : 'play'}
            label={running ? 'Pause' : 'Continue'}
            onPress={() => {
              const at = Date.now();
              update({ running: !running, elapsed: elapsed(session, at), started: at });
            }}
          />
          {[
            [fmt(elapsed(session, now)), 'Duration'],
            [count + '/' + progress.length, 'Sets'],
            [Number(volume.toFixed(1)), session.lb ? 'Volume (lb)' : 'Volume (kg)'],
          ].map(([value, label]) => (
            <View key={label} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <Label bold size={17} color={label === 'Duration' ? t.primary : t.textPrimary}>
                {value}
              </Label>
              <Label muted size={10}>
                {label}
              </Label>
            </View>
          ))}
          <Button
            disabled={exercises.length >= 30}
            label="Add exercise"
            icon="add"
            onPress={() => pick(true)}
          />
        </View>
        <View
          style={{
            height: 6,
            borderRadius: 6,
            overflow: 'hidden',
            backgroundColor: t.glassLight,
            margin: 16,
          }}
        >
          <View
            style={{
              height: 6,
              width: (count / progress.length) * 100 + '%',
              backgroundColor: t.primary,
            }}
          />
        </View>
        {saveError && <Label color={t.error}>Local saving failed. Keep this session open.</Label>}
        <ScrollView
          horizontal
          style={{ flexGrow: 0, minHeight: 50 }}
          contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
          showsHorizontalScrollIndicator={false}
        >
          {exercises.map((e, i) => (
            <Button
              active={i === index}
              key={i}
              icon={e.rows.every((r) => r.completed) ? 'checkmark-circle' : undefined}
              onPress={() => go(i)}
            >
              {e.name}
            </Button>
          ))}
        </ScrollView>
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 16, paddingBottom: 80 }}
        >
          <Reveal key={index} style={{ gap: 14 }}>
            <MovementCard
              ex={ex}
              index={index}
              identity={index}
              demo={demo}
              guide={() => n.navigate('ExerciseDetail', { exercise: ex })}
              subtitle={
                previous?.length
                  ? 'Last time · ' +
                    previous
                      .map((r) => (r.seconds ? r.seconds + 's' : r.weight + ' kg × ' + r.reps))
                      .join(' / ')
                  : 'View form & instructions'
              }
            />
            <View style={line}>
              <Button
                icon="swap-horizontal"
                disabled={ex.rows.some((r) => r.completed)}
                onPress={() => pick('replace')}
              >
                Replace
              </Button>
              <Button
                icon="timer-outline"
                onPress={() => edit({ rest: (parseInt(ex.rest ?? 60) + 15) % 195 })}
              >
                {parseInt(ex.rest ?? 60) + ' s'}
              </Button>
              <Label size={12} muted>
                {summary(session).weightLifted} kg
              </Label>
            </View>
            <View style={line}>
              <Label size={12} muted style={{ width: 88 }}>
                SET TYPE
              </Label>
              <Label style={{ flex: 1, textAlign: 'center' }} muted size={12}>
                {ex.rows[0].timed ? 'SEC' : 'REPS'}
              </Label>
              <Label style={{ flex: 1, textAlign: 'center' }} muted size={12}>
                {session.lb ? 'LB' : 'KG'}
              </Label>
              <View style={{ width: 44 }} />
            </View>
            {ex.rows.map((r, i) => (
              <View
                key={i}
                style={{
                  ...line,
                  backgroundColor: r.completed ? t.primary + '1a' : 'transparent',
                  borderRadius: 14,
                }}
              >
                <Pressable
                  style={{ width: 88, minHeight: 44, justifyContent: 'center' }}
                  disabled={r.completed}
                  accessibilityRole="button"
                  onPress={() => row(i, { kind: modes[(modes.indexOf(r.kind) + 1) % 4] })}
                >
                  <Label size={12} bold color={r.kind === 'Normal' ? t.textPrimary : t.primary}>
                    {i + 1} {r.kind} ▾
                  </Label>
                </Pressable>
                {['reps', 'weight'].map((k) => (
                  <TextInput
                    accessibilityLabel={
                      'Set ' + (i + 1) + ' ' + (k === 'reps' && r.timed ? 'seconds' : k)
                    }
                    key={k}
                    editable={!r.completed}
                    style={field}
                    keyboardType={k === 'reps' ? 'number-pad' : 'decimal-pad'}
                    selectTextOnFocus
                    value={r[k]}
                    placeholder="0"
                    placeholderTextColor={t.textSecondary}
                    onChangeText={(v) => row(i, { [k]: v.replace(',', '.') })}
                  />
                ))}
                <Button
                  icon={r.completed ? 'checkmark-circle' : 'checkmark'}
                  label={(r.completed ? 'Undo' : 'Complete') + ' set ' + (i + 1)}
                  active={r.completed}
                  onPress={() => complete(r, i)}
                />
              </View>
            ))}
            <Label muted size={12}>
              Tap a set type to change it. Warm-ups exclude volume and records. Drop sets skip rest.
              Supersets jump to the next exercise.
            </Label>
            <Button
              icon="options-outline"
              disabled={ex.rows.every((r) => r.completed)}
              onPress={() => selectWheel(ex.rows.findIndex((r) => !r.completed))}
            >
              Adjust next set
            </Button>
            <View style={line}>
              <Button
                icon="add"
                onPress={() =>
                  edit({ rows: [...ex.rows, { ...ex.rows.at(-1), completed: false }] })
                }
              >
                Add set
              </Button>
              <Button
                disabled={ex.rows.length < 2 || ex.rows.at(-1).completed}
                onPress={() => edit({ rows: ex.rows.slice(0, -1) })}
              >
                Remove last
              </Button>
            </View>
            <Button
              onPress={() => {
                const first = ex.rows.find((r) => !r.completed) || ex.rows[0];
                edit({
                  rows: ex.rows.map((r) =>
                    r.completed ? r : { ...r, weight: first.weight, reps: first.reps },
                  ),
                });
              }}
            >
              Copy first open set to remaining sets
            </Button>
            <Button
              disabled={ex.rows.every((r) => r.completed) || !ex.rows.every(valid)}
              onPress={() =>
                confirmAction('Complete all sets?', ex.name, [
                  { text: 'Cancel' },
                  {
                    text: 'Mark all',
                    onPress: () =>
                      edit(
                        { rows: ex.rows.map((r) => ({ ...r, completed: true })) },
                        { restEnd: 0 },
                      ),
                  },
                ])
              }
            >
              Mark all sets
            </Button>
            <TextInput
              multiline
              style={{
                color: t.textPrimary,
                padding: 14,
                backgroundColor: t.surface,
                borderRadius: 16,
              }}
              placeholder="Add a note…"
              placeholderTextColor={t.textSecondary}
              value={ex.note}
              onChangeText={(note) => edit({ note })}
            />
          </Reveal>
        </ScrollView>
        {wheel != null && ex.rows[wheel] && (
          <SetSheet
            row={ex.rows[wheel]}
            name={ex.name}
            lb={session.lb}
            index={wheel}
            close={() => selectWheel(null)}
            save={(patch, copy) => {
              edit({
                rows: ex.rows.map((r, i) =>
                  !r.completed && (i === wheel || (copy && i > wheel)) ? { ...r, ...patch } : r,
                ),
              });
              selectWheel(null);
            }}
          />
        )}
        {!!review && (
          <Finish
            entry={review.entry}
            logs={logs}
            finish={finish}
            failed={saveError}
            saving={saving}
            close={cancelFinish}
            total={exercises.length}
          />
        )}
        {!review && rest > 0 && !minimized && (
          <Sheet
            title="Rest"
            close={() => minimize(true)}
            footer={
              <Button primary onPress={() => update({ restEnd: 0 })}>
                Skip
              </Button>
            }
          >
            <Label bold size={19} style={{ textAlign: 'center' }}>
              {tipName}
            </Label>
            <View style={{ ...line, justifyContent: 'space-between', paddingVertical: 14 }}>
              <Button onPress={() => update({ restEnd: restEnd - 15000 })}>−15 s</Button>
              <Label size={36} bold>
                {fmt(rest * 1000)}
              </Label>
              <Button onPress={() => update({ restEnd: restEnd + 15000 })}>+15 s</Button>
            </View>
            {!!cue && (
              <View style={{ borderRadius: 18, padding: 16, backgroundColor: t.surface, gap: 8 }}>
                <Label bold color={t.primary} size={11}>
                  TECHNIQUE TIP
                </Label>
                <Label style={{ lineHeight: 21 }}>{cue}</Label>
                <Button
                  icon="headset-outline"
                  onPress={() => {
                    Speech.stop().then(() => Speech.speak(cue));
                  }}
                >
                  Listen
                </Button>
              </View>
            )}
          </Sheet>
        )}
        <Modal visible={!!adding} animationType="slide" onRequestClose={() => pick(false)}>
          <SafeAreaView style={{ flex: 1, backgroundColor: t.background, paddingTop: 16 }}>
            <Picker
              multiple={adding === true ? Math.max(1, 30 - exercises.length) : 0}
              close={() => pick(false)}
              choose={(item) => {
                pick(false);
                if (adding === 'replace') {
                  const swap = exercises.slice();
                  swap[index] = prepare(item);
                  return update({ exercises: swap });
                }
                update({
                  exercises: [...exercises, ...item.map(prepare)],
                  index: exercises.length,
                });
              }}
            />
          </SafeAreaView>
        </Modal>
      </Page>
    </KeyboardAvoidingView>
  );
}
