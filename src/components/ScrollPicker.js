import { useTheme } from '../context/ThemeContext';
import React, { useRef, useState, useCallback, useEffect, useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, FlatList, StyleSheet, Dimensions, Pressable, Platform } from 'react-native';

const ITEM_HEIGHT = 48;

const { width: SCREEN_W } = Dimensions.get('window');

export default function ScrollPicker({
  min = 14,
  max = 100,
  initial = 30,
  unit = '',
  formatLabel, // optional: (value) => string — for custom display
  formatListItem, // optional: (value) => string — for custom list items
  onValueChange,
}) {
  const { theme } = useTheme();
  const [room, measure] = useState(280);
  const visible = Math.max(1, Math.min(9, Math.floor((room - ITEM_HEIGHT) / (2 * ITEM_HEIGHT)) * 2 + 1));
  const styles = useMemo(() => getStyles(theme), [theme]);
  const data = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  const initialIndex = Math.max(0, initial - min);
  const [selected, setSelected] = useState(initial);
  const flatRef = useRef(null);
  const isScrolling = useRef(false);

  useEffect(() => {
    // Scroll to initial value after mount
    const timer = setTimeout(() => {
      flatRef.current?.scrollToIndex({ index: initialIndex, animated: false });
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  const onMomentumEnd = useCallback(
    (e) => {
      const offsetY = e.nativeEvent.contentOffset.y;
      const idx = Math.round(offsetY / ITEM_HEIGHT);
      const clampedIdx = Math.min(Math.max(idx, 0), data.length - 1);
      const val = data[clampedIdx];
      setSelected(val);
      onValueChange?.(val);
      isScrolling.current = false;
    },
    [data, onValueChange],
  );

  const onScrollBegin = useCallback(() => {
    isScrolling.current = true;
  }, []);

  const onScroll = useCallback(
    (e) => {
      const offsetY = e.nativeEvent.contentOffset.y;
      const idx = Math.round(offsetY / ITEM_HEIGHT);
      const clampedIdx = Math.min(Math.max(idx, 0), data.length - 1);
      const val = data[clampedIdx];
      if (val !== selected) {
        setSelected(val);
        onValueChange?.(val);
      }
    },
    [data, selected, onValueChange],
  );

  const displayLabel = formatLabel ? formatLabel(selected) : `${selected}`;
  const displayUnit = formatLabel ? '' : unit;

  const renderItem = useCallback(
    ({ item }) => {
      const isSel = item === selected;
      const diff = Math.abs(item - selected);
      let opacity = 1;
      if (diff === 0) opacity = 1;
      else if (diff === 1) opacity = 0.7;
      else if (diff === 2) opacity = 0.45;
      else if (diff === 3) opacity = 0.25;
      else if (diff === 4) opacity = 0.12;
      else opacity = 0.06;

      const itemLabel = formatListItem ? formatListItem(item) : `${item}`;

      return (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: isSel }}
          onPress={() => {
            flatRef.current?.scrollToOffset({ offset: (item - min) * ITEM_HEIGHT, animated: false });
            setSelected(item);
            onValueChange?.(item);
          }}
          style={[styles.item, isSel && styles.itemSel]}
        >
          <CustomText style={[styles.itemText, isSel && styles.itemTextSel, { opacity }]}>
            {itemLabel}
          </CustomText>
        </Pressable>
      );
    },
    [selected, formatListItem, styles, min, onValueChange],
  );

  const halfPadding = ITEM_HEIGHT * Math.floor(visible / 2);

  return (
    <View style={styles.container}>
      {/* Large display value */}
      <View style={styles.displayRow}>
        <CustomText style={styles.bigValue}>{displayLabel}</CustomText>
        {displayUnit ? <CustomText style={styles.unit}>{displayUnit}</CustomText> : null}
      </View>

      {/* Picker list */}
      <View
        style={{ flex: 1, justifyContent: 'center', overflow: 'hidden' }}
        onLayout={(e) => measure(e.nativeEvent.layout.height)}
      >
        <View style={{ height: ITEM_HEIGHT * visible }}>
          <FlatList
            ref={flatRef}
            data={data}
            keyExtractor={(v) => String(v)}
            renderItem={renderItem}
            getItemLayout={(_, index) => ({
              length: ITEM_HEIGHT,
              offset: ITEM_HEIGHT * index,
              index,
            })}
            initialScrollIndex={initialIndex}
            snapToInterval={ITEM_HEIGHT}
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingVertical: halfPadding,
            }}
            onMomentumScrollEnd={onMomentumEnd}
            onScrollBeginDrag={onScrollBegin}
            onScroll={onScroll}
            scrollEventThrottle={16}
            bounces={false}
          />
        </View>
      </View>
    </View>
  );
}

const getStyles = (theme) =>
  StyleSheet.create({
    container: {
      alignItems: 'center',
      flex: 1,
    },
    displayRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'center',
      marginBottom: 12,
      marginTop: 12,
      minHeight: 80,
    },
    bigValue: {
      color: theme.textPrimary,
      fontSize: 72,
      fontWeight: '800',
      letterSpacing: -2,
    },
    unit: {
      color: theme.textSecondary,
      fontSize: 24,
      fontWeight: '600',
      marginLeft: 8,
      marginBottom: 14,
    },
    item: {
      height: ITEM_HEIGHT,
      alignItems: 'center',
      justifyContent: 'center',
      width: Math.min(SCREEN_W - 80, 480),
      alignSelf: 'center',
    },
    itemSel: {
      backgroundColor: theme.glassLight,
      borderRadius: 12,
      marginHorizontal: 20,
    },
    itemText: {
      color: theme.textPrimary,
      fontSize: 22,
      fontWeight: '700',
    },
    itemTextSel: {
      fontWeight: '800',
      fontSize: 24,
    },
  });
