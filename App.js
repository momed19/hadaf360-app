import React, { useEffect, useRef } from 'react';
import { View, ActivityIndicator, I18nManager, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import { C } from './src/theme';
import { AppProvider, useApp } from './src/data';
import { setupChannels } from './src/notify';
import HomeScreen from './src/screens/HomeScreen';
import ReelsScreen from './src/screens/ReelsScreen';
import ExploreScreen from './src/screens/ExploreScreen';
import SavedScreen from './src/screens/SavedScreen';
import MeScreen from './src/screens/MeScreen';
import PostScreen from './src/screens/PostScreen';
import StoryScreen from './src/screens/StoryScreen';
import WelcomeScreen from './src/screens/WelcomeScreen';

I18nManager.allowRTL(false);
SplashScreen.preventAutoHideAsync().catch(() => {});
const Stack = createNativeStackNavigator(), Tab = createBottomTabNavigator();
const nav = createNavigationContainerRef();
const theme = { ...DefaultTheme, dark: true, colors: { ...DefaultTheme.colors, background: C.bg, card: C.bg, text: C.ink, border: C.line, primary: C.p1 } };
const ICONS = { Home: 'home', Reels: 'play-circle', Explore: 'compass', Saved: 'bookmark', Me: 'person-circle' };
const LABELS = { Home: 'الرئيسية', Reels: 'ريلز', Explore: 'استكشف', Saved: 'المحفوظات', Me: 'حسابي' };

function Tabs() {
  return (
    <Tab.Navigator initialRouteName="Home" screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: '#fff', tabBarInactiveTintColor: 'rgba(255,255,255,0.5)',
      tabBarLabel: LABELS[route.name],
      tabBarLabelStyle: { fontFamily: 'Cairo-Bold', fontSize: 10, marginTop: -2 },
      tabBarIcon: ({ focused, color }) => <Ionicons name={ICONS[route.name] + (focused ? '' : '-outline')} size={24} color={focused ? C.p1 : color} />,
      tabBarStyle: { position: 'absolute', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.12)', backgroundColor: 'transparent', elevation: 0, height: 66 },
      tabBarBackground: () => <BlurView tint="dark" intensity={70} experimentalBlurMethod="dimezisBlurView" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(12,10,18,0.55)' }]} />,
    })}>
      {/* listed left→right; Arabic readers start on the right, so Home is last */}
      <Tab.Screen name="Me" component={MeScreen} />
      <Tab.Screen name="Saved" component={SavedScreen} />
      <Tab.Screen name="Explore" component={ExploreScreen} />
      <Tab.Screen name="Reels" component={ReelsScreen} />
      <Tab.Screen name="Home" component={HomeScreen} />
    </Tab.Navigator>
  );
}

function Root() {
  const { ready, prefs, feed } = useApp();
  const pending = useRef(null);
  useEffect(() => { if (ready) { SplashScreen.hideAsync().catch(() => {}); } }, [ready]);
  useEffect(() => {
    setupChannels();
    const open = (resp) => { const d = resp && resp.notification && resp.notification.request.content.data; if (d && d.postId) { if (nav.isReady()) { nav.navigate('Post', { id: d.postId }); } else { pending.current = d.postId; } } };
    Notifications.getLastNotificationResponseAsync().then(open).catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, []);
  useEffect(() => { if (feed && pending.current && nav.isReady()) { nav.navigate('Post', { id: pending.current }); pending.current = null; } }, [feed]);
  if (!ready) { return <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.p1} /></View>; }
  return (
    <NavigationContainer ref={nav} theme={theme}>
      <StatusBar style="light" />
      <Stack.Navigator initialRouteName={prefs.joined ? 'Tabs' : 'Welcome'} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_left' }}>
        <Stack.Screen name="Welcome" component={WelcomeScreen} options={{ animation: 'fade' }} />
        <Stack.Screen name="Tabs" component={Tabs} options={{ animation: 'fade' }} />
        <Stack.Screen name="Post" component={PostScreen} />
        <Stack.Screen name="Story" component={StoryScreen} options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  const [fonts] = useFonts({
    'Cairo-Regular': require('./assets/fonts/Cairo-Regular.ttf'), 'Cairo-SemiBold': require('./assets/fonts/Cairo-SemiBold.ttf'),
    'Cairo-Bold': require('./assets/fonts/Cairo-Bold.ttf'), 'Cairo-Black': require('./assets/fonts/Cairo-Black.ttf'),
  });
  if (!fonts) { return <View style={{ flex: 1, backgroundColor: C.bg }} />; }
  return <SafeAreaProvider><AppProvider><Root /></AppProvider></SafeAreaProvider>;
}
