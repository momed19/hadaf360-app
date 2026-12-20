// Notifications: one Android channel per custom sound, push-token registration, sound preview and a test alert.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SOUNDS, PUSH_REGISTER_URL } from './config';

const FILES = {
  mona_signature: require('../assets/sounds/mona_signature.wav'),
  mona_crystal: require('../assets/sounds/mona_crystal.wav'),
  mona_breaking: require('../assets/sounds/mona_breaking.wav'),
  mona_pop: require('../assets/sounds/mona_pop.wav'),
  mona_calm: require('../assets/sounds/mona_calm.wav'),
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export const channelOf = (sound) => 'news_' + (FILES[sound] ? sound : 'mona_signature');

export async function setupChannels() {
  if (Platform.OS !== 'android') { return; }
  for (const s of SOUNDS) {
    await Notifications.setNotificationChannelAsync(channelOf(s.id), {
      name: 'أخبار مولات البوز — ' + s.ar, importance: Notifications.AndroidImportance.MAX, sound: s.id + '.wav',
      vibrationPattern: [0, 180, 90, 180], lightColor: '#C9305E', lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    }).catch(() => {});
  }
}

/** asks permission and returns the Expo push token (or null) */
export async function registerPush(sound) {
  try {
    if (!Device.isDevice) { return null; }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') { status = (await Notifications.requestPermissionsAsync()).status; }
    if (status !== 'granted') { return null; }
    const projectId = Constants.expoConfig && Constants.expoConfig.extra && Constants.expoConfig.extra.eas && Constants.expoConfig.extra.eas.projectId;
    const tok = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
    await AsyncStorage.setItem('mona:push', tok);
    if (PUSH_REGISTER_URL) {
      fetch(PUSH_REGISTER_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: tok, channel: channelOf(sound), sound }) }).catch(() => {});
    }
    return tok;
  } catch (e) { return null; }
}

let player = null;
export async function previewSound(id) {
  try {
    await setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    if (player) { try { player.remove(); } catch (e) { /* */ } }
    player = createAudioPlayer(FILES[id] || FILES.mona_signature);
    player.play();
  } catch (e) { /* ignore */ }
}

export async function testNotification(sound) {
  await Notifications.scheduleNotificationAsync({
    content: { title: '📰 مولات البوز', body: 'هكذا غادي يوصلك الإشعار ملي مولات البوز تنشر خبر جديد', sound: (FILES[sound] ? sound : 'mona_signature') + '.wav', data: { test: true } },
    trigger: Platform.OS === 'android' ? { channelId: channelOf(sound), seconds: 1, type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL } : { seconds: 1, type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL },
  });
}
