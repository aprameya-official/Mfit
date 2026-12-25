import React, { useRef, useState, useMemo } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import CustomText from './CustomText';

const pitch = 8;
const marks = Array.from(
  { length: 50 },
  (_, i) => 'M' + (i * pitch + 1) + ' 56v-' + (!i ? 40 : i % 10 === 0 ? 27 : i % 5 === 0 ? 18 : 10),
).join(' ');
export default function HorizontalRuler({
  min = 30,
  max = 200,
  initial = 70,
  unit = 'kg',
  onValueChange,
}) {
  const { theme: t } = useTheme();
  const [selected, select] = useState(initial),
    [width, measure] = useState(0);
  const scroll = useRef(null);
  // Persist kilograms. Only convert the display when the user changes units.
  const display = (kg) => kg * (unit === 'lb' ? 2.20462262 : 1);
  const ticks = useMemo(
    () =>
      Array.from({ length: Math.ceil((max - min) / 5) + 1 }, (_, i) => {
        const kg = min + i * 5;
        return (
          <View key={kg} style={{ width: Math.min(5, Math.max(0, max - kg)) * 10 * pitch, height: 80 }}>
            {kg < max && (
              <Svg width={pitch * 50} height={57}>
                <Path d={marks} stroke={t.textSecondary} strokeWidth={1.5} />
              </Svg>
            )}
            <CustomText
              style={{
                position: 'absolute',
                top: 60,
                width: 56,
                left: -28,
                textAlign: 'center',
                fontSize: 12,
                color: t.textSecondary,
              }}
            >
              {Math.round(display(kg))}
            </CustomText>
          </View>
        );
      }),
    [min, max, unit, t.textSecondary],
  );
  const seek = (kg) => scroll.current?.scrollTo({ x: (kg - min) * pitch * 10, y: 0, animated: false });
  const change = (kg) => {
    const value = Number(Math.min(max, Math.max(min, kg)).toFixed(1));
    if (value !== selected) {
      select(value);
      onValueChange?.(value);
    }
  };
  const arrow = (delta) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={delta < 0 ? 'Decrease weight' : 'Increase weight'}
      onPress={() => {
        change(selected + delta);
        seek(Math.max(min, Math.min(max, selected + delta)));
      }}
      style={{ padding: 12, backgroundColor: t.surface, borderRadius: 25 }}
    >
      <Ionicons size={20} name={delta < 0 ? 'remove' : 'add'} color={t.textPrimary} />
    </Pressable>
  );
  return (
    <View style={{ alignItems: 'center', gap: 18, paddingVertical: 12 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
        }}
      >
        {arrow(-0.1)}
        <CustomText
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{ fontSize: 52, flexShrink: 1, fontWeight: '800', color: t.textPrimary }}
        >
          {display(selected).toFixed(1)}
          <CustomText style={{ fontSize: 19, color: t.textSecondary }}> {unit}</CustomText>
        </CustomText>
        {arrow(0.1)}
      </View>
      <View onLayout={(e) => measure(e.nativeEvent.layout.width)} style={{ height: 86, width: '100%' }}>
        {!!width && (
          <ScrollView
            key={width}
            ref={scroll}
            horizontal
            showsHorizontalScrollIndicator={false}
            snapToInterval={pitch}
            decelerationRate="fast"
            onContentSizeChange={() => seek(selected)}
            onScroll={(e) => change(min + e.nativeEvent.contentOffset.x / (pitch * 10))}
            scrollEventThrottle={16}
            contentContainerStyle={{ paddingHorizontal: width / 2 }}
          >
            {ticks}
          </ScrollView>
        )}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: '50%',
            top: 4,
            height: 54,
            width: 3,
            marginLeft: -1,
            borderRadius: 3,
            backgroundColor: t.primary,
          }}
        />
      </View>
    </View>
  );
}
