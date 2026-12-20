// Saved posts (bookmarks), newest saved first.
import React from 'react';
import { View, FlatList } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { useApp } from '../data';
import { T } from '../ui';
import { MiniRow } from './ExploreScreen';
import { Blobs } from './HomeScreen';

export default function SavedScreen({ navigation }) {
  const { feed, prefs } = useApp();
  const ins = useSafeAreaInsets();
  const posts = ((feed && feed.posts) || []).filter((p) => prefs.saved[p.id]).sort((a, b) => prefs.saved[b.id] - prefs.saved[a.id]);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Blobs />
      <View style={{ paddingTop: ins.top + 8, paddingHorizontal: 14, paddingBottom: 8 }}><T w="k" size={24}>المحفوظات</T><T size={12} color={C.mut}>الأخبار اللي حفظتيها باش ترجع ليها</T></View>
      <FlatList data={posts} keyExtractor={(p) => p.id} contentContainerStyle={{ paddingTop: 6, paddingBottom: 110, flexGrow: 1 }}
        ListEmptyComponent={<View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 }}><Ionicons name="bookmark-outline" size={54} color={C.mut} /><T w="b" size={17} center style={{ marginTop: 8 }}>ما حفظتي حتى خبر</T><T color={C.mut} center>ضغط على علامة الحفظ فأي خبر</T></View>}
        renderItem={({ item }) => <MiniRow post={item} onPress={(p) => navigation.navigate('Post', { id: p.id })} />} />
    </View>
  );
}
