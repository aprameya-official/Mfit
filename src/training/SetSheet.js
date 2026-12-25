import React, { useState, useRef } from 'react';
import { FlatList, View, Modal, Pressable, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { line, Label, Button } from './ui';
const height = 46;
function Wheel({ value, change, max, min = 0, step = 1, label }) {
  const values = React.useMemo(
    () => Array.from({ length: 1 + Math.floor((max - min) / step) }, (_, i) => min + i * step),
    [min, max, step],
  );
  const ref = useRef(null),
    { theme: t } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 5 }}>
      <Label bold muted size={12}>
        {label}
      </Label>
      <View style={{ height: height * 5, width: '100%' }}>
        <FlatList
          ref={ref}
          data={values}
          initialScrollIndex={Math.max(0, Math.min(values.length - 1, Math.round((value - min) / step)))}
          keyExtractor={(v) => String(v)}
          contentContainerStyle={{ paddingVertical: height * 2 }}
          showsVerticalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={height}
          getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
          onScroll={({ nativeEvent: e }) => {
            const v = values[Math.round(e.contentOffset.y / height)];
            if (v != null && v !== value) change(v);
          }}
          scrollEventThrottle={32}
          renderItem={({ item, index }) => (
            <Pressable
              style={{
                height,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 14,
                backgroundColor: item === value ? t.primary + '25' : 'transparent',
              }}
              onPress={() => {
                change(item);
                ref.current?.scrollToOffset({ offset: index * height, animated: false });
              }}
            >
              <Label size={item === value ? 21 : 16} bold={item === value} muted={item !== value}>
                {item}
              </Label>
            </Pressable>
          )}
        />
      </View>
    </View>
  );
}
export default function SetSheet({ row, index, name, lb, close, save }) {
  const { theme: t } = useTheme();
  const [count, reps] = useState(Number(row.reps) || 1),
    [load, weight] = useState(Number(row.weight) || 0),
    [copy, apply] = useState(false);
  return (
    <Modal transparent animationType="slide" onRequestClose={close}>
      <Pressable
        style={{ flex: 1, backgroundColor: '#0009', justifyContent: 'flex-end' }}
        onPress={close}
      >
        <Pressable
          onPress={() => {}}
          style={{
            backgroundColor: t.surface,
            borderTopLeftRadius: 30,
            borderTopRightRadius: 30,
            padding: 20,
          }}
        >
          <SafeAreaView edges={['bottom']} style={{ gap: 16 }}>
            <View style={line}>
              <View style={{ flex: 1 }}>
                <Label bold size={18}>
                  {name}
                </Label>
                <Label muted>Set {index + 1}</Label>
              </View>
              <Button icon="close" label="Close" onPress={close} />
            </View>
            <View style={line}>
              <Wheel
                min={1}
                max={Math.max(count, 999)}
                value={count}
                change={reps}
                label={row.timed ? 'Seconds' : 'Reps'}
              />
              <Wheel
                max={Math.max(Math.ceil(load), 1000)}
                value={load}
                change={weight}
                label={lb ? 'Pounds' : 'Kilograms'}
                step={0.25}
              />
            </View>
            <View style={line}>
              <Switch value={copy} onValueChange={apply} />
              <Label style={{ flex: 1 }}>Apply to subsequent open sets</Label>
            </View>
            <Button primary onPress={() => save({ weight: String(load), reps: String(count) }, copy)}>
              Apply
            </Button>
          </SafeAreaView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
