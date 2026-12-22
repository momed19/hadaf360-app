// Shared UI: Cairo text, glass surfaces, gradient buttons, category badge, post / ad / end-of-feed cards.
import React from 'react';
import { Text, View, Pressable, Share, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { C, GRAD, CAT_COLORS, catName } from './theme';
import { useApp, ago } from './data';

const FW = { r: 'Cairo-Regular', s: 'Cairo-SemiBold', b: 'Cairo-Bold', k: 'Cairo-Black' };
export function T({ w = 's', size = 15, color = C.ink, style, center, ...p }) {
  return <Text {...p} style={[{ fontFamily: FW[w], fontSize: size, color, textAlign: center ? 'center' : 'right', writingDirection: 'rtl', includeFontPadding: false, lineHeight: Math.round(size * 1.55) }, style]} />;
}
export const Row = ({ style, ...p }) => <View {...p} style={[{ flexDirection: 'row-reverse', alignItems: 'center' }, style]} />;
export const Glass = ({ style, ...p }) => <View {...p} style={[{ backgroundColor: C.glass, borderColor: C.line, borderWidth: StyleSheet.hairlineWidth, borderRadius: 22 }, style]} />;
export const tap = () => Haptics.selectionAsync().catch(() => {});

export function GradBtn({ title, icon, onPress, style, small, colors }) {
  return (
    <Pressable onPress={() => { tap(); onPress && onPress(); }} style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}>
      <LinearGradient colors={colors || GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 16, paddingVertical: small ? 9 : 14, paddingHorizontal: 18, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center' }}>
        {icon ? <Ionicons name={icon} size={small ? 16 : 20} color="#fff" style={{ marginLeft: 8 }} /> : null}
        <T w="b" size={small ? 13 : 16} color="#fff">{title}</T>
      </LinearGradient>
    </Pressable>
  );
}

export function Badge({ cat, small }) {
  const col = CAT_COLORS[cat] || GRAD;
  return (
    <LinearGradient colors={col} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ borderRadius: 999, paddingHorizontal: small ? 8 : 11, paddingVertical: small ? 1 : 3, alignSelf: 'flex-end' }}>
      <T w="b" size={small ? 10 : 12} color="#fff">{cat === 'breaking' ? '● ' : ''}{catName(cat)}</T>
    </LinearGradient>
  );
}

/** artwork of a post: its image, or a branded gradient card with the headline */
export function Art({ post, height = 220, big, radius = 18 }) {
  const col = CAT_COLORS[post.cat] || GRAD;
  if (post.img) { return <Image source={{ uri: post.img }} style={{ width: '100%', height, borderRadius: radius }} contentFit="cover" transition={200} />; }
  if (post.type === 'video' && post.poster) {
    return <View><Image source={{ uri: post.poster }} style={{ width: '100%', height, borderRadius: radius }} contentFit="cover" /><PlayDot /></View>;
  }
  return (
    <LinearGradient colors={[col[0], col[1], '#120C1A']} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={{ width: '100%', height, borderRadius: radius, padding: 18, justifyContent: 'flex-end', overflow: 'hidden' }}>
      <View style={{ position: 'absolute', width: 260, height: 260, borderRadius: 130, backgroundColor: 'rgba(255,255,255,0.07)', top: -90, left: -70 }} />
      <View style={{ position: 'absolute', width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.05)', bottom: -50, right: -30 }} />
      {post.type === 'video' ? <PlayDot /> : null}
      <T w="k" size={big ? 26 : 20} color="#fff" numberOfLines={big ? 6 : 4} style={{ textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 8 }}>{post.title}</T>
      <T w="b" size={11} color="rgba(255,255,255,0.75)" style={{ marginTop: 6 }}>@مولات_البوز</T>
    </LinearGradient>
  );
}
const PlayDot = () => (
  <View style={{ position: 'absolute', top: '38%', alignSelf: 'center', width: 62, height: 62, borderRadius: 31, backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' }}>
    <Ionicons name="play" size={28} color="#fff" style={{ marginLeft: 4 }} />
  </View>
);

export function sharePost(post, ig) {
  Share.share({ message: post.title + '\n\n' + (post.body ? post.body.slice(0, 200) + '…\n\n' : '') + (post.url ? post.url + '\n\n' : '') + 'عبر تطبيق مولات البوز — تابعونا: https://www.instagram.com/' + ig + '/' }).catch(() => {});
}

export function Actions({ post }) {
  const { prefs, toggle, ig } = useApp();
  const liked = !!prefs.likes[post.id], saved = !!prefs.saved[post.id];
  const B = ({ icon, on, color, onPress, label }) => (
    <Pressable hitSlop={8} onPress={() => { tap(); onPress(); }} style={{ flexDirection: 'row-reverse', alignItems: 'center', marginLeft: 18 }}>
      <Ionicons name={icon} size={23} color={on ? color : C.ink} />{label ? <T size={12} color={C.mut} style={{ marginRight: 5 }}>{label}</T> : null}
    </Pressable>
  );
  return (
    <Row style={{ marginTop: 12 }}>
      <B icon={liked ? 'heart' : 'heart-outline'} on={liked} color={C.red} onPress={() => toggle('likes', post.id)} label={liked ? 'أعجبني' : 'إعجاب'} />
      <B icon="paper-plane-outline" onPress={() => sharePost(post, ig)} label="مشاركة" />
      <View style={{ flex: 1 }} />
      <Pressable hitSlop={8} onPress={() => { tap(); toggle('saved', post.id); }}><Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={22} color={saved ? C.gold : C.ink} /></Pressable>
    </Row>
  );
}

export function PostCard({ post, onOpen }) {
  return (
    <Glass style={{ marginHorizontal: 14, marginBottom: 16, padding: 12 }}>
      <Row style={{ marginBottom: 10 }}>
        <Avatar size={38} />
        <View style={{ marginRight: 10, flex: 1 }}>
          <Row><T w="b" size={14}>مولات البوز</T><Ionicons name="checkmark-circle" size={14} color="#3D9BFF" style={{ marginRight: 4 }} /></Row>
          <T size={11} color={C.mut}>{ago(post.time)}{post.demo ? ' · تجريبي' : ''}</T>
        </View>
        <Badge cat={post.cat} small />
      </Row>
      <Pressable onPress={() => { tap(); onOpen(post); }}>
        <Art post={post} height={post.type === 'video' ? 300 : 230} />
        {post.img || post.poster ? <T w="b" size={16} style={{ marginTop: 10 }} numberOfLines={3}>{post.title}</T> : null}
        {post.body && !post.img ? <T size={13} color={C.mut} numberOfLines={2} style={{ marginTop: 8 }}>{post.body}</T> : null}
      </Pressable>
      <Actions post={post} />
    </Glass>
  );
}

export function AdCard({ ad, onPress }) {
  return (
    <Pressable onPress={() => { tap(); onPress(ad); }} style={{ marginHorizontal: 14, marginBottom: 16 }}>
      <LinearGradient colors={['rgba(245,193,78,0.18)', 'rgba(201,48,94,0.10)']} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={{ borderRadius: 22, borderWidth: 1, borderColor: 'rgba(245,193,78,0.35)', padding: 16 }}>
        <Row><View style={{ backgroundColor: C.gold, borderRadius: 6, paddingHorizontal: 7 }}><T w="b" size={10} color="#1A1206">إعلان</T></View><View style={{ flex: 1 }} /></Row>
        {ad.img ? <Image source={{ uri: ad.img }} style={{ width: '100%', height: 160, borderRadius: 14, marginTop: 10 }} contentFit="cover" /> : null}
        <T w="k" size={19} style={{ marginTop: 8 }}>{ad.title}</T>
        <T size={13} color={C.mut} style={{ marginTop: 2 }}>{ad.body}</T>
        <GradBtn small title={ad.cta || 'اعرف أكثر'} icon="arrow-back" onPress={() => onPress(ad)} colors={[C.gold, '#E08A2E']} style={{ marginTop: 12, alignSelf: 'flex-end' }} />
      </LinearGradient>
    </Pressable>
  );
}

export function EndCard() {
  const { openInstagram, ig } = useApp();
  return (
    <View style={{ marginHorizontal: 14, marginBottom: 30 }}>
      <LinearGradient colors={GRAD} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={{ borderRadius: 26, padding: 2 }}>
        <View style={{ borderRadius: 24, backgroundColor: 'rgba(12,10,18,0.88)', padding: 22, alignItems: 'center' }}>
          <T size={36} center>✨</T>
          <T w="k" size={20} center>وصلتي لآخر الأخبار</T>
          <T size={14} color={C.mut} center style={{ marginTop: 6 }}>لا تنسى تتابع مولات البوز على إنستغرام وتدير لايك باش يوصلك كلشي أول بأول</T>
          <GradBtn title={'تابع @' + ig} icon="logo-instagram" onPress={openInstagram} style={{ marginTop: 16, alignSelf: 'stretch' }} />
        </View>
      </LinearGradient>
    </View>
  );
}

/** the page's profile photo in a gradient ring (feed page.avatar overrides the bundled one) */
const AV = require('../assets/avatar.png');
export function Avatar({ size = 38 }) {
  const { feed } = useApp();
  const uri = feed && feed.page && feed.page.avatar;
  return (
    <LinearGradient colors={GRAD} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={{ width: size, height: size, borderRadius: size / 2, padding: 2 }}>
      <Image source={uri ? { uri } : AV} placeholder={AV} style={{ flex: 1, borderRadius: size / 2, backgroundColor: C.bg2 }} contentFit="cover" />
    </LinearGradient>
  );
}
