import React, { useEffect, useState } from 'react';
import { View, TextInput, Image } from 'react-native';
import { Text, Btn } from '../components';
import { C } from '../theme';
import { hasPin, setPin, checkPin } from '../store';

export default function LoginScreen({ navigation }) {
  const [first, setFirst] = useState(null), [pin, setP] = useState(''), [pin2, setP2] = useState(''), [err, setErr] = useState('');
  useEffect(() => { hasPin().then((h) => setFirst(!h)); }, []);
  const go = async () => {
    if (first) { if (pin.length < 4) { setErr('٤ أرقام على الأقل'); return; } if (pin !== pin2) { setErr('الرمزان غير متطابقين'); return; } await setPin(pin); navigation.replace('Editor'); }
    else { if (await checkPin(pin)) { navigation.replace('Editor'); } else { setErr('رمز خاطئ'); } }
  };
  if (first === null) { return <View style={{ flex: 1, backgroundColor: C.bg }} />; }
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', padding: 26 }}>
      <View style={{ alignItems: 'center', marginBottom: 26 }}>
        <Image source={require('../../assets/icon.png')} style={{ width: 92, height: 92, borderRadius: 22 }} />
        <Text style={{ fontSize: 24, fontWeight: '900', marginTop: 12 }}>مولات البوز ستوديو</Text>
        <Text style={{ color: C.mut, marginTop: 4 }}>{first ? 'أنشئ رمز الدخول' : 'أدخل رمز الدخول'}</Text>
      </View>
      <TextInput value={pin} onChangeText={(t) => { setP(t); setErr(''); }} keyboardType="number-pad" secureTextEntry maxLength={8} placeholder="الرمز" placeholderTextColor={C.mut}
        style={{ backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14, color: C.ink, fontSize: 22, letterSpacing: 6, textAlign: 'center', marginBottom: 12, fontFamily: 'Cairo-Bold' }} />
      {first ? <TextInput value={pin2} onChangeText={setP2} keyboardType="number-pad" secureTextEntry maxLength={8} placeholder="تأكيد الرمز" placeholderTextColor={C.mut}
        style={{ backgroundColor: C.bg2, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14, color: C.ink, fontSize: 22, letterSpacing: 6, textAlign: 'center', marginBottom: 12, fontFamily: 'Cairo-Bold' }} /> : null}
      {err ? <Text style={{ color: '#FF6B6B', textAlign: 'center', marginBottom: 10 }}>{err}</Text> : null}
      <Btn title={first ? 'إنشاء ودخول' : 'دخول'} onPress={go} />
    </View>
  );
}
