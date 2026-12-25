import React from 'react';
import { Text, StyleSheet } from 'react-native';
const weights = {
  300: 'Manrope_300Light',
  400: 'Manrope_400Regular',
  500: 'Manrope_500Medium',
  600: 'Manrope_600SemiBold',
  700: 'Manrope_700Bold',
  bold: 'Manrope_700Bold',
  800: 'Manrope_800ExtraBold',
  900: 'Manrope_800ExtraBold',
};
export default function CustomText({ style, children, ...props }) {
  const flat = StyleSheet.flatten(style) || {};
  const fontFamily = flat.fontFamily || weights[flat.fontWeight] || weights['500'];
  return (
    <Text
      {...props}
      style={[
        { letterSpacing: flat.fontSize >= 20 ? -0.75 : 0 },
        style,
        { fontFamily, fontWeight: 'normal' },
      ]}
    >
      {children}
    </Text>
  );
}
