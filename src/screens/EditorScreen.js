// Hosts the canvas editor (WebView). Picks background/logo from the gallery, saves exports and shares to Instagram.
import React, { useEffect, useRef, useState } from 'react';
import { View, ActivityIndicator, Platform, Alert } from 'react-native';
import { Text } from '../components';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';
import { Asset } from 'expo-asset';
import { C } from '../theme';
import { editorHtml } from '../editorHtml';

const FONTS = { 'Cairo-Regular': require('../../assets/fonts/Cairo-Regular.ttf'), 'Cairo-SemiBold': require('../../assets/fonts/Cairo-SemiBold.ttf'), 'Cairo-Bold': require('../../assets/fonts/Cairo-Bold.ttf'), 'Cairo-Black': require('../../assets/fonts/Cairo-Black.ttf') };

export default function EditorScreen() {
  const web = useRef(null);
  const [uri, setUri] = useState(null);
  useEffect(() => { (async () => {
    const dir = FileSystem.documentDirectory + 'studio/', fdir = dir + 'fonts/';
    await FileSystem.makeDirectoryAsync(fdir, { intermediates: true }).catch(() => {});
    for (const [name, mod] of Object.entries(FONTS)) { const a = Asset.fromModule(mod); await a.downloadAsync(); const dest = fdir + name + '.ttf'; const i = await FileSystem.getInfoAsync(dest); if (!i.exists) { await FileSystem.copyAsync({ from: a.localUri || a.uri, to: dest }); } }
    await FileSystem.writeAsStringAsync(dir + 'editor.html', editorHtml());
    setUri(dir + 'editor.html');
  })(); }, []);

  const send = (o) => { if (web.current) { web.current.postMessage(JSON.stringify(o)); } };
  const pick = async (which) => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync(); if (!perm.granted) { Alert.alert('الإذن', 'نحتاج إذن الصور.'); return; }
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 1, base64: true });
    if (r.canceled || !r.assets || !r.assets[0]) { return; }
    const a = r.assets[0]; const b64 = a.base64 || (await FileSystem.readAsStringAsync(a.uri, { encoding: 'base64' }));
    send({ type: which === 'bg' ? 'bg' : 'logo', uri: 'data:image/jpeg;base64,' + b64 });
  };
  const onMsg = async (e) => {
    let m; try { m = JSON.parse(e.nativeEvent.data); } catch (x) { return; }
    if (m.type === 'pickBg') { pick('bg'); }
    if (m.type === 'pickLogo') { pick('logo'); }
    if (m.type === 'export') {
      try {
        const path = FileSystem.cacheDirectory + 'mona_' + Date.now() + '.jpg';
        await FileSystem.writeAsStringAsync(path, m.data.split(',')[1], { encoding: 'base64' });
        if (m.mode === 'save') {
          const perm = await MediaLibrary.requestPermissionsAsync(); if (!perm.granted) { Alert.alert('الإذن', 'نحتاج إذن الحفظ.'); return; }
          const asset = await MediaLibrary.createAssetAsync(path);
          try { const alb = await MediaLibrary.getAlbumAsync('مولات البوز'); if (alb) { await MediaLibrary.addAssetsToAlbumAsync([asset], alb, false); } else { await MediaLibrary.createAlbumAsync('مولات البوز', asset, false); } } catch (x) { /* */ }
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          Alert.alert('✅ تم', 'تم حفظ التصميم في المعرض (ألبوم «مولات البوز»).');
        } else {
          if (await Sharing.isAvailableAsync()) { await Sharing.shareAsync(path, { mimeType: 'image/jpeg', dialogTitle: 'مشاركة إلى إنستغرام' }); } else { Alert.alert('المشاركة غير متاحة'); }
        }
      } catch (err) { Alert.alert('خطأ', String(err.message || err)); }
    }
  };
  if (!uri) { return <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.p1} /><Text style={{ color: C.mut, marginTop: 10 }}>تحميل المحرر…</Text></View>; }
  return <View style={{ flex: 1, backgroundColor: C.bg }}>
    <WebView ref={web} source={{ uri }} originWhitelist={['*']} javaScriptEnabled domStorageEnabled allowFileAccess allowFileAccessFromFileURLs allowUniversalAccessFromFileURLs
      onMessage={onMsg} overScrollMode="never" style={{ flex: 1, backgroundColor: C.bg }} />
  </View>;
}
