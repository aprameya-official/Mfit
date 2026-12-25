import { useTheme } from '../context/ThemeContext';
import React, { useRef, useState, useCallback, useEffect, useMemo } from 'react';
import CustomText from '../components/CustomText';
import { View, Text, FlatList, StyleSheet, Dimensions, Platform } from 'react-native';

const ITEM_HEIGHT = 48;
const VISIBLE_ITEMS = 9;
const { width: SCREEN_W } = Dimensions.get('window');

export default function ScrollPicker({
    min = 14,
    max = 100,
    initial = 30,
    unit = '',
    formatLabel,         // optional: (value) => string — for custom display
    formatListItem,      // optional: (value) => string — for custom list items
    onValueChange,
}) {
    const { theme } = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const data = Array.from({ length: max - min + 1 }, (_, i) => min + i);
    const initialIndex = Math.max(0, initial - min);
    const [selected, setSelected] = useState(initial);
    const flatRef = useRef(null);
    const isScrolling = useRef(false);

    useEffect(() => {
        // Scroll to initial value after mount
        setTimeout(() => {
            flatRef.current?.scrollToIndex({ index: initialIndex, animated: false });
        }, 100);
    }, []);

    const onMomentumEnd = useCallback((e) => {
        const offsetY = e.nativeEvent.contentOffset.y;
        const idx = Math.round(offsetY / ITEM_HEIGHT);
        const clampedIdx = Math.min(Math.max(idx, 0), data.length - 1);
        const val = data[clampedIdx];
        setSelected(val);
        onValueChange?.(val);
        isScrolling.current = false;
    }, [data, onValueChange]);

    const onScrollBegin = useCallback(() => {
        isScrolling.current = true;
    }, []);

    const onScroll = useCallback((e) => {
        const offsetY = e.nativeEvent.contentOffset.y;
        const idx = Math.round(offsetY / ITEM_HEIGHT);
        const clampedIdx = Math.min(Math.max(idx, 0), data.length - 1);
        const val = data[clampedIdx];
        if (val !== selected) {
            setSelected(val);
        }
    }, [data, selected]);

    const displayLabel = formatLabel ? formatLabel(selected) : `${selected}`;
    const displayUnit = formatLabel ? '' : unit;

    const renderItem = useCallback(({ item }) => {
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
            <View style={[styles.item, isSel && styles.itemSel]}>
                <CustomText
                    style={[
                        styles.itemText,
                        isSel && styles.itemTextSel,
                        { opacity },
                    ]}
                >
                    {itemLabel}
                </CustomText>
            </View>
        );
    }, [selected, formatListItem]);

    const halfPadding = ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2);

    return (
        <View style={styles.container}>
            {/* Large display value */}
            <View style={styles.displayRow}>
                <CustomText style={styles.bigValue}>{displayLabel}</CustomText>
                {displayUnit ? <CustomText style={styles.unit}>{displayUnit}</CustomText> : null}
            </View>

            {/* Picker list */}
            <View style={{ height: ITEM_HEIGHT * VISIBLE_ITEMS, marginTop: 8 }}>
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
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: {
        alignItems: 'center',
        flex: 1,
    },
    displayRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        justifyContent: 'center',
        marginBottom: 12,
        marginTop: 32,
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
        width: SCREEN_W - 80,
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
