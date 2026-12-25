import Sheet from './Sheet';
import { MuscleIcon, region } from './MuscleIcon';
import React, { useState, useEffect, useMemo } from 'react';
import { View, FlatList, Pressable, TextInput, ScrollView, Image, Linking } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import * as Speech from 'expo-speech';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { Page, Label, Button, line, Reveal, useMotion, Thumb } from './ui';
import { useTheme } from '../context/ThemeContext';
import { useOnboarding } from '../context/OnboardingContext';
import { useWorkoutLog } from '../context/WorkoutLogContext';
import { history, record } from '../utils/training';
import { catalog, videos, lookup, search, prescribe } from '../services/exerciseDbService';
function useFavorites() {
  const { prefs, updatePrefs } = useOnboarding();
  const stars = prefs.favoriteExercises || [];
  return [
    stars,
    (id) =>
      updatePrefs({
        favoriteExercises: stars.includes(id) ? stars.filter((x) => x !== id) : [...stars, id],
      }),
  ];
}
export function Exercises({ navigation: n }) {
  const { theme: t } = useTheme(),
    [stars, toggle] = useFavorites();
  const { logs } = useWorkoutLog();
  const [sort, order] = useState('Default');
  const [place, where] = useState('All gyms');
  const frequent = useMemo(() => {
    const map = new Map();
    for (const l of logs)
      for (const ex of l.exercisesList || []) map.set(ex.name, (map.get(ex.name) || 0) + 1);
    return map;
  }, [logs]);
  const [mode, setMode] = useState('Muscle'),
    [group, select] = useState(''),
    [q, type] = useState(''),
    [level, setLevel] = useState('All levels'),
    [favorites, filter] = useState(false),
    [only, video] = useState(false);
  const [menu, open] = useState(null);
  const filters = [
    [
      'Experience level',
      level,
      setLevel,
      ['All levels', 'beginner', 'intermediate', 'advanced', 'expert'],
    ],
    ['Training location', place, where, ['All gyms', 'Bodyweight', 'Home gym', 'Small gym']],
    ['Sort exercises', sort, order, ['Default', 'A–Z', 'Most used']],
  ];
  const key = mode === 'Muscle' ? 'target' : 'equipment';
  const items = useMemo(
    () =>
      search(q, only ? videos : catalog)
        .filter(
          (e) =>
            (place === 'All gyms' ||
              e.equipment.split(', ').every((k) =>
                (
                  ({
                    Bodyweight: ['bodyweight', 'body only', 'none (bodyweight exercise)'],
                    'Home gym': ['bodyweight', 'body only', 'dumbbell', 'bands', 'bench'],
                    'Small gym': ['bodyweight', 'body only', 'barbell', 'dumbbell', 'bench', 'cable'],
                  })[place] || []
                ).includes(k),
              )) &&
            (!favorites || stars.includes(e.id)) &&
            (level === 'All levels' || e.level === 'all levels' || e.level === level) &&
            (mode !== 'Cardio' || e.target === 'cardio' || e.category === 'cardio'),
        )
        .sort((a, b) =>
          sort === 'A–Z'
            ? a.name.localeCompare(b.name)
            : sort === 'Most used'
              ? (frequent.get(b.name) || 0) - (frequent.get(a.name) || 0)
              : 0,
        ),
    [q, only, level, favorites, mode, stars, sort, frequent, place],
  );
  const groups = {};
  for (const e of items) for (const field of new Set(e[key].split(', '))) (groups[field] ??= []).push(e);
  const grid = !!group || !!q || favorites || mode === 'Cardio';
  return (
    <Page
      scroll={false}
      title={group ? group[0].toUpperCase() + group.slice(1) : 'Exercises'}
      back={group ? () => select('') : undefined}
      trailing={
        <Button
          label="Favorites"
          icon={favorites ? 'star' : 'star-outline'}
          active={favorites}
          onPress={() => {
            select('');
            filter(!favorites);
          }}
        />
      }
    >
      <View style={{ gap: 10, paddingHorizontal: 16, paddingBottom: 8 }}>
        <View
          style={{
            ...line,
            backgroundColor: t.surface,
            borderWidth: 1,
            borderColor: t.border,
            borderRadius: 16,
            paddingHorizontal: 14,
          }}
        >
          <Ionicons name="search-outline" color={t.textSecondary} size={21} />
          <TextInput
            style={{
              flex: 1,
              minWidth: 0,
              height: 50,
              fontFamily: 'Manrope_500Medium',
              fontSize: 16,
              color: t.textPrimary,
            }}
            accessibilityLabel="Find exercise"
            value={q}
            onChangeText={(v) => {
              type(v);
              select('');
            }}
            placeholder="Search exercises"
            placeholderTextColor={t.textSecondary}
          />
          {!!q && (
            <Pressable
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              onPress={() => type('')}
            >
              <Ionicons name="close-circle" color={t.textSecondary} size={22} />
            </Pressable>
          )}
        </View>
        <View style={{ ...line, gap: 4 }}>
          {['Muscle', 'Equipment', 'Cardio'].map((k) => (
            <Button
              key={k}
              style={{ flex: 1, paddingHorizontal: 3 }}
              active={mode === k}
              onPress={() => {
                setMode(k);
                select('');
                type('');
              }}
            >
              {k}
            </Button>
          ))}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
          <Button
            icon={only ? 'videocam' : 'videocam-outline'}
            active={only}
            onPress={() => video(!only)}
          >
            Videos only
          </Button>
          {filters.map(([name, current, , options], i) => (
            <Button
              icon="chevron-down"
              key={name}
              active={current !== options[0]}
              onPress={() => open(i)}
            >
              {current}
            </Button>
          ))}
        </ScrollView>
        <View style={{ ...line, justifyContent: 'space-between', minHeight: 30 }}>
          <Label muted size={12}>
            {(group ? groups[group] || [] : items).length} exercises ·{' '}
            {(group ? groups[group] || [] : items).filter((e) => e.video != null).length} demos
          </Label>
          {(only ||
            q ||
            favorites ||
            place !== 'All gyms' ||
            level !== 'All levels' ||
            sort !== 'Default' ||
            mode !== 'Muscle' ||
            !!group) && (
            <Pressable
              accessibilityRole="button"
              hitSlop={7}
              onPress={() => {
                video(false);
                type('');
                filter(false);
                where('All gyms');
                setLevel('All levels');
                order('Default');
                setMode('Muscle');
                select('');
              }}
            >
              <Label size={13} color={t.primary} bold>
                Reset
              </Label>
            </Pressable>
          )}
        </View>
      </View>
      {menu !== null && (
        <Sheet title={filters[menu][0]} close={() => open(null)}>
          {filters[menu][3].map((option) => (
            <Button
              key={option}
              active={filters[menu][1] === option}
              onPress={() => {
                filters[menu][2](option);
                open(null);
              }}
            >
              {option}
            </Button>
          ))}
        </Sheet>
      )}
      {grid ? (
        <FlatList
          key="grid"
          data={group ? groups[group] || [] : items}
          contentContainerStyle={{ padding: 12 }}
          numColumns={2}
          keyExtractor={(item) => item.id}
          initialNumToRender={8}
          ListEmptyComponent={<Label muted>Try another search or clear your filters.</Label>}
          renderItem={({ item: e }) => (
            <View style={{ width: '50%', padding: 5 }}>
              <Pressable
                onPress={() => n.navigate('ExerciseDetail', { exercise: prescribe(e) })}
                style={{ borderRadius: 18, overflow: 'hidden', backgroundColor: t.surface, flex: 1 }}
              >
                {e.poster ? (
                  <Image style={{ height: 138, width: '100%' }} source={e.poster} resizeMode="cover" />
                ) : (
                  <View style={{ height: 110, alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="book-outline" color={t.primary} size={30} />
                  </View>
                )}
                <View style={{ padding: 12, gap: 5 }}>
                  <Label bold>{e.name}</Label>
                  <Label muted size={11}>
                    {e.video != null ? '▶  Video' : 'Written guide'} · {e.level}
                  </Label>
                </View>
              </Pressable>
              <Button
                label={'Favorite ' + e.name}
                style={{ position: 'absolute', right: 10, top: 10, backgroundColor: t.surface }}
                active={stars.includes(e.id)}
                icon={stars.includes(e.id) ? 'star' : 'star-outline'}
                onPress={() => toggle(e.id)}
              />
            </View>
          )}
        />
      ) : (
        <FlatList
          key="categories"
          data={Object.keys(groups).sort((a, b) => groups[b].length - groups[a].length)}
          contentContainerStyle={{ paddingHorizontal: 16 }}
          keyExtractor={(x) => x}
          ListEmptyComponent={<Label muted>No matching exercises</Label>}
          renderItem={({ item: g }) => (
            <Pressable
              style={{
                ...line,
                padding: 10,
                gap: 14,
                marginBottom: 8,
                backgroundColor: t.surface,
                borderRadius: 20,
              }}
              onPress={() => select(g)}
            >
              {mode === 'Muscle' && region(g) ? (
                <View
                  style={{
                    width: 72,
                    height: 72,
                    justifyContent: 'center',
                    alignItems: 'center',
                    overflow: 'hidden',
                    borderRadius: 16,
                    backgroundColor: t.background,
                  }}
                >
                  <MuscleIcon m={region(g)} theme={t} />
                </View>
              ) : (
                <Thumb ex={groups[g].find((ex) => ex.poster) || groups[g][0]} size={60} />
              )}
              <View style={{ flex: 1, gap: 4 }}>
                <Label bold size={16} style={{ textTransform: 'capitalize' }}>
                  {g}
                </Label>
                <Label size={12} muted>
                  {groups[g].length} exercises
                </Label>
              </View>
              <Ionicons name="chevron-forward" color={t.textSecondary} size={18} />
            </Pressable>
          )}
        />
      )}
    </Page>
  );
}
function Demo({ item }) {
  const focused = useIsFocused(),
    motion = useMotion();
  const [paused, set] = useState(null),
    [speed, rate] = useState(1),
    [failed, fail] = useState(false);
  const player = useVideoPlayer(item.video, (p) => {
    p.muted = true;
    p.loop = true;
  });
  const playing = focused && !(paused ?? !motion);
  useEffect(() => {
    const sub = player.addListener('statusChange', ({ status }) => fail(status === 'error'));
    return () => sub.remove();
  }, [player]);
  useEffect(() => {
    if (playing) player.play();
    else player.pause();
  }, [player, playing]);
  useEffect(() => {
    player.playbackRate = speed;
  }, [speed, player]);
  return (
    <View style={{ gap: 9 }}>
      <View style={{ overflow: 'hidden', backgroundColor: '#000', borderRadius: 20 }}>
        {failed ? (
          <Image
            source={item.poster}
            resizeMode="contain"
            style={{ width: '100%', aspectRatio: 1.45 }}
          />
        ) : (
          <VideoView
            player={player}
            contentFit="contain"
            nativeControls={false}
            playsInline
            style={{ width: '100%', aspectRatio: 1.45 }}
          />
        )}
      </View>
      {failed ? (
        <Label muted>Playback failed. Reopen the guide to retry.</Label>
      ) : (
        <View style={line}>
          <Button icon={playing ? 'pause' : 'play'} onPress={() => set(playing)}>
            {playing ? 'Pause' : 'Play'}
          </Button>
          <Button onPress={() => rate(speed === 1 ? 0.5 : 1)}>{speed + '×'}</Button>
          <Label muted size={11}>
            {item.credit ? 'Human demo' : 'AI animation'}
          </Label>
        </View>
      )}
      {item.credit && (
        <View style={{ gap: 4 }}>
          <Label muted size={11} onPress={() => Linking.openURL(item.source)}>
            Video by {item.credit} via wger · source ↗
          </Label>
          <Label
            muted
            size={11}
            onPress={() => Linking.openURL('https://creativecommons.org/licenses/by-sa/4.0/')}
          >
            Resized and muted · CC BY-SA 4.0 ↗
          </Label>
        </View>
      )}
    </View>
  );
}
export function Detail({ navigation: n, route }) {
  const ex = route.params.exercise,
    item = lookup(ex.name) || ex.exerciseDbData || ex.details || {};
  const { prefs } = useOnboarding();
  const [alt, switchDemo] = useState(!!(item.alternate && prefs.human));
  const { logs } = useWorkoutLog(),
    past = history(logs, ex.name);
  const [stars, toggle] = useFavorites(),
    [tab, select] = useState('Overview'),
    [speaking, say] = useState(false);
  const focused = useIsFocused();
  useEffect(
    () => () => {
      Speech.stop().catch(() => {});
    },
    [focused],
  );
  const cues = Array.isArray(item.instructions)
    ? item.instructions
    : [item.instructions].filter(Boolean);
  const { theme: t } = useTheme();
  const [audio, openAudio] = useState(false);
  const stop = () => {
    Speech.stop().catch(() => {});
    say(false);
  };
  const closeAudio = () => {
    stop();
    openAudio(false);
  };
  function listen() {
    if (speaking) return stop();
    say(true);
    const end = () => say(false);
    Speech.speak(cues.join('. '), { language: 'en-US', onDone: end, onStopped: end, onError: end });
  }
  const data = past
    .slice(0, 12)
    .reverse()
    .map((x) => Math.max(...x.sets.map((s) => s.weight || 0)));
  return (
    <View style={{ flex: 1, backgroundColor: '#0008' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss guide"
        onPress={() => n.goBack()}
        style={{ height: '7%' }}
      />
      <View
        style={{
          flex: 1,
          backgroundColor: t.background,
          borderTopLeftRadius: 26,
          borderTopRightRadius: 26,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            width: 42,
            height: 4,
            borderRadius: 3,
            backgroundColor: t.borderLight,
            alignSelf: 'center',
            marginTop: 10,
          }}
        />
        <Page
          title={ex.name}
          back={() => n.goBack()}
          trailing={
            <View style={{ ...line, gap: 6 }}>
              {!!cues.length && (
                <Button
                  label="Audio instructions"
                  icon="headset-outline"
                  onPress={() => openAudio(true)}
                />
              )}
              {item.id && (
                <Button
                  label="Favorite"
                  active={stars.includes(item.id)}
                  icon={stars.includes(item.id) ? 'star' : 'star-outline'}
                  onPress={() => toggle(item.id)}
                />
              )}
            </View>
          }
        >
          {audio && (
            <Sheet
              title="Audio instructions"
              close={closeAudio}
              footer={
                <Button primary icon={speaking ? 'stop' : 'headset-outline'} onPress={listen}>
                  {speaking ? 'Stop audio' : 'Listen now'}
                </Button>
              }
            >
              <Label bold size={19}>
                {ex.name}
              </Label>
              {cues.map((cue, i) => (
                <Label key={i} style={{ lineHeight: 22 }}>
                  {i + 1}. {cue}
                </Label>
              ))}
            </Sheet>
          )}
          {item.video != null && <Demo key={String(alt)} item={alt ? item.alternate : item} />}
          {item.alternate && (
            <Button onPress={() => switchDemo(!alt)}>
              {alt ? 'Show animation' : 'Show human demo'}
            </Button>
          )}
          <Label bold size={23}>
            {ex.name}
          </Label>
          <View style={{ ...line, gap: 4 }}>
            {['Overview', 'Instructions', 'Analytics'].map((k) => (
              <Button
                style={{ paddingHorizontal: 3, flex: 1 }}
                key={k}
                active={tab === k}
                onPress={() => select(k)}
              >
                {k}
              </Button>
            ))}
          </View>
          <Reveal key={tab} style={{ gap: 12 }}>
            {tab === 'Overview' ? (
              <>
                {[
                  ['Primary', item.target || ex.muscleGroup || ex.targetMuscles?.join(', ')],
                  ['Secondary', item.secondaryMuscles?.join(', ')],
                  ['Equipment', item.equipment || item.equipmentName],
                  ['Experience', item.level],
                ].map(([k, v]) =>
                  v ? (
                    <View key={k} style={line}>
                      <Label muted style={{ width: 105 }}>
                        {k}
                      </Label>
                      <Label bold style={{ flex: 1, textTransform: 'capitalize' }}>
                        {v}
                      </Label>
                    </View>
                  ) : null,
                )}
                <Button
                  icon="add"
                  onPress={() =>
                    n.navigate('Routine', { copy: true, routine: { title: ex.name, exercises: [ex] } })
                  }
                >
                  Build a routine
                </Button>
              </>
            ) : tab === 'Instructions' ? (
              <>
                {!!cues.length && (
                  <Button icon="headset-outline" onPress={listen}>
                    {speaking ? 'Stop audio' : 'Listen to instructions'}
                  </Button>
                )}
                {item.cueAuthor && (
                  <View>
                    <Label muted size={11} onPress={() => Linking.openURL(item.cueUrl)}>
                      Cues adapted from {item.cueAuthor} via wger ↗
                    </Label>
                    <Label
                      muted
                      size={11}
                      onPress={() =>
                        Linking.openURL(
                          item.cueLicense === 3
                            ? 'https://creativecommons.org/publicdomain/zero/1.0/'
                            : 'https://creativecommons.org/licenses/by-sa/' +
                                (item.cueLicense === 1 ? '3.0' : '4.0') +
                                '/',
                        )
                      }
                    >
                      {item.cueLicense === 3
                        ? 'CC0'
                        : item.cueLicense === 1
                          ? 'CC BY-SA 3.0'
                          : 'CC BY-SA 4.0'}{' '}
                      ↗
                    </Label>
                  </View>
                )}
                {cues.length ? (
                  cues.map((step, i) => (
                    <Label key={i} style={{ lineHeight: 23 }}>
                      {i + 1}. {step}
                    </Label>
                  ))
                ) : (
                  <Label muted>No written cues for this variation.</Label>
                )}
              </>
            ) : (
              <>
                <Label size={19} bold>
                  Best weight · {record(logs, ex.name)} kg
                </Label>
                {!past.length && <Label muted>Complete a working set to see your history.</Label>}
                <View style={{ ...line, alignItems: 'flex-end' }}>
                  {data.map((w, i) => (
                    <View
                      key={i}
                      style={{
                        height: Math.max(3, (90 * w) / Math.max(1, ...data)),
                        flex: 1,
                        backgroundColor: '#8e80ed',
                        borderRadius: 5,
                      }}
                    />
                  ))}
                </View>
                {past.map((h, i) => (
                  <Label key={i}>
                    {h.date}{' '}
                    {h.sets
                      .map((s) => (s.seconds ? s.seconds + 's' : s.weight + ' kg × ' + s.reps))
                      .join('  ·  ')}
                  </Label>
                ))}
              </>
            )}
          </Reveal>
        </Page>
      </View>
    </View>
  );
}
