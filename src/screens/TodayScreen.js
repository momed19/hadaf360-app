// Hadaf 360 — Today: live & scheduled matches grouped by league
import React, { useCallback, useEffect, useRef, useState } from 'react';
import Text from '../components/Text';
import { View, ScrollView, RefreshControl, Pressable, ActivityIndicator, StyleSheet, AppState } from 'react-native';
import { useApp, longDate } from '../i18n';
import { LEAGUES, leagueName } from '../data/leagues';
import { day, dropDay } from '../data/api';
import { MatchRow, LeagueIcon, Chips, row } from '../components/ui';

export default function TodayScreen({ navigation }) {
  const { c, t, rtl, lang, isFav } = useApp();
  const [offset, setOffset] = useState(0);
  const [filter, setFilter] = useState('all');
  const [res, setRes] = useState({});
  const [done, setDone] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const live = useRef(0);

  const date = new Date(); date.setHours(12, 0, 0, 0); date.setDate(date.getDate() + offset);

  const load = useCallback(async (fresh) => {
    setDone(0);
    let n = 0;
    await Promise.all(LEAGUES.map(async (L) => {
      if (fresh) dropDay(L, date);
      let list = [];
      try { list = await day(L, date); } catch (e) { list = []; }
      setRes((r) => ({ ...r, [L.id]: list }));
      setDone(++n);
    }));
  }, [offset]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { setRes({}); load(false); }, [load]);
  // auto refresh every minute while something is live and the app is in the foreground
  useEffect(() => {
    const id = setInterval(() => { if (offset === 0 && live.current > 0 && AppState.currentState === 'active') load(true); }, 60000);
    return () => clearInterval(id);
  }, [load, offset]);

  const onRefresh = async () => { setRefreshing(true); await load(true); setRefreshing(false); };

  let liveCount = 0;
  const blocks = [];
  LEAGUES.forEach((L) => {
    const list = res[L.id] || [];
    list.forEach((m) => { if (m.st === 'in') liveCount++; });
    const show = filter === 'live' ? list.filter((m) => m.st === 'in') : filter === 'fav' ? list.filter((m) => isFav(m.h.n) || isFav(m.a.n)) : list;
    if (show.length) blocks.push({ L, show });
  });
  live.current = liveCount;
  const loading = done < LEAGUES.length && !blocks.length;

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 30 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.acc} colors={[c.acc]} />}>
      <View style={[st.hero, { flexDirection: row(rtl) }]}>
        <View style={{ flex: 1 }}>
          <Text style={[st.h1, { color: c.ink, textAlign: rtl ? 'right' : 'left' }]}>{t('todayTitle')}</Text>
          <Text style={{ color: c.muted, textAlign: rtl ? 'right' : 'left' }}>{longDate(date, lang)}</Text>
        </View>
      </View>
      <View style={{ alignItems: rtl ? 'flex-end' : 'flex-start', gap: 10, marginBottom: 12 }}>
        <Chips value={offset} onChange={setOffset} items={[[-1, t('yesterday')], [0, t('today')], [1, t('tomorrow')]]} />
        <Chips value={filter} onChange={setFilter} items={[['all', t('all')], ['live', t('liveNow') + (liveCount ? ' · ' + liveCount : '')], ['fav', '★ ' + t('favs')]]} />
      </View>

      {loading ? <ActivityIndicator color={c.acc} style={{ marginTop: 40 }} /> : null}
      {blocks.map(({ L, show }) => {
        const lc = show.filter((m) => m.st === 'in').length;
        return (
          <View key={L.id} style={[st.card, { backgroundColor: c.card, borderColor: c.line }]}>
            <Pressable onPress={() => navigation.navigate('League', { id: L.id })} style={[st.lh, { flexDirection: row(rtl), borderColor: c.line }]}>
              <LeagueIcon L={L} />
              <Text style={{ flex: 1, color: c.ink, fontWeight: '800', fontSize: 14.5, textAlign: rtl ? 'right' : 'left' }}>{leagueName(L, lang)}</Text>
              {lc ? <View style={[st.lv, { backgroundColor: c.live }]}><Text style={st.lvT}>{lc} {t('live')}</Text></View> : null}
            </Pressable>
            {show.map((m) => <MatchRow key={m.id} m={m} onPress={() => navigation.navigate('Match', { lg: m.lg, id: m.id })} />)}
          </View>
        );
      })}
      {!loading && done === LEAGUES.length && !blocks.length ? (
        <View style={[st.card, st.empty, { backgroundColor: c.card, borderColor: c.line }]}>
          <Text style={{ color: c.muted, textAlign: 'center' }}>{filter === 'live' ? t('noLive') : filter === 'fav' ? t('noFav') : t('noMatches')}</Text>
        </View>
      ) : null}
      <Text style={{ color: c.muted, fontSize: 12, textAlign: 'center', marginTop: 8 }}>{t('updated')} · ESPN, TheSportsDB</Text>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  hero: { alignItems: 'flex-end', marginBottom: 12 },
  h1: { fontSize: 24, fontWeight: '800' },
  card: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 12 },
  lh: { alignItems: 'center', gap: 10, padding: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  lv: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 },
  lvT: { color: '#fff', fontSize: 11, fontWeight: '700' },
  empty: { padding: 26 }
});
