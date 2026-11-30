// Hadaf 360 — custom bottom tab bar (Cairo labels, RTL order, safe-area aware, never clipped)
import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Text from './Text';
import { useApp } from '../i18n';

const ICONS = { Today: 'football', Leagues: 'trophy', Bot: 'hardware-chip', News: 'newspaper', More: 'settings' };

export default function TabBar({ state, descriptors, navigation }) {
  const { c, rtl } = useApp();
  const insets = useSafeAreaInsets();
  const routes = state.routes.map((r, i) => ({ r, i }));
  if (rtl) routes.reverse();
  return (
    <View style={[st.bar, { backgroundColor: c.card, borderTopColor: c.line, paddingBottom: Math.max(insets.bottom, 6) }]}>
      {routes.map(({ r, i }) => {
        const focused = state.index === i;
        const { options } = descriptors[r.key];
        const color = focused ? c.acc : c.muted;
        const onPress = () => {
          const e = navigation.emit({ type: 'tabPress', target: r.key, canPreventDefault: true });
          if (!focused && !e.defaultPrevented) navigation.navigate(r.name);
        };
        return (
          <Pressable key={r.key} onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: focused }} style={st.item}>
            {focused ? <View style={[st.bar2, { backgroundColor: c.acc }]} /> : null}
            <View style={[st.pill, focused && { backgroundColor: c.dark ? 'rgba(255,45,99,.16)' : 'rgba(255,0,70,.10)' }]}>
              <Ionicons name={focused ? ICONS[r.name] : ICONS[r.name] + '-outline'} size={22} color={color} />
            </View>
            <Text numberOfLines={1} style={{ color, fontSize: 11.5, fontWeight: focused ? '800' : '600', lineHeight: 18 }}>{options.title}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 6 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 1, minHeight: 52 },
  pill: { paddingHorizontal: 16, paddingVertical: 3, borderRadius: 999 },
  bar2: { position: 'absolute', top: -6, width: 28, height: 3, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 }
});
