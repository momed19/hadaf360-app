// Hadaf 360 — animated opening: the splash ring draws itself, the ball flies through the gap into the goal,
// a pulse, the wordmark slides in, then everything fades into the app (≈2.4 s, tap to skip)
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, G } from 'react-native-svg';
import Text from './Text';
import { ACC, NAVY } from '../theme';
import { crumb } from '../diag';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const R = 48, C = 2 * Math.PI * R, DASH = C * 0.83, SIZE = 120;

export default function Intro({ tagline, onDone }) {
  const draw = useRef(new Animated.Value(0)).current;   // ring stroke 0 → 1
  const ring = useRef(new Animated.Value(0)).current;   // ring scale / spin
  const ball = useRef(new Animated.Value(0)).current;   // ball flight 0 → 1
  const pulse = useRef(new Animated.Value(0)).current;  // shock ring
  const word = useRef(new Animated.Value(0)).current;   // wordmark
  const tag = useRef(new Animated.Value(0)).current;    // tagline
  const out = useRef(new Animated.Value(0)).current;    // exit
  const finished = useRef(false);
  const finish = () => { if (finished.current) return; finished.current = true; onDone && onDone(); };

  useEffect(() => {
    const anim = Animated.sequence([
      Animated.parallel([
        Animated.timing(draw, { toValue: 1, duration: 750, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
        Animated.spring(ring, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true })
      ]),
      Animated.timing(ball, { toValue: 1, duration: 420, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.parallel([
        Animated.timing(pulse, { toValue: 1, duration: 600, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(word, { toValue: 1, duration: 450, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }),
        Animated.timing(tag, { toValue: 1, duration: 500, delay: 220, useNativeDriver: true })
      ]),
      Animated.delay(420),
      Animated.timing(out, { toValue: 1, duration: 380, easing: Easing.in(Easing.quad), useNativeDriver: true })
    ]);
    crumb('intro start');
    const ids = [700, 1150, 1300, 1600, 2000].map((ms) => setTimeout(() => crumb('intro ' + ms + 'ms'), ms));
    anim.start(finish);
    return () => { ids.forEach(clearTimeout); anim.stop(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const dashOffset = draw.interpolate({ inputRange: [0, 1], outputRange: [DASH, 0] });
  const ringScale = ring.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
  const ringSpin = ring.interpolate({ inputRange: [0, 1], outputRange: ['-200deg', '0deg'] });
  const ballX = ball.interpolate({ inputRange: [0, 1], outputRange: [150, 0] });
  const ballY = ball.interpolate({ inputRange: [0, 0.6, 1], outputRange: [-170, -40, 0] });
  const ballRot = ball.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-540deg'] });
  const ballScale = ball.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1.3, 1, 1] });
  const pulseScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 2.3] });
  const pulseOp = pulse.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.55, 0] });
  const wordOp = word.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' });
  const wordY = word.interpolate({ inputRange: [0, 1], outputRange: [26, 0] });
  const tagY = tag.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });
  const outOp = out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const outScale = out.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, st.wrap, { opacity: outOp }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={finish} />
      <View pointerEvents="none" style={st.glow} />
      <View pointerEvents="none" style={st.glow2} />
      <Animated.View pointerEvents="none" style={{ alignItems: 'center', transform: [{ scale: outScale }] }}>
        <View style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={[st.pulse, { opacity: pulseOp, transform: [{ scale: pulseScale }] }]} />
          <Animated.View style={{ transform: [{ scale: ringScale }, { rotate: ringSpin }] }}>
            <Svg width={SIZE} height={SIZE} viewBox="0 0 120 120">
              <G rotation={-10} origin="60, 60">
                <AnimatedCircle cx="60" cy="60" r={R} stroke={ACC} strokeWidth={12} fill="none" strokeDasharray={[DASH, C]} strokeDashoffset={dashOffset} />
              </G>
            </Svg>
          </Animated.View>
          <Animated.View style={[st.ball, { transform: [{ translateX: ballX }, { translateY: ballY }, { scale: ballScale }, { rotate: ballRot }] }]}>
            <Svg width={30} height={30} viewBox="0 0 30 30">
              <Circle cx="15" cy="15" r="14" fill="#fff" />
              <Path d="M15 9.5l4.6 3.3-1.8 5.4h-5.6l-1.8-5.4z" fill={NAVY} />
              <Path d="M15 1.5v8M19.6 12.8l7.4-2.6M17.8 18.2l4.4 6.4M12.2 18.2l-4.4 6.4M10.4 12.8L3 10.2" stroke={NAVY} strokeWidth="1.3" />
            </Svg>
          </Animated.View>
        </View>
        <Animated.View style={{ opacity: wordOp, transform: [{ translateY: wordY }], marginTop: 18 }}>
          <Text style={st.word}>Hadaf <Text style={{ color: ACC }}>360</Text></Text>
        </Animated.View>
        <Animated.View style={{ opacity: tag, transform: [{ translateY: tagY }] }}>
          <Text style={st.tag}>{tagline}</Text>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  wrap: { backgroundColor: NAVY, alignItems: 'center', justifyContent: 'center', zIndex: 100, elevation: 100 },
  glow: { position: 'absolute', width: 360, height: 360, borderRadius: 180, backgroundColor: ACC, opacity: 0.1, top: -140, right: -140 },
  glow2: { position: 'absolute', width: 320, height: 320, borderRadius: 160, backgroundColor: '#0F5168', opacity: 0.45, bottom: -150, left: -130 },
  pulse: { position: 'absolute', width: 96, height: 96, borderRadius: 48, borderWidth: 3, borderColor: ACC },
  ball: { position: 'absolute', width: 30, height: 30 },
  word: { color: '#fff', fontSize: 34, fontWeight: '800', letterSpacing: 0.5 },
  tag: { color: 'rgba(255,255,255,.7)', fontSize: 14, marginTop: 2 }
});
