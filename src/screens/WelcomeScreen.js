// First launch: a glassy welcome with the viewer's name (or guest), then the notification permission.
import React, { useState } from 'react';
import { View, TextInput, Pressable, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { C, GRAD } from '../theme';
import { useApp } from '../data';
import { registerPush } from '../notify';
import { T, Glass, GradBtn } from '../ui';

export default function WelcomeScreen({ navigation }) {
  const { update, prefs } = useApp();
  const [name, setName] = useState('');
  const go = async (n) => {
    update((p) => ({ ...p, name: n, joined: Date.now() }));
    await registerPush(prefs.sound);
    navigation.replace('Tabs');
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }}>
      <LinearGradient colors={['#3B1060', '#0C0A12', '#0C0A12']} style={{ position: 'absolute', width: '100%', height: '100%' }} />
      <LinearGradient colors={['rgba(201,48,94,0.55)', 'rgba(201,48,94,0)']} style={{ position: 'absolute', width: 460, height: 460, borderRadius: 230, top: -160, right: -160 }} />
      <LinearGradient colors={['rgba(245,160,78,0.30)', 'rgba(245,160,78,0)']} style={{ position: 'absolute', width: 360, height: 360, borderRadius: 180, bottom: -120, left: -140 }} />
      <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
        <View style={{ alignItems: 'center', marginBottom: 26 }}>
          <Image source={require('../../assets/icon.png')} style={{ width: 104, height: 104, borderRadius: 28 }} />
          <T w="k" size={32} center style={{ marginTop: 14 }}>مولات البوز</T>
          <T size={14} color={C.mut} center>الترفيه · المشاهير · التيك توك · الرياضة · الدولي</T>
        </View>
        <Glass style={{ padding: 18, borderRadius: 26 }}>
          <T w="b" size={16}>مرحبا بيك 👋</T>
          <T size={13} color={C.mut} style={{ marginBottom: 10 }}>شنو سميتك؟ باش نرحبو بيك</T>
          <View style={{ flexDirection: 'row-reverse', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.28)', borderRadius: 16, paddingHorizontal: 14 }}>
            <Ionicons name="person-outline" size={18} color={C.mut} />
            <TextInput value={name} onChangeText={setName} placeholder="الاسم" placeholderTextColor={C.mut} maxLength={30} returnKeyType="done" onSubmitEditing={() => name.trim() && go(name.trim())}
              style={{ flex: 1, color: C.ink, fontFamily: 'Cairo-Bold', fontSize: 16, textAlign: 'right', paddingVertical: 12, marginRight: 8 }} />
          </View>
          <GradBtn title="دخول" icon="arrow-back" onPress={() => go(name.trim())} style={{ marginTop: 14 }} />
          <Pressable onPress={() => go('')} style={{ marginTop: 12, padding: 4 }}><T color={C.mut} center>دخول كزائر</T></Pressable>
        </Glass>
        <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', marginTop: 18 }}>
          <Ionicons name="notifications-outline" size={15} color={C.mut} />
          <T size={12} color={C.mut} style={{ marginRight: 6 }}>سمح بالإشعارات باش يوصلك كل خبر جديد بصوت خاص</T>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
