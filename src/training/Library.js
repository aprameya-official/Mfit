import { MovementCards, useDemo } from './MovementCards';
import Mode from './Mode';
import { confirmAction } from '../training/confirm';
import React, { useState } from 'react';
import { View, TextInput, Pressable, Image, ScrollView, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useOnboarding } from '../context/OnboardingContext';

import { catalog } from '../services/exerciseDbService';
import { region, MuscleIcon } from './MuscleIcon';
import { PREBUILT_WORKOUTS } from '../data/prebuiltWorkouts';
import { Label, Button, Page, Reveal, line, Thumb } from './ui';
import Picker from './Choose';
import Prescription, { validPlan } from './Prescription';
export { Picker };
export function Library({ navigation: n }) {
  const [mode, setMode] = useState(false);
  const [browse, set] = useState(false);
  const { prefs, updatePrefs } = useOnboarding(),
    { theme: t } = useTheme();
  const routines = prefs.routines || [];
  const folders = [...new Set(routines.map((r) => r.folder || ''))];
  const [hidden, collapse] = useState([]);

  return (
    <Page
      title="Custom workouts"
      titleLabel="Choose workout mode"
      onTitle={() => setMode(true)}
      back={() => n.goBack()}
      scroll={!browse}
      trailing={
        <Button
          icon={browse ? 'close' : 'search'}
          label={browse ? 'Close search' : 'Search exercises'}
          onPress={() => set(!browse)}
        />
      }
    >
      {mode && <Mode n={n} current="Workout" close={() => setMode(false)} />}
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
          {!!routines.length && (
            <Button icon="calendar" onPress={() => n.navigate('Rotation')}>
              Build weekly rotation
            </Button>
          )}
          {!routines.length && (
            <Label muted>Save your own exercises or personalize a training day below.</Label>
          )}
          {folders.map((folder) => (
            <View key={folder} style={{ gap: 10 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: !hidden.includes(folder) }}
                onPress={() =>
                  collapse(
                    hidden.includes(folder) ? hidden.filter((k) => k !== folder) : [...hidden, folder],
                  )
                }
                style={{ ...line, minHeight: 44 }}
              >
                <Label muted bold size={12} style={{ flex: 1, letterSpacing: 1 }}>
                  {(folder || 'My workouts').toUpperCase()}
                </Label>
                <Label muted>{hidden.includes(folder) ? 'Show +' : 'Hide −'}</Label>
              </Pressable>
              {!hidden.includes(folder) &&
                routines
                  .filter((r) => (r.folder || '') === folder)
                  .map((r) => (
                    <View
                      key={r.id}
                      style={{ backgroundColor: t.surface, padding: 16, gap: 13, borderRadius: 21 }}
                    >
                      <View style={line}>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => n.navigate('Routine', { routine: r })}
                          style={{ flex: 1 }}
                        >
                          <Label size={19} bold>
                            {r.title}
                          </Label>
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
                                onPress: () =>
                                  updatePrefs({ routines: routines.filter((x) => x.id !== r.id) }),
                              },
                            ])
                          }
                        />
                      </View>
                      <View style={line}>
                        {r.exercises.slice(0, 4).map((ex, i) => {
                          const m = region(ex.muscleGroup);
                          return m ? (
                            <View
                              key={i}
                              style={{
                                width: 52,
                                height: 52,
                                backgroundColor: t.background,
                                borderRadius: 14,
                                alignItems: 'center',
                                justifyContent: 'center',
                                overflow: 'hidden',
                              }}
                            >
                              <View style={{ transform: [{ scale: 0.58 }] }}>
                                <MuscleIcon m={m} theme={t} />
                              </View>
                            </View>
                          ) : (
                            <Thumb key={i} ex={ex} size={52} />
                          );
                        })}
                        {r.exercises.length > 4 && <Label muted>+{r.exercises.length - 4}</Label>}
                      </View>
                      <Button
                        label="Start routine"
                        icon="play"
                        active
                        onPress={() => n.navigate('ActiveSession', { workout: r })}
                      >
                        Start workout
                      </Button>
                    </View>
                  ))}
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
  const demo = useDemo();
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
          <MovementCards
            exercises={day.exercises}
            controller={demo}
            group={String(i)}
            guide={(exercise) => n.navigate('ExerciseDetail', { exercise })}
          />
          <Button onPress={() => n.navigate('Routine', { routine: day, copy: true })}>
            Customize day
          </Button>
        </View>
      ))}
    </Page>
  );
}
export function Routine({ route, navigation: n }) {
  const demo = useDemo();
  const src = route.params?.routine;
  const { prefs, updatePrefs } = useOnboarding(),
    { theme: t } = useTheme();
  const [title, name] = useState(src?.title || ''),
    [folder, organize] = useState(src?.folder || ''),
    [list, set] = useState(src?.exercises || []),
    [adding, pick] = useState(false);
  function save(start) {
    const id = (!route.params?.copy && src?.id) || String(Date.now());
    const routine = { id, title: title.trim(), folder: folder.trim(), exercises: list };
    updatePrefs({ routines: [routine, ...(prefs.routines || []).filter((r) => r.id !== id)] });
    if (start) n.replace('ActiveSession', { workout: routine });
    else n.goBack();
  }
  const invalid = list.some((ex) => !validPlan(ex));
  const disabled = !title.trim() || !list.length || invalid;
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
      <TextInput
        accessibilityLabel="Routine folder"
        value={folder}
        onChangeText={organize}
        placeholder="Folder name (optional)"
        maxLength={35}
        style={{
          color: t.textPrimary,
          backgroundColor: t.surface,
          padding: 16,
          borderRadius: 16,
          fontSize: 16,
        }}
        placeholderTextColor={t.textSecondary}
      />
      {!!prefs.routines?.some((r) => r.folder) && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {[...new Set(prefs.routines.map((r) => r.folder).filter(Boolean))].map((f) => (
            <Button
              key={f}
              icon="folder-open-outline"
              active={f === folder}
              onPress={() => organize(folder === f ? '' : f)}
            >
              {f}
            </Button>
          ))}
        </ScrollView>
      )}
      {list.map((ex, i) => (
        <View key={i} style={{ backgroundColor: t.surface, borderRadius: 16, padding: 12, gap: 8 }}>
          <Prescription
            ex={ex}
            controller={demo}
            number={i + 1}
            change={(updated) => set(list.map((v, j) => (i === j ? updated : v)))}
            guide={() => n.navigate('ExerciseDetail', { exercise: ex })}
            replace={() => {
              demo.select(null);
              pick({ index: i });
            }}
            remove={() => set(list.filter((_, j) => j !== i))}
          />
          {i > 0 && (
            <Button
              icon="arrow-up"
              onPress={() => {
                const copy = [...list];
                copy.splice(i - 1, 2, ex, list[i - 1]);
                set(copy);
              }}
            >
              Move up
            </Button>
          )}
        </View>
      ))}
      <Button icon="add" disabled={list.length >= 30} onPress={() => pick(true)}>
        Add exercise
      </Button>
      <Button
        icon="share-outline"
        disabled={disabled}
        onPress={() => n.navigate('Exchange', { days: [{ title, exercises: list }] })}
      >
        Share routine
      </Button>
      <Modal visible={!!adding} animationType="slide" onRequestClose={() => pick(false)}>
        <SafeAreaView style={{ flex: 1, paddingTop: 16, backgroundColor: t.background }}>
          <Picker
            multiple={adding === true ? 30 - list.length : 0}
            choose={(e) => {
              set(
                adding === true
                  ? [...list, ...e]
                  : list.map((v, i) => (i === adding.index ? e : v)),
              );
              pick(false);
            }}
            close={() => pick(false)}
          />
        </SafeAreaView>
      </Modal>
    </Page>
  );
}
