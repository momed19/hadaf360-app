// Hadaf 360 — app entry: header, bottom tabs, stack for detail screens
import React, { useEffect, useState } from 'react';
import { I18nManager, View, Pressable } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { Ionicons } from '@expo/vector-icons';
import Intro from './src/components/Intro';
import Guard from './src/components/Guard';
import { D, initDiag, crumb, resetDiag } from './src/diag';
import { ScrollView, Text as RNText } from 'react-native';
import SideMenu from './src/components/SideMenu';
import { LogoMark } from './src/components/Poster';
import Text, { cairo } from './src/components/Text';
import { useFonts, Cairo_400Regular, Cairo_600SemiBold, Cairo_700Bold, Cairo_800ExtraBold } from '@expo-google-fonts/cairo';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { NavigationContainer, DefaultTheme, DarkTheme, createNavigationContainerRef } from '@react-navigation/native';
import GoalAlerts from './src/notify/GoalAlerts';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AppProvider, useApp } from './src/i18n';
import { ACC } from './src/theme';
import TodayScreen from './src/screens/TodayScreen';
import MoreScreen from './src/screens/MoreScreen';
import LeaguesScreen from './src/screens/LeaguesScreen';
import LeagueScreen from './src/screens/LeagueScreen';
import MatchScreen from './src/screens/MatchScreen';
import NewsScreen from './src/screens/NewsScreen';
import { BotList, Predict } from './src/screens/BotScreen';
import CupsScreen, { CupScreen } from './src/screens/CupsScreen';
import { TablePredict, Dream } from './src/screens/PredictScreen';
import TabBar from './src/components/TabBar';
import { initAds, AdBanner } from './src/ads';
import { PrayerBar, Salawat } from './src/components/Prayer';

// we lay out right-to-left ourselves (per chosen language), so keep the native layout LTR
try { I18nManager.allowRTL(false); I18nManager.forceRTL(false); } catch (e) { /* ignore */ }
// keep the native splash (same ring) until the fonts are ready, then the animated intro takes over
SplashScreen.preventAutoHideAsync().catch(() => {});

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
const navRef = createNavigationContainerRef();

function Logo() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <LogoMark size={30} />
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: 20 }}>Hadaf <Text style={{ color: ACC }}>360</Text></Text>
    </View>
  );
}

function HeadBtn({ icon, onPress, label }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityLabel={label} style={({ pressed }) => ({ width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.09)' })}>
      <Ionicons name={icon} size={21} color="#fff" />
    </Pressable>
  );
}

function TopHeader({ navigation }) {
  const { c, t, rtl } = useApp();
  const insets = useSafeAreaInsets();
  const [menu, setMenu] = useState(false);
  const btns = [<HeadBtn key="m" icon="menu" label={t('menu')} onPress={() => setMenu(true)} />, <Logo key="l" />, <HeadBtn key="c" icon="trophy-outline" label={t('cupsT')} onPress={() => navigation.navigate('Cups')} />];
  return (
    <View style={{ backgroundColor: c.head, paddingTop: insets.top }}>
      <View style={{ height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, borderBottomWidth: 3, borderBottomColor: ACC }}>
        {rtl ? btns.reverse() : btns}
      </View>
      <Salawat />
      <PrayerBar />
      <SideMenu open={menu} onClose={() => setMenu(false)} navigation={navigation} />
    </View>
  );
}

function Tabs() {
  const { t } = useApp();
  return (
    <Tab.Navigator initialRouteName="Today" tabBar={(p) => <View><AdBanner /><TabBar {...p} /></View>} screenOptions={{ header: ({ navigation }) => <TopHeader navigation={navigation} /> }}>
      <Tab.Screen name="Today" component={TodayScreen} options={{ title: t('today') }} />
      <Tab.Screen name="Leagues" component={LeaguesScreen} options={{ title: t('leagues') }} />
      <Tab.Screen name="Bot" component={BotList} options={{ title: t('bot') }} />
      <Tab.Screen name="News" component={NewsScreen} options={{ title: t('news') }} />
      <Tab.Screen name="More" component={MoreScreen} options={{ title: t('more') }} />
    </Tab.Navigator>
  );
}

function Root() {
  const { c, t } = useApp();
  const [intro, setIntro] = useState(D.level < 2);
  const base = c.dark ? DarkTheme : DefaultTheme;
  const theme = { ...base, colors: { ...base.colors, primary: c.acc, background: c.bg, card: c.card, text: c.ink, border: c.line } };
  return (
    <NavigationContainer ref={navRef} theme={theme}>
      <StatusBar style="light" />
      <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: c.head }, headerTintColor: '#fff', headerTitleStyle: { fontFamily: cairo('800') } }}>
        <Stack.Screen name="Home" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen name="League" component={LeagueScreen} options={{ title: '' }} />
        <Stack.Screen name="Match" component={MatchScreen} options={{ title: '' }} />
        <Stack.Screen name="Predict" component={Predict} options={{ title: '' }} />
        <Stack.Screen name="Cups" component={CupsScreen} options={{ title: '' }} />
        <Stack.Screen name="Cup" component={CupScreen} options={{ title: '' }} />
        <Stack.Screen name="TablePredict" component={TablePredict} options={{ title: '' }} />
        <Stack.Screen name="Dream" component={Dream} options={{ title: '' }} />
      </Stack.Navigator>
      <GoalAlerts navigation={navRef} />
      {intro ? <Guard quiet onError={() => setIntro(false)}><Intro tagline={t('tagline')} onDone={() => { crumb('intro done'); setIntro(false); }} /></Guard> : null}
    </NavigationContainer>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({ Cairo_400Regular, Cairo_600SemiBold, Cairo_700Bold, Cairo_800ExtraBold });

  const [diag, setDiag] = useState(0); // 0 loading, 1 show crash report, 2 go
  useEffect(() => { initDiag().then(() => { setDiag(D.crashed ? 1 : 2); if (D.level < 1) { crumb('ads init'); initAds(); } }); }, []);
  useEffect(() => { if (fontsLoaded && diag) SplashScreen.hideAsync().catch(() => {}); }, [fontsLoaded, diag]);
  if (!fontsLoaded || !diag) return <View style={{ flex: 1, backgroundColor: '#001E28' }} />;
  if (diag === 1) {
    const off = ['—', 'الإعلانات', 'الإعلانات + الافتتاحية', 'الإعلانات + الافتتاحية + بطولات العالم + أعلى الصفحة'][D.level];
    return (
      <View style={{ flex: 1, backgroundColor: '#001E28', padding: 20, paddingTop: 60 }}>
        <RNText style={{ color: '#fff', fontSize: 20, fontWeight: 'bold', textAlign: 'center' }}>Hadaf 360 · تقرير</RNText>
        <RNText style={{ color: '#FFB400', fontSize: 14, textAlign: 'center', marginTop: 8 }}>توقف التطبيق في المرة السابقة. صوّر هذه الشاشة وأرسلها.</RNText>
        <RNText style={{ color: '#fff', fontSize: 14, textAlign: 'center', marginTop: 6 }}>المستوى {D.level} — تم إيقاف: {off}</RNText>
        <ScrollView style={{ marginTop: 14, backgroundColor: 'rgba(255,255,255,.08)', borderRadius: 12 }} contentContainerStyle={{ padding: 12 }}>
          <RNText style={{ color: '#ffb3c6', fontSize: 12.5 }}>{D.prevTrail.join('\n') || '(no trail)'}</RNText>
        </ScrollView>
        <Pressable onPress={() => setDiag(2)} style={{ marginTop: 14, backgroundColor: '#FF0046', borderRadius: 12, padding: 13, alignItems: 'center' }}>
          <RNText style={{ color: '#fff', fontWeight: 'bold', fontSize: 15 }}>متابعة</RNText>
        </Pressable>
        <Pressable onPress={() => { resetDiag(); setDiag(2); }} style={{ marginTop: 8, padding: 10, alignItems: 'center' }}>
          <RNText style={{ color: 'rgba(255,255,255,.6)', fontSize: 13 }}>إعادة الضبط</RNText>
        </Pressable>
      </View>
    );
  }
  return (
    <SafeAreaProvider>
      <AppProvider><Guard><Root /></Guard></AppProvider>
    </SafeAreaProvider>
  );
}
