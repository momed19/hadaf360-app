// Hadaf 360 — one league: fixtures / table / results
import React, { useEffect, useLayoutEffect, useState } from 'react';
import { View, ScrollView, ActivityIndicator, RefreshControl, StyleSheet } from 'react-native';
import Text from '../components/Text';
import { useApp, longDate } from '../i18n';
import { leagueById, leagueName } from '../data/leagues';
import { fixtures, results, table, dayKey, drop } from '../data/api';
import { MatchRow, LeagueIcon, Chips, row } from '../components/ui';
import Table from '../components/Table';

export default function LeagueScreen({ route, navigation }) {
  const { c, t, rtl, lang } = useApp();
  const L = leagueById(route.params.id);
  const [tab, setTab] = useState(route.params.tab || 'fixtures');
  const [data, setData] = useState(null);
  const [err, setErr] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useLayoutEffect(() => { navigation.setOptions({ title: leagueName(L, lang) }); }, [navigation, L, lang]);

  const load = async (fresh) => {
    if (fresh) drop(tab === 'table' ? 'tb-' + L.id : 'm-' + L.id);
    setErr(false);
    try { setData(await (tab === 'table' ? table(L) : tab === 'results' ? results(L) : fixtures(L))); } catch (e) { setErr(true); setData([]); }
  };
  useEffect(() => { setData(null); load(false); }, [tab]); // eslint-disable-line react-hooks/exhaustive-deps

  let body;
  if (data === null) body = <ActivityIndicator color={c.acc} style={{ margin: 30 }} />;
  else if (err || !data.length) body = <Text style={{ color: c.muted, textAlign: 'center', padding: 26 }}>{t('unavailable')}</Text>;
  else if (tab === 'table') body = <Table groups={data} />;
  else {
    let last = '';
    body = data.map((m) => {
      const k = dayKey(m.t), head = k !== last; last = k;
      return (
        <View key={m.id}>
          {head ? <Text style={[st.dh, { color: c.muted, backgroundColor: c.card2, borderColor: c.line, textAlign: rtl ? 'right' : 'left' }]}>{longDate(m.t, lang)}</Text> : null}
          <MatchRow m={m} onPress={() => navigation.push('Match', { lg: m.lg, id: m.id })} />
        </View>
      );
    });
  }

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 30 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(true); setRefreshing(false); }} tintColor={c.acc} colors={[c.acc]} />}>
      <View style={[st.hero, { backgroundColor: L.c, flexDirection: row(rtl) }]}>
        <LeagueIcon L={L} size={52} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800', textAlign: rtl ? 'right' : 'left' }}>{leagueName(L, lang)}</Text>
          <Text style={{ color: 'rgba(255,255,255,.75)', textAlign: rtl ? 'right' : 'left' }}>{t(L.g)}</Text>
        </View>
      </View>
      <View style={{ alignItems: rtl ? 'flex-end' : 'flex-start', marginBottom: 12 }}>
        <Chips value={tab} onChange={setTab} items={[['fixtures', t('fixtures')], ['table', t('table')], ['results', t('results')]]} />
      </View>
      <View style={[st.card, { backgroundColor: c.card, borderColor: c.line }]}>{body}</View>
      <Text style={{ color: c.muted, fontSize: 12, textAlign: 'center', marginTop: 8 }}>{L.s === 'e' ? 'ESPN' : 'TheSportsDB'}</Text>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  hero: { alignItems: 'center', gap: 12, padding: 16, borderRadius: 16, marginBottom: 12 },
  card: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  dh: { fontSize: 13, paddingHorizontal: 12, paddingVertical: 7, borderBottomWidth: StyleSheet.hairlineWidth }
});
