import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Image, Animated, Platform, Pressable } from 'react-native';
const tabArt={'calendar':require('../../docs/atelier/Onboarding-icons/today.webp'),'restaurant':require('../../docs/atelier/Onboarding-icons/nourish.webp'),'barbell':require('../../docs/atelier/Onboarding-icons/train.webp'),'person':require('../../docs/atelier/Onboarding-icons/profile.webp'),'stats-chart':require('../../docs/atelier/Onboarding-icons/stats.webp')};
import { useTheme } from '../context/ThemeContext';

const listeners = new Set();
let enabled = null,
  subscription;
const snapshot = () => enabled;
function changed(reduced) {
  enabled = !reduced;
  listeners.forEach((fn) => fn());
}
function subscribe(fn) {
  listeners.add(fn);
  if (listeners.size === 1) {
    subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', changed);
    AccessibilityInfo.isReduceMotionEnabled()
      .then(changed)
      .catch(() => changed(true));
  }
  return () => {
    listeners.delete(fn);
    if (!listeners.size) subscription?.remove();
  };
}
export function useMotion() {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}
const native = Platform.OS !== 'web';
const Touch = Animated.createAnimatedComponent(Pressable);
export function SpringButton({ style, children, ...props }) {
  const allowed = useMotion();
  const scale = useRef(new Animated.Value(1)).current;
  function animate(toValue) {
    if (!allowed) return;
    Animated.spring(scale, {
      toValue,
      stiffness: 410,
      damping: 24,
      mass: 0.6,
      useNativeDriver: native,
    }).start();
  }
  return (
    <Touch
      {...props}
      onPressIn={() => animate(0.963)}
      onPressOut={() => animate(1)}
      style={[style, allowed && { transform: [{ scale }] }]}
    >
      {children}
    </Touch>
  );
}
export function TabGlyph({ focused, icon, color }) {
  const { theme: t } = useTheme();
  const motion = useMotion();
  const v = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => {
    const a = Animated.spring(v, {
      toValue: focused ? 1 : 0,
      damping: 19,
      stiffness: 280,
      mass: 0.65,
      useNativeDriver: native,
    });
    if (motion) a.start();
    else v.setValue(focused ? 1 : 0);
    return () => a.stop();
  }, [focused, motion]);
  return (
    <Animated.View
      style={{
        width: 48,
        height: 30,
        justifyContent: 'center',
        alignItems: 'center',
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -1] }) }],
      }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          width: 48,
          height: 29,
          borderRadius: 15,
          backgroundColor: t.primary + '22',
          opacity: v,
          transform: [{ scaleX: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }],
        }}
      />
      <Image source={tabArt[icon.replace('-outline','')]} resizeMode="contain" style={{width:32,height:32}}/>
    </Animated.View>
  );
}
