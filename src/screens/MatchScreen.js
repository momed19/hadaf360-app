// Hadaf 360 — match centre: header, live tracker, events, stats, form, head to head, table
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { View, ScrollView, ActivityIndicator, Pressable, RefreshControl, AppState, StyleSheet } from 'react-native';
import Text from '../components/Text';
import { useApp, hm, longDate, shortDate } from '../i18n';
import { leagueById, leagueName } from '../data/leagues';
import { summary, h2h, table, findMatch } from '../data/api';
import { teamName } from '../data/names';
import { Crest, Score, LeagueIcon, Chips, MatchRow, row } from '../components/ui';
import Table from '../components/Table';
import Pitch, { evIcon } from '../components/Pitch';
import { maybeInter } from '../ads';

const num = (x) => { x = parseFloat(x); return isNaN(x) ? 0 : x; };

export default function MatchScreen({ route, navigation }) {
  const { c, t, rtl, lang, isFav, toggleFav } = useApp();
  const L = leagueById(route.params.lg);
  const id = route.params.id;
  const [tab, setTab] = useState('sum');
  const [info, setInfo] = useState(null);
  const [err, setErr] = useState(false);
  const [extra, setExtra] = useState(null); // h2h list or table groups
  const [refreshing, setRefreshing] = useState(false);
  const al = { textAlign: rtl ? 'right' : 'left' };

  useLayoutEffect(() => { navigation.setOptions({ title: leagueName(L, lang) }); }, [navigation, L, lang]);

  const load = async (fresh) => {
    try {
      if (L.s !== 't') {
        const v = await summary(L, id, fresh);
        if (!v.m) throw new Error('no match');
        const hh = v.teams[v.m.h.id], aa = v.teams[v.m.a.id];
        setInfo({ m: v.m, ev: v.ev, form: v.form, venue: v.venue, lu: v.lu, st: hh && aa && v.m.st !== 'pre' && !isNaN(hh.shots) ? { h: hh, a: aa } : null });
      } else {
        const m = await findMatch(L, id); if (!m) throw new Error('no match');
        setInfo({ m, ev: [], form: {}, venue: '', st: null });
      }
      setErr(false);
    } catch (e) { setErr(true); }
  };
  useEffect(() => { load(false); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { maybeInter(); }, []); // rare interstitial when leaving a match
  // live refresh every 30 s
  const live = info && info.m.st === 'in';
  const liveRef = useRef(live); liveRef.current = live;
  useEffect(() => {
    const iv = setInterval(() => { if (liveRef.current && AppState.currentState === 'active') load(true); }, 30000);
    return () => clearInterval(iv);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!info) return;
    setExtra(null);
    if (tab === 'h2h') { if (L.s !== 't' && info.m.h.id) h2h(L, info.m.h.id, info.m.a.id).then(setExtra).catch(() => setExtra([])); else setExtra([]); }
    if (tab === 'table') table(L).then(setExtra).catch(() => setExtra([]));
  }, [tab, info && info.m.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (err) return <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.muted }}>{t('unavailable')}</Text></View>;
  if (!info) return <View style={{ flex: 1, backgroundColor: c.bg }}><ActivityIndicator color={c.acc} style={{ marginTop: 60 }} /></View>;
  const m = info.m;

  const starBtn = (n) => (
    <Pressable onPress={() => toggleFav(n)} hitSlop={8} style={[st.star, { backgroundColor: isFav(n) ? 'rgba(255,180,0,.18)' : c.card2 }]}>
      <Text style={{ color: isFav(n) ? '#FFB400' : c.muted, fontSize: 15 }}>{isFav(n) ? '★' : '☆'}</Text>
    </Pressable>
  );
  const side = (x) => (
    <View style={st.side}>
      <Crest uri={x.l} name={x.n} size={58} />
      <Text numberOfLines={1} style={{ color: c.ink, fontWeight: '800', fontSize: 14.5, marginTop: 6 }}>{teamName(x.n, lang)}</Text>
      {starBtn(x.n)}
    </View>
  );
  const mid = m.st === 'pre'
    ? <><Text style={{ color: c.ink, fontSize: 28, fontWeight: '800' }}>{hm(m.t)}</Text><Text style={{ color: c.muted, fontSize: 12 }}>{longDate(m.t, lang)}</Text></>
    : <><Score h={m.off ? '—' : m.h.s} a={m.off ? '' : m.a.s} size={34} color={m.st === 'in' ? c.live : c.ink} />
      {m.st === 'in' ? <View style={[st.pill, { backgroundColor: c.live }]}><Text style={st.pillT}>{m.ht ? t('ht') : m.min ? m.min + "'" : t('live')}</Text></View>
        : <Text style={{ color: c.muted, fontSize: 12 }}>{m.off ? m.det : t('ft')} · {shortDate(m.t, lang)}</Text>}</>;

  let body = null;
  if (tab === 'sum') {
    const evs = (info.ev || []).filter((e) => /^(goal|pen|og|yc|rc|sub)$/.test(e.k));
    body = (
      <>
        {L.s !== 't' ? <Pitch m={m} ev={info.ev} /> : null}
        <View style={[st.card, { backgroundColor: c.card, borderColor: c.line }]}>
          <Text style={[st.h, { color: c.ink }, al]}>{t('events')}</Text>
          {!evs.length ? <Text style={[{ color: c.muted, padding: 12 }, al]}>{m.st === 'pre' ? t('notStarted') : t('noEvents')}</Text> : evs.map((e, i) => {
            const home = e.tm === m.h.id;
            const lab = e.k === 'pen' ? ' (' + t('pen') + ')' : e.k === 'og' ? ' (' + t('og') + ')' : '';
            return (
              <View key={i} style={[st.ev, { flexDirection: row(home ? rtl : !rtl), borderColor: c.line }]}>
                <Text style={{ width: 46, color: c.muted, fontWeight: '800', textAlign: 'center' }}>{e.min}</Text>
                <Text style={{ width: 26, textAlign: 'center' }}>{evIcon(e.k)}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[{ color: c.ink, fontWeight: '700' }, { textAlign: (home ? rtl : !rtl) ? 'right' : 'left' }]}>{e.who}{lab}</Text>
                  {e.as ? <Text style={[{ color: c.muted, fontSize: 12 }, { textAlign: (home ? rtl : !rtl) ? 'right' : 'left' }]}>{(e.k === 'sub' ? t('out') : t('assist')) + ': ' + e.as}</Text> : null}
                </View>
              </View>
            );
          })}
        </View>
        {info.st ? (
          <View style={[st.card, { backgroundColor: c.card, borderColor: c.line, padding: 12 }]}>
            <Text style={[st.h, { color: c.ink, padding: 0, marginBottom: 6 }, al]}>{t('stats')}</Text>
            {[['poss', 1], ['shots'], ['sot'], ['corners'], ['fouls'], ['off', 0, 'offs'], ['yc'], ['rc']].map(([k, pc, label]) => {
              const a = num(info.st.h[k]), b = num(info.st.a[k]), tot = a + b || 1;
              return (
                <View key={k} style={{ marginVertical: 5 }}>
                  <View style={{ flexDirection: row(rtl), justifyContent: 'space-between' }}>
                    <Text style={{ color: c.ink, fontWeight: '800' }}>{a}{pc ? '%' : ''}</Text>
                    <Text style={{ color: c.muted, fontSize: 13 }}>{t(label || k)}</Text>
                    <Text style={{ color: c.ink, fontWeight: '800' }}>{b}{pc ? '%' : ''}</Text>
                  </View>
                  <View style={{ flexDirection: row(rtl), height: 6, gap: 3, marginTop: 3 }}>
                    <View style={{ flex: a / tot || 0.001, backgroundColor: c.acc, borderRadius: 3 }} />
                    <View style={{ flex: b / tot || 0.001, backgroundColor: '#FFB400', borderRadius: 3 }} />
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}
      </>
    );
  } else if (tab === 'lineups') {
    const one = (team) => {
      const dd = (info.lu || {})[team.id];
      if (!dd || !dd.xi || !dd.xi.length) return null;
      const nums = String(dd.f).split('-').map((x) => +x).filter((x) => x > 0);
      const lines = [1].concat(nums); const sum = lines.reduce((a, b) => a + b, 0);
      let rows = []; let k = 0;
      if (sum === dd.xi.length) { lines.forEach((nn) => { rows.push(dd.xi.slice(k, k + nn)); k += nn; }); } else { rows = [dd.xi]; }
      return (
        <View key={team.n} style={[st.card, { backgroundColor: c.card, borderColor: c.line, padding: 12 }]}>
          <View style={{ flexDirection: row(rtl), alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Crest uri={team.l} name={team.n} size={24} />
            <Text style={{ flex: 1, color: c.ink, fontWeight: '800', ...al }}>{teamName(team.n, lang)}</Text>
            {dd.f ? <Text style={{ color: c.muted, fontSize: 12 }}>{t('coachF')} {dd.f}</Text> : null}
          </View>
          <View style={{ backgroundColor: '#2E8B3E', borderRadius: 12, paddingVertical: 14, gap: 12 }}>
            {rows.slice().reverse().map((r, ri) => (
              <View key={ri} style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
                {r.map((p, pi) => (
                  <View key={pi} style={{ alignItems: 'center', flex: 1 }}>
                    <View style={[st.luDot, ri === rows.length - 1 && { backgroundColor: '#FFB400' }, p.out && { borderWidth: 2, borderColor: c.acc }]}><Text style={st.luNo}>{p.no}</Text></View>
                    <Text numberOfLines={1} style={st.luName}>{p.n}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
          {dd.subs.length ? (
            <View style={{ flexDirection: row(rtl), flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
              {dd.subs.map((p, i) => (
                <View key={i} style={[st.sub, { backgroundColor: c.card2, borderColor: p.inn ? c.win : c.line }]}>
                  <Text style={{ color: c.muted, fontWeight: '800', fontSize: 11 }}>{p.no}</Text>
                  <Text style={{ color: c.ink, fontSize: 12 }}>{p.n}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      );
    };
    const blocks = [one(m.h), one(m.a)].filter(Boolean);
    body = blocks.length ? <>{blocks}</> : <Text style={[{ color: c.muted, padding: 16 }, al]}>{t('lineupNA')}</Text>;
  } else if (tab === 'form') {
    const block = (team) => {
      const list = info.form[team.id] || [];
      return (
        <View key={team.n} style={[st.card, { backgroundColor: c.card, borderColor: c.line }]}>
          <View style={{ flexDirection: row(rtl), alignItems: 'center', gap: 8, padding: 12 }}>
            <Crest uri={team.l} name={team.n} size={24} />
            <Text style={{ flex: 1, color: c.ink, fontWeight: '800', ...al }}>{teamName(team.n, lang)}</Text>
            <View style={{ flexDirection: row(rtl), gap: 3 }}>{list.map((g, i) => <View key={i} style={[st.res, { backgroundColor: g.r === 'W' ? c.win : g.r === 'L' ? c.acc : c.draw }]}><Text style={st.resT}>{t(g.r)}</Text></View>)}</View>
          </View>
          {!list.length ? <Text style={[{ color: c.muted, padding: 12 }, al]}>{t('unavailable')}</Text> : list.map((g, i) => (
            <View key={i} style={[st.fg, { flexDirection: row(rtl), borderColor: c.line }]}>
              <Text style={{ width: 64, color: c.muted, fontSize: 12, ...al }}>{shortDate(g.t, lang)}</Text>
              <View style={{ flex: 1, flexDirection: row(rtl), alignItems: 'center', gap: 6 }}>
                <Text style={{ color: c.muted, fontSize: 12 }}>{g.home ? '' : '@'}</Text>
                <Crest uri={g.ol} name={g.op} size={20} />
                <Text numberOfLines={1} style={{ flex: 1, color: c.ink, ...al }}>{teamName(g.op, lang)}</Text>
              </View>
              <Score h={g.my} a={g.their} size={15} />
            </View>
          ))}
        </View>
      );
    };
    body = L.s !== 't' ? <>{block(m.h)}{block(m.a)}</> : <Text style={[{ color: c.muted, padding: 16 }, al]}>{t('unavailable')}</Text>;
  } else if (tab === 'h2h') {
    if (extra === null) body = <ActivityIndicator color={c.acc} style={{ margin: 30 }} />;
    else if (!extra.length) body = <Text style={[{ color: c.muted, padding: 16 }, al]}>{t('noH2h')}</Text>;
    else {
      let hw = 0, dr = 0, aw = 0;
      extra.forEach((g) => { const d = g.h.n === m.h.n ? num(g.h.s) - num(g.a.s) : num(g.a.s) - num(g.h.s); if (d > 0) hw++; else if (d < 0) aw++; else dr++; });
      body = (
        <View style={[st.card, { backgroundColor: c.card, borderColor: c.line }]}>
          <Text style={[st.h, { color: c.ink }, al]}>{t('h2h')}</Text>
          <View style={{ flexDirection: row(rtl), paddingHorizontal: 12, paddingBottom: 10 }}>
            {[[hw, teamName(m.h.n, lang)], [dr, t('draw')], [aw, teamName(m.a.n, lang)]].map(([n, lab], i) => (
              <View key={i} style={{ flex: 1, alignItems: 'center' }}><Text style={{ color: c.ink, fontSize: 26, fontWeight: '800' }}>{n}</Text><Text numberOfLines={1} style={{ color: c.muted, fontSize: 12 }}>{lab}</Text></View>
            ))}
          </View>
          {extra.map((g) => (
            <View key={g.id}>
              <Text style={[st.dh, { color: c.muted, backgroundColor: c.card2 }, al]}>{longDate(g.t, lang)}</Text>
              <MatchRow m={g} onPress={() => navigation.push('Match', { lg: g.lg, id: g.id })} />
            </View>
          ))}
        </View>
      );
    }
  } else {
    body = extra === null ? <ActivityIndicator color={c.acc} style={{ margin: 30 }} />
      : extra.length ? <View style={[st.card, { backgroundColor: c.card, borderColor: c.line }]}><Table groups={extra} highlight={[m.h.n, m.a.n]} /></View>
        : <Text style={[{ color: c.muted, padding: 16 }, al]}>{t('unavailable')}</Text>;
  }

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 30 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(true); setRefreshing(false); }} tintColor={c.acc} colors={[c.acc]} />}>
      <View style={[st.card, { backgroundColor: c.card, borderColor: m.st === 'in' ? c.live : c.line, padding: 14 }]}>
        <Pressable onPress={() => navigation.navigate('League', { id: L.id })} style={{ flexDirection: row(rtl), alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <LeagueIcon L={L} size={24} />
          <Text style={{ color: c.muted, fontWeight: '700', fontSize: 13 }}>{leagueName(L, lang)}{m.r ? ' · ' + t('round') + ' ' + m.r : ''}</Text>
        </Pressable>
        <View style={{ flexDirection: row(rtl), alignItems: 'center', marginTop: 14 }}>
          {side(m.h)}
          <View style={{ alignItems: 'center', minWidth: 96 }}>{mid}</View>
          {side(m.a)}
        </View>
        {info.venue ? <Text style={{ color: c.muted, fontSize: 12.5, textAlign: 'center', marginTop: 8 }}>📍 {info.venue}</Text> : null}
      </View>
      <View style={{ alignItems: 'center', marginBottom: 12 }}>
        <Chips value={tab} onChange={setTab} items={[['sum', t('mt_sum')], ['lineups', t('mt_lineups')], ['form', t('mt_form')], ['h2h', t('mt_h2h')], ['table', t('mt_table')]]} />
      </View>
      {body}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  luDot: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  luNo: { color: '#001E28', fontWeight: '800', fontSize: 12 },
  luName: { color: '#fff', fontSize: 10.5, fontWeight: '700', marginTop: 2, maxWidth: 70 },
  sub: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderRadius: 999, paddingVertical: 2, paddingHorizontal: 10 },
  card: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 12 },
  side: { flex: 1, alignItems: 'center', gap: 4 },
  star: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  pill: { borderRadius: 999, paddingHorizontal: 9, marginTop: 4 },
  pillT: { color: '#fff', fontWeight: '800', fontSize: 12 },
  h: { fontSize: 16, fontWeight: '800', padding: 12, paddingBottom: 4 },
  ev: { alignItems: 'center', gap: 6, paddingVertical: 9, paddingHorizontal: 10, borderTopWidth: StyleSheet.hairlineWidth },
  res: { width: 22, height: 22, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  resT: { color: '#fff', fontWeight: '800', fontSize: 11 },
  fg: { alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 12, borderTopWidth: StyleSheet.hairlineWidth },
  dh: { fontSize: 13, paddingHorizontal: 12, paddingVertical: 7 }
});
