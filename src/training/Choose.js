import React, { useState } from 'react';
import { View, TextInput, FlatList, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Label, Button, Thumb, line } from './ui';
import { useTheme } from '../context/ThemeContext';
import { useOnboarding } from '../context/OnboardingContext';
import { catalog, search, prescribe } from '../services/exerciseDbService';
export default function Picker({ choose, close, multiple = 0 }) {
  const { theme: t } = useTheme(),
    { prefs } = useOnboarding();
  const [q, type] = useState(''),
    [only, filter] = useState(false),
    [fav, star] = useState(false),
    [tab, select] = useState('All'),
    [muscle, pick] = useState(''),
    [batch, set] = useState([]);
  const list = search(q, catalog).filter(
    (e) =>
      (!fav || prefs.favoriteExercises?.includes(e.id)) &&
      (!only || e.video != null) &&
      (tab !== 'Cardio' || e.category === 'cardio' || e.target === 'cardio') &&
      (!muscle || e.target === muscle),
  );
  function add(item) {
    if (!multiple) return choose(prescribe(item));
    if (batch.includes(item)) set(batch.filter((e) => e !== item));
    else if (batch.length < multiple) set([...batch, item]);
  }
  return (
    <View style={{ flex: 1, paddingHorizontal: 16, gap: 10 }}>
      <View style={{ ...line, backgroundColor: t.surface, borderRadius: 26, paddingLeft: 14 }}>
        <Ionicons name="search" size={19} color={t.textSecondary} />
        <TextInput
          accessibilityLabel="Search exercises"
          placeholderTextColor={t.textSecondary}
          placeholder="Search exercises"
          style={{ flex: 1, minWidth: 0, fontSize: 16, height: 48, color: t.textPrimary }}
          value={q}
          onChangeText={type}
        />
        <Button
          label="Favorites"
          icon={fav ? 'star' : 'star-outline'}
          active={fav}
          onPress={() => star(!fav)}
        />
        {close && <Button icon="close" label="Close" onPress={close} />}
      </View>
      <View style={{ ...line, gap: 5 }}>
        {['All', 'By muscle', 'Cardio'].map((k) => (
          <Button
            key={k}
            active={tab === k}
            style={{ flex: 1, paddingHorizontal: 2 }}
            onPress={() => {
              select(k);
              pick('');
            }}
          >
            {k}
          </Button>
        ))}
      </View>
      {tab === 'By muscle' && (
        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 6 }}
          >
            {[...new Set(catalog.map((e) => e.target))].sort().map((m) => (
              <Button active={m === muscle} key={m} onPress={() => pick(muscle === m ? '' : m)}>
                {m}
              </Button>
            ))}
          </ScrollView>
        </View>
      )}
      <View style={line}>
        <Label muted size={12} style={{ flex: 1 }}>
          {list.length} exercises
        </Label>
        <Button active={only} icon="videocam-outline" onPress={() => filter(!only)}>
          With videos
        </Button>
      </View>
      <FlatList
        data={list}
        extraData={batch}
        initialNumToRender={8}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(e) => e.id}
        ListEmptyComponent={<Label muted>No matches. Try a different filter.</Label>}
        renderItem={({ item: e }) => (
          <Pressable
            accessibilityRole={multiple ? 'checkbox' : 'button'}
            accessibilityState={multiple ? { checked: batch.includes(e) } : undefined}
            onPress={() => add(e)}
            style={{ ...line, paddingVertical: 10 }}
          >
            <Thumb ex={e} />
            <View style={{ flex: 1, gap: 4 }}>
              <Label bold>{e.name}</Label>
              <Label muted size={12}>
                {e.target} · {e.equipment}
              </Label>
            </View>
            <Ionicons
              name={!multiple ? 'chevron-forward' : batch.includes(e) ? 'checkbox' : 'square-outline'}
              size={20}
              color={batch.includes(e) ? t.primary : t.textSecondary}
            />
          </Pressable>
        )}
      />
      {!!multiple && (
        <Button
          primary
          style={{ marginBottom: 10 }}
          onPress={() => choose(batch.map((e) => prescribe(e)))}
          disabled={!batch.length}
        >
          {batch.length ? 'Add selected (' + batch.length + ')' : 'Select up to ' + multiple}
        </Button>
      )}
    </View>
  );
}
