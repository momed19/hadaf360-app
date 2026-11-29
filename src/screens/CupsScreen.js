// Hadaf 360 — major tournaments: hub (World Cup, Euro, AFCON) and one edition (matches / groups / knockout map / roll of honour)
import React, { useEffect, useLayoutEffect, useState } from 'react';
import { View, ScrollView, Pressable, Image, ActivityIndicator, StyleSheet, useWindowDimensions } from 'react-native';
import Text from '../components/Text';
import { useApp } from '../i18n';
import { leagueById, leagueName } from '../data/leagues';
import { teamName } from '../data/names';
import { CUPS, CUP_IDS, RKEY, ROUNDS, edOf, cupMatches, cupGroups, finalOf, champOf, koTree, flagUrl } from '../data/cups';
import { LeagueIcon, MatchRow, Chips, Crest, row } from '../components/ui';
import Table from '../components/Table';
import BracketMap from '../components/BracketMap';
import { Btn } from '../components/Poster';
import { GOLD } from '../theme';

/* ---------- hub ---------- */
export default function CupsScreen({ navigation }) {
  const { c, t, rtl, lang } = useApp();
  const [latest, setLatest] = useState({});
  useLayoutEffect(() => { navigation.setOptions({ title: t('cupsT') }); }, [navigation, t]);
  useEffect(() => {
    CUP_IDS.forEach((id) => {
      const cu = CUPS[id], ed = cu.ed[0];
      if (ed.y <= cu.hist[cu.hist.length - 1][0]) return;
      cupMatches(id, ed).then((list) => { const ch = champOf(finalOf(list)); if (ch) setLatest((s) => ({ ...s, [id]: { y: ed.y, n: ch.w.n } })); }).catch(() => {});
    });
  }, []);
  const al = { textAlign: rtl ? 'right' : 'left' };
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 30 }}>
      <Text style={[{ color: c.muted, marginBottom: 12 }, al]}>{t('cupsSub')}</Text>
      {CUP_IDS.map((id) => {
        const L = leagueById(id), cu = CUPS[id], last = latest[id] || { y: cu.hist[cu.hist.length - 1][0], n: cu.hist[cu.hist.length - 1][1] };
        return (
          <Pressable key={id} onPress={() => navigation.push('Cup', { id })} style={({ pressed }) => [st.cup, { flexDirection: row(rtl), backgroundColor: pressed ? c.card2 : c.card, borderColor: c.line }, rtl ? { borderRightWidth: 5, borderRightColor: L.c } : { borderLeftWidth: 5, borderLeftColor: L.c }]}>
            <LeagueIcon L={L} size={46} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[{ color: c.ink, fontWeight: '800', fontSize: 17 }, al]}>{leagueName(L, lang)}</Text>
              <Text style={[{ color: c.muted, fontSize: 12.5 }, al]}>{t('lastChamp')}: {teamName(last.n, lang)} ({last.y})</Text>
              <Text style={[{ color: c.muted, fontSize: 12.5 }, al]}>{cu.ed.length} {t('editions')} · {t('nextEd')} {cu.next}</Text>
            </View>
          </Pressable>
        );
      })}
      <View style={[st.card, { backgroundColor: c.card, borderColor: c.line, padding: 14 }]}>
        <Text style={[{ color: c.ink, fontWeight: '800', fontSize: 17 }, al]}>🔮 {t('predT')}</Text>
        <Text style={[{ color: c.muted, marginVertical: 6 }, al]}>{t('predSub')}</Text>
        <View style={{ flexDirection: row(rtl), flexWrap: 'wrap', gap: 8 }}>
          {CUP_IDS.map((id) => <Btn key={id} primary label={leagueName(leagueById(id), lang) + ' ' + CUPS[id].next} onPress={() => navigation.push('Dream', { id })} />)}
        </View>
      </View>
    </ScrollView>
  );
}

/* ---------- one edition ---------- */
export function CupScreen({ route, navigation }) {
  const { c, t, rtl, lang } = useApp();
  const { width } = useWindowDimensions();
  const id = route.params.id, L = leagueById(id), cu = CUPS[id];
  const [y, setY] = useState(route.params.y || cu.ed[0].y);
  const [tab, setTab] = useState('matches');
  const [list, setList] = useState(null);
  const [groups, setGroups] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [extra, setExtra] = useState(null);
  const ed = edOf(id, y);
  useLayoutEffect(() => { navigation.setOptions({ title: leagueName(L, lang) + ' ' + y }); }, [navigation, L, lang, y]);
  useEffect(() => { setList(null); setGroups(null); cupMatches(id, ed).then(setList).catch(() => setList([])); cupGroups(id, ed.y).then(setGroups).catch(() => setGroups([])); }, [id, y]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const nw = cu.ed[0]; if (nw.y <= cu.hist[cu.hist.length - 1][0]) return;
    cupMatches(id, nw).then((l) => { const ch = champOf(finalOf(l)); if (ch) setExtra([nw.y, ch.w.n, '', ch.r.n, '', ch.w.l, ch.r.l]); }).catch(() => {});
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const al = { textAlign: rtl ? 'right' : 'left' };
  const ch = list ? champOf(finalOf(list)) : null;
  const W = Math.min(width - 28, 720);

  let body;
  if (tab === 'champs') body = <Champs id={id} extra={extra} />;
  else if (tab === 'groups') body = groups === null ? <ActivityIndicator color={c.acc} style={{ margin: 30 }} /> : groups.length ? <View style={[st.card, { backgroundColor: c.card, borderColor: c.line }]}><Table groups={groups.map((g) => ({ ...g, name: g.name ? t('group') + ' ' + g.name : '' }))} /></View> : <Empty />;
  else if (list === null) body = <ActivityIndicator color={c.acc} style={{ margin: 30 }} />;
  else if (!list.length) body = <Empty />;
  else if (tab === 'bracket') {
    const tree = koTree(list);
    body = <View>
      {tree ? <BracketMap teams={tree.teams} w={tree.w} width={W} /> : null}
      <Pressable onPress={() => setShowAll(!showAll)}><Text style={[{ color: c.acc, fontWeight: '800', marginVertical: 10 }, al]}>{showAll || !tree ? '▾' : '▸'} {t('bkDetails')}</Text></Pressable>
      {showAll || !tree ? <Rounds list={list.filter((m) => m.slug !== 'group-stage')} navigation={navigation} /> : null}
    </View>;
  } else body = <Rounds list={list} navigation={navigation} />;

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 30 }}>
      <View style={[st.hero, { backgroundColor: L.c, flexDirection: row(rtl) }]}>
        <LeagueIcon L={L} size={52} />
        <View style={{ flex: 1 }}>
          <Text style={[{ color: '#fff', fontSize: 20, fontWeight: '800' }, al]}>{leagueName(L, lang)} {y}</Text>
          <Pressable onPress={() => navigation.push('Dream', { id })}><Text style={[{ color: '#fff', opacity: 0.9, fontWeight: '700' }, al]}>🔮 {t('predBtn')} {cu.next} ←</Text></Pressable>
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }} contentContainerStyle={{ gap: 6, flexDirection: row(rtl) }}>
        {cu.ed.map((e) => <Pressable key={e.y} onPress={() => setY(e.y)} style={[st.year, { backgroundColor: e.y === y ? c.acc : c.card, borderColor: e.y === y ? c.acc : c.line }]}><Text style={{ color: e.y === y ? '#fff' : c.ink, fontWeight: '800' }}>{e.y}</Text></Pressable>)}
      </ScrollView>
      <View style={{ alignItems: rtl ? 'flex-end' : 'flex-start', marginBottom: 12 }}>
        <Chips value={tab} onChange={setTab} items={[['matches', t('cMatches')], ['groups', t('cGroups')], ['bracket', t('cBracket')], ['champs', t('cChamps')]]} />
      </View>
      {ch && tab !== 'champs' ? (
        <View style={[st.champ, { flexDirection: row(rtl) }]}>
          <Text style={{ fontWeight: '800', color: '#001E28' }}>🏆 {t('champion')}</Text>
          <Crest uri={ch.w.l} name={ch.w.n} size={28} />
          <Text style={{ fontWeight: '800', fontSize: 17, color: '#001E28' }}>{teamName(ch.w.n, lang)}</Text>
          <Text style={{ color: '#001E28', opacity: 0.75, fontSize: 12.5 }}>{t('runnerUp')}: {teamName(ch.r.n, lang)}</Text>
        </View>
      ) : null}
      {body}
      <Text style={{ color: c.muted, fontSize: 12, textAlign: 'center', marginTop: 8 }}>ESPN</Text>
    </ScrollView>
  );
}

function Empty() { const { c, t } = useApp(); return <Text style={{ color: c.muted, textAlign: 'center', padding: 26 }}>{t('unavailable')}</Text>; }

function Rounds({ list, navigation }) {
  const { c, t, rtl, lang } = useApp();
  const by = {}; list.forEach((m) => { (by[m.slug] = by[m.slug] || []).push(m); });
  const keys = Object.keys(by).sort((a, b) => ROUNDS.indexOf(b) - ROUNDS.indexOf(a));
  return keys.map((k) => (
    <View key={k} style={[st.card, { backgroundColor: c.card, borderColor: c.line }]}>
      <Text style={{ color: c.ink, fontWeight: '800', padding: 12, paddingBottom: 6, textAlign: rtl ? 'right' : 'left' }}>{t(RKEY[k] || 'rGroups')} ({by[k].length})</Text>
      {by[k].slice().reverse().map((m) => (
        <View key={m.id}>
          <MatchRow m={m} showDate onPress={() => navigation.push('Match', { lg: m.lg, id: m.id })} />
          {m.h.p !== '' && m.a.p !== '' ? <Text style={{ color: c.muted, fontSize: 12, textAlign: 'center', paddingBottom: 6 }}>{t('pens')}: {teamName(m.h.n, lang)} {m.h.p} - {m.a.p} {teamName(m.a.n, lang)}</Text> : null}
        </View>
      ))}
    </View>
  ));
}

function Champs({ id, extra }) {
  const { c, t, rtl, lang } = useApp();
  const hist = CUPS[id].hist.slice(); if (extra) hist.push(extra);
  const cnt = {};
  hist.forEach((r) => { const k = r[1] === 'West Germany' ? 'Germany' : r[1]; cnt[k] = cnt[k] || { n: k, c: r[2], u: r[5] || '', k: 0 }; cnt[k].k++; if (!cnt[k].c && r[2]) cnt[k].c = r[2]; });
  const top = Object.values(cnt).sort((a, b) => b.k - a.k).slice(0, 8);
  const Flag = ({ code, url }) => (code || url ? <Image source={{ uri: url || flagUrl(code) }} style={st.flag} resizeMode="cover" /> : <View style={[st.flag, { backgroundColor: c.card2 }]} />);
  const al = { textAlign: rtl ? 'right' : 'left' };
  return (
    <View>
      <Text style={[{ color: c.ink, fontWeight: '800', fontSize: 16, marginBottom: 8 }, al]}>{t('mostTitles')}</Text>
      <View style={{ flexDirection: row(rtl), flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        {top.map((x) => (
          <View key={x.n} style={[st.title, { flexDirection: row(rtl), backgroundColor: c.card, borderColor: c.line }]}>
            <Flag code={x.c} url={x.c ? '' : x.u} />
            <Text numberOfLines={1} style={{ flex: 1, color: c.ink, fontWeight: '700', fontSize: 13.5, textAlign: rtl ? 'right' : 'left' }}>{teamName(x.n, lang)}</Text>
            <Text style={{ color: c.ink, fontWeight: '800' }}>{x.k} 🏆</Text>
          </View>
        ))}
      </View>
      <Text style={[{ color: c.ink, fontWeight: '800', fontSize: 16, marginBottom: 8 }, al]}>{t('allFinals')}</Text>
      <View style={[st.card, { backgroundColor: c.card, borderColor: c.line }]}>
        {hist.slice().reverse().map((r) => (
          <View key={r[0]} style={[st.fin, { flexDirection: row(rtl), borderColor: c.line }]}>
            <Text style={{ width: 44, color: c.ink, fontWeight: '800', textAlign: 'center' }}>{r[0]}</Text>
            <View style={{ flex: 1, flexDirection: row(rtl), alignItems: 'center', gap: 6 }}><Flag code={r[2]} url={r[5]} /><Text numberOfLines={1} style={{ flex: 1, color: c.ink, fontWeight: '800', textAlign: rtl ? 'right' : 'left' }}>{teamName(r[1], lang)}</Text></View>
            <View style={{ flex: 1, flexDirection: row(rtl), alignItems: 'center', gap: 6 }}><Flag code={r[4]} url={r[6]} /><Text numberOfLines={1} style={{ flex: 1, color: c.muted, textAlign: rtl ? 'right' : 'left' }}>{teamName(r[3], lang)}</Text></View>
          </View>
        ))}
      </View>
      <Text style={[{ color: c.muted, fontSize: 12 }, al]}>{t('histNote')}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  cup: { alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1, marginBottom: 10 },
  card: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 12 },
  hero: { alignItems: 'center', gap: 12, padding: 16, borderRadius: 16, marginBottom: 12 },
  year: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  champ: { alignItems: 'center', flexWrap: 'wrap', gap: 10, padding: 12, borderRadius: 14, backgroundColor: GOLD, marginBottom: 12 },
  flag: { width: 26, height: 18, borderRadius: 3 },
  title: { width: '48%', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12, borderWidth: 1 },
  fin: { alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 10, borderTopWidth: StyleSheet.hairlineWidth }
});
