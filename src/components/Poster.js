// Hadaf 360 — shareable prediction poster (4:5, site logo + link) with "save to gallery" and "share"
import React, { useRef, useState } from 'react';
import { View, Modal, Pressable, ScrollView, ActivityIndicator, useWindowDimensions } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import Text from './Text';
import { useApp } from '../i18n';
import { ACC, NAVY } from '../theme';
import { maybeInter } from '../ads';

export function LogoMark({ size = 30 }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.27, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size * 0.62, height: size * 0.62, borderRadius: size * 0.31, borderWidth: size * 0.1, borderColor: ACC, borderRightColor: 'transparent', transform: [{ rotate: '-45deg' }], alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: size * 0.2, height: size * 0.2, borderRadius: size * 0.1, backgroundColor: NAVY, transform: [{ rotate: '45deg' }] }} />
      </View>
    </View>
  );
}

/** the poster itself: width P, height P * 1.25 */
export function PosterFrame({ P, title, sub, children }) {
  const { t } = useApp();
  const u = P / 360;
  return (
    <View collapsable={false} style={{ width: P, height: P * 1.25, backgroundColor: NAVY, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', width: P * 0.9, height: P * 0.9, borderRadius: P, backgroundColor: 'rgba(255,255,255,0.035)', top: -P * 0.3, right: -P * 0.3 }} />
      <View style={{ height: 4 * u, backgroundColor: ACC }} />
      <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 8 * u, paddingHorizontal: 16 * u, paddingTop: 12 * u }}>
        <LogoMark size={28 * u} />
        <Text style={{ color: '#fff', fontWeight: '800', fontSize: 18 * u }}>هدف 360</Text>
        <View style={{ flex: 1 }} />
        <Text style={{ color: 'rgba(255,255,255,0.6)', fontWeight: '700', fontSize: 12 * u }}>HadaF 360</Text>
      </View>
      <Text numberOfLines={1} style={{ color: '#fff', fontWeight: '800', fontSize: 17 * u, textAlign: 'center', marginTop: 8 * u, paddingHorizontal: 12 * u }}>{title}</Text>
      {sub ? <Text numberOfLines={1} style={{ color: 'rgba(255,255,255,0.72)', fontSize: 11 * u, textAlign: 'center' }}>{sub}</Text> : null}
      <View style={{ flex: 1, paddingHorizontal: 10 * u, paddingVertical: 6 * u, justifyContent: 'center' }}>{children}</View>
      <View style={{ height: 32 * u, backgroundColor: ACC, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14 * u }}>
        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 10.5 * u }}>{t('imgFoot')}</Text>
        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 10.5 * u }}>hadaf360.blogspot.com</Text>
      </View>
    </View>
  );
}

/** full-screen preview of the poster with save / share; render(P) returns the poster for width P */
export function PosterModal({ visible, onClose, render }) {
  const { c, t } = useApp();
  const { width, height } = useWindowDimensions();
  const P = Math.min(width - 32, (height - 190) / 1.25, 420);
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const snap = () => captureRef(ref, { format: 'png', quality: 1, result: 'tmpfile' });
  const save = async () => {
    setBusy(true); setMsg('');
    try {
      // Android 13+: ask only for photos (asking for audio/video too fails when they are not declared)
      let perm;
      try { perm = await MediaLibrary.requestPermissionsAsync(true, ['photo']); } catch (e1) { perm = await MediaLibrary.requestPermissionsAsync(true); }
      if (!perm || (!perm.granted && perm.accessPrivileges !== 'limited')) throw new Error('perm');
      const uri = await snap();
      const file = /^file:/.test(uri) ? uri : 'file://' + uri;
      try { await MediaLibrary.saveToLibraryAsync(file); } catch (e2) { await MediaLibrary.createAssetAsync(file); }
      setMsg('✅ ' + t('saved'));
    } catch (e) { setMsg(t('imgFail') + (e && e.message ? ' (' + String(e.message).slice(0, 80) + ')' : '')); }
    setBusy(false);
  };
  const share = async () => {
    setBusy(true); setMsg('');
    try {
      let uri = await snap();
      if (!/^file:/.test(uri)) uri = 'file://' + uri;
      if (!(await Sharing.isAvailableAsync())) throw new Error('nosharing');
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: t('share'), UTI: 'public.png' });
    } catch (e) { setMsg(t('imgFail') + (e && e.message ? ' (' + String(e.message).slice(0, 80) + ')' : '')); }
    setBusy(false);
  };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} onDismiss={maybeInter}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.82)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
        <ScrollView contentContainerStyle={{ alignItems: 'center', gap: 12 }}>
          <View ref={ref} collapsable={false} style={{ borderRadius: 4, overflow: 'hidden' }}>{visible ? render(P) : null}</View>
          {msg ? <Text style={{ color: '#fff', fontWeight: '700' }}>{msg}</Text> : null}
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            {busy ? <ActivityIndicator color={c.acc} /> : <>
              <Btn label={'⬇️ ' + t('saveImg')} onPress={save} primary />
              <Btn label={'📤 ' + t('share')} onPress={share} />
              <Btn label="✕" onPress={() => { onClose(); setTimeout(maybeInter, 400); }} />
            </>}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

export function Btn({ label, onPress, primary, style }) {
  const { c } = useApp();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: primary ? c.acc : c.card, borderWidth: 1, borderColor: primary ? c.acc : c.line, opacity: pressed ? 0.8 : 1 }, style]}>
      <Text style={{ color: primary ? '#fff' : c.ink, fontWeight: '800', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}
