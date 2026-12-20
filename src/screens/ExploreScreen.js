// Explore: search the page's posts and browse by category.
import React, { useMemo, useState } from 'react';
import { View, FlatList, TextInput, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { C, GRAD, CATS, CAT_COLORS } from '../theme';
import { useApp, ago } from '../data';
import { T, Row, Glass, Art, tap } from '../ui';
import { Blobs } from './HomeScreen';

const norm = (s) => String(s || '').replace(/[ً-ْ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();

export function MiniRow({ post, onPress }) {
  return (
    <Pressable onPress={() => { tap(); onPress(post); }}>
      <Glass style={{ marginHorizontal: 14, marginBottom: 10, padding: 10, flexDirection: 'row-reverse', alignItems: 'center' }}>
        <View style={{ width: 86 }}><Art post={{ ...post, title: '' }} height={86} radius={14} /></View>
        <View style={{ flex: 1, marginRight: 12 }}>
          <T w="b" size={14} numberOfLines={3}>{post.title}</T>
          <T size={11} color={C.mut} style={{ marginTop: 4 }}>{(CATS.find((c) => c.id === post.cat) || { ar: '' }).ar} · {ago(post.time)}{post.type === 'video' ? ' · فيديو' : ''}</T>
        </View>
      </Glass>
    </Pressable>
  );
}

export default function ExploreScreen({ navigation }) {
  const { feed } = useApp();
  const ins = useSafeAreaInsets();
  const [q, setQ] = useState(''), [cat, setCat] = useState(null);
  const posts = (feed && feed.posts) || [];
  const res = useMemo(() => {
    const n = norm(q.trim());
    return posts.filter((p) => (!cat || p.cat === cat) && (!n || norm(p.title + ' ' + (p.body || '')).includes(n))).sort((a, b) => Date.parse(b.time) - Date.parse(a.time));
  }, [posts, q, cat]);
  const counts = useMemo(() => { const m = {}; posts.forEach((p) => { m[p.cat] = (m[p.cat] || 0) + 1; }); return m; }, [posts]);
  const showGrid = !q && !cat;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Blobs />
      <View style={{ paddingTop: ins.top + 8, paddingHorizontal: 14 }}>
        <T w="k" size={24}>استكشف</T>
        <Glass style={{ flexDirection: 'row-reverse', alignItems: 'center', paddingHorizontal: 14, marginTop: 8, borderRadius: 16 }}>
          <Ionicons name="search" size={18} color={C.mut} />
          <TextInput value={q} onChangeText={setQ} placeholder="قلّب على خبر، فنان، ترند…" placeholderTextColor={C.mut}
            style={{ flex: 1, color: C.ink, fontFamily: 'Cairo-SemiBold', fontSize: 15, textAlign: 'right', paddingVertical: 11, marginRight: 8 }} />
          {q ? <Pressable onPress={() => setQ('')}><Ionicons name="close-circle" size={18} color={C.mut} /></Pressable> : null}
        </Glass>
        {cat ? <Row style={{ marginTop: 10 }}><Pressable onPress={() => setCat(null)}><Glass style={{ borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, flexDirection: 'row-reverse', alignItems: 'center' }}><T w="b" size={13}>{CATS.find((c) => c.id === cat).ar}</T><Ionicons name="close" size={14} color={C.mut} style={{ marginRight: 6 }} /></Glass></Pressable></Row> : null}
      </View>
      {showGrid ? (
        <FlatList data={CATS.filter((c) => c.id !== 'all')} keyExtractor={(c) => c.id} numColumns={2} columnWrapperStyle={{ flexDirection: 'row-reverse', paddingHorizontal: 9 }}
          contentContainerStyle={{ paddingTop: 14, paddingBottom: 110 }}
          renderItem={({ item }) => (
            <Pressable onPress={() => { tap(); setCat(item.id); }} style={{ flex: 1, margin: 5 }}>
              <LinearGradient colors={CAT_COLORS[item.id] || GRAD} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={{ height: 110, borderRadius: 20, padding: 14, justifyContent: 'flex-end', overflow: 'hidden' }}>
                <View style={{ position: 'absolute', width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.12)', top: -40, left: -30 }} />
                <T w="k" size={20} color="#fff">{item.ar}</T>
                <T size={12} color="rgba(255,255,255,0.85)">{counts[item.id] || 0} منشور</T>
              </LinearGradient>
            </Pressable>
          )} />
      ) : (
        <FlatList data={res} keyExtractor={(p) => p.id} contentContainerStyle={{ paddingTop: 12, paddingBottom: 110 }}
          ListEmptyComponent={<T color={C.mut} center style={{ marginTop: 40 }}>ما لقينا والو</T>}
          renderItem={({ item }) => <MiniRow post={item} onPress={(p) => navigation.navigate('Post', { id: p.id })} />} />
      )}
    </View>
  );
}
