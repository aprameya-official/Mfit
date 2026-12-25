import React from 'react';
import {
  Animated,
  PanResponder,
  View,
  Pressable,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useMotion, Label, Button, line } from './ui';

export default function Sheet({ title, close, children, footer, expanded = false }) {
  const { theme: t } = useTheme(),
    motion = useMotion(),
    insets = useSafeAreaInsets();
  const y = React.useRef(new Animated.Value(0)).current;
  const reset = () =>
    Animated.spring(y, { toValue: 0, stiffness: 310, damping: 26, useNativeDriver: false }).start();
  const handle = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dy > 7 && Math.abs(g.dx) < g.dy,
    onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
    onPanResponderRelease: (_, g) => {
      if (g.dy > 88 || (g.dy > 26 && g.vy > 1.1)) {
        close();
        y.setValue(0);
      } else if (motion) reset();
      else y.setValue(0);
    },
    onPanResponderTerminate: () => y.setValue(0),
  });
  return (
    <Modal
      transparent
      animationType={motion ? 'slide' : 'none'}
      visible
      onRequestClose={close}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{
          flex: 1,
          justifyContent: 'flex-end',
          backgroundColor: '#0009',
          paddingTop: insets.top + 16,
        }}
      >
        <Pressable
          accessible={false}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          onPress={close}
        />
        <Animated.View
          accessibilityViewIsModal
          style={{
            transform: [{ translateY: y }],
            width: '100%',
            maxWidth: 680,
            alignSelf: 'center',
            backgroundColor: t.background,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingBottom: Math.max(16, insets.bottom),
            maxHeight: '96%',
            height: expanded ? '90%' : undefined,
          }}
        >
          <View {...handle.panHandlers} style={Platform.OS === 'web' ? { touchAction: 'none' } : null}>
            <View
              style={{
                height: 4,
                borderRadius: 3,
                backgroundColor: t.borderLight,
                width: 45,
                alignSelf: 'center',
                marginTop: 10,
              }}
            />
            <View style={{ ...line, padding: 15 }}>
              <View style={{ width: 44 }} />
              <Label bold size={19} style={{ flex: 1, textAlign: 'center' }}>
                {title}
              </Label>
              <Button icon="close" label="Close sheet" onPress={close} />
            </View>
          </View>
          {expanded ? (
            children
          ) : (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 18, gap: 12, paddingBottom: 14 }}
            >
              {children}
            </ScrollView>
          )}
          {footer && <View style={{ paddingHorizontal: 18, paddingTop: 10 }}>{footer}</View>}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
