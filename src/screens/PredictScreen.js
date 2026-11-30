// Hadaf 360 — "who will win": end-of-season table predictor and 16-team dream bracket, shared as a poster image
import React, { useEffect, useLayoutEffect, useState } from 'react';
import { View, ScrollView, Pressable, Image, ActivityIndicator, StyleSheet, useWindowDimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Text from '../components/Text';
import { useApp } from '../i18n';
import { leagueById, leagueName } from '../data/leagues';
import { teamName } from '../data/names';
import { table } from '../data/api';
import { CUPS, cupMatches } from '../data/cups';
import { Crest, row } from '../components/ui';
import BracketMap from '../components/BracketMap';
import { PosterFrame, PosterModal, Btn } from '../components/Poster';
import { GOLD } from '../theme';

const GREEN = '#1F8A4C', RED = '#E5243B', ORANGE = '#F08C00', BLUE = '#3B82F6';
const TOP4 = [['zChamp', 1, 1, GOLD], ['zUcl', 2, 4, GREEN], ['zRel', -3, -1, RED]];
const ZONES = {
  'eng.1': TOP4, 'esp.1': TOP4, 'ita.1': TOP4,
  'ger.1': [['zChamp', 1, 1, GOLD], ['zUcl', 2, 4, GREEN], ['zPlayoff', -3, -3, ORANGE], ['zRel', -2, -1, RED]],
  'fra.1': [['zChamp', 1, 1, GOLD], ['zUcl', 2, 3, GREEN], ['zPlayoff', -3, -3, ORANGE], ['zRel', -2, -1, RED]],
  'ksa.1': [['zChamp', 1, 1, GOLD], ['zRel', -3, -1, RED]],
  'uefa.champions': [['zTop8', 1, 8, GREEN], ['zPo', 9, 24, BLUE], ['zOut', 25, 36, RED]],
  // zones taken from the official standings notes
  'mar.1': [['zChamp', 1, 1, GOLD], ['zCafCl', 2, 2, GREEN], ['zCafCc', 3, 3, BLUE], ['zPlayoff', -4, -3, ORANGE], ['zRel', -2, -1, RED]],
  'uae.1': [['zChamp', 1, 1, GOLD], ['zAfc', 2, 3, GREEN], ['zAfc2', 4, 4, BLUE], ['zRel', -2, -1, RED]],
  'qat.1': [['zChamp', 1, 1, GOLD], ['zAfc2', 2, 2, BLUE], ['zGulf', 3, 3, '#8B5CF6'], ['zPlayoff', -2, -2, ORANGE], ['zRel', -1, -1, RED]]
};
export const canPredict = (id) => !!ZONES[id];
// the 16-team champion bracket: leagues of 16+ teams and group-stage competitions
const DREAM = { 'mar.1': 1, 'ksa.1': 1, 'caf.champions': 1, 'caf.confed': 1, 'afc.champions': 1, 'uefa.champions': 1, 'eng.1': 1, 'esp.1': 1, 'ita.1': 1, 'ger.1': 1, 'fra.1': 1 };
export const canDream = (id) => !!DREAM[id] || !!CUPS[id];
function zoneOf(id, pos, n) {
  let r = null;
  (ZONES[id] || []).forEach((z) => { const from = z[1] < 0 ? n + z[1] + 1 : z[1], to = z[2] < 0 ? n + z[2] + 1 : z[2]; if (pos >= from && pos <= to) r = { key: z[0], c: z[3], from }; });
  return r;
}
const season = () => { const n = new Date(), y = n.getMonth() >= 6 ? n.getFullYear() : n.getFullYear() - 1; return y + '/' + String(y + 1).slice(-2); };
const load = async (k) => { try { return JSON.parse((await AsyncStorage.getItem(k)) || 'null'); } catch (e) { return null; } };
const save = (k, v) => AsyncStorage.setItem(k, JSON.stringify(v)).catch(() => {});

/* ================= table predictor ================= */
export function TablePredict({ route, navigation }) {
  const { c, t, rtl, lang } = useApp();
  const id = route.params.id, L = leagueById(id);
  const [base, setBase] = useState(null);
  const [order, setOrder] = useState([]);
  const [sel, setSel] = useState(-1);
  const [poster, setPoster] = useState(false);
  const key = 'pr-' + id + '-' + season();
  useLayoutEffect(() => { navigation.setOptions({ title: '🔮 ' + leagueName(L, lang) }); }, [navigation, L, lang]);
  useEffect(() => {
    (async () => {
      let g = []; try { g = await table(L); } catch (e) { g = []; }
      const rows = g && g[0] ? g[0].rows : [];
      const b = rows.map((r) => ({ id: String(r.id || r.n), n: r.n, l: r.l }));
      setBase(b);
      const saved = await load(key), map = {}; b.forEach((x) => { map[x.id] = x; });
      setOrder(saved && saved.length === b.length && saved.every((k) => map[k]) ? saved.map((k) => map[k]) : b.slice());
    })();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const update = (o) => { setOrder(o); setSel(-1); save(key, o.map((x) => x.id)); };
  const swap = (i, j) => { if (j < 0 || j >= order.length) return; const o = order.slice(); const tmp = o[i]; o[i] = o[j]; o[j] = tmp; update(o); };
  const tap = (i) => { if (sel < 0) setSel(i); else if (sel === i) setSel(-1); else swap(sel, i); };
  if (base === null) return <View style={{ flex: 1, backgroundColor: c.bg }}><ActivityIndicator color={c.acc} style={{ marginTop: 60 }} /></View>;
  if (order.length < 8) return <View style={{ flex: 1, backgroundColor: c.bg }}><Text style={{ color: c.muted, textAlign: 'center', padding: 30 }}>{t('unavailable')}</Text></View>;
  const n = order.length, shown = {}, al = { textAlign: rtl ? 'right' : 'left' };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 100 }}>
        <Text style={[{ color: c.muted, marginBottom: 10 }, al]}>{t('predHint')}</Text>
        {order.map((x, i) => {
          const z = zoneOf(id, i + 1, n), first = z && !shown[z.key]; if (first) shown[z.key] = 1;
          const champ = i === 0 && z && z.key === 'zChamp';
          return (
            <Pressable key={x.id} onPress={() => tap(i)} style={[st.pr, { flexDirection: row(rtl), backgroundColor: champ ? 'rgba(255,180,0,0.16)' : c.card, borderColor: sel === i ? c.acc : c.line, borderWidth: sel === i ? 2 : 1 }, rtl ? { borderRightWidth: 5, borderRightColor: z ? z.c : c.line } : { borderLeftWidth: 5, borderLeftColor: z ? z.c : c.line }]}>
              <Text style={{ width: 24, textAlign: 'center', color: c.ink, fontWeight: '800' }}>{i + 1}</Text>
              <Crest uri={x.l} name={x.n} size={26} />
              <Text numberOfLines={1} style={[{ flex: 1, color: c.ink, fontWeight: '700', fontSize: 14.5 }, al]}>{teamName(x.n, lang)}{champ ? ' 👑' : ''}</Text>
              {first ? <Text style={{ color: z.c, fontWeight: '800', fontSize: 11 }}>{t(z.key)}</Text> : null}
              <Pressable hitSlop={6} onPress={() => swap(i, i - 1)} style={[st.mv, { borderColor: c.line, backgroundColor: c.card2 }]}><Text style={{ color: c.ink, fontSize: 12 }}>▲</Text></Pressable>
              <Pressable hitSlop={6} onPress={() => swap(i, i + 1)} style={[st.mv, { borderColor: c.line, backgroundColor: c.card2 }]}><Text style={{ color: c.ink, fontSize: 12 }}>▼</Text></Pressable>
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={[st.bar, { flexDirection: row(rtl), backgroundColor: c.card, borderColor: c.line }]}>
        <Btn primary label={'📸 ' + t('predImg')} onPress={() => setPoster(true)} style={{ flex: 1 }} />
        <Btn label={'↺ ' + t('predReset')} onPress={() => update(base.slice())} />
      </View>
      <PosterModal visible={poster} onClose={() => setPoster(false)} render={(P) => {
        const list = n > 20 ? order.slice(0, 16) : order, u = P / 360, rh = Math.min(19 * u, (P * 1.25 - 120 * u) / list.length);
        return (
          <PosterFrame P={P} title={t('myPred') + ': ' + leagueName(L, lang)} sub={t('season') + ' ' + season()}>
            {list.map((x, i) => {
              const z = zoneOf(id, i + 1, n);
              return (
                <View key={x.id} style={{ height: rh, flexDirection: 'row-reverse', alignItems: 'center', gap: 6 * u, marginBottom: 1.5 * u, paddingHorizontal: 6 * u, borderRadius: 5 * u, backgroundColor: i === 0 && z && z.key === 'zChamp' ? 'rgba(255,180,0,0.25)' : 'rgba(255,255,255,0.07)', borderRightWidth: 3 * u, borderRightColor: z ? z.c : 'transparent' }}>
                  <Text style={{ width: 18 * u, color: '#fff', fontWeight: '800', fontSize: rh * 0.5, textAlign: 'center' }}>{i + 1}</Text>
                  <View style={{ width: rh * 0.8, height: rh * 0.8, borderRadius: rh, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><Image source={{ uri: x.l }} style={{ width: rh * 0.62, height: rh * 0.62 }} resizeMode="contain" /></View>
                  <Text numberOfLines={1} style={{ flex: 1, color: '#fff', fontWeight: '700', fontSize: rh * 0.5, textAlign: 'right' }}>{teamName(x.n, 'ar')}</Text>
                </View>
              );
            })}
          </PosterFrame>
        );
      }} />
    </View>
  );
}

/* ================= dream bracket ================= */
const SEED16 = [0, 15, 7, 8, 4, 11, 3, 12, 2, 13, 5, 10, 6, 9, 1, 14];
export function Dream({ route, navigation }) {
  const { c, t, rtl, lang } = useApp();
  const { width } = useWindowDimensions();
  const id = route.params.id, cup = CUPS[id], L = leagueById(id);
  const label = cup ? cup.next : season(), name = leagueName(L, lang);
  const key = 'dream-' + id + '-' + label;
  const [pool, setPool] = useState(null);
  const [auto, setAuto] = useState([]);
  const [teams, setTeams] = useState([]);
  const [w, setW] = useState([[], [], [], []]);
  const [poster, setPoster] = useState(false);
  useLayoutEffect(() => { navigation.setOptions({ title: '🏆 ' + name + ' ' + label }); }, [navigation, name, label]);
  useEffect(() => {
    (async () => {
      let p = [], a = [];
      try {
        if (cup) {
          const list = await cupMatches(id, cup.ed[0]), seen = {};
          list.forEach((m) => [m.h, m.a].forEach((x) => { if (x.id && x.n && !seen[x.id]) { seen[x.id] = 1; p.push({ id: x.id, n: x.n, l: x.l }); } }));
          list.filter((m) => m.slug === 'round-of-16').forEach((m) => a.push(m.h.id, m.a.id));
          p.sort((x, y) => String(teamName(x.n, 'ar')).localeCompare(String(teamName(y.n, 'ar')), 'ar'));
        } else {
          const g = (await table(L)) || [];
          // every group counts; group winners are spread first (1st of each group, then 2nd…)
          let rows = [];
          if (g.length > 1) { for (let k = 0; k < 40; k++) g.forEach((gr) => { if (gr.rows[k]) rows.push(gr.rows[k]); }); } else if (g[0]) rows = g[0].rows;
          p = rows.map((r) => ({ id: String(r.id || r.n), n: r.n, l: r.l }));
          if (p.length >= 16) a = SEED16.map((k) => p[k].id);
        }
      } catch (e) { p = []; }
      setPool(p); setAuto(a);
      const s = await load(key), map = {}; p.forEach((x) => { map[x.id] = x; });
      if (s && s.teams) { setTeams(s.teams.map((k) => map[k]).filter(Boolean)); setW(s.w || [[], [], [], []]); }
    })();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const cand = (tm, ww, r, j) => (r === 0 ? [tm[2 * j], tm[2 * j + 1]].map((x) => (x ? x.id : null)) : [ww[r - 1][2 * j] || null, ww[r - 1][2 * j + 1] || null]);
  const commit = (tm, ww) => {
    const nw = ww.map((x) => x.slice());
    for (let r = 0; r < 4; r++) for (let j = 0; j < (8 >> r); j++) { const cd = cand(tm, nw, r, j); if (nw[r][j] && cd.indexOf(nw[r][j]) < 0) nw[r][j] = null; }
    setTeams(tm); setW(nw); save(key, { teams: tm.map((x) => x.id), w: nw });
  };
  const pick = (r, j, tid) => { const nw = w.map((x) => x.slice()); nw[r][j] = tid; commit(teams, nw); };
  const toggle = (x) => { const i = teams.indexOf(x); if (i >= 0) { const tm = teams.slice(); tm.splice(i, 1); commit(tm, [[], [], [], []]); } else if (teams.length < 16) commit(teams.concat(x), w); };
  if (pool === null) return <View style={{ flex: 1, backgroundColor: c.bg }}><ActivityIndicator color={c.acc} style={{ marginTop: 60 }} /></View>;
  if (pool.length < 16) return <View style={{ flex: 1, backgroundColor: c.bg }}><Text style={{ color: c.muted, textAlign: 'center', padding: 30 }}>{t('unavailable')}</Text></View>;
  const al = { textAlign: rtl ? 'right' : 'left' }, full = teams.length === 16, champ = w[3][0] ? pool.find((x) => x.id === w[3][0]) : null;
  const W = Math.min(width - 28, 720);
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>
      <Text style={[{ color: c.ink, fontWeight: '800', fontSize: 16 }, al]}>1. {t('dreamPick')} ({teams.length}/16)</Text>
      {cup ? <Text style={[{ color: c.muted, fontSize: 12.5, marginTop: 4 }, al]}>{t('dreamPoolNote')}</Text> : null}
      <View style={{ flexDirection: row(rtl), gap: 8, marginVertical: 10 }}>
        <Btn label={'⚡ ' + t('dreamAuto')} onPress={() => commit(auto.map((k) => pool.find((x) => x.id === k)).filter(Boolean).slice(0, 16), [[], [], [], []])} />
        <Btn label={'✕ ' + t('dreamClear')} onPress={() => commit([], [[], [], [], []])} />
      </View>
      <View style={[st.pool, { flexDirection: row(rtl) }]}>
        {pool.map((x) => {
          const on = teams.indexOf(x) >= 0;
          return (
            <Pressable key={x.id} onPress={() => toggle(x)} style={[st.chip, { flexDirection: row(rtl), backgroundColor: on ? c.acc : c.card, borderColor: on ? c.acc : c.line }]}>
              <Crest uri={x.l} name={x.n} size={20} />
              <Text numberOfLines={1} style={{ color: on ? '#fff' : c.ink, fontSize: 12.5, fontWeight: on ? '800' : '600', maxWidth: 120 }}>{teamName(x.n, lang)}</Text>
            </Pressable>
          );
        })}
      </View>
      {full ? (
        <View style={{ marginTop: 16 }}>
          <Text style={[{ color: c.ink, fontWeight: '800', fontSize: 16, marginBottom: 8 }, al]}>2. {t('dreamWin')}</Text>
          <BracketMap teams={teams} w={w} onPick={pick} title={name + ' ' + label} width={W} />
          {champ ? (
            <View style={{ alignItems: 'center', marginTop: 14, gap: 10 }}>
              <View style={[st.champ, { flexDirection: row(rtl) }]}><Text style={{ fontSize: 30 }}>🏆</Text><Crest uri={champ.l} name={champ.n} size={44} /><Text style={{ color: GOLD, fontWeight: '800', fontSize: 20 }}>{teamName(champ.n, lang)}</Text></View>
              <Btn primary label={'📸 ' + t('predImg')} onPress={() => setPoster(true)} />
            </View>
          ) : null}
        </View>
      ) : null}
      <PosterModal visible={poster} onClose={() => setPoster(false)} render={(P) => (
        <PosterFrame P={P} title={'🏆 ' + t('dreamT') + ': ' + leagueName(L, 'ar') + ' ' + label} sub={t('imgBkSub')}>
          <BracketMap teams={teams} w={w} title={t('rFinal')} width={P - 20 * (P / 360)} />
        </PosterFrame>
      )} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  pr: { alignItems: 'center', gap: 8, paddingVertical: 7, paddingHorizontal: 9, borderRadius: 12, marginBottom: 6 },
  mv: { width: 30, height: 30, borderRadius: 8, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: 8, padding: 12, borderTopWidth: 1 },
  pool: { flexWrap: 'wrap', gap: 6 },
  chip: { alignItems: 'center', gap: 6, paddingVertical: 5, paddingHorizontal: 9, borderRadius: 999, borderWidth: 1 },
  champ: { alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 20, borderRadius: 16, backgroundColor: '#001E28' }
});
