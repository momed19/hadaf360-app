import React from 'react';
import { Text as RN, Pressable } from 'react-native';
import { C } from './theme';
export function Text(p) { return <RN {...p} style={[{ fontFamily: 'Cairo-Bold', color: C.ink }, p.style]} />; }
export function Btn({ title, onPress, ghost, color, style, disabled }) {
  const c = color || C.p1;
  return <Pressable disabled={disabled} onPress={onPress} style={({ pressed }) => [{ backgroundColor: ghost ? 'transparent' : c, borderWidth: ghost ? 1.5 : 0, borderColor: c, borderRadius: 14, paddingVertical: 13, alignItems: 'center', opacity: disabled ? 0.4 : pressed ? 0.8 : 1 }, style]}>
    <Text style={{ color: ghost ? c : '#fff', fontWeight: '900', fontSize: 15 }}>{title}</Text></Pressable>;
}
