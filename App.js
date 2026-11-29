// Hadaf 360 — app entry: header, bottom tabs, stack for detail screens
import React, { useEffect } from 'react';
import { I18nManager, View, ActivityIndicator } from 'react-native';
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

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();
const navRef = createNavigationContainerRef();

function Logo() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 3, borderColor: ACC, borderRightColor: 'transparent', transform: [{ rotate: '-45deg' }] }} />
      </View>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: 19 }}>Hadaf <Text style={{ color: ACC }}>360</Text></Text>
    </View>
  );
}

function TopHeader() {
  const { c } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: c.head, paddingTop: insets.top }}>
      <View style={{ height: 52, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: ACC }}><Logo /></View>
      <Salawat />
      <PrayerBar />
    </View>
  );
}

function Tabs() {
  const { t } = useApp();
  return (
    <Tab.Navigator initialRouteName="Today" tabBar={(p) => <View><AdBanner /><TabBar {...p} /></View>} screenOptions={{ header: () => <TopHeader /> }}>
      <Tab.Screen name="Today" component={TodayScreen} options={{ title: t('today') }} />
      <Tab.Screen name="Leagues" component={LeaguesScreen} options={{ title: t('leagues') }} />
      <Tab.Screen name="Bot" component={BotList} options={{ title: t('bot') }} />
      <Tab.Screen name="News" component={NewsScreen} options={{ title: t('news') }} />
      <Tab.Screen name="More" component={MoreScreen} options={{ title: t('more') }} />
    </Tab.Navigator>
  );
}

function Root() {
  const { c } = useApp();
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
    </NavigationContainer>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({ Cairo_400Regular, Cairo_600SemiBold, Cairo_700Bold, Cairo_800ExtraBold });
  useEffect(() => { initAds(); }, []);
  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: '#001E28', alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={ACC} /></View>;
  }
  return (
    <SafeAreaProvider>
      <AppProvider><Root /></AppProvider>
    </SafeAreaProvider>
  );
}
