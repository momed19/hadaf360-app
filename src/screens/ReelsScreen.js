// Reels: full-screen vertical pager of the page's videos; only the visible one plays.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, FlatList, Pressable, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';
import { useVideoPlayer, VideoView } from 'expo-video';
import Embed from "../Embed";
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { useApp, ago } from '../data';
import { T, Row, Badge, GradBtn, sharePost, tap, Avatar } from "../ui";

export default function ReelsScreen() {
  const { feed, openInstagram } = useApp();
  const { height: H, width: W } = useWindowDimensions();
  const focused = useIsFocused();
  const [active, setActive] = useState(0);
  const vids = useMemo(() => ((feed && feed.posts) || []).filter((p) => p.type === "video" && (p.video || p.embed)).sort((a, b) => Date.parse(b.time) - Date.parse(a.time)), [feed]);
  const onView = useRef(({ viewableItems }) => { if (viewableItems[0]) { setActive(viewableItems[0].index); } }).current;

  if (!vids.length) {
    return <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 30 }}>
      <Ionicons name="film-outline" size={54} color={C.mut} /><T w="b" size={18} center style={{ marginTop: 10 }}>الريلزات غادي تبان هنا</T>
      <T color={C.mut} center>ملي مولات البوز تنشر فيديو جديد</T>
      <GradBtn title="شوف الريلزات فإنستغرام" icon="logo-instagram" onPress={openInstagram} style={{ marginTop: 18 }} /></View>;
  }
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <FlatList data={vids} keyExtractor={(v) => v.id} pagingEnabled showsVerticalScrollIndicator={false} decelerationRate="fast"
        snapToInterval={H} getItemLayout={(d, i) => ({ length: H, offset: H * i, index: i })}
        onViewableItemsChanged={onView} viewabilityConfig={{ itemVisiblePercentThreshold: 60 }} windowSize={3} initialNumToRender={1} maxToRenderPerBatch={2}
        renderItem={({ item, index }) => <Reel post={item} H={H} W={W} play={focused && index === active} near={Math.abs(index - active) <= 1} />} />
    </View>
  );
}

function Reel({ post, H, W, play, near }) {
  const { prefs, toggle, ig, openInstagram } = useApp();
  const ins = useSafeAreaInsets();
  const player = useVideoPlayer(near && post.video ? post.video : null, (p) => { p.loop = true; p.muted = false; });
  const [muted, setMuted] = useState(false);
  useEffect(() => { if (!player) { return; } try { if (play) { player.play(); } else { player.pause(); } } catch (e) { /* */ } }, [play, player]);
  const liked = !!prefs.likes[post.id];
  const Side = ({ icon, label, color, onPress }) => (
    <Pressable onPress={() => { tap(); onPress(); }} style={{ alignItems: 'center', marginBottom: 20 }}>
      <Ionicons name={icon} size={32} color={color || '#fff'} style={{ textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 6 }} />
      <T w="b" size={11} color="#fff" center>{label}</T>
    </Pressable>
  );
  return (
    <View style={{ width: W, height: H }}>
      {post.embed ? (play ? <Embed uri={post.embed} autoplay style={{ position: "absolute", width: W, height: H }} /> : null) : near ? <VideoView player={player} style={{ position: 'absolute', width: W, height: H }} contentFit="cover" nativeControls={false} /> : null}
      {post.embed ? null : <Pressable style={{ position: "absolute", width: W, height: H }} onPress={() => { const m = !muted; setMuted(m); try { player.muted = m; } catch (e) { /* */ } }} />}
      <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.45)', 'transparent', 'transparent', 'rgba(0,0,0,0.75)']} style={{ position: 'absolute', width: W, height: H }} />
      <Row style={{ position: 'absolute', top: ins.top + 10, right: 16, left: 16 }} pointerEvents="none"><T w="k" size={20} color="#fff">ريلز</T><View style={{ flex: 1 }} />{muted ? <Ionicons name="volume-mute" size={22} color="#fff" /> : null}</Row>
      <View style={{ position: 'absolute', left: 12, bottom: 120 }}>
        <Side icon={liked ? 'heart' : 'heart-outline'} color={liked ? C.red : '#fff'} label="إعجاب" onPress={() => toggle('likes', post.id)} />
        <Side icon="paper-plane-outline" label="مشاركة" onPress={() => sharePost(post, ig)} />
        <Side icon={prefs.saved[post.id] ? 'bookmark' : 'bookmark-outline'} color={prefs.saved[post.id] ? C.gold : '#fff'} label="حفظ" onPress={() => toggle('saved', post.id)} />
        <Side icon="logo-instagram" label="تابع" onPress={openInstagram} />
      </View>
      <View style={{ position: 'absolute', right: 16, left: 80, bottom: 104 }} pointerEvents="none">
        <Row><Avatar size={30} /><T w="b" size={15} color="#fff" style={{ marginRight: 8 }}>مولات البوز</T><Ionicons name="checkmark-circle" size={14} color="#3D9BFF" style={{ marginRight: 4 }} /><T size={12} color="rgba(255,255,255,0.7)" style={{ marginRight: 8 }}>{ago(post.time)}</T></Row>
        <View style={{ marginVertical: 6 }}><Badge cat={post.cat} small /></View>
        <T w="b" size={15} color="#fff" numberOfLines={3}>{post.title}</T>
      </View>
    </View>
  );
}
