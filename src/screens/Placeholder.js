// Hadaf 360 — screens arriving in the next phases
import React from 'react';
import { View } from 'react-native';
import Text from '../components/Text';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../i18n';

export default function Placeholder({ route }) {
  const { c, t } = useApp();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: 30 }}>
      <Ionicons name="construct-outline" size={46} color={c.muted} />
      <Text style={{ color: c.ink, fontWeight: '800', fontSize: 18, marginTop: 12 }}>{(route.params && route.params.title) || route.name}</Text>
      <Text style={{ color: c.muted, textAlign: 'center', marginTop: 6 }}>{t('soonScreen')}</Text>
    </View>
  );
}
