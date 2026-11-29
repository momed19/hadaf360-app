// Hadaf 360 — More: language, theme, contact, legal
import React from 'react';
import Text from '../components/Text';
import { View, ScrollView, Linking, Pressable, StyleSheet } from 'react-native';
import { useApp } from '../i18n';
import { Chips, row } from '../components/ui';

export default function MoreScreen() {
  const { c, t, rtl, lang, setLang, mode, setMode, alerts, setAlerts, favs } = useApp();
  const al = { textAlign: rtl ? 'right' : 'left' };
  const Section = ({ title, children }) => (
    <View style={[st.card, { backgroundColor: c.card, borderColor: c.line, alignItems: rtl ? 'flex-end' : 'flex-start' }]}>
      <Text style={[st.h, { color: c.ink }, al]}>{title}</Text>{children}
    </View>
  );
  const link = (label, url) => (
    <Pressable key={url} onPress={() => Linking.openURL(url)} style={[st.link, { borderColor: c.line, flexDirection: row(rtl) }]}>
      <Text style={{ color: c.ink, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 14, gap: 12 }}>
      <Section title={t('language')}>
        <Chips value={lang} onChange={setLang} items={[['ar', 'العربية'], ['fr', 'Français'], ['en', 'English']]} />
      </Section>
      <Section title={t('theme')}>
        <Chips value={mode} onChange={setMode} items={[['system', t('system')], ['light', t('lightT')], ['dark', t('darkT')]]} />
      </Section>
      <Section title={'⚽ ' + t('goalAlerts')}>
        <Chips value={alerts ? 'on' : 'off'} onChange={(v) => setAlerts(v === 'on')} items={[['on', t('on')], ['off', t('off')]]} />
        <Text style={[{ color: c.muted, marginTop: 8, fontSize: 13 }, al]}>{t('goalAlertsHint')}{favs.length ? '  ★ ' + favs.length : ''}</Text>
      </Section>
      <Section title={t('contact')}>
        <Text style={[{ color: c.muted, marginBottom: 8 }, al]}>{t('about')}</Text>
        {link('Contactez.mooi@gmail.com', 'mailto:Contactez.mooi@gmail.com')}
        {link('hadaf360.blogspot.com', 'https://hadaf360.blogspot.com/')}
        {link(lang === 'ar' ? 'من نحن' : lang === 'fr' ? 'À propos' : 'About', 'https://hadaf360.blogspot.com/p/about.html')}
        {link(lang === 'ar' ? 'شروط الاستخدام' : lang === 'fr' ? 'Conditions d’utilisation' : 'Terms of use', 'https://hadaf360.blogspot.com/p/terms.html')}
        {link(lang === 'ar' ? 'سياسة الخصوصية' : lang === 'fr' ? 'Confidentialité' : 'Privacy policy', 'https://hadaf360.blogspot.com/p/privacy.html')}
      </Section>
      <Text style={{ color: c.muted, fontSize: 12, textAlign: 'center' }}>Hadaf 360 · v1.0.0</Text>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1, padding: 14 },
  h: { fontSize: 16, fontWeight: '800', marginBottom: 10, alignSelf: 'stretch' },
  link: { alignSelf: 'stretch', paddingVertical: 10, borderTopWidth: StyleSheet.hairlineWidth }
});
