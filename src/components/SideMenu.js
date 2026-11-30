// Hadaf 360 — ☰ side menu (same as the website drawer): language, dark mode, pinned competitions, shortcuts, links
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, Switch, View, Linking, Share, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Text from './Text';
import { useApp } from '../i18n';
import { leagueById, leagueName } from '../data/leagues';
import { LeagueIcon, row } from './ui';
import { LogoMark } from './Poster';
import { ACC, NAVY } from '../theme';

const SITE = 'https://hadaf360.blogspot.com';

export default function SideMenu({ open, onClose, navigation }) {
  const { c, t, rtl, lang, setLang, mode, setMode, pins, togglePin } = useApp();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const W = Math.min(330, width * 0.86);
  const x = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(open);

  useEffect(() => {
    if (open) setShown(true);
    Animated.timing(x, { toValue: open ? 1 : 0, duration: open ? 260 : 200, easing: open ? Easing.out(Easing.cubic) : Easing.in(Easing.quad), useNativeDriver: true })
      .start(() => { if (!open) setShown(false); });
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const slide = x.interpolate({ inputRange: [0, 1], outputRange: [rtl ? W : -W, 0] });
  const ta = { textAlign: rtl ? 'right' : 'left' };
  const go = (fn) => { onClose(); setTimeout(fn, 220); };
  const dark = mode === 'dark' || (mode === 'system' && c.dark);

  const Item = ({ icon, label, onPress, right }) => (
    <Pressable onPress={onPress} style={({ pressed }) => [st.item, { flexDirection: row(rtl), backgroundColor: pressed ? c.card2 : 'transparent' }]}>
      <View style={[st.ico, { backgroundColor: c.card2 }]}><Ionicons name={icon} size={18} color={c.acc} /></View>
      <Text numberOfLines={1} style={[{ flex: 1, color: c.ink, fontWeight: '700', fontSize: 14.5 }, ta]}>{label}</Text>
      {right || <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={16} color={c.muted} />}
    </Pressable>
  );
  const Head = ({ children }) => <Text style={[st.h, { color: c.muted }, ta]}>{children}</Text>;

  return (
    <Modal visible={shown} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,10,15,.55)', opacity: x }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[st.panel, { width: W, backgroundColor: c.bg, transform: [{ translateX: slide }] }, rtl ? { right: 0 } : { left: 0 }]}>
        <View style={[st.top, { paddingTop: insets.top + 14 }]}>
          <View style={st.topGlow} />
          <View style={{ flexDirection: row(rtl), alignItems: 'center', gap: 10 }}>
            <LogoMark size={40} />
            <View style={{ flex: 1 }}>
              <Text style={[{ color: '#fff', fontWeight: '800', fontSize: 21 }, ta]}>Hadaf <Text style={{ color: ACC }}>360</Text></Text>
              <Text style={[{ color: 'rgba(255,255,255,.7)', fontSize: 12.5, marginTop: -3 }, ta]}>{t('tagline')}</Text>
            </View>
            <Pressable hitSlop={10} onPress={onClose} style={st.close}><Ionicons name="close" size={20} color="#fff" /></Pressable>
          </View>
        </View>
        <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: insets.bottom + 20 }}>
          <View style={[st.box, { backgroundColor: c.card, borderColor: c.line }]}>
            <Head>{t('language')}</Head>
            <View style={[st.langs, { flexDirection: row(rtl) }]}>
              {[['ar', 'العربية'], ['fr', 'Français'], ['en', 'English']].map(([k, label]) => (
                <Pressable key={k} onPress={() => setLang(k)} style={[st.lang, { backgroundColor: lang === k ? c.acc : c.card2 }]}>
                  <Text style={{ color: lang === k ? '#fff' : c.ink, fontWeight: '700', fontSize: 13 }}>{label}</Text>
                </Pressable>
              ))}
            </View>
            <View style={[st.item, { flexDirection: row(rtl), marginTop: 6 }]}>
              <View style={[st.ico, { backgroundColor: c.card2 }]}><Ionicons name="moon" size={17} color={c.acc} /></View>
              <Text style={[{ flex: 1, color: c.ink, fontWeight: '700', fontSize: 14.5 }, ta]}>{t('darkMode')}</Text>
              <Switch value={dark} onValueChange={(v) => setMode(v ? 'dark' : 'light')} trackColor={{ true: ACC, false: c.line }} thumbColor="#fff" />
            </View>
          </View>

          <View style={[st.box, { backgroundColor: c.card, borderColor: c.line }]}>
            <Head>{t('pinned')}</Head>
            {pins.map((id) => leagueById(id)).filter(Boolean).map((L) => (
              <Pressable key={L.id} onPress={() => go(() => navigation.navigate('League', { id: L.id }))} style={({ pressed }) => [st.item, { flexDirection: row(rtl), backgroundColor: pressed ? c.card2 : 'transparent' }]}>
                <LeagueIcon L={L} size={26} />
                <Text numberOfLines={1} style={[{ flex: 1, color: c.ink, fontWeight: '700', fontSize: 14 }, ta]}>{leagueName(L, lang)}</Text>
                <Pressable hitSlop={8} onPress={() => togglePin(L.id)}><Ionicons name="pin" size={16} color={c.acc} /></Pressable>
              </Pressable>
            ))}
            {!pins.length ? <Text style={[{ color: c.muted, fontSize: 12.5, padding: 6 }, ta]}>{t('pinHint')}</Text> : null}
          </View>

          <View style={[st.box, { backgroundColor: c.card, borderColor: c.line }]}>
            <Item icon="football" label={t('fsScores')} onPress={() => go(() => navigation.navigate('Today'))} />
            <Item icon="trophy" label={t('cupsT')} onPress={() => go(() => navigation.navigate('Cups'))} />
            <Item icon="list" label={t('leagues')} onPress={() => go(() => navigation.navigate('Leagues'))} />
            <Item icon="hardware-chip" label={t('bot')} onPress={() => go(() => navigation.navigate('Bot'))} />
            <Item icon="newspaper" label={t('news')} onPress={() => go(() => navigation.navigate('News'))} />
          </View>

          <View style={[st.box, { backgroundColor: c.card, borderColor: c.line }]}>
            <Item icon="globe-outline" label={t('visitSite')} onPress={() => Linking.openURL(SITE + '/')} />
            <Item icon="share-social-outline" label={t('shareApp')} onPress={() => Share.share({ message: t('shareMsg') + SITE + '/p/app.html' }).catch(() => {})} />
            <Item icon="mail-outline" label={t('contact')} onPress={() => Linking.openURL('mailto:Contactez.mooi@gmail.com')} />
            <Item icon="document-text-outline" label={lang === 'ar' ? 'شروط الاستخدام' : lang === 'fr' ? 'Conditions d’utilisation' : 'Terms of use'} onPress={() => Linking.openURL(SITE + '/p/terms.html')} />
            <Item icon="shield-checkmark-outline" label={lang === 'ar' ? 'سياسة الخصوصية' : lang === 'fr' ? 'Confidentialité' : 'Privacy policy'} onPress={() => Linking.openURL(SITE + '/p/privacy.html')} />
          </View>
          <Text style={{ color: c.muted, fontSize: 12, textAlign: 'center', marginTop: 6 }}>Hadaf 360 · v1.3.0</Text>
        </ScrollView>
      </Animated.View>
    </Modal>
  );
}

const st = StyleSheet.create({
  panel: { position: 'absolute', top: 0, bottom: 0, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 16, elevation: 16 },
  top: { backgroundColor: NAVY, paddingHorizontal: 16, paddingBottom: 16, overflow: 'hidden', borderBottomWidth: 3, borderBottomColor: ACC },
  topGlow: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: ACC, opacity: 0.18, top: -110, right: -50 },
  close: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,.12)', alignItems: 'center', justifyContent: 'center' },
  box: { borderRadius: 16, borderWidth: 1, padding: 8, marginBottom: 10 },
  h: { fontSize: 12, fontWeight: '800', paddingHorizontal: 6, paddingTop: 4, paddingBottom: 6 },
  langs: { gap: 6, paddingHorizontal: 4 },
  lang: { flex: 1, alignItems: 'center', borderRadius: 10, paddingVertical: 7 },
  item: { alignItems: 'center', gap: 10, paddingHorizontal: 6, paddingVertical: 8, borderRadius: 10 },
  ico: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }
});
