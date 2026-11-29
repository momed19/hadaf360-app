// Hadaf 360 — shared UI pieces
import React, { useState } from 'react';
import { View, Image, Pressable, StyleSheet } from 'react-native';
import Text from './Text';
import { useApp } from '../i18n';
import { leagueLogo, leagueName } from '../data/leagues';
import { teamName } from '../data/names';
import { hm, shortDate } from '../i18n';

export const row = (rtl) => (rtl ? 'row-reverse' : 'row');

export function Crest({ uri, name, size = 26 }) {
  const { c } = useApp();
  const [bad, setBad] = useState(false);
  if (!uri || bad) {
    return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.card2, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: c.muted, fontWeight: '700', fontSize: size * 0.45 }}>{String(name || '?').charAt(0)}</Text></View>;
  }
  return <Image source={{ uri }} style={{ width: size, height: size }} resizeMode="contain" onError={() => setBad(true)} />;
}

export function LeagueIcon({ L, size = 28 }) {
  const { lang } = useApp();
  const uri = leagueLogo(L);
  if (uri) return <View style={{ width: size, height: size, borderRadius: 8, backgroundColor: '#fff', padding: 3 }}><Image source={{ uri }} style={{ flex: 1 }} resizeMode="contain" /></View>;
  const letter = leagueName(L, lang).replace(/^(الدوري|دوري|كأس|البطولة)\s+/, '').charAt(0);
  return <View style={{ width: size, height: size, borderRadius: 8, backgroundColor: L.c, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontWeight: '800' }}>{letter}</Text></View>;
}

/** home score sits next to the home team in both RTL and LTR */
export function Score({ h, a, size = 18, color }) {
  const { rtl, c } = useApp();
  return <View style={{ flexDirection: row(rtl), alignItems: 'center' }}>
    <Text style={{ fontSize: size, fontWeight: '800', color: color || c.ink }}>{h}</Text>
    <Text style={{ fontSize: size, marginHorizontal: 5, color: c.muted }}>-</Text>
    <Text style={{ fontSize: size, fontWeight: '800', color: color || c.ink }}>{a}</Text>
  </View>;
}

export function MatchRow({ m, onPress, showDate }) {
  const { c, rtl, t, lang, isFav } = useApp();
  const live = m.st === 'in', post = m.st === 'post';
  const hw = post && +m.h.s > +m.a.s, aw = post && +m.a.s > +m.h.s;
  const fav = isFav(m.h.n) || isFav(m.a.n);
  let mid;
  if (live) mid = <><Score h={m.h.s} a={m.a.s} color={c.live} /><View style={[s.pill, { backgroundColor: c.live }]}><Text style={s.pillT}>{m.ht ? t('ht') : m.min ? m.min + "'" : t('live')}</Text></View></>;
  else if (post) mid = <>{m.off ? <Text style={{ color: c.muted, fontWeight: '800' }}>—</Text> : <Score h={m.h.s} a={m.a.s} />}<Text style={[s.small, { color: c.muted }]}>{m.off ? m.det : t('ft')}</Text></>;
  else mid = <><View style={[s.ko, { backgroundColor: c.card2 }]}><Text style={{ color: c.ink, fontWeight: '800', fontSize: 15 }}>{hm(m.t)}</Text></View><Text style={[s.small, { color: c.muted }]}>{showDate ? shortDate(m.t, lang) : t('soon')}</Text></>;
  // crest always sits next to the score, name aligned toward the centre
  const side = (x, win, home) => {
    const name = <Text key="n" numberOfLines={1} style={{ flex: 1, color: c.ink, fontWeight: win ? '800' : '600', textAlign: home ? (rtl ? 'left' : 'right') : (rtl ? 'right' : 'left') }}>{teamName(x.n, lang)}</Text>;
    const crest = <Crest key="c" uri={x.l} name={x.n} />;
    return <View style={[s.team, { flexDirection: row(rtl) }]}>{home ? [name, crest] : [crest, name]}</View>;
  };
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.row, { flexDirection: row(rtl), borderColor: c.line, backgroundColor: pressed ? c.card2 : live ? (c.dark ? '#2a0d17' : '#fff3f6') : 'transparent' }, fav && { borderStartWidth: 3, borderStartColor: '#FFB400' }]}>
      {side(m.h, hw, true)}
      <View style={s.mid}>{mid}</View>
      {side(m.a, aw, false)}
    </Pressable>
  );
}

export function Chips({ items, value, onChange }) {
  const { c, rtl } = useApp();
  return <View style={[s.chips, { flexDirection: row(rtl), backgroundColor: c.card, borderColor: c.line }]}>
    {items.map(([k, label]) => <Pressable key={k} onPress={() => onChange(k)} style={[s.chip, value === k && { backgroundColor: c.acc }]}>
      <Text style={{ color: value === k ? '#fff' : c.muted, fontWeight: '700', fontSize: 13 }}>{label}</Text></Pressable>)}
  </View>;
}

const s = StyleSheet.create({
  row: { alignItems: 'center', paddingVertical: 11, paddingHorizontal: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  team: { flex: 1, alignItems: 'center', gap: 8 },
  mid: { width: 86, alignItems: 'center' },
  small: { fontSize: 11, marginTop: 3 },
  pill: { borderRadius: 999, paddingHorizontal: 7, marginTop: 3 },
  pillT: { color: '#fff', fontSize: 11, fontWeight: '800' },
  ko: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  chips: { alignSelf: 'flex-start', borderRadius: 999, padding: 3, borderWidth: 1, gap: 2 },
  chip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 }
});
