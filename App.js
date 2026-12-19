import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { C } from './src/theme';
import LoginScreen from './src/screens/LoginScreen';
import EditorScreen from './src/screens/EditorScreen';

SplashScreen.preventAutoHideAsync().catch(() => {});
const Stack = createNativeStackNavigator();
const navTheme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: C.bg, card: C.bg, text: C.ink, border: C.line, primary: C.p1 } };

export default function App() {
  const [loaded] = useFonts({
    'Cairo-Regular': require('./assets/fonts/Cairo-Regular.ttf'),
    'Cairo-SemiBold': require('./assets/fonts/Cairo-SemiBold.ttf'),
    'Cairo-Bold': require('./assets/fonts/Cairo-Bold.ttf'),
    'Cairo-Black': require('./assets/fonts/Cairo-Black.ttf'),
  });
  React.useEffect(() => { if (loaded) { SplashScreen.hideAsync().catch(() => {}); } }, [loaded]);
  if (!loaded) { return <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.p1} /></View>; }
  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar style="light" />
      <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: C.bg2 }, headerTintColor: C.ink, headerTitleStyle: { fontFamily: 'Cairo-Bold' }, headerShadowVisible: false, contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Editor" component={EditorScreen} options={{ title: 'محرر الأخبار', headerBackVisible: false }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
