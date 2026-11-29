// Hadaf 360 — remote push registration (works in store builds, skipped inside Expo Go).
// Sends { token, favs, lang } to the push server (Google Apps Script web app, see server/push-server.gs).
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';

export async function registerPush(favs, lang) {
  const extra = (Constants.expoConfig && Constants.expoConfig.extra) || {};
  const url = extra.pushUrl, projectId = extra.eas && extra.eas.projectId;
  if (!url || !projectId || !Device.isDevice || Constants.appOwnership === 'expo') return null; // not configured yet / Expo Go
  const perm = await Notifications.getPermissionsAsync();
  if (perm.status !== 'granted') return null;
  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ token, favs, lang }) });
  return token;
}
