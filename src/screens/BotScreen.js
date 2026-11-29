// Hadaf 360 — prediction bot: pick a match, then statistical estimate of the final score
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { View, ScrollView, ActivityIndicator, Pressable, AppState, StyleSheet } from 'react-native';
import Text from '../components/Text';
import { useApp } from '../i18n';
import { LEAGUES, leagueById, leagueName } from '../data/leagues';
import { day, summary, table, findMatch } from '../data/api';
import { predict, findRow } from '../data/extra';
import { teamName } from '../data/names';
import { MatchRow, Crest, Score, row } from '../components/ui';

export function BotList({ navigation }) {
  const { c, t, rtl, lang } = useApp();
  const [list, setList] = useState(null);
  useEffect(() => {
    const d = new Date(); d.setHours(12, 0, 0, 0);
    Promise.all(LEAGUES.map((L) => day(L, d).catch(() => []))).then((res) => {
      const all = [].concat(...res).filter((m) => m.st !== 'post');
      all.sort((x, y) => (x.st === 'in' ? 0 : 1) - (y.st === 'in' ? 0 : 1) || x.t - y.t);
      setList(all);
    });
  }, []);
  const al = { textAlign: rtl ? 'right' : 'left' };
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 30 }}>
      <View style={[st.hero, { flexDirection: row(rtl) }]}>
        <View style={st.botIc}><Text style={{ fontSize: 28 }}>🤖</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={[{ color: '#fff', fontSize: 19, fontWeight: '800' }, al]}>{t('botTitle')}</Text>
          <Text style={[{ color: 'rgba(255,255,255,.75)', fontSize: 13 }, al]}>{t('botIntro')}</Text>
        </View>
      </View>
      <View style={[st.card, { backgroundColor: c.card, borderColor: c.line }]}>
        {list === null ? <ActivityIndicator color={c.acc} style={{ margin: 30 }} /> : !list.length ? <Text style={{ color: c.muted, padding: 20, textAlign: 'center' }}>{t('noBot')}</Text>
          : list.map((m) => (
            <View key={m.id}>
              <Text style={[{ color: c.muted, fontSize: 11.5, paddingHorizontal: 12, paddingTop: 8 }, al]}>{leagueName(leagueById(m.lg), lang)}</Text>
              <MatchRow m={m} onPress={() => navigation.navigate('Predict', { lg: m.lg, id: m.id })} />
            </View>
          ))}
      </View>
      <Text style={{ color: c.muted, fontSize: 12, textAlign: 'center' }}>{t('disclaimer')}</Text>
    </ScrollView>
  );
}

export function Predict({ route, navigation }) {
  const { c, t, rtl, lang } = useApp();
  const L = leagueById(route.params.lg), id = route.params.id;
  const [res, setRes] = useState(null);
  const liveRef = useRef(false);
  useLayoutEffect(() => { navigation.setOptions({ title: t('botTitle') }); }, [navigation, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const load = async (fresh) => {
    let m = null, s = null;
    if (L.s === 'e') { const v = await summary(L, id, fresh).catch(() => null); if (v && v.m) { m = v.m; const hh = v.teams[m.h.id], aa = v.teams[m.a.id]; if (hh && aa && m.st !== 'pre' && !isNaN(hh.shots)) s = { h: hh, a: aa }; } }
    else m = await findMatch(L, id);
    if (!m) { setRes({ err: true }); return; }
    const g = await table(L).catch(() => []);
    const rh = findRow(g, m.h), ra = findRow(g, m.a);
    liveRef.current = m.st === 'in';
    setRes({ m, s, pr: predict(m, s, rh.row, ra.row, rh.avg) });
  };
  useEffect(() => { load(false); const iv = setInterval(() => { if (liveRef.current && AppState.currentState === 'active') load(true); }, 60000); return () => clearInterval(iv); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!res) return <View style={{ flex: 1, backgroundColor: c.bg }}><ActivityIndicator color={c.acc} style={{ marginTop: 60 }} /></View>;
  if (res.err) return <View style={{ flex: 1, backgroundColor: c.bg, padding: 30 }}><Text style={{ color: c.muted, textAlign: 'center' }}>{t('unavailable')}</Text></View>;
  const { m, pr } = res, al = { textAlign: rtl ? 'right' : 'left' }, pct = (x) => Math.round(x * 100);
  const hn = teamName(m.h.n, lang), an = teamName(m.a.n, lang);
  const lines = [];
  pr.why.forEach((y) => {
    if (y[0] === 'form') lines.push(t('rForm')(hn, an, y[1], y[2]));
    if (y[0] === 'stats') { const a = +y[1].h.sot || 0, b = +y[1].a.sot || 0; lines.push(a > b + 1 ? t('rDom')(hn, a, b) : b > a + 1 ? t('rDom')(an, b, a) : t('rEven')); }
    if (y[0] === 'red') lines.push(t('rRed'));
    if (y[0] === 'time') lines.push(t('rTime')(y[1]));
  });
  if (m.st === 'pre') lines.unshift(t('rPre')); else if (!pr.why.length) lines.push(t('rBase'));
  lines.push(t('rMost')(hn + ' ' + pr.top[0].h + ' - ' + pr.top[0].a + ' ' + an, pct(pr.top[0].p)));

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 30 }}>
      <View style={[st.card, { backgroundColor: c.card, borderColor: c.line }]}><MatchRow m={m} onPress={() => navigation.navigate('Match', { lg: m.lg, id: m.id })} /></View>
      <View style={[st.card, { backgroundColor: c.card, borderColor: c.line, padding: 16 }]}>
        <Text style={[{ color: c.ink, fontWeight: '800', fontSize: 16 }, al]}>{t('predicted')}</Text>
        <View style={{ flexDirection: row(rtl), alignItems: 'center', justifyContent: 'space-between', marginVertical: 14 }}>
          <View style={st.bigSide}><Crest uri={m.h.l} name={m.h.n} size={50} /><Text numberOfLines={1} style={{ color: c.ink, fontWeight: '700', fontSize: 13 }}>{hn}</Text></View>
          <View style={[st.bigScore, { backgroundColor: c.card2 }]}><Score h={pr.top[0].h} a={pr.top[0].a} size={34} color={c.acc} /></View>
          <View style={st.bigSide}><Crest uri={m.a.l} name={m.a.n} size={50} /><Text numberOfLines={1} style={{ color: c.ink, fontWeight: '700', fontSize: 13 }}>{an}</Text></View>
        </View>
        <View style={{ flexDirection: row(rtl), height: 10, borderRadius: 5, overflow: 'hidden', gap: 2 }}>
          <View style={{ flex: pr.w || 0.001, backgroundColor: c.acc }} /><View style={{ flex: pr.d || 0.001, backgroundColor: '#A3AEA7' }} /><View style={{ flex: pr.l || 0.001, backgroundColor: '#FFB400' }} />
        </View>
        <View style={{ flexDirection: row(rtl), justifyContent: 'space-between', marginTop: 8 }}>
          {[[pr.w, t('winH')], [pr.d, t('draw')], [pr.l, t('winA')]].map(([v, lab], i) => (
            <View key={i} style={{ alignItems: 'center' }}><Text style={{ color: c.ink, fontWeight: '800', fontSize: 17 }}>{pct(v)}%</Text><Text style={{ color: c.muted, fontSize: 12 }}>{lab}</Text></View>
          ))}
        </View>
        <Text style={{ color: c.muted, textAlign: 'center', marginVertical: 12 }}>{t('xg')}: <Text style={{ color: c.ink, fontWeight: '800' }}>{pr.xh.toFixed(1)} - {pr.xa.toFixed(1)}</Text></Text>
        <Text style={[{ color: c.muted, fontSize: 13, marginBottom: 6 }, al]}>{t('otherScores')}</Text>
        <View style={{ flexDirection: row(rtl), flexWrap: 'wrap', gap: 8 }}>
          {pr.top.slice(1).map((x, i) => <View key={i} style={[st.alt, { backgroundColor: c.card2, borderColor: c.line, flexDirection: row(rtl) }]}><Score h={x.h} a={x.a} size={14} /><Text style={{ color: c.muted, fontSize: 12 }}>{pct(x.p)}%</Text></View>)}
        </View>
      </View>
      <View style={[st.card, { backgroundColor: c.card, borderColor: c.line, padding: 16 }]}>
        <Text style={[{ color: c.ink, fontWeight: '800', fontSize: 16, marginBottom: 8 }, al]}>🤖 {t('reading')}</Text>
        {lines.map((x, i) => <View key={i} style={{ flexDirection: row(rtl), gap: 8, marginBottom: 6 }}><Text style={{ color: '#FFB400' }}>●</Text><Text style={[{ flex: 1, color: c.ink, fontSize: 14 }, al]}>{x}</Text></View>)}
      </View>
      <Text style={{ color: c.muted, fontSize: 12, textAlign: 'center' }}>{t('disclaimer')}</Text>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: '#001E28', borderRadius: 16, padding: 16, alignItems: 'center', gap: 12, marginBottom: 12 },
  botIc: { width: 54, height: 54, borderRadius: 16, backgroundColor: 'rgba(255,0,70,.15)', alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 12 },
  bigSide: { flex: 1, alignItems: 'center', gap: 6 },
  bigScore: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 4 },
  alt: { alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 3 }
});
