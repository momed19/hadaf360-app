// Hadaf 360 — league standings table (zone colour stripe, highlighted teams)
import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import Text from './Text';
import { useApp } from '../i18n';
import { teamName } from '../data/names';
import { Crest, row } from './ui';

export default function Table({ groups, highlight = [] }) {
  const { c, t, rtl, lang } = useApp();
  const cell = (v, w, bold) => <Text style={{ width: w, textAlign: 'center', color: c.ink, fontWeight: bold ? '800' : '400', fontSize: 13 }}>{v}</Text>;
  return groups.map((g, gi) => {
    const keys = {}; g.rows.forEach((r) => { if (r.zc && r.zn) keys[r.zn] = r.zc; });
    return (
      <View key={gi}>
        {g.name ? <Text style={{ color: c.ink, fontWeight: '800', padding: 12, paddingBottom: 4, textAlign: rtl ? 'right' : 'left' }}>{g.name}</Text> : null}
        <View style={[st.head, { flexDirection: row(rtl), backgroundColor: c.card2, borderColor: c.line }]}>
          {cell('#', 30)}<Text style={{ flex: 1, color: c.muted, fontSize: 12, textAlign: rtl ? 'right' : 'left' }}>{t('team')}</Text>
          {[t('p'), t('wn'), t('dr'), t('ls'), t('gd'), t('pts')].map((h, i) => <Text key={i} style={{ width: i === 5 ? 38 : 30, textAlign: 'center', color: c.muted, fontSize: 12 }}>{h}</Text>)}
        </View>
        {g.rows.map((r, i) => {
          const hl = highlight.indexOf(r.n) >= 0;
          return (
            <View key={i} style={[st.row, { flexDirection: row(rtl), borderColor: c.line, backgroundColor: hl ? (c.dark ? '#2a0d17' : '#fff0f4') : 'transparent' }]}>
              <View style={{ width: 30, alignItems: 'center', flexDirection: row(rtl) }}>
                <View style={{ width: 3, height: 22, backgroundColor: r.zc || 'transparent', borderRadius: 2 }} />
                <Text style={{ flex: 1, textAlign: 'center', color: c.ink, fontWeight: '700', fontSize: 13 }}>{r.r || i + 1}</Text>
              </View>
              <View style={{ flex: 1, flexDirection: row(rtl), alignItems: 'center', gap: 7 }}>
                <Crest uri={r.l} name={r.n} size={22} />
                <Text numberOfLines={1} style={{ flex: 1, color: c.ink, fontSize: 13, fontWeight: hl ? '800' : '600', textAlign: rtl ? 'right' : 'left' }}>{teamName(r.n, lang)}</Text>
              </View>
              {cell(r.p, 30)}{cell(r.w, 30)}{cell(r.d, 30)}{cell(r.ls, 30)}{cell(r.gd, 30)}{cell(r.pts, 38, true)}
            </View>
          );
        })}
        {Object.keys(keys).length ? (
          <View style={{ padding: 12, gap: 4 }}>
            {Object.keys(keys).map((k) => (
              <View key={k} style={{ flexDirection: row(rtl), alignItems: 'center', gap: 6 }}>
                <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: keys[k] }} />
                <Text style={{ color: c.muted, fontSize: 12 }}>{k}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    );
  });
}

const st = StyleSheet.create({
  head: { alignItems: 'center', paddingVertical: 8, paddingHorizontal: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  row: { alignItems: 'center', paddingVertical: 8, paddingHorizontal: 6, borderBottomWidth: StyleSheet.hairlineWidth }
});
