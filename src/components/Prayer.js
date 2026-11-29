// Hadaf 360 — prayer bar (visitor location) + salawat strip that slides right → left now and then
import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, Easing, Pressable, StyleSheet, useWindowDimensions, AppState } from 'react-native';
import Text from './Text';
import { useApp } from '../i18n';
import { prayerTimes, prayerState, PRAYER_NAMES } from '../data/extra';
import { row } from './ui';

export function PrayerBar() {
  const { c, t, lang, rtl } = useApp();
  const [data, setData] = useState(null);
  const [hidden, setHidden] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => { prayerTimes().then(setData).catch(() => {}); const id = setInterval(() => tick((x) => x + 1), 30000); return () => clearInterval(id); }, []);
  if (!data || hidden) return null;
  const s = prayerState(data), name = PRAYER_NAMES[lang][s.i];
  const left = (Math.floor(s.left / 60) ? Math.floor(s.left / 60) + ' ' + t('hh') + ' ' : '') + (s.left % 60) + ' ' + t('mm');
  return (
    <View style={[st.bar, { backgroundColor: s.now ? c.acc : '#00283A', flexDirection: row(rtl) }]}>
      <Text style={{ fontSize: 15 }}>🕌</Text>
      <Text numberOfLines={1} style={{ flex: 1, color: '#fff', fontSize: 13, textAlign: rtl ? 'right' : 'left' }}>
        {s.now ? <Text style={{ color: '#fff', fontWeight: '800' }}>{t('adhan')} {name}</Text>
          : <>{t('nextPrayer')}: <Text style={{ color: '#fff', fontWeight: '800' }}>{name} {s.at}</Text>  ·  {t('inT')} {left}</>}
        {data.city ? '  ·  ' + data.city : ''}
      </Text>
      <Pressable onPress={() => setHidden(true)} hitSlop={10}><Text style={{ color: 'rgba(255,255,255,.8)', fontSize: 16 }}>×</Text></Pressable>
    </View>
  );
}

export function Salawat() {
  const { t } = useApp();
  const { width } = useWindowDimensions();
  const x = useRef(new Animated.Value(width)).current;
  const [on, setOn] = useState(false);
  const [w, setW] = useState(600);
  useEffect(() => {
    const show = () => {
      if (AppState.currentState !== 'active') return;
      x.setValue(width); setOn(true);
      Animated.timing(x, { toValue: -w, duration: 14000, easing: Easing.linear, useNativeDriver: true }).start(() => setOn(false));
    };
    const first = setTimeout(show, 25000), every = setInterval(show, 8 * 60000);
    return () => { clearTimeout(first); clearInterval(every); };
  }, [width, w]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!on) return null;
  return (
    <View pointerEvents="none" style={st.sw}>
      <Animated.View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ position: 'absolute', flexDirection: 'row', alignItems: 'center', transform: [{ translateX: x }] }}>
        <Text style={{ color: '#FFB400', marginHorizontal: 6 }}>☾</Text>
        <Text style={{ color: '#fff', fontSize: 14.5, fontWeight: '700' }}>{t('salawat')}</Text>
      </Animated.View>
    </View>
  );
}

const st = StyleSheet.create({
  bar: { alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 7 },
  sw: { height: 34, backgroundColor: '#001E28', borderBottomWidth: 1, borderBottomColor: 'rgba(255,180,0,.35)', justifyContent: 'center', overflow: 'hidden' }
});
