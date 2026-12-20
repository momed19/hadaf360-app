// Home feed: header, stories ring, category chips, news + video cards with ads every few posts, end-of-feed follow card.
import React, { useMemo, useRef, useState } from 'react';
import { View, FlatList, Pressable, ScrollView, RefreshControl, Modal, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { C, GRAD, CATS, CAT_COLORS } from '../theme';
import { useApp } from '../data';
import { T, Row, Glass, PostCard, AdCard, EndCard, GradBtn, tap, Avatar } from "../ui";

export default function HomeScreen({ navigation }) {
  const { feed, loading, offline, refresh, prefs, openInstagram } = useApp();
  const ins = useSafeAreaInsets();
  const [cat, setCat] = useState('all'), [nudge, setNudge] = useState(false);
  const nudged = useRef(false);

  const items = useMemo(() => {
    if (!feed) { return []; }
    const posts = (feed.posts || []).filter((p) => cat === 'all' || p.cat === cat).sort((a, b) => Date.parse(b.time) - Date.parse(a.time));
    const ads = feed.ads || [], out = [];
    posts.forEach((p, i) => { out.push({ k: 'p' + p.id, post: p }); if (ads.length && (i + 1) % 4 === 0) { const ad = ads[Math.floor(i / 4) % ads.length]; out.push({ k: 'a' + i + ad.id, ad }); } });
    return out;
  }, [feed, cat]);

  const open = (post) => navigation.navigate('Post', { id: post.id });
  const openAd = (ad) => { if (ad.url) { Linking.openURL(ad.url).catch(() => {}); } };
  const header = (
    <View>
      <Stories feed={feed} seen={prefs} onOpen={(i) => navigation.navigate('Story', { index: i })} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, paddingVertical: 12 }} style={{ transform: [{ scaleX: -1 }] }}>
        {CATS.map((c) => {
          const on = c.id === cat, col = CAT_COLORS[c.id] || GRAD;
          return (
            <Pressable key={c.id} onPress={() => { tap(); setCat(c.id); }} style={{ marginLeft: 8, transform: [{ scaleX: -1 }] }}>
              {on ? <LinearGradient colors={col} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ borderRadius: 999, paddingHorizontal: 16, paddingVertical: 7 }}><T w="b" size={13} color="#fff">{c.ar}</T></LinearGradient>
                : <Glass style={{ borderRadius: 999, paddingHorizontal: 16, paddingVertical: 7 }}><T w="s" size={13} color={C.mut}>{c.ar}</T></Glass>}
            </Pressable>
          );
        })}
      </ScrollView>
      {offline ? <Glass style={{ marginHorizontal: 14, marginBottom: 12, padding: 10, borderColor: 'rgba(245,193,78,0.4)' }}><Row><Ionicons name="cloud-offline-outline" size={16} color={C.gold} /><T size={12} color={C.gold} style={{ marginRight: 6, flex: 1 }}>ما كاينش الاتصال — كتشوف آخر أخبار محفوظة</T></Row></Glass> : null}
      {feed && feed.page && feed.page.demo ? <T size={11} color={C.mut} center style={{ marginBottom: 10 }}>محتوى تجريبي — غادي يتبدّل بالأخبار الحقيقية ملي مولات البوز تبدا تنشر من الستوديو</T> : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Blobs />
      <Row style={{ paddingTop: ins.top + 6, paddingHorizontal: 16, paddingBottom: 6 }}>
        <Avatar size={44} />
        <View style={{ flex: 1, marginRight: 10 }}>
          <T w="k" size={24}>مولات البوز</T>
          <T size={11} color={C.mut} style={{ marginTop: -4 }}>{(feed && feed.page && feed.page.tagline) || 'أخبار الترفيه والمشاهير والترند'}</T>
        </View>
        <Pressable onPress={() => { tap(); openInstagram(); }} style={{ marginLeft: 6 }}><Glass style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="logo-instagram" size={21} color={C.ink} /></Glass></Pressable>
        <Pressable onPress={() => { tap(); navigation.navigate('Me'); }}><Glass style={{ width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="notifications-outline" size={21} color={C.ink} /></Glass></Pressable>
      </Row>
      <FlatList
        data={items} keyExtractor={(x) => x.k} ListHeaderComponent={header}
        renderItem={({ item }) => item.ad ? <AdCard ad={item.ad} onPress={openAd} /> : <PostCard post={item.post} onOpen={open} />}
        ListFooterComponent={items.length ? <EndCard /> : <T color={C.mut} center style={{ marginTop: 40 }}>{feed ? 'ما كاين حتى خبر فهاد التصنيف دابا' : 'كيتحمّلو الأخبار…'}</T>}
        ListEmptyComponent={null}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={C.p1} colors={[C.p1]} progressBackgroundColor={C.bg2} />}
        onEndReachedThreshold={0.2}
        onEndReached={() => { if (!nudged.current && items.length > 3) { nudged.current = true; setTimeout(() => setNudge(true), 600); } }}
        contentContainerStyle={{ paddingBottom: 110 }} showsVerticalScrollIndicator={false}
        initialNumToRender={5} windowSize={7} removeClippedSubviews
      />
      <Modal visible={nudge} transparent animationType="fade" onRequestClose={() => setNudge(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 26 }}>
          <LinearGradient colors={GRAD} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={{ borderRadius: 28, padding: 2 }}>
            <View style={{ backgroundColor: C.bg2, borderRadius: 26, padding: 24, alignItems: 'center' }}>
              <LinearGradient colors={GRAD} style={{ width: 74, height: 74, borderRadius: 37, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="heart" size={36} color="#fff" /></LinearGradient>
              <T w="k" size={21} center style={{ marginTop: 14 }}>لا تنسى الإعجاب بالصفحة 💜</T>
              <T size={14} color={C.mut} center style={{ marginTop: 6 }}>إلا عجبوك الأخبار، تابع مولات البوز على إنستغرام وشارك التطبيق مع صحابك</T>
              <GradBtn title="تابع على إنستغرام" icon="logo-instagram" onPress={() => { setNudge(false); openInstagram(); }} style={{ alignSelf: 'stretch', marginTop: 18 }} />
              <Pressable onPress={() => setNudge(false)} style={{ marginTop: 12, padding: 6 }}><T color={C.mut} center>من بعد</T></Pressable>
            </View>
          </LinearGradient>
        </View>
      </Modal>
    </View>
  );
}

function Stories({ feed, onOpen }) {
  const st = (feed && feed.stories) || [];
  if (!st.length) { return null; }
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ transform: [{ scaleX: -1 }] }} contentContainerStyle={{ paddingHorizontal: 10, paddingTop: 8 }}>
      {st.map((s, i) => {
        const col = CAT_COLORS[s.cat] || GRAD;
        return (
          <Pressable key={s.id} onPress={() => { tap(); onOpen(i); }} style={{ alignItems: 'center', marginHorizontal: 6, width: 74, transform: [{ scaleX: -1 }] }}>
            <LinearGradient colors={[GRAD[2], GRAD[1], GRAD[0]]} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={{ width: 70, height: 70, borderRadius: 35, padding: 2.5 }}>
              <View style={{ flex: 1, borderRadius: 33, backgroundColor: C.bg, padding: 2.5 }}>
                <LinearGradient colors={col} style={{ flex: 1, borderRadius: 30, alignItems: 'center', justifyContent: 'center' }}><T w="k" size={12} color="#fff" center numberOfLines={1}>{s.title}</T></LinearGradient>
              </View>
            </LinearGradient>
            <T size={11} color={C.mut} center numberOfLines={1} style={{ marginTop: 4 }}>{s.title}</T>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Blobs() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
      <LinearGradient colors={['rgba(201,48,94,0.35)', 'rgba(201,48,94,0)']} style={{ position: 'absolute', width: 420, height: 420, borderRadius: 210, top: -180, right: -140 }} />
      <LinearGradient colors={['rgba(91,26,140,0.35)', 'rgba(91,26,140,0)']} style={{ position: 'absolute', width: 380, height: 380, borderRadius: 190, top: 220, left: -200 }} />
    </View>
  );
}
