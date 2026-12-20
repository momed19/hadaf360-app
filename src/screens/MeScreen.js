// Profile: rate the page, choose the notification sound (preview + test), follow on Instagram, about.
import React, { useState } from 'react';
import { View, ScrollView, Pressable, TextInput, Switch, Alert, Share } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { C, GRAD } from '../theme';
import { useApp } from '../data';
import { SOUNDS } from '../config';
import { previewSound, testNotification, registerPush } from '../notify';
import { T, Row, Glass, GradBtn, tap } from '../ui';
import { Blobs } from './HomeScreen';

export default function MeScreen() {
  const { prefs, update, openInstagram, ig } = useApp();
  const ins = useSafeAreaInsets();
  const [stars, setStars] = useState(prefs.rating || 0), [review, setReview] = useState(prefs.review || ''), [sent, setSent] = useState(!!prefs.rating);
  const likes = Object.keys(prefs.likes).length, saved = Object.keys(prefs.saved).length;

  const pickSound = async (id) => { tap(); previewSound(id); update((p) => ({ ...p, sound: id })); registerPush(id); };
  const submit = () => {
    if (!stars) { Alert.alert('التقييم', 'اختار عدد النجوم أولاً'); return; }
    update((p) => ({ ...p, rating: stars, review: review.trim(), ratedAt: Date.now() })); setSent(true);
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Blobs />
      <ScrollView contentContainerStyle={{ paddingTop: ins.top + 10, paddingBottom: 120, paddingHorizontal: 14 }}>
        <Glass style={{ padding: 18, alignItems: 'center' }}>
          <LinearGradient colors={GRAD} style={{ width: 78, height: 78, borderRadius: 39, alignItems: 'center', justifyContent: 'center' }}><T w="k" size={32} color="#fff" center>{(prefs.name || 'ز').slice(0, 1)}</T></LinearGradient>
          <T w="k" size={20} center style={{ marginTop: 10 }}>{prefs.name || 'زائر'}</T>
          <Row style={{ marginTop: 10 }}>
            <Stat n={likes} l="إعجاب" /><View style={{ width: 1, height: 28, backgroundColor: C.line, marginHorizontal: 22 }} /><Stat n={saved} l="محفوظ" />
          </Row>
        </Glass>

        <Section icon="star" title="قيّم صفحة مولات البوز">
          <Row style={{ justifyContent: 'center', marginVertical: 6 }}>
            {[5, 4, 3, 2, 1].map((n) => <Pressable key={n} hitSlop={6} onPress={() => { tap(); setStars(n); setSent(false); }} style={{ marginHorizontal: 5 }}><Ionicons name={n <= stars ? 'star' : 'star-outline'} size={36} color={n <= stars ? C.gold : C.mut} /></Pressable>)}
          </Row>
          <T center size={13} color={C.mut}>{['', 'ما عجبنيش', 'عادي', 'مزيان', 'زوين بزاف', 'ممتاز! 😍'][stars]}</T>
          <TextInput value={review} onChangeText={(t) => { setReview(t); setSent(false); }} placeholder="رأيك أو اقتراحك (اختياري)" placeholderTextColor={C.mut} multiline maxLength={300}
            style={{ backgroundColor: 'rgba(0,0,0,0.25)', borderRadius: 14, color: C.ink, fontFamily: 'Cairo-Regular', fontSize: 14, textAlign: 'right', padding: 12, minHeight: 70, marginTop: 10, textAlignVertical: 'top' }} />
          {sent ? <Row style={{ justifyContent: 'center', marginTop: 12 }}><Ionicons name="checkmark-circle" size={18} color={C.green} /><T w="b" color={C.green} style={{ marginRight: 6 }}>شكراً على تقييمك 💜</T></Row>
            : <GradBtn title="إرسال التقييم" icon="send" onPress={submit} style={{ marginTop: 12 }} />}
        </Section>

        <Section icon="musical-notes" title="صوت الإشعارات">
          <Row style={{ marginBottom: 6 }}><T size={13} color={C.mut} style={{ flex: 1 }}>تفعيل الإشعارات</T>
            <Switch value={prefs.notif} onValueChange={(v) => { update((p) => ({ ...p, notif: v })); if (v) { registerPush(prefs.sound); } }} trackColor={{ true: C.p1, false: '#444' }} thumbColor="#fff" /></Row>
          {SOUNDS.map((s) => {
            const on = prefs.sound === s.id;
            return (
              <Pressable key={s.id} onPress={() => pickSound(s.id)}>
                <View style={{ flexDirection: 'row-reverse', alignItems: 'center', padding: 12, borderRadius: 14, marginTop: 6, backgroundColor: on ? 'rgba(201,48,94,0.18)' : 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: on ? C.p1 : 'transparent' }}>
                  <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={20} color={on ? C.p1 : C.mut} />
                  <View style={{ flex: 1, marginRight: 10 }}><T w="b" size={14}>{s.ar}</T><T size={11} color={C.mut}>{s.desc}</T></View>
                  <Pressable hitSlop={10} onPress={() => { tap(); previewSound(s.id); }}><Ionicons name="play-circle" size={28} color={C.ink} /></Pressable>
                </View>
              </Pressable>
            );
          })}
          <GradBtn small title="جرّب إشعار دابا" icon="notifications" onPress={async () => { const t = await registerPush(prefs.sound); if (t === null) { Alert.alert('الإشعارات', 'خاصك تسمح للتطبيق بالإشعارات من الإعدادات'); } testNotification(prefs.sound).catch(() => {}); }} style={{ marginTop: 12 }} colors={['#3A2A4E', '#2A1E3A']} />
        </Section>

        <Section icon="logo-instagram" title="مولات البوز على إنستغرام">
          <T size={13} color={C.mut}>تابع الصفحة الرسمية باش ما يفوتك حتى خبر</T>
          <GradBtn title={'@' + ig} icon="logo-instagram" onPress={openInstagram} style={{ marginTop: 10 }} />
          <GradBtn small title="شارك التطبيق مع صحابك" icon="share-social" colors={['#3A2A4E', '#2A1E3A']} style={{ marginTop: 10 }}
            onPress={() => Share.share({ message: 'نصّب تطبيق مولات البوز وتبّع أخبار الترفيه والمشاهير والترند أول بأول 📲\nhttps://www.instagram.com/' + ig + '/' }).catch(() => {})} />
        </Section>

        <T size={11} color={C.mut} center style={{ marginTop: 18 }}>مولات البوز · الإصدار {(Constants.expoConfig && Constants.expoConfig.version) || '1.0.0'}</T>
      </ScrollView>
    </View>
  );
}
const Stat = ({ n, l }) => <View style={{ alignItems: 'center' }}><T w="k" size={20} center>{n}</T><T size={11} color={C.mut} center>{l}</T></View>;
function Section({ icon, title, children }) {
  return (
    <Glass style={{ padding: 16, marginTop: 14 }}>
      <Row style={{ marginBottom: 8 }}><LinearGradient colors={GRAD} style={{ width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={16} color="#fff" /></LinearGradient><T w="b" size={16} style={{ marginRight: 10 }}>{title}</T></Row>
      {children}
    </Glass>
  );
}
