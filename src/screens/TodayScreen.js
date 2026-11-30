// Hadaf 360 — home (FlashScore style): match of the day, day strip, filters, pinned + collapsible leagues,
// our competitions first, then every other competition of the day (API-Football)
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, FlatList, RefreshControl, Pressable, ActivityIndicator, StyleSheet, AppState, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Text from '../components/Text';
import { useApp, hm, shortDate } from '../i18n';
import { LEAGUES, leagueById, leagueName, leagueRegion, leagueFlag } from '../data/leagues';
import { teamName } from '../data/names';
import { day, dropDay, allDay } from '../data/api';
import { LeagueIcon, Crest, row } from '../components/ui';
import { GOLD } from '../theme';
import { D, crumb } from '../diag';

// these API-Football ids are competitions we already show with full details
const MINE = { 1: 1, 2: 1, 4: 1, 6: 1, 7: 1, 12: 1, 17: 1, 18: 1, 20: 1, 39: 1, 61: 1, 78: 1, 135: 1, 140: 1, 200: 1, 301: 1, 305: 1, 307: 1 };
const FIRST = ['Morocco', 'World', 'Saudi-Arabia', 'Egypt', 'Algeria', 'Tunisia', 'United-Arab-Emirates', 'Qatar', 'England', 'Spain', 'Italy', 'Germany', 'France'];
const DAYS_BACK = 15, DAYS_FWD = 30, CELL = 58; // a full month of fixtures ahead, two weeks of results behind
const DN = { ar: ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'], fr: ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] };

const noon = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return d; };

export default function TodayScreen({ navigation }) {
  const { c, t, rtl, lang, isFav, toggleFav, pins, togglePin, cols, toggleCol } = useApp();
  const [offset, setOffset] = useState(0);
  const [filter, setFilter] = useState('all');
  const [res, setRes] = useState({});
  const [others, setOthers] = useState(null);
  const [done, setDone] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [tick, setTick] = useState(0);
  const live = useRef(0);
  const date = useMemo(() => noon(offset), [offset]);

  const load = useCallback(async (fresh) => {
    setDone(0);
    let n = 0;
    const own = Promise.all(LEAGUES.map(async (L) => {
      if (fresh) dropDay(L, date);
      let list = [];
      try { list = await day(L, date); } catch (e) { list = []; }
      crumb('day ' + L.id + ' ' + list.length);
      setRes((r) => ({ ...r, [L.id]: list }));
      setDone(++n);
    }));
    const world = D.level >= 3 ? Promise.resolve(setOthers([])) : allDay(date, fresh).then((l) => { crumb('world ' + (l || []).length); setOthers(l || []); }).catch((e) => { crumb('world err ' + (e && e.message)); setOthers([]); });
    await Promise.all([own, world]);
  }, [date]);

  useEffect(() => { setRes({}); setOthers(null); load(false); }, [load]);
  // refresh every minute while something is live; the countdown ticks every 30 s
  useEffect(() => {
    const id = setInterval(() => { if (offset === 0 && live.current > 0 && AppState.currentState === 'active') load(true); }, 60000);
    const id2 = setInterval(() => setTick((x) => x + 1), 30000);
    return () => { clearInterval(id); clearInterval(id2); };
  }, [load, offset]);
  const onRefresh = async () => { setRefreshing(true); await load(true); setRefreshing(false); };

  const keep = (m) => (filter === 'live' ? m.st === 'in' : filter === 'done' ? m.st === 'post' : filter === 'next' ? m.st === 'pre' : filter === 'fav' ? isFav(m.h.n) || isFav(m.a.n) : true);

  // league order: pinned, our list, then the rest of the world (by country)
  const { sections, liveCount, motd } = useMemo(() => {
    const byLg = {};
    (others || []).forEach((m) => { if (!MINE[m.afl]) (byLg[m.lg] = byLg[m.lg] || []).push(m); });
    const pinned = pins.map((id) => leagueById(id)).filter(Boolean);
    const own = LEAGUES.filter((L) => pins.indexOf(L.id) < 0);
    const rest = Object.keys(byLg).filter((id) => pins.indexOf(id) < 0).map((id) => leagueById(id)).filter(Boolean).sort((x, y) => {
      let a1 = FIRST.indexOf(x.cn), b1 = FIRST.indexOf(y.cn); a1 = a1 < 0 ? 99 : a1; b1 = b1 < 0 ? 99 : b1;
      return a1 - b1 || String(x.cn).localeCompare(String(y.cn)) || String(x.en).localeCompare(String(y.en));
    });
    let lc = 0, worldStarted = false;
    const out = [];
    pinned.concat(own, rest).forEach((L) => {
      const list = res[L.id] || byLg[L.id]; if (!list || !list.length) return;
      list.forEach((m) => { if (m.st === 'in') lc++; });
      const show = list.filter(keep); if (!show.length) return;
      if (L.other && pins.indexOf(L.id) < 0 && !worldStarted) { worldStarted = true; out.push({ key: '_world', divider: true }); }
      out.push({ key: L.id, L, show });
    });
    // match of the day: a live game from our list, else the next big kick-off, else the last result
    let best = null;
    const pool = pinned.filter((L) => !L.other).concat(LEAGUES.filter((L) => pins.indexOf(L.id) < 0));
    ['in', 'pre', 'post'].forEach((s) => {
      if (best) return;
      pool.forEach((L) => { if (!best) best = (res[L.id] || []).find((x) => x.st === s && !x.off) || null; });
    });
    return { sections: out, liveCount: lc, motd: best };
  }, [res, others, pins, filter, isFav]); // eslint-disable-line react-hooks/exhaustive-deps
  live.current = liveCount;
  crumb('render ' + sections.length + ' sections, motd ' + (motd ? motd.lg : '-'));
  const loading = done < LEAGUES.length || others === null;

  const go = (m) => navigation.navigate('Match', { lg: m.lg, id: m.id });
  const ta = { textAlign: rtl ? 'right' : 'left' };
  const FILTERS = [['all', t('all')], ['live', t('live') + (liveCount ? ' ' + liveCount : '')], ['done', t('fsDone')], ['next', t('fsNext')], ['fav', t('favs')]];

  const header = (
    <View>
      {motd && filter === 'all' && D.level < 3 ? <Motd m={motd} tick={tick} onPress={() => go(motd)} /> : null}
      {D.level < 3 ? <DayStrip offset={offset} onChange={setOffset} /> : (
        <View style={[st.filters, { flexDirection: row(rtl) }]}>
          {[[-1, t('yesterday')], [0, t('today')], [1, t('tomorrow')]].map(([k, label]) => (
            <Pressable key={k} onPress={() => setOffset(k)} style={[st.fBtn, { backgroundColor: offset === k ? c.acc : c.card, borderColor: c.line }]}>
              <Text style={{ color: offset === k ? '#fff' : c.ink, fontWeight: '700', fontSize: 13 }}>{label}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={[st.filters, { flexDirection: row(rtl) }]}>
        {FILTERS.map(([k, label]) => {
          const on = filter === k;
          return (
            <Pressable key={k} onPress={() => setFilter(k)} style={[st.fBtn, { flexDirection: row(rtl), backgroundColor: on ? c.acc : c.card, borderColor: on ? c.acc : c.line }]}>
              {k === 'live' ? <View style={[st.dot, { backgroundColor: on ? '#fff' : c.live }]} /> : null}
              {k === 'fav' ? <Ionicons name="star" size={12} color={on ? '#fff' : GOLD} /> : null}
              <Text numberOfLines={1} style={{ color: on ? '#fff' : c.ink, fontWeight: '700', fontSize: 12.5 }}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  const renderItem = ({ item }) => {
    if (item.divider) {
      return (
        <View style={[st.divider, { flexDirection: row(rtl) }]}>
          <Ionicons name="globe-outline" size={16} color={c.muted} />
          <Text style={[{ color: c.muted, fontWeight: '800', fontSize: 13, flex: 1 }, ta]}>{t('allComps')}</Text>
        </View>
      );
    }
    const { L, show } = item;
    const pinned = pins.indexOf(L.id) >= 0, closed = !!cols[L.id], lc = show.filter((m) => m.st === 'in').length;
    const flag = leagueFlag(L);
    const star = (m) => { const on = isFav(m.h.n) || isFav(m.a.n); [m.h.n, m.a.n].forEach((n) => { if (isFav(n) === on) toggleFav(n); }); };
    return (
      <View style={[st.card, { backgroundColor: c.card, borderColor: c.line }]}>
        <View style={[st.lh, { flexDirection: row(rtl), borderColor: c.line, backgroundColor: c.card2 }]}>
          <Pressable hitSlop={8} onPress={() => togglePin(L.id)} style={st.icoBtn}>
            <Ionicons name={pinned ? 'pin' : 'pin-outline'} size={17} color={pinned ? c.acc : c.muted} />
          </Pressable>
          <Pressable onPress={() => navigation.navigate('League', { id: L.id })} style={[st.lhMain, { flexDirection: row(rtl) }]}>
            {flag ? <Image source={{ uri: flag }} style={st.flag} resizeMode="cover" /> : <LeagueIcon L={L} size={22} />}
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={[{ color: c.ink, fontWeight: '800', fontSize: 14 }, ta]}>{leagueName(L, lang)}</Text>
              <Text numberOfLines={1} style={[{ color: c.muted, fontSize: 11.5, marginTop: -2 }, ta]}>{leagueRegion(L, lang, teamName)}</Text>
            </View>
            {lc ? <View style={[st.lc, { backgroundColor: c.live }]}><Text style={st.lcT}>{lc}</Text></View> : null}
          </Pressable>
          <Pressable hitSlop={6} onPress={() => navigation.navigate('League', { id: L.id, tab: 'table' })} style={st.icoBtn}>
            <Ionicons name="list" size={18} color={c.muted} />
          </Pressable>
          <Pressable hitSlop={6} onPress={() => toggleCol(L.id)} style={st.icoBtn}>
            <Ionicons name={closed ? 'chevron-down' : 'chevron-up'} size={18} color={c.muted} />
          </Pressable>
        </View>
        {closed ? null : show.map((m) => <FsRow key={m.id} m={m} fav={isFav(m.h.n) || isFav(m.a.n)} onPress={() => go(m)} onStar={() => star(m)} />)}
      </View>
    );
  };

  return (
    <FlatList
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 12, paddingBottom: 30 }}
      data={sections}
      keyExtractor={(x) => x.key}
      renderItem={renderItem}
      extraData={[cols, pins, rtl, lang, c]}
      ListHeaderComponent={header}
      initialNumToRender={8}
      windowSize={9}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.acc} colors={[c.acc]} />}
      ListFooterComponent={
        <View>
          {loading ? <ActivityIndicator color={c.acc} style={{ marginVertical: 24 }} /> : null}
          {!loading && !sections.length ? (
            <View style={[st.card, st.empty, { backgroundColor: c.card, borderColor: c.line }]}>
              <Ionicons name={filter === 'fav' ? 'star-outline' : 'football-outline'} size={34} color={c.muted} />
              <Text style={{ color: c.muted, textAlign: 'center', marginTop: 8 }}>{filter === 'live' ? t('noLive') : filter === 'fav' ? t('noFav') : t('noMatches')}</Text>
            </View>
          ) : null}
          <Text style={{ color: c.muted, fontSize: 12, textAlign: 'center', marginTop: 8 }}>{t('updated')} · ESPN + API-Football</Text>
        </View>
      }
    />
  );
}

/* ---------- one match, two stacked lines like the TV apps ---------- */
function FsRow({ m, fav, onPress, onStar }) {
  const { c, t, rtl, lang } = useApp();
  const live = m.st === 'in', post = m.st === 'post', pre = m.st === 'pre';
  const hw = post && +m.h.s > +m.a.s, aw = post && +m.a.s > +m.h.s;
  const team = (x, win) => (
    <View style={[st.tLine, { flexDirection: row(rtl) }]}>
      <Crest uri={x.l} name={x.n} size={20} />
      <Text numberOfLines={1} style={{ flex: 1, color: post && !win ? c.muted : c.ink, fontWeight: win ? '800' : '600', fontSize: 14, textAlign: rtl ? 'right' : 'left' }}>{teamName(x.n, lang)}</Text>
      {pre || m.off ? null : <Text style={{ width: 24, textAlign: 'center', fontWeight: '800', fontSize: 15, color: live ? c.live : win ? c.ink : c.muted }}>{x.s}</Text>}
    </View>
  );
  const status = live ? <Text style={{ color: c.live, fontWeight: '800', fontSize: 13 }}>{m.ht ? t('ht') : m.min ? m.min + "'" : t('live')}</Text>
    : post ? <Text numberOfLines={2} style={{ color: c.muted, fontSize: 11.5, textAlign: 'center' }}>{m.off ? m.det || '—' : t('ft')}</Text>
    : <Text style={{ color: c.ink, fontWeight: '800', fontSize: 13.5 }}>{hm(m.t)}</Text>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.fs, { flexDirection: row(rtl), borderColor: c.line, backgroundColor: pressed ? c.card2 : live ? (c.dark ? '#2a0d17' : '#fff4f7') : 'transparent' }]}>
      {live ? <View style={[st.liveBar, rtl ? { right: 0 } : { left: 0 }, { backgroundColor: c.live }]} /> : null}
      <Pressable hitSlop={8} onPress={onStar} style={st.star}>
        <Ionicons name={fav ? 'star' : 'star-outline'} size={17} color={fav ? GOLD : c.muted} />
      </Pressable>
      <View style={[st.stCol, { borderColor: c.line }]}>{status}</View>
      <View style={{ flex: 1, gap: 5 }}>{team(m.h, hw)}{team(m.a, aw)}</View>
    </Pressable>
  );
}

/* ---------- match of the day ---------- */
function Motd({ m, onPress }) {
  const { c, t, rtl, lang } = useApp();
  const L = leagueById(m.lg);
  const live = m.st === 'in', pre = m.st === 'pre';
  let mid;
  if (pre) {
    const left = Math.max(0, m.t - Date.now()), h = Math.floor(left / 3600000), mi = Math.floor((left % 3600000) / 60000);
    mid = (
      <View style={{ alignItems: 'center' }}>
        <Text style={st.mTime}>{hm(m.t)}</Text>
        <Text style={st.mSub}>{left > 0 && h < 48 ? t('kickIn') + ' ' + (h ? h + ' ' + t('hrs') + ' ' : '') + mi + ' ' + t('mins') : shortDate(m.t, lang)}</Text>
      </View>
    );
  } else {
    mid = (
      <View style={{ alignItems: 'center' }}>
        <Text style={[st.mScore, live && { color: '#FF4D7A' }]}>{rtl ? m.a.s + ' - ' + m.h.s : m.h.s + ' - ' + m.a.s}</Text>
        <View style={[st.mPill, { backgroundColor: live ? c.live : 'rgba(255,255,255,.14)' }]}>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 11 }}>{live ? (m.ht ? t('ht') : m.min ? m.min + "'" : t('live')) : t('ft')}</Text>
        </View>
      </View>
    );
  }
  const side = (x) => (
    <View style={st.mSide}>
      <View style={st.mCrest}><Crest uri={x.l} name={x.n} size={42} /></View>
      <Text numberOfLines={2} style={st.mName}>{teamName(x.n, lang)}</Text>
    </View>
  );
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.motd, { opacity: pressed ? 0.92 : 1 }]}>
      <View style={st.mGlow} />
      <View style={st.mGlow2} />
      <View style={[st.mTop, { flexDirection: row(rtl) }]}>
        <View style={[st.mBadge, { flexDirection: row(rtl) }]}>
          <Ionicons name="flame" size={12} color="#fff" />
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 11.5 }}>{t('motd')}</Text>
        </View>
        <Text numberOfLines={1} style={{ flex: 1, color: 'rgba(255,255,255,.75)', fontSize: 12, textAlign: rtl ? 'left' : 'right' }}>{leagueName(L, lang)}</Text>
      </View>
      <View style={{ flexDirection: row(rtl), alignItems: 'center', marginTop: 10 }}>
        {side(m.h)}
        <View style={{ width: 108, alignItems: 'center' }}>{mid}</View>
        {side(m.a)}
      </View>
    </Pressable>
  );
}

/* ---------- day strip: 3 days back, 7 ahead ---------- */
function DayStrip({ offset, onChange }) {
  const { c, t, rtl, lang } = useApp();
  const ref = useRef(null);
  const items = useMemo(() => { const a = []; for (let k = -DAYS_BACK; k <= DAYS_FWD; k++) a.push(k); return a; }, []);
  useEffect(() => {
    const i = items.indexOf(offset);
    const id = setTimeout(() => { try { if (ref.current && i >= 0) ref.current.scrollToIndex({ index: i, viewPosition: 0.5, animated: true }); } catch (e) { /* not laid out yet */ } }, 80);
    return () => clearTimeout(id);
  }, [offset, items]);
  return (
    <FlatList
      ref={ref}
      horizontal
      inverted={rtl}
      data={items}
      keyExtractor={(k) => String(k)}
      showsHorizontalScrollIndicator={false}
      getItemLayout={(_, i) => ({ length: CELL + 6, offset: (CELL + 6) * i, index: i })}
      initialScrollIndex={Math.max(0, DAYS_BACK - 2)}
      extraData={[offset, c, lang]}
      style={{ marginBottom: 10, flexGrow: 0 }}
      renderItem={({ item: k }) => {
        const d = noon(k), on = k === offset;
        const top = k === 0 ? t('today') : k === -1 ? t('yesterday') : k === 1 ? t('tomorrow') : DN[lang][d.getDay()];
        return (
          <Pressable onPress={() => onChange(k)} style={[st.day, { backgroundColor: on ? c.acc : c.card, borderColor: on ? c.acc : c.line }]}>
            <Text numberOfLines={1} style={{ color: on ? '#fff' : c.muted, fontSize: 11, fontWeight: '700' }}>{top}</Text>
            <Text style={{ color: on ? '#fff' : c.ink, fontSize: 18, fontWeight: '800', marginTop: -2 }}>{d.getDate()}</Text>
            <Text numberOfLines={1} style={{ color: on ? "rgba(255,255,255,.85)" : c.muted, fontSize: 10, marginTop: -3 }}>{shortDate(d, lang).split(" ").slice(1).join(" ")}</Text>
          </Pressable>
        );
      }}
    />
  );
}

const st = StyleSheet.create({
  filters: { gap: 5, paddingBottom: 12 },
  fBtn: { flexGrow: 1, flexShrink: 1, justifyContent: 'center', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 6 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  card: { borderRadius: 14, borderWidth: 1, overflow: 'hidden', marginBottom: 10 },
  lh: { alignItems: 'center', paddingHorizontal: 6, paddingVertical: 7, borderBottomWidth: StyleSheet.hairlineWidth, gap: 2 },
  lhMain: { flex: 1, alignItems: 'center', gap: 9, paddingHorizontal: 4 },
  icoBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  flag: { width: 24, height: 17, borderRadius: 3 },
  lc: { minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  lcT: { color: '#fff', fontSize: 11, fontWeight: '800' },
  divider: { alignItems: 'center', gap: 6, paddingHorizontal: 4, paddingVertical: 8 },
  fs: { alignItems: 'center', paddingVertical: 9, paddingHorizontal: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  liveBar: { position: 'absolute', top: 0, bottom: 0, width: 3 },
  star: { width: 30, alignItems: 'center' },
  stCol: { width: 54, alignItems: 'center', justifyContent: 'center', borderLeftWidth: StyleSheet.hairlineWidth, borderRightWidth: StyleSheet.hairlineWidth, marginHorizontal: 6, alignSelf: 'stretch' },
  tLine: { alignItems: 'center', gap: 8 },
  empty: { padding: 28, alignItems: 'center' },
  day: { width: CELL, marginHorizontal: 3, borderRadius: 14, borderWidth: 1, alignItems: 'center', paddingVertical: 6 },
  motd: { backgroundColor: '#001E28', borderRadius: 20, padding: 14, marginBottom: 12, overflow: 'hidden' },
  mGlow: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: '#FF0046', opacity: 0.22, top: -120, right: -60 },
  mGlow2: { position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: '#0F5168', opacity: 0.6, bottom: -110, left: -50 },
  mTop: { alignItems: 'center', gap: 8 },
  mBadge: { alignItems: 'center', gap: 4, backgroundColor: '#FF0046', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 2 },
  mSide: { flex: 1, alignItems: 'center', gap: 6 },
  mCrest: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  mName: { color: '#fff', fontWeight: '800', fontSize: 13.5, textAlign: 'center' },
  mTime: { color: '#fff', fontWeight: '800', fontSize: 26 },
  mSub: { color: 'rgba(255,255,255,.75)', fontSize: 11.5 },
  mScore: { color: '#fff', fontWeight: '800', fontSize: 30 },
  mPill: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 1, marginTop: 2 }
});
