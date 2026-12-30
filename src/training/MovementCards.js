import React, { useEffect, useState } from 'react';
import { AppState, Image, Pressable, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import { useTheme } from '../context/ThemeContext';
import { lookup, videos } from '../services/exerciseDbService';
import { Button, Label, line } from './ui';
import PlanCard from '../components/PlanCard';

// The Flow silhouette index is tied to the exercise catalog, never to list position.
const rig = require.context('../../docs/atelier/art/rig', false, /\d{4}\.webp$/);
const posterById = new Map(
  videos.map((item, index) => [item.id, './' + String(index).padStart(4, '0') + '.webp']),
);
function Poster({ item }) {
  const [fallback, setFallback] = useState(false);
  const file = posterById.get(item.id);
  return (
    <Image
      source={fallback || !file ? item.poster : rig(file)}
      onError={() => setFallback(true)}
      style={{ width: '100%', height: '100%' }}
      resizeMode="contain"
    />
  );
}

// Mount just the selected decoder, even when the plan spans an entire week.
function Clip({ item }) {
  const { theme: t } = useTheme();
  const [failed, fail] = useState(false),
    [paused, setPaused] = useState(false);
  const player = useVideoPlayer(item.video, (p) => {
    p.loop = true;
    p.muted = true;
  });
  useEffect(() => {
    const subscription = player.addListener('statusChange', ({ status }) =>
      fail(status === 'error'),
    );
    if (player.status === 'error') fail(true);
    else player.play();
    return () => subscription.remove();
  }, [player]);
  return failed ? (
    <Label color={t.error}>Video unavailable. Close the demo and try again.</Label>
  ) : (
    <View style={{ borderRadius: 16, overflow: 'hidden', backgroundColor: '#122731' }}>
      <VideoView
        player={player}
        nativeControls={false}
        playsInline
        contentFit="contain"
        surfaceType="textureView"
        style={{ width: '100%', height: 242 }}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={(paused ? 'Resume ' : 'Pause ') + item.name}
        onPress={() => {
          if (paused) player.play();
          else player.pause();
          setPaused(!paused);
        }}
        style={{
          position: 'absolute',
          right: 8,
          top: 8,
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: '#09151cbc',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Ionicons name={paused ? 'play' : 'pause'} size={20} color="white" />
      </Pressable>
    </View>
  );
}

export function useDemo(controller) {
  const [playing, select] = useState(null);
  const focused = useIsFocused();
  useEffect(() => {
    if (controller) return;
    if (!focused) {
      select(null);
      return;
    }
    const listener = AppState.addEventListener('change', (s) => {
      if (s !== 'active') select(null);
    });
    return () => listener.remove();
  }, [focused, !!controller]);
  return controller || { playing: focused ? playing : null, select };
}

export function MovementCard({
  ex,
  index,
  subtitle,
  guide,
  edit,
  compact = false,
  demo,
  identity,
  embedded = false,
}) {
  const { theme: t } = useTheme(),
    item = lookup(ex.name);
  const key = identity + ':' + ex.name;
  const open = demo.playing === key && item?.video != null;
  const toggle = () => demo.select(open ? null : key);
  const text =
    subtitle ||
    [
      ex.sets && ex.sets + ' sets',
      ex.reps && ex.reps + (/^\d+([-–]\d+)?$/.test(ex.reps) ? ' reps' : ''),
      ex.rest && ex.rest + (/^\d+$/.test(ex.rest) ? 's rest' : ' rest'),
    ]
      .filter(Boolean)
      .join(' · ');
  const name = ex.name;
  const body = (
    <>
      {open && <Clip key={key} item={item} />}
      <View style={{ ...line, gap: 8 }}>
        {!open && !compact && item?.poster != null && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={'Preview ' + name}
            onPress={toggle}
            style={{
              width: '26%',
              maxWidth: 97,
              aspectRatio: 1,
              borderRadius: 16,
              overflow: 'hidden',
              backgroundColor: t.surfaceLight,
            }}
          >
            <Poster key={item.id} item={item} />
          </Pressable>
        )}
        <Pressable
          style={{ flex: 1, gap: 4, minWidth: 0 }}
          accessibilityRole="button"
          accessibilityLabel={(guide ? 'Guide for ' : 'Preview ') + name}
          disabled={!guide && item?.video == null}
          onPress={guide || toggle}
        >
          {!compact && (
            <Label bold size={10} color={t.primary} style={{ letterSpacing: 1 }}>
              {'EXERCISE ' + String(index + 1).padStart(2, '0')}
            </Label>
          )}
          <Label bold size={16}>
            {name}
          </Label>
          {!!text && (
            <Label muted size={13}>
              {text}
            </Label>
          )}
          {!guide && !!ex.notes && (
            <Label muted size={13}>
              {ex.notes}
            </Label>
          )}
          {open && item.track === 'estimated' && (
            <Label muted size={12}>
              Estimated 3D motion
            </Label>
          )}
        </Pressable>
        <View style={{ gap: 4 }}>
          {item?.video != null && (
            <Button
              label={(open ? 'Close ' : 'Play ') + name + ' 3D demo'}
              icon={open ? 'close' : 'play'}
              active
              onPress={toggle}
            />
          )}
          {edit && (
            <Button
              label={'Edit ' + name}
              icon="ellipsis-horizontal"
              onPress={() => {
                demo.select(null);
                edit();
              }}
            />
          )}
        </View>
      </View>
    </>
  );
  return embedded ? (
    <View style={{ gap: 10 }}>{body}</View>
  ) : (
    <PlanCard selected={open}>{body}</PlanCard>
  );
}
export function MovementCards({ exercises, guide, group = '', controller }) {
  const local = useDemo(controller);
  return (
    <View style={{ gap: 10 }}>
      {exercises.map((ex, i) => (
        <MovementCard
          key={i + ex.name}
          ex={ex}
          index={i}
          identity={group + ':' + i}
          demo={local}
          guide={guide ? () => guide(ex) : undefined}
        />
      ))}
    </View>
  );
}
