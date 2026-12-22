// A single post: video player or artwork, full text, actions and the follow button.
import React from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from "expo-video";
import Embed from "../Embed";
import { C } from '../theme';
import { useApp, ago } from '../data';
import { T, Row, Glass, Art, Badge, Actions, GradBtn } from '../ui';

export default function PostScreen({ route, navigation }) {
  const { feed, openInstagram } = useApp();
  const ins = useSafeAreaInsets();
  const post = ((feed && feed.posts) || []).find((p) => p.id === route.params.id);
  if (!post) { return <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><T color={C.mut}>هاد الخبر ما بقاش متوفر</T></View>; }
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: ins.bottom + 30 }}>
        {post.embed ? <View style={{ paddingTop: ins.top + 56 }}><Embed uri={post.embed} style={{ width: "100%", height: 420, flex: 0 }} /></View> : post.type === "video" && post.video ? <Player uri={post.video} /> : <View style={{ padding: 14, paddingTop: ins.top + 56 }}><Art post={post} height={340} big /></View>}
        <View style={{ paddingHorizontal: 18, paddingTop: post.type === 'video' ? 16 : 4 }}>
          <Row><Badge cat={post.cat} /><View style={{ flex: 1 }} /><T size={12} color={C.mut}>{ago(post.time)}</T></Row>
          <T w="k" size={23} style={{ marginTop: 12 }}>{post.title}</T>
          {post.body ? <T size={16} color="#DCD3E8" style={{ marginTop: 12, lineHeight: 30 }}>{post.body}</T> : null}
          {post.demo ? <Glass style={{ padding: 10, marginTop: 14 }}><T size={12} color={C.mut}>هادا منشور تجريبي باش تشوف شكل التطبيق.</T></Glass> : null}
          <Actions post={post} />
          <GradBtn title="تابع مولات البوز على إنستغرام" icon="logo-instagram" onPress={openInstagram} style={{ marginTop: 22 }} />
        </View>
      </ScrollView>
      <Pressable onPress={() => navigation.goBack()} style={{ position: 'absolute', top: ins.top + 8, right: 14 }}>
        <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-forward" size={22} color="#fff" /></View>
      </Pressable>
    </View>
  );
}

function Player({ uri }) {
  const player = useVideoPlayer(uri, (p) => { p.loop = true; p.play(); });
  return <VideoView player={player} style={{ width: '100%', aspectRatio: 9 / 13, backgroundColor: '#000' }} contentFit="contain" nativeControls allowsFullscreen />;
}
