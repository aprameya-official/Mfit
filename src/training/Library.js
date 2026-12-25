import { confirmAction } from '../training/confirm';
import React, { useMemo, useState, useEffect } from 'react';
import { View, TextInput, Alert, FlatList, Pressable, Image, ScrollView, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useOnboarding } from '../context/OnboardingContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { catalog, videos, search, lookup, prescribe } from '../services/exerciseDbService';
import { record, history } from '../utils/training';
import { PREBUILT_WORKOUTS } from '../data/prebuiltWorkouts';
import { Label, Button, Page, Row, Reveal, line, useMotion } from './ui';
export function Picker({ choose, close }) {
  const { theme: t } = useTheme();
  const [q, set] = useState(''),
    [only, filter] = useState(true);
  const items = useMemo(() => search(q, only ? videos : catalog), [q, only]);
  return (
    <View style={{ flex: 1, paddingHorizontal: 18, gap: 12 }}>
      <View style={line}>
        <TextInput
          accessibilityLabel="Search exercises"
          style={{
            flex: 1,
            color: t.textPrimary,
            backgroundColor: t.surface,
            borderRadius: 16,
            padding: 15,
          }}
          placeholderTextColor={t.textSecondary}
          placeholder="Muscle, equipment or exercise"
          value={q}
          onChangeText={set}
        />
        {close && <Button icon="close" label="Close" onPress={close} />}
      </View>
      <View style={line}>
        <Button active={only} onPress={() => filter(!only)}>
          With videos
        </Button>
        <Label muted size={12}>
          {items.length} exercises
        </Label>
      </View>
      <FlatList
        data={items}
        initialNumToRender={8}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(e) => e.id}
        ListEmptyComponent={<Label>No matches. Try a muscle like chest.</Label>}
        renderItem={({ item: e }) => (
          <Row ex={e} subtitle={e.target + '  ·  ' + e.equipment} onPress={() => choose(prescribe(e))} />
        )}
      />
    </View>
  );
}
export function Library({ navigation: n }) {
  const [browse, set] = useState(false);
  const { prefs, updatePrefs } = useOnboarding(),
    { theme: t } = useTheme();
  const routines = prefs.routines || [];
  return (
    <Page
      title="Workouts"
      scroll={!browse}
      trailing={
        <Button
          icon={browse ? 'close' : 'search'}
          label={browse ? 'Close search' : 'Search exercises'}
          onPress={() => set(!browse)}
        />
      }
    >
      {browse ? (
        <Picker choose={(exercise) => n.navigate('ExerciseDetail', { exercise })} />
      ) : (
        <>
          <View style={line}>
            <Button primary style={{ flex: 1 }} icon="add" onPress={() => n.navigate('Routine')}>
              New routine
            </Button>
            <Button style={{ flex: 1 }} icon="flash" onPress={() => n.navigate('FastWorkout')}>
              Fast workout
            </Button>
          </View>
          <Button icon="search" onPress={() => set(true)}>
            {'Explore ' + catalog.length + ' exercises'}
          </Button>
          <View style={line}>
            <Label size={18} bold style={{ flex: 1 }}>
              Saved routines
            </Label>
            <Button onPress={() => n.navigate('Exchange')}>Import</Button>
          </View>
          {!routines.length && (
            <Label muted>Save your own exercises or personalize a training day below.</Label>
          )}
          {routines.map((r) => (
            <View
              key={r.id}
              style={{ ...line, backgroundColor: t.surface, padding: 12, borderRadius: 18 }}
            >
              <Pressable onPress={() => n.navigate('Routine', { routine: r })} style={{ flex: 1 }}>
                <Label bold>{r.title}</Label>
                <Label muted size={12}>
                  {r.exercises.length} exercises · Edit
                </Label>
              </Pressable>
              <Button
                label="Delete routine"
                icon="trash-outline"
                onPress={() =>
                  confirmAction('Delete routine?', r.title, [
                    { text: 'Cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: () => updatePrefs({ routines: routines.filter((x) => x.id !== r.id) }),
                    },
                  ])
                }
              />
              <Button
                label="Start routine"
                icon="play"
                active
                onPress={() => n.navigate('ActiveSession', { workout: r })}
              />
            </View>
          ))}
          {Object.entries(PREBUILT_WORKOUTS).map(([level, list], i) => (
            <Reveal key={level} delay={i * 55} style={{ gap: 12 }}>
              <Label bold size={19}>
                {level[0].toUpperCase() + level.slice(1)} programs
              </Label>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 12 }}
              >
                {list.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => n.navigate('Program', { program: p })}
                    style={{
                      width: 222,
                      borderRadius: 22,
                      overflow: 'hidden',
                      backgroundColor: t.surface,
                    }}
                  >
                    <Image
                      source={{ uri: p.image }}
                      style={{ height: 135, backgroundColor: t.glassLight }}
                    />
                    <View style={{ padding: 14, gap: 6 }}>
                      <Label bold size={16}>
                        {p.title}
                      </Label>
                      <Label muted size={12}>
                        {p.duration} · {p.workoutPlan.filter((d) => d.exercises.length).length} days
                      </Label>
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            </Reveal>
          ))}
          <Button onPress={() => n.navigate('PlanSettings')}>Training settings</Button>
        </>
      )}
    </Page>
  );
}
export function Program({ route, navigation: n }) {
  const p = route.params.program,
    { updatePrefs, prefs } = useOnboarding();
  const days = p.workoutPlan.filter((d) => d.exercises.length);
  return (
    <Page
      title={p.title}
      back={() => n.goBack()}
      footer={
        <Button
          primary
          onPress={() => {
            updatePrefs({
              localPlan: false,
              generatedPlan: { ...prefs.generatedPlan, workoutPlan: p.workoutPlan },
              generatedPlanDate: new Date().toISOString(),
            });
            n.popToTop();
            n.navigate('Dashboard', { screen: 'Home' });
          }}
        >
          Use this program
        </Button>
      }
    >
      {days.map((day, i) => (
        <View key={i} style={{ gap: 8 }}>
          <Label bold size={18}>
            {day.day} · {day.title}
          </Label>
          <Label muted>{day.exercises.map((e) => e.name).join('   /   ')}</Label>
          <Button onPress={() => n.navigate('Routine', { routine: day, copy: true })}>
            Customize day
          </Button>
        </View>
      ))}
    </Page>
  );
}
export function Routine({ route, navigation: n }) {
  const src = route.params?.routine;
  const { prefs, updatePrefs } = useOnboarding(),
    { theme: t } = useTheme();
  const [title, name] = useState(src?.title || ''),
    [list, set] = useState(src?.exercises || []),
    [adding, pick] = useState(false);
  function save(start) {
    const id = (!route.params?.copy && src?.id) || String(Date.now());
    const routine = { id, title: title.trim(), exercises: list };
    updatePrefs({ routines: [routine, ...(prefs.routines || []).filter((r) => r.id !== id)] });
    if (start) n.replace('ActiveSession', { workout: routine });
    else n.goBack();
  }
  const disabled = !title.trim() || !list.length;
  return (
    <Page
      title="Routine editor"
      back={() => n.goBack()}
      footer={
        <View style={line}>
          <Button disabled={disabled} onPress={() => save(false)}>
            Save
          </Button>
          <Button primary style={{ flex: 1 }} disabled={disabled} onPress={() => save(true)}>
            Save & start
          </Button>
        </View>
      }
    >
      <TextInput
        style={{
          padding: 16,
          fontSize: 20,
          color: t.textPrimary,
          backgroundColor: t.surface,
          borderRadius: 16,
        }}
        placeholder="Routine name"
        accessibilityLabel="Routine name"
        placeholderTextColor={t.textSecondary}
        value={title}
        onChangeText={name}
        maxLength={45}
      />
      {list.map((ex, i) => (
        <View key={i} style={{ backgroundColor: t.surface, borderRadius: 16, padding: 12, gap: 8 }}>
          <Row
            ex={ex}
            subtitle="Tap for instructions"
            onPress={() => n.navigate('ExerciseDetail', { exercise: ex })}
            action={
              <Button icon="close" label="Remove" onPress={() => set(list.filter((_, j) => i !== j))} />
            }
          />
          {['sets', 'reps', 'rest'].map((k) => (
            <View key={k} style={line}>
              <Label style={{ flex: 1 }}>{k === 'rest' ? 'Rest (sec)' : k}</Label>
              {[-1, 0, 1].map((d) =>
                d === 0 ? (
                  <Label key={d} bold>
                    {ex[k] ?? 60}
                  </Label>
                ) : (
                  <Button
                    key={d}
                    label={(d > 0 ? 'Increase ' : 'Decrease ') + k}
                    icon={d > 0 ? 'add' : 'remove'}
                    onPress={() =>
                      set(
                        list.map((a, j) =>
                          j === i
                            ? {
                                ...a,
                                [k]:
                                  Math.min(
                                    k === 'sets' ? 30 : 600,
                                    Math.max(
                                      k === 'rest' ? 0 : 1,
                                      parseInt(a[k] ?? 60) + d * (k === 'rest' ? 15 : 1),
                                    ),
                                  ) + (/sec/i.test(a[k]) && k === 'reps' ? ' sec' : ''),
                              }
                            : a,
                        ),
                      )
                    }
                  />
                ),
              )}
            </View>
          ))}
          {i > 0 && (
            <Button
              onPress={() => {
                let next = list.slice();
                next.splice(i, 1);
                next.splice(i - 1, 0, ex);
                set(next);
              }}
            >
              Move up
            </Button>
          )}
        </View>
      ))}
      <Button icon="add" onPress={() => pick(true)}>
        Add exercise
      </Button>
      <Button
        icon="share-outline"
        disabled={disabled}
        onPress={() => n.navigate('Exchange', { days: [{ title, exercises: list }] })}
      >
        Share routine
      </Button>
      <Modal visible={adding} animationType="slide" onRequestClose={() => pick(false)}>
        <SafeAreaView style={{ flex: 1, paddingTop: 16, backgroundColor: t.background }}>
          <Picker
            choose={(e) => {
              set([...list, e]);
              pick(false);
            }}
            close={() => pick(false)}
          />
        </SafeAreaView>
      </Modal>
    </Page>
  );
}
