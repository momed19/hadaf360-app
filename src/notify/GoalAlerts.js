// Hadaf 360 — goal alerts for favourite teams.
// 1) While the app is open: polls every minute, shows a banner, vibrates and posts a phone notification.
// 2) When the app is closed: real push notifications (see push.js + server/push-server.gs), active in store builds.
import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, Vibration, AppState, Platform, StyleSheet, Pressable } from 'react-native';
import * as Notifications from 'expo-notifications';
import Text from '../components/Text';
import { useApp } from '../i18n';
import { LEAGUES } from '../data/leagues';
import { day } from '../data/api';
import { teamName } from '../data/names';
import { Crest, Score } from '../components/ui';
import { registerPush } from './push';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false, shouldShowAlert: true })
});

const GOAL = { ar: 'هدف!', fr: 'BUT !', en: 'GOAL!' };

export default function GoalAlerts({ navigation }) {
  const { lang, favs, alerts } = useApp();
  const last = useRef({});
  const [toast, setToast] = useState(null);
  const y = useRef(new Animated.Value(-160)).current;

  // ask once for notification permission + register for push (no-op inside Expo Go)
  useEffect(() => {
    if (!alerts) return;
    (async () => {
      try {
        if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('goals', { name: 'Goals', importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 300, 120, 300], sound: 'default' });
        const p = await Notifications.getPermissionsAsync();
        if (p.status !== 'granted' && favs.length) await Notifications.requestPermissionsAsync();
      } catch (e) { /* notifications unavailable */ }
      registerPush(favs, lang).catch(() => {});
    })();
  }, [favs, alerts, lang]);

  useEffect(() => {
    if (!alerts || !favs.length) return undefined;
    let stop = false;
    const tickFn = async () => {
      if (stop || AppState.currentState !== 'active') return;
      const d = new Date(); d.setHours(12, 0, 0, 0);
      const res = await Promise.all(LEAGUES.map((L) => day(L, d).catch(() => [])));
      [].concat(...res).forEach((m) => {
        if (favs.indexOf(m.h.n) < 0 && favs.indexOf(m.a.n) < 0) return;
        const p = last.current[m.id];
        if (p && (m.st === 'in' || m.st === 'post')) {
          if (+m.h.s > +p.h) goal(m, 'h');
          if (+m.a.s > +p.a) goal(m, 'a');
        }
        last.current[m.id] = { h: m.h.s, a: m.a.s };
      });
    };
    tickFn();
    const id = setInterval(tickFn, 60000);
    return () => { stop = true; clearInterval(id); };
  }, [favs, alerts]); // eslint-disable-line react-hooks/exhaustive-deps

  function goal(m, side) {
    const who = teamName(side === 'h' ? m.h.n : m.a.n, lang);
    const line = teamName(m.h.n, lang) + ' ' + m.h.s + ' - ' + m.a.s + ' ' + teamName(m.a.n, lang) + (m.min ? ' · ' + m.min + "'" : '');
    setToast({ m, who });
    Vibration.vibrate([0, 300, 120, 300, 120, 600]);
    Notifications.scheduleNotificationAsync({ content: { title: '⚽ ' + GOAL[lang] + ' ' + who, body: line, sound: 'default', data: { lg: m.lg, id: m.id } }, trigger: null }).catch(() => {});
    Animated.sequence([
      Animated.spring(y, { toValue: 0, useNativeDriver: true }),
      Animated.delay(7000),
      Animated.timing(y, { toValue: -160, duration: 300, useNativeDriver: true })
    ]).start(() => setToast(null));
  }

  if (!toast) return null;
  return (
    <Animated.View style={[st.toast, { transform: [{ translateY: y }] }]}>
      <Pressable onPress={() => navigation && navigation.navigate('Match', { lg: toast.m.lg, id: toast.m.id })} style={{ alignItems: 'center', gap: 6 }}>
        <Text style={{ color: '#fff', fontSize: 18, fontWeight: '800' }}>⚽ {GOAL[lang]} {toast.who}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Crest uri={toast.m.h.l} name={toast.m.h.n} size={30} />
          <Score h={toast.m.h.s} a={toast.m.a.s} size={24} color="#fff" />
          <Crest uri={toast.m.a.l} name={toast.m.a.n} size={30} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const st = StyleSheet.create({
  toast: { position: 'absolute', top: 60, alignSelf: 'center', zIndex: 99, backgroundColor: '#001E28', borderWidth: 2, borderColor: '#FF0046', borderRadius: 18, paddingVertical: 12, paddingHorizontal: 22, shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 12, elevation: 12 }
});
