// Hadaf 360 — animated match tracker (pitch drawn with Views, moving ball, attack zones, replay)
import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, Pressable, StyleSheet, Easing } from 'react-native';
import Text from './Text';
import { useApp } from '../i18n';
import { teamName } from '../data/names';
import { Crest, Score } from './ui';

const LABEL = {
  ar: { goal: 'هدف!', pen: 'هدف من ضربة جزاء', og: 'هدف ضد مرماه', yc: 'بطاقة صفراء', rc: 'بطاقة حمراء', sub: 'تبديل', corner: 'ركنية', foul: 'خطأ', offs: 'تسلل', son: 'تسديدة على المرمى', soff: 'تسديدة خارج المرمى', sblk: 'تسديدة مصدودة', ko: 'انطلاق المباراة', ht: 'نهاية الشوط الأول', s2: 'انطلاق الشوط الثاني', ft: 'نهاية المباراة', wait: 'في انتظار انطلاق المباراة', attack: 'هجوم', danger: 'هجوم خطير', replay: '▶ إعادة أحداث المباراة', stop: '■ إيقاف' },
  fr: { goal: 'BUT !', pen: 'But sur penalty', og: 'But contre son camp', yc: 'Carton jaune', rc: 'Carton rouge', sub: 'Remplacement', corner: 'Corner', foul: 'Faute', offs: 'Hors-jeu', son: 'Tir cadré', soff: 'Tir non cadré', sblk: 'Tir contré', ko: "Coup d'envoi", ht: 'Mi-temps', s2: '2e période', ft: 'Fin du match', wait: "En attente du coup d'envoi", attack: 'Attaque', danger: 'Attaque dangereuse', replay: '▶ Revoir les actions', stop: '■ Arrêter' },
  en: { goal: 'GOAL!', pen: 'Penalty goal', og: 'Own goal', yc: 'Yellow card', rc: 'Red card', sub: 'Substitution', corner: 'Corner', foul: 'Foul', offs: 'Offside', son: 'Shot on target', soff: 'Shot off target', sblk: 'Blocked shot', ko: 'Kick-off', ht: 'Half-time', s2: 'Second half', ft: 'Full-time', wait: 'Waiting for kick-off', attack: 'Attack', danger: 'Dangerous attack', replay: '▶ Replay match events', stop: '■ Stop' }
};
const ICON = { goal: '⚽', pen: '⚽', og: '⚽', yc: '🟨', rc: '🟥', sub: '🔄', corner: '🚩', foul: '✋', offs: '🚩', son: '🎯', soff: '↗️', sblk: '⛔', ko: '▶️', ht: '⏸️', s2: '▶️', ft: '🏁' };
export const evIcon = (k) => ICON[k] || '•';
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export default function Pitch({ m, ev }) {
  const { c, lang, t } = useApp();
  const L = LABEL[lang] || LABEL.ar;
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [card, setCard] = useState(null);
  const [zone, setZone] = useState({ side: '', hot: false });
  const [goalFx, setGoalFx] = useState(false);
  const [replaying, setReplaying] = useState(false);
  const pos = useRef(new Animated.ValueXY({ x: 50, y: 50 })).current; // percent
  const timers = useRef([]); const queue = useRef([]); const busy = useRef(false); const seen = useRef(0); const idleT = useRef(null);
  const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.current.push(id); };
  const clearAll = () => { timers.current.forEach(clearTimeout); timers.current = []; clearInterval(idleT.current); };
  const move = (x, y, fast) => Animated.timing(pos, { toValue: { x: clamp(x, 1, 99), y: clamp(y, 3, 97) }, duration: fast ? 350 : 900, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }).start();
  const sideOf = (e) => (e && e.tm === m.h.id ? 'h' : e && e.tm === m.a.id ? 'a' : '');
  const X = (side, x) => (side === 'a' ? 100 - x : x);

  function play(e, done) {
    const side = sideOf(e); let x = e.x != null ? +e.x : null; let y = e.y != null ? +e.y : null;
    if (x != null && x <= 1) { x *= 100; y = y != null ? y * 100 : null; }
    const yy = y != null ? y : rnd(25, 75); const k = e.k; let wait = 2600;
    setCard({ e, side, big: /^(goal|pen|og)$/.test(k) });
    if (/^(goal|pen|og)$/.test(k)) {
      const gs = k === 'og' ? (side === 'h' ? 'a' : 'h') : side;
      setZone({ side: gs, hot: true });
      move(X(gs, k === 'pen' ? 89 : x != null ? x : rnd(82, 90)), k === 'pen' ? 50 : yy);
      later(() => move(X(gs, 99.5), rnd(46, 54), true), 900);
      later(() => setGoalFx(true), 1250);
      later(() => { setGoalFx(false); move(50, 50); setZone({ side: '', hot: false }); }, 3600);
      wait = 4200;
    } else if (k === 'corner') { setZone({ side, hot: true }); move(X(side, 99), Math.random() < 0.5 ? 3 : 97); }
    else if (k === 'son' || k === 'soff' || k === 'sblk') {
      setZone({ side, hot: true }); move(X(side, x != null ? x : rnd(72, 86)), yy);
      later(() => move(X(side, k === 'sblk' ? 90 : 99), k === 'soff' ? (Math.random() < 0.5 ? 36 : 64) : rnd(45, 55), true), 900);
    } else if (k === 'foul' || k === 'offs') { setZone({ side, hot: false }); move(X(side, x != null ? x : rnd(40, 75)), yy); }
    else if (k === 'ko' || k === 's2' || k === 'ht' || k === 'ft') { setZone({ side: '', hot: false }); move(50, 50); }
    later(done, wait);
  }
  function pump() {
    if (busy.current) return;
    const e = queue.current.shift();
    if (!e) { setReplaying(false); idle(); return; }
    busy.current = true; clearInterval(idleT.current);
    play(e, () => { busy.current = false; pump(); });
  }
  function idle() {
    clearInterval(idleT.current);
    if (m.st !== 'in' || m.ht) return;
    let side = Math.random() < 0.5 ? 'h' : 'a';
    idleT.current = setInterval(() => {
      if (Math.random() < 0.18) side = side === 'h' ? 'a' : 'h';
      const hot = Math.random() < 0.3; setZone({ side, hot });
      move(X(side, hot ? rnd(70, 90) : rnd(38, 72)), rnd(12, 88));
    }, 1700);
  }
  // new events → animate (latest few)
  useEffect(() => {
    const list = ev || [];
    if (seen.current === 0) {
      if (m.st === 'pre') setCard(null);
      else if (list.length) queue.current.push(list[list.length - 1]);
    } else if (!replaying) { list.slice(seen.current).slice(-6).forEach((e) => queue.current.push(e)); }
    seen.current = list.length;
    pump();
  }, [ev, m.st]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => clearAll(), []);

  const replay = () => {
    clearAll(); busy.current = false;
    if (replaying) { queue.current = []; setReplaying(false); idle(); return; }
    queue.current = (ev || []).filter((e) => /^(ko|goal|pen|og|yc|rc|corner|son|soff|sblk|ht|s2|ft)$/.test(e.k)).slice(-40);
    setReplaying(true); pump();
  };

  const left = pos.x.interpolate({ inputRange: [0, 100], outputRange: [0, size.w] });
  const top = pos.y.interpolate({ inputRange: [0, 100], outputRange: [0, size.h] });
  const clock = m.st === 'in' ? (m.ht ? t('ht') : m.min ? m.min + "'" : t('live')) : m.st === 'post' ? t('ft') : '';
  const tm = card && card.side ? (card.side === 'h' ? m.h : m.a) : null;
  const ccard = card ? card.e : null;

  return (
    <View style={st.wrap}>
      <View style={st.top}>
        <View style={st.tside}><Crest uri={m.h.l} name={m.h.n} size={22} /><Text numberOfLines={1} style={st.tname}>{teamName(m.h.n, lang)}</Text></View>
        {m.st === 'pre' ? <Text style={st.tname}>–</Text> : <Score h={m.h.s} a={m.a.s} color={m.st === 'in' ? c.live : '#fff'} size={20} />}
        <View style={[st.tside, { justifyContent: 'flex-end' }]}><Text numberOfLines={1} style={st.tname}>{teamName(m.a.n, lang)}</Text><Crest uri={m.a.l} name={m.a.n} size={22} /></View>
      </View>
      <View style={st.stage}>
        <View style={st.persp}>
          <View style={st.pitch} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
            {[...Array(10)].map((_, i) => <View key={i} style={{ position: 'absolute', top: 0, bottom: 0, left: `${i * 10}%`, width: '10%', backgroundColor: i % 2 ? '#3FA34D' : '#379445' }} />)}
            <View style={[st.line, { top: '3%', bottom: '3%', left: '3%', right: '3%' }]} />
            <View style={[st.lineV, { left: '50%' }]} />
            <View style={st.circle} />
            <View style={[st.box, { left: '3%' }]} /><View style={[st.box, { right: '3%' }]} />
            <View style={[st.small, { left: '3%' }]} /><View style={[st.small, { right: '3%' }]} />
            <View style={[st.goal, { left: 0 }]} /><View style={[st.goal, { right: 0 }]} />
            {zone.side ? <View style={[st.zone, zone.side === 'h' ? { right: 0 } : { left: 0 }, { backgroundColor: zone.hot ? 'rgba(255,0,70,.30)' : 'rgba(255,255,255,.18)' }]}>
              <Text style={st.zoneT}>{L[zone.hot ? 'danger' : 'attack']}</Text></View> : null}
            {size.w ? <Animated.View style={[st.ball, { left, top }]} /> : null}
            {goalFx ? <View style={st.fx}><Text style={st.fxT}>{L.goal}</Text></View> : null}
          </View>
        </View>
        {clock ? <View style={[st.clock, { backgroundColor: m.st === 'in' ? c.live : 'rgba(0,0,0,.5)' }]}><Text style={st.clockT}>{clock}</Text></View> : null}
        <View style={[st.card, card && card.big && { backgroundColor: c.acc }]}>
          {m.st === 'pre' && !ccard ? <Text style={st.cardT}>{L.wait}</Text> : ccard ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ fontSize: 20 }}>{evIcon(ccard.k)}</Text>
              <View style={{ flexShrink: 1 }}>
                <Text style={st.cardT}>{L[ccard.k] || ccard.k}{ccard.min ? '  ' + ccard.min : ''}</Text>
                {tm ? <Text numberOfLines={1} style={st.cardS}>{teamName(tm.n, lang)}{ccard.who ? ' · ' + ccard.who : ''}</Text> : null}
              </View>
            </View>
          ) : <Text style={st.cardT}>{L.wait}</Text>}
        </View>
      </View>
      {m.st !== 'pre' ? <Pressable onPress={replay} style={st.rp}><Text style={st.rpT}>{replaying ? L.stop : L.replay}</Text></Pressable> : null}
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { backgroundColor: '#001E28', borderRadius: 16, overflow: 'hidden', marginBottom: 12 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, gap: 8 },
  tside: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  tname: { color: '#fff', fontWeight: '700', fontSize: 13, flexShrink: 1 },
  stage: { paddingHorizontal: 12, paddingTop: 16, paddingBottom: 56 },
  persp: { transform: [{ perspective: 800 }, { rotateX: '28deg' }, { scale: 0.96 }] },
  pitch: { aspectRatio: 105 / 68, borderRadius: 6, overflow: 'hidden', backgroundColor: '#379445' },
  line: { position: 'absolute', borderWidth: 1.2, borderColor: 'rgba(255,255,255,.85)' },
  lineV: { position: 'absolute', top: '3%', bottom: '3%', width: 1.2, backgroundColor: 'rgba(255,255,255,.85)' },
  circle: { position: 'absolute', left: '41%', top: '36.5%', width: '18%', aspectRatio: 1, marginTop: '-1%', borderRadius: 999, borderWidth: 1.2, borderColor: 'rgba(255,255,255,.85)' },
  box: { position: 'absolute', top: '20%', bottom: '20%', width: '15.7%', borderWidth: 1.2, borderColor: 'rgba(255,255,255,.85)' },
  small: { position: 'absolute', top: '36%', bottom: '36%', width: '5.2%', borderWidth: 1.2, borderColor: 'rgba(255,255,255,.85)' },
  goal: { position: 'absolute', top: '44.5%', bottom: '44.5%', width: '2.2%', backgroundColor: 'rgba(255,255,255,.35)', borderWidth: 1, borderColor: '#fff' },
  zone: { position: 'absolute', top: 0, bottom: 0, width: '44%', alignItems: 'center', paddingTop: 6 },
  zoneT: { color: '#fff', fontSize: 11, fontWeight: '800', backgroundColor: 'rgba(0,0,0,.45)', paddingHorizontal: 8, borderRadius: 999, overflow: 'hidden' },
  ball: { position: 'absolute', width: 13, height: 13, marginLeft: -6.5, marginTop: -6.5, borderRadius: 7, backgroundColor: '#fff', borderWidth: 1, borderColor: '#999', shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 3, elevation: 4 },
  fx: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  fxT: { color: '#fff', fontSize: 44, fontWeight: '800', textShadowColor: '#FF0046', textShadowRadius: 16 },
  clock: { position: 'absolute', top: 4, alignSelf: 'center', paddingHorizontal: 12, borderRadius: 999 },
  clockT: { color: '#fff', fontWeight: '800', fontSize: 13 },
  card: { position: 'absolute', bottom: 8, alignSelf: 'center', maxWidth: '90%', backgroundColor: 'rgba(0,30,40,.95)', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,.12)' },
  cardT: { color: '#fff', fontWeight: '800', fontSize: 14 },
  cardS: { color: 'rgba(255,255,255,.85)', fontSize: 12 },
  rp: { alignSelf: 'center', marginBottom: 10, paddingHorizontal: 14, paddingVertical: 5, borderRadius: 999, backgroundColor: 'rgba(255,255,255,.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,.18)' },
  rpT: { color: '#fff', fontWeight: '700', fontSize: 12.5 }
});
