// Hadaf 360 — app entry: header, bottom tabs, stack for detail screens
import React from 'react';
import { I18nManager, View, ActivityIndicator } from 'react-native';
import Text, { cairo } from './src/components/Text';
import { useFonts, Cairo_400Regular, Cairo_600SemiBold, Cairo_700Bold, Cairo_800ExtraBold } from '@expo-google-fonts/cairo';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { AppProvider, useApp } from './src/i18n';
import { ACC } from './src/theme';
import TodayScreen from './src/screens/TodayScreen';
import MoreScreen from './src/screens/MoreScreen';
import Placeholder from './src/screens/Placeholder';
import LeaguesScreen from './src/screens/LeaguesScreen';
import LeagueScreen from './src/screens/LeagueScreen';
import MatchScreen from './src/screens/MatchScreen';

// we lay out right-to-left ourselves (per chosen language), so keep the native layout LTR
try { I18nManager.allowRTL(false); I18nManager.forceRTL(false); } catch (e) { /* ignore */ }

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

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

function Tabs() {
  const { c, t } = useApp();
  const icon = (name) => ({ color, size, focused }) => <Ionicons name={focused ? name : name + '-outline'} size={size} color={color} />;
  return (
    <Tab.Navigator screenOptions={{
      headerStyle: { backgroundColor: c.head, borderBottomColor: ACC, borderBottomWidth: 3 },
      headerTitle: () => <Logo />, headerTitleAlign: 'center',
      tabBarActiveTintColor: c.acc, tabBarInactiveTintColor: c.muted,
      tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line },
      tabBarLabelStyle: { fontFamily: cairo('700'), fontSize: 11 }
    }}>
      <Tab.Screen name="Today" component={TodayScreen} options={{ title: t('today'), tabBarIcon: icon('football') }} />
      <Tab.Screen name="Leagues" component={LeaguesScreen} options={{ title: t('leagues'), tabBarIcon: icon('trophy') }} />
      <Tab.Screen name="Bot" component={Placeholder} initialParams={{ title: t('bot') }} options={{ title: t('bot'), tabBarIcon: icon('hardware-chip') }} />
      <Tab.Screen name="News" component={Placeholder} initialParams={{ title: t('news') }} options={{ title: t('news'), tabBarIcon: icon('newspaper') }} />
      <Tab.Screen name="More" component={MoreScreen} options={{ title: t('more'), tabBarIcon: icon('settings') }} />
    </Tab.Navigator>
  );
}

function Root() {
  const { c } = useApp();
  const base = c.dark ? DarkTheme : DefaultTheme;
  const theme = { ...base, colors: { ...base.colors, primary: c.acc, background: c.bg, card: c.card, text: c.ink, border: c.line } };
  return (
    <NavigationContainer theme={theme}>
      <StatusBar style="light" />
      <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: c.head }, headerTintColor: '#fff', headerTitleStyle: { fontFamily: cairo('800') } }}>
        <Stack.Screen name="Home" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen name="League" component={LeagueScreen} options={{ title: '' }} />
        <Stack.Screen name="Match" component={MatchScreen} options={{ title: '' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({ Cairo_400Regular, Cairo_600SemiBold, Cairo_700Bold, Cairo_800ExtraBold });
  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: '#001E28', alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={ACC} /></View>;
  }
  return (
    <SafeAreaProvider>
      <AppProvider><Root /></AppProvider>
    </SafeAreaProvider>
  );
}
