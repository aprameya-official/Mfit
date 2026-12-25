import React from 'react';
import { View } from 'react-native';
import Body from 'react-native-body-highlighter';
export const MUSCLES = [
  { id: 'chest', label: 'Chest', slug: 'chest', side: 'front' },
  { id: 'back', label: 'Back', slug: 'upper-back', side: 'back' },
  { id: 'shoulders', label: 'Shoulders', slug: 'deltoids', side: 'front' },
  { id: 'biceps', label: 'Biceps', slug: 'biceps', side: 'front' },
  { id: 'triceps', label: 'Triceps', slug: 'triceps', side: 'back' },
  { id: 'quadriceps', label: 'Quadriceps', slug: 'quadriceps', side: 'front' },
  { id: 'glutes', label: 'Glutes', slug: 'gluteal', side: 'back' },
  { id: 'hamstrings', label: 'Hamstrings', slug: 'hamstring', side: 'back' },
  { id: 'abdominals', label: 'Abdominals', slug: 'abs', side: 'front' },
  { id: 'obliques', label: 'Obliques', slug: 'obliques', side: 'front' },
  { id: 'trapezius', label: 'Trapezius', slug: 'trapezius', side: 'back' },
  { id: 'forearms', label: 'Forearms', slug: 'forearm', side: 'front' },
  { id: 'adductors', label: 'Adductors', slug: 'adductors', side: 'front' },
  { id: 'abductors', label: 'Abductors', slug: 'abductors', side: 'back' },
  { id: 'calves', label: 'Calves', slug: 'calves', side: 'back' },
];

const ICON_SIZE = 90;

// Each muscle needs a specific vertical offset to center the highlighted region
// in the 90x90 clipped viewport. The Body SVG at scale=0.7 is ~140x280.
// Negative top = shift body upward to show lower regions.
const MUSCLE_OFFSETS = {
  chest: { top: -20 },
  back: { top: -20 },
  shoulders: { top: -30 },
  trapezius: { top: -35 },
  biceps: { top: -45 },
  triceps: { top: -45 },
  forearms: { top: -75 },
  abdominals: { top: -60 },
  obliques: { top: -60 },
  glutes: { top: -100 },
  quadriceps: { top: -115 },
  hamstrings: { top: -115 },
  adductors: { top: -115 },
  abductors: { top: -115 },
  calves: { top: -175 },
};

export const MuscleIcon = React.memo(({ m, theme }) => {
  const offset = MUSCLE_OFFSETS[m.id] || { top: 0 };

  const data =
    m.id === 'back'
      ? [
          { slug: 'upper-back', intensity: 2 },
          { slug: 'lower-back', intensity: 2 },
        ]
      : [{ slug: m.slug, intensity: 2 }];

  return (
    <View
      style={{
        width: ICON_SIZE,
        height: ICON_SIZE,
        overflow: 'hidden',
        alignItems: 'center',
        borderRadius: 12,
      }}
    >
      <View style={{ position: 'absolute', top: offset.top, alignItems: 'center' }}>
        <Body
          data={data}
          gender="male"
          side={m.side}
          scale={0.7}
          colors={['#245061', theme.primary]}
          defaultFill="#245061"
        />
      </View>
    </View>
  );
});

const regions = {
  traps: 'trapezius',
  lats: 'back',
  'middle back': 'back',
  soleus: 'calves',
  brachialis: 'biceps',
};
export function region(name) {
  if (name === 'lower back') return { id: 'abdominals', slug: 'lower-back', side: 'back' };
  if (name === 'neck') return { id: 'neck', slug: 'neck', side: 'front' };
  if (name === 'tibialis') return { id: 'calves', slug: 'tibialis', side: 'front' };
  return MUSCLES.find((m) => m.id === (regions[name] || name));
}
