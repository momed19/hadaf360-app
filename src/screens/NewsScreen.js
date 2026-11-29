// Hadaf 360 — news: hero slider (articles + match reports), 4 small cards, articles list, finished matches
import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, FlatList, Image, Pressable, Linking, ActivityIndicator, RefreshControl, StyleSheet, useWindowDimensions } from 'react-native';
import Text from '../components/Text';
import { useApp, shortDate } from '../i18n';
import { LEAGUES, leagueById, leagueName } from '../data/leagues';
import { day } from '../data/api';
import { news } from '../data/extra';
import { teamName } from '../data/names';
import { Crest, Score, LeagueIcon, Chips, row } from '../components/ui';

const kindOf = (s) => (/^موعد مباراة/.test(s) ? 'pre' : /ملخص ونتيجة مباراة/.test(s) ? 'sum' : '');

export default function NewsScreen({ navigation }) {
  const { c, t, rtl, lang } = useApp();
  const { width } = useWindowDimensions();
  const [posts, setPosts] = useState(null);
  const [reps, setReps] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [idx, setIdx] = useState(0);
  const [cat, setCat] = useState('all');
  const slider = useRef(null);
  const W = Math.min(width, 900) - 28;
  const al = { textAlign: rtl ? 'right' : 'left' };

  const load = async () => {
    news().then(setPosts).catch(() => setPosts([]));
    const d0 = new Date(); d0.setHours(12, 0, 0, 0);
    const days = [0, 1, 2].map((k) => new Date(d0.getTime() - k * 864e5));
    const res = await Promise.all(LEAGUES.filter((L) => L.s === 'e').map((L) => Promise.all(days.map((d) => day(L, d).catch(() => [])))));
    const all = [].concat(...res.map((x) => [].concat(...x))).filter((m) => m.st === 'post' && !m.off).sort((x, y) => y.t - x.t);
    setReps(all);
  };
  useEffect(() => { load(); }, []);

  const openPost = (p) => Linking.openURL(p.url);
  const openRep = (m) => navigation.navigate('Match', { lg: m.lg, id: m.id });

  if (posts === null || reps === null) return <View style={{ flex: 1, backgroundColor: c.bg }}><ActivityIndicator color={c.acc} style={{ marginTop: 60 }} /></View>;

  // hero: alternate newest articles and reports
  const hero = []; const a = posts.slice(0, 3), r = reps.slice(0, 3);
  while (hero.length < 6 && (a.length || r.length)) { if (a.length) hero.push({ k: 'post', p: a.shift() }); if (r.length && hero.length < 6) hero.push({ k: 'rep', m: r.shift() }); }
  const small = posts.slice(3, 7);
  const list = posts.slice(7);

  const visual = (it, big) => {
    if (it.k === 'rep') {
      const m = it.m;
      return <View style={[st.rv, { gap: big ? 26 : 12 }]}><Crest uri={m.h.l} name={m.h.n} size={big ? 84 : 44} /><Score h={m.h.s} a={m.a.s} size={big ? 40 : 22} color="#fff" /><Crest uri={m.a.l} name={m.a.n} size={big ? 84 : 44} /></View>;
    }
    if (it.p.img && !it.p.logo) return <Image source={{ uri: it.p.img }} style={StyleSheet.absoluteFill} resizeMode="cover" />;
    return <View style={st.rv}>{it.p.img ? <Image source={{ uri: it.p.img }} style={{ width: big ? 120 : 60, height: big ? 120 : 60 }} resizeMode="contain" /> : <Text style={{ color: '#fff', fontSize: 40 }}>⚽</Text>}</View>;
  };
  const titleOf = (it) => (it.k === 'post' ? it.p.title : t('report') + ': ' + teamName(it.m.h.n, lang) + ' ' + it.m.h.s + ' - ' + it.m.a.s + ' ' + teamName(it.m.a.n, lang));
  const labOf = (it) => (it.k === 'post' ? it.p.lab || t('news') : leagueName(leagueById(it.m.lg), lang));

  const chips = <View style={{ alignItems: rtl ? 'flex-end' : 'flex-start', marginBottom: 12 }}><Chips value={cat} onChange={setCat} items={[['all', t('nAll')], ['pre', '📰 ' + t('nPre')], ['sum', '✍️ ' + t('nSum')]]} /></View>;
  if (cat !== 'all') {
    const fl = posts.filter((p) => kindOf(p.title) === cat);
    return (
      <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 30, alignSelf: 'center', width: '100%', maxWidth: 928 }}>
        {chips}
        {fl.length ? fl.map((p, i) => (
          <Pressable key={i} onPress={() => openPost(p)} style={[st.rowCard, { flexDirection: row(rtl), backgroundColor: c.card, borderColor: c.line }]}>
            <View style={st.rowImg}>{visual({ k: 'post', p })}</View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={[{ color: cat === 'pre' ? '#0A7D4F' : c.acc, fontSize: 11.5, fontWeight: '800' }, al]}>{cat === 'pre' ? t('nPre') : t('report')}{p.lab ? ' · ' + p.lab : ''}</Text>
              <Text numberOfLines={2} style={[{ color: c.ink, fontWeight: '700', fontSize: 14.5 }, al]}>{p.title}</Text>
              <Text style={[{ color: c.muted, fontSize: 12 }, al]}>{shortDate(p.t, lang)}</Text>
            </View>
          </Pressable>
        )) : <Text style={{ color: c.muted, textAlign: 'center', padding: 26 }}>{t('nEmpty')}</Text>}
      </ScrollView>
    );
  }
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 14, paddingBottom: 30, alignSelf: 'center', width: '100%', maxWidth: 928 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={c.acc} colors={[c.acc]} />}>
      {chips}
      {hero.length ? (
        <View style={[st.hero, { width: W, height: W * 0.56 }]}>
          <FlatList ref={slider} data={hero} horizontal pagingEnabled showsHorizontalScrollIndicator={false} keyExtractor={(_, i) => String(i)}
            onMomentumScrollEnd={(e) => setIdx(Math.round(e.nativeEvent.contentOffset.x / W))}
            renderItem={({ item }) => (
              <Pressable onPress={() => (item.k === 'post' ? openPost(item.p) : openRep(item.m))} style={{ width: W, height: W * 0.56, backgroundColor: '#001E28' }}>
                {visual(item, true)}
                <View style={st.shade} />
                <View style={st.cap}>
                  <Text style={[st.tag, { alignSelf: rtl ? 'flex-end' : 'flex-start' }]}>{item.k === 'rep' ? t('report') : labOf(item)}</Text>
                  <Text numberOfLines={2} style={[{ color: '#fff', fontSize: 18, fontWeight: '800' }, al]}>{titleOf(item)}</Text>
                  <Text style={[{ color: 'rgba(255,255,255,.8)', fontSize: 12 }, al]}>{shortDate(item.k === 'post' ? item.p.t : item.m.t, lang)}</Text>
                </View>
              </Pressable>
            )} />
          <View style={st.dots}>{hero.map((_, i) => <View key={i} style={[st.dot, i === idx && { width: 20, backgroundColor: c.acc }]} />)}</View>
        </View>
      ) : null}

      {small.length ? (
        <View style={[st.grid, { flexDirection: row(rtl) }]}>
          {small.map((p, i) => (
            <Pressable key={i} onPress={() => openPost(p)} style={[st.sm, { width: width >= 700 ? '23.5%' : '48.5%', backgroundColor: c.card, borderColor: c.line }]}>
              <View style={st.smImg}>{visual({ k: 'post', p })}</View>
              <Text numberOfLines={3} style={[{ color: c.ink, fontWeight: '700', fontSize: 13.5, padding: 10, paddingBottom: 2 }, al]}>{p.title}</Text>
              <Text style={[{ color: c.muted, fontSize: 11.5, paddingHorizontal: 10, paddingBottom: 10 }, al]}>{shortDate(p.t, lang)}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {reps.length ? (
        <View style={[st.card, { backgroundColor: c.card, borderColor: c.line }]}>
          <Text style={[st.h, { color: c.ink }, al]}>{t('reports')}</Text>
          {reps.slice(0, 12).map((m) => (
            <Pressable key={m.id} onPress={() => openRep(m)} style={[st.fin, { flexDirection: row(rtl), borderColor: c.line }]}>
              <LeagueIcon L={leagueById(m.lg)} size={22} />
              <View style={{ flex: 1, gap: 4 }}>
                {[m.h, m.a].map((x, i) => (
                  <View key={i} style={{ flexDirection: row(rtl), alignItems: 'center', gap: 7 }}>
                    <Crest uri={x.l} name={x.n} size={20} />
                    <Text numberOfLines={1} style={[{ flex: 1, color: c.ink, fontSize: 13.5 }, al]}>{teamName(x.n, lang)}</Text>
                    <Text style={{ color: c.ink, fontWeight: '800' }}>{x.s}</Text>
                  </View>
                ))}
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}

      {list.length ? (
        <View>
          <Text style={[st.h, { color: c.ink, paddingHorizontal: 2 }, al]}>{t('articles')}</Text>
          {list.map((p, i) => (
            <Pressable key={i} onPress={() => openPost(p)} style={[st.rowCard, { flexDirection: row(rtl), backgroundColor: c.card, borderColor: c.line }]}>
              <View style={st.rowImg}>{visual({ k: 'post', p })}</View>
              <View style={{ flex: 1, gap: 3 }}>
                {p.lab ? <Text style={[{ color: c.acc, fontSize: 11.5, fontWeight: '800' }, al]}>{p.lab}</Text> : null}
                <Text numberOfLines={2} style={[{ color: c.ink, fontWeight: '700', fontSize: 14.5 }, al]}>{p.title}</Text>
                <Text numberOfLines={2} style={[{ color: c.muted, fontSize: 12.5 }, al]}>{p.snip}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  hero: { borderRadius: 16, overflow: 'hidden', marginBottom: 12, alignSelf: 'center' },
  rv: { ...StyleSheet.absoluteFillObject, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#06344A', paddingBottom: 30 },
  shade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,20,30,.35)' },
  cap: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, paddingBottom: 30, gap: 4 },
  tag: { color: '#fff', backgroundColor: '#FF0046', fontSize: 11.5, fontWeight: '800', paddingHorizontal: 10, borderRadius: 999, overflow: 'hidden' },
  dots: { position: 'absolute', bottom: 10, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,.5)' },
  grid: { flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12, marginBottom: 12 },
  sm: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  smImg: { height: 96, backgroundColor: '#001E28' },
  card: { borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 12 },
  h: { fontSize: 16, fontWeight: '800', padding: 12, paddingBottom: 6 },
  fin: { alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 9, borderTopWidth: StyleSheet.hairlineWidth },
  rowCard: { gap: 12, padding: 10, borderRadius: 14, borderWidth: 1, marginBottom: 10, alignItems: 'center' },
  rowImg: { width: 110, height: 70, borderRadius: 10, overflow: 'hidden', backgroundColor: '#001E28' }
});
