// Hadaf 360 — all leagues grouped by region
import React from 'react';
import { View, ScrollView, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Text from '../components/Text';
import { useApp } from '../i18n';
import { LEAGUES, GROUPS, leagueName, leagueById } from '../data/leagues';
import { CUP_IDS, isCup } from '../data/cups';
import { LeagueIcon, row } from '../components/ui';

export default function LeaguesScreen({ navigation }) {
  const { c, t, rtl, lang } = useApp();
  const { width } = useWindowDimensions();
  const cols = width >= 900 ? 4 : width >= 600 ? 3 : 2;
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 30 }}>
      <View style={{ marginBottom: 6 }}>
        <View style={{ flexDirection: row(rtl), alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={[st.gh, { color: c.muted }]}>🏆 {t('intl')}</Text>
          <Pressable onPress={() => navigation.navigate('Cups')}><Text style={{ color: c.acc, fontWeight: '800', fontSize: 13 }}>{t('cChamps')} ←</Text></Pressable>
        </View>
        <View style={[st.grid, { flexDirection: row(rtl) }]}>
          {CUP_IDS.map((id) => leagueById(id)).map((L) => (
            <Pressable key={L.id} onPress={() => navigation.navigate('Cup', { id: L.id })}
              style={({ pressed }) => [st.tile, { width: `${100 / cols - 2}%`, backgroundColor: pressed ? c.card2 : c.card, borderColor: c.line, flexDirection: row(rtl) }]}>
              <LeagueIcon L={L} size={36} />
              <Text numberOfLines={2} style={{ flex: 1, color: c.ink, fontWeight: '700', fontSize: 13.5, textAlign: rtl ? 'right' : 'left' }}>{leagueName(L, lang)}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      {GROUPS.map((g) => (
        <View key={g} style={{ marginBottom: 6 }}>
          <Text style={[st.gh, { color: c.muted, textAlign: rtl ? 'right' : 'left' }]}>{t(g)}</Text>
          <View style={[st.grid, { flexDirection: row(rtl) }]}>
            {LEAGUES.filter((L) => L.g === g).map((L) => (
              <Pressable key={L.id} onPress={() => navigation.navigate(isCup(L.id) ? 'Cup' : 'League', { id: L.id })}
                style={({ pressed }) => [st.tile, { width: `${100 / cols - 2}%`, backgroundColor: pressed ? c.card2 : c.card, borderColor: c.line, flexDirection: row(rtl) }]}>
                <LeagueIcon L={L} size={36} />
                <Text numberOfLines={2} style={{ flex: 1, color: c.ink, fontWeight: '700', fontSize: 13.5, textAlign: rtl ? 'right' : 'left' }}>{leagueName(L, lang)}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  gh: { fontSize: 14, fontWeight: '700', marginVertical: 10 },
  grid: { flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  tile: { alignItems: 'center', gap: 10, padding: 12, borderRadius: 16, borderWidth: 1, minHeight: 66 }
});
