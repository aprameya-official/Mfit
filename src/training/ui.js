import { useWords } from './language';
import React, { useRef, useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  View,
  Pressable,
  Image,
  ScrollView,
  Platform,
  Easing,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import Text from '../components/CustomText';
import { lookup } from '../services/exerciseDbService';

export const line = { flexDirection: 'row', alignItems: 'center', gap: 10 };
export const native = Platform.OS !== 'web';
export function useMotion() {
  const [motion, set] = useState(null);
  useEffect(() => {
    let live = true;
    const update = (v) => live && set(!v);
    AccessibilityInfo.isReduceMotionEnabled()
      .then(update)
      .catch(() => update(true));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return motion;
}
export function Reveal({ children, delay = 0, style }) {
  const v = useRef(new Animated.Value(0)).current,
    motion = useMotion();
  useEffect(() => {
    if (!motion) return;
    const a = Animated.timing(v, {
      toValue: 1,
      duration: 340,
      easing: Easing.out(Easing.cubic),
      delay,
      useNativeDriver: native,
    });
    a.start();
    return () => a.stop();
  }, [motion]);
  return (
    <Animated.View
      style={[
        style,
        motion && {
          opacity: v,
          transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
export function Label({ children, size = 14, bold = false, muted = false, color, style, ...props }) {
  const { theme: t } = useTheme();
  return (
    <Text
      {...props}
      style={[
        {
          fontSize: size,
          color: color || (muted ? t.textSecondary : t.textPrimary),
          fontFamily: bold
            ? size >= 19
              ? 'Manrope_800ExtraBold'
              : 'Manrope_700Bold'
            : 'Manrope_500Medium',
          letterSpacing: size > 20 ? -0.9 : size > 14 ? -0.2 : 0,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Button({ children, onPress, icon, primary, style, label, active, disabled = false }) {
  const { theme: t } = useTheme();
  const tr = useWords();
  const color = primary ? t.onPrimary : active ? t.primary : t.textPrimary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tr(label || children)}
      accessibilityState={{ disabled, selected: !!active }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          ...line,
          justifyContent: 'center',
          minHeight: primary ? 54 : 44,
          minWidth: 44,
          paddingHorizontal: children ? 15 : 0,
          borderRadius: primary ? 30 : children ? 15 : 22,
          borderWidth: primary ? 0 : 1,
          borderColor: active ? t.primary + '45' : t.border,
          backgroundColor: primary ? t.primary : active ? t.primary + '19' : t.glassLight,
          opacity: disabled ? 0.45 : pressed ? 0.72 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        style,
      ]}
    >
      {icon && <Ionicons name={icon} size={20} color={color} />}
      {children && (
        <Label
          bold
          size={primary ? 16 : 13}
          style={{ flexShrink: 1, textAlign: 'center' }}
          color={color}
        >
          {tr(children)}
        </Label>
      )}
    </Pressable>
  );
}
export function Page({
  children,
  title,
  back,
  trailing,
  footer,
  scroll = true,
  onTitle,
  titleLabel,
  brand = !back,
}) {
  const tr = useWords();
  const { theme: t } = useTheme();
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: t.background }}
      edges={['top', 'left', 'right', ...(back ? ['bottom'] : [])]}
    >
      <View style={{ flex: 1, width: '100%', minHeight: 0, maxWidth: 700, alignSelf: 'center' }}>
        <View style={{ ...line, paddingHorizontal: 18, paddingVertical: 12, gap: 7 }}>
          {back && <Button label="Back" icon="chevron-back" onPress={back} />}
          <Pressable
            disabled={!onTitle}
            accessibilityRole={onTitle ? 'button' : 'header'}
            accessibilityLabel={titleLabel || tr(title)}
            style={{ ...line, flex: 1, gap: 6, minHeight: 44 }}
            onPress={onTitle}
          >
            {brand && <Ionicons name="barbell" size={25} color={t.textPrimary} />}
            <Label
              size={back ? 19 : 23}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
              bold
              style={{ flexShrink: 1 }}
              numberOfLines={1}
            >
              {tr(title)}
            </Label>
            {!!onTitle && <Ionicons name="chevron-down" color={t.textPrimary} size={17} />}
          </Pressable>
          {trailing}
        </View>
        {scroll ? (
          <ScrollView
            style={{ flex: 1, minHeight: 0 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ gap: 16, padding: 18, paddingTop: 9, paddingBottom: 32 }}
          >
            {children}
          </ScrollView>
        ) : (
          children
        )}
        {footer && (
          <View
            style={{
              paddingHorizontal: 18,
              paddingVertical: 10,
              borderTopWidth: 1,
              borderColor: t.border,
            }}
          >
            {footer}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
export function Thumb({ ex, size = 54 }) {
  const [error, set] = useState(false);
  const poster = lookup(ex.name)?.poster,
    uri = ex.gifUrl;
  useEffect(() => set(false), [uri]);
  return (
    <View
      style={{
        height: size,
        width: size,
        borderRadius: 14,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#fafaf8',
      }}
    >
      {(poster || uri) && !error ? (
        <Image
          source={poster || { uri }}
          style={{ height: size, width: size }}
          resizeMode="cover"
          onError={() => set(true)}
        />
      ) : (
        <Ionicons name="barbell" color="#15362f" size={28} />
      )}
    </View>
  );
}
export function Row({ ex, subtitle, onPress, action }) {
  const { theme: t } = useTheme();
  return (
    <View style={{ ...line, borderBottomWidth: 1, borderColor: t.border, paddingVertical: 12 }}>
      <Pressable accessibilityRole="button" onPress={onPress} style={{ ...line, flex: 1 }}>
        <Thumb ex={ex} />
        <View style={{ flex: 1, gap: 5 }}>
          <Label bold size={15}>
            {ex.name}
          </Label>
          <Label muted size={12}>
            {subtitle}
          </Label>
        </View>
      </Pressable>
      {action || <Ionicons name="chevron-forward" size={16} color={t.textSecondary} />}
    </View>
  );
}
