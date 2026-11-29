// Hadaf 360 — Text with the website font (Cairo). Maps fontWeight to the right Cairo file,
// because Android cannot synthesise weights for custom fonts.
import React from 'react';
import { Text as RNText, StyleSheet } from 'react-native';

export const CAIRO = {
  '400': 'Cairo_400Regular', normal: 'Cairo_400Regular', '500': 'Cairo_600SemiBold', '600': 'Cairo_600SemiBold',
  '700': 'Cairo_700Bold', bold: 'Cairo_700Bold', '800': 'Cairo_800ExtraBold', '900': 'Cairo_800ExtraBold'
};
export const cairo = (w) => CAIRO[String(w || '400')] || CAIRO['400'];

export default function Text({ style, ...rest }) {
  const flat = StyleSheet.flatten(style) || {};
  const { fontWeight, fontFamily, ...others } = flat;
  return <RNText {...rest} style={[others, { fontFamily: fontFamily || cairo(fontWeight) }]} />;
}
