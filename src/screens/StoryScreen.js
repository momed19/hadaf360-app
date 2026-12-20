// Full-screen stories with progress bars: tap right = previous, left = next, auto-advance every 6 s, swipe down = close.
import React, { useEffect, useRef, useState } from 'react';
import { View, Pressable, Animated, PanResponder } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { C, GRAD, CAT_COLORS } from '../theme';
import { useApp, ago } from '../data';
import { T, Row, GradBtn } from '../ui';

const DUR = 6000;
export default function StoryScreen({ route, navigation }) {
  const { feed, openInstagram } = useApp();
  const st = (feed && feed.stories) || [];
  const ins = useSafeAreaInsets();
  const [i, setI] = useState(Math.min(route.params.index || 0, Math.max(0, st.length - 1)));
  const prog = useRef(new Animated.Value(0)).current, paused = useRef(false);

  useEffect(() => {
    prog.setValue(0);
    const a = Animated.timing(prog, { toValue: 1, duration: DUR, useNativeDriver: false });
    a.start(({ finished }) => { if (finished) { next(); } });
    return () => a.stop();
  }, [i]);
  const next = () => { if (i < st.length - 1) { setI(i + 1); } else { navigation.goBack(); } };
  const prev = () => { if (i > 0) { setI(i - 1); } else { prog.setValue(0); } };
  const pan = useRef(PanResponder.create({ onMoveShouldSetPanResponder: (e, g) => g.dy > 20, onPanResponderRelease: (e, g) => { if (g.dy > 80) { navigation.goBack(); } } })).current;

  const s = st[i]; if (!s) { return <View style={{ flex: 1, backgroundColor: C.bg }} />; }
  const col = CAT_COLORS[s.cat] || GRAD;
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }} {...pan.panHandlers}>
      {s.img ? <Image source={{ uri: s.img }} style={{ position: 'absolute', width: '100%', height: '100%' }} contentFit="cover" />
        : <LinearGradient colors={[col[0], col[1], '#0C0A12']} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={{ position: 'absolute', width: '100%', height: '100%' }} />}
      <LinearGradient colors={['rgba(0,0,0,0.55)', 'transparent', 'transparent', 'rgba(0,0,0,0.6)']} style={{ position: 'absolute', width: '100%', height: '100%' }} />
      <View style={{ paddingTop: ins.top + 8, paddingHorizontal: 10 }}>
        <Row>{st.map((x, k) => (
          <View key={x.id} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)', marginHorizontal: 2, overflow: 'hidden' }}>
            <Animated.View style={{ position: 'absolute', right: 0, top: 0, bottom: 0, backgroundColor: '#fff', width: k < i ? '100%' : k > i ? '0%' : prog.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
          </View>))}</Row>
        <Row style={{ marginTop: 12 }}>
          <LinearGradient colors={GRAD} style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}><T w="k" size={14} color="#fff" center>م</T></LinearGradient>
          <View style={{ marginRight: 8, flex: 1 }}><T w="b" size={14} color="#fff">مولات البوز · {s.title}</T><T size={11} color="rgba(255,255,255,0.7)">{ago(s.time)}</T></View>
          <Pressable hitSlop={12} onPress={() => navigation.goBack()}><Ionicons name="close" size={30} color="#fff" /></Pressable>
        </Row>
      </View>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <Pressable style={{ flex: 1 }} onPress={next} />
        <Pressable style={{ flex: 1 }} onPress={prev} />
      </View>
      {!s.img ? <View pointerEvents="none" style={{ position: 'absolute', top: '32%', left: 26, right: 26 }}><T w="k" size={30} color="#fff" center style={{ lineHeight: 48 }}>{s.text}</T></View>
        : s.text ? <View pointerEvents="none" style={{ position: 'absolute', bottom: ins.bottom + 110, left: 20, right: 20 }}><T w="b" size={20} color="#fff" center>{s.text}</T></View> : null}
      <View style={{ paddingHorizontal: 20, paddingBottom: ins.bottom + 20 }}>
        <GradBtn title="تابع مولات البوز على إنستغرام" icon="logo-instagram" onPress={openInstagram} />
      </View>
    </View>
  );
}
