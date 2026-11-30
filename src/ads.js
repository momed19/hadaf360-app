// Hadaf 360 — AdMob: one banner above the tab bar + a rare interstitial (at most once every 4 minutes)
// Safe start: ads start 2.5 s after launch, never block the app, and if the app closed twice while ads
// were starting, this phone turns ads off by itself (so a broken ad SDK can never lock people out).
// The native module is missing in Expo Go / Snack, so everything degrades to "no ads" there.
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

let M = null;
try { M = require('react-native-google-mobile-ads'); } catch (e) { M = null; }

const IDS = {
  banner: 'ca-app-pub-2397143523502677/3486313159',
  inter: 'ca-app-pub-2397143523502677/2725437813'
};
const unit = (k) => (__DEV__ && M ? (k === 'banner' ? M.TestIds.ADAPTIVE_BANNER : M.TestIds.INTERSTITIAL) : IDS[k]);
const REQ = { requestNonPersonalizedAdsOnly: true };
const GAP = 4 * 60000;

let inter = null, loaded = false, lastShown = Date.now(), ready = false, started = false;
const subs = new Set();
const setReady = () => { ready = true; subs.forEach((f) => f(true)); };

export async function initAds() {
  if (!M || started) return;
  started = true;
  try {
    const kv = Object.fromEntries(await AsyncStorage.multiGet(['ads-boot', 'ads-fails']));
    let fails = +kv['ads-fails'] || 0;
    if (kv['ads-boot'] === '1') fails++; // the last start never got past the ads
    if (fails >= 2) { await AsyncStorage.multiSet([['ads-fails', String(fails)], ['ads-boot', '0']]); return; } // off on this phone
    await AsyncStorage.multiSet([['ads-fails', String(fails)], ['ads-boot', '1']]);
  } catch (e) { /* storage unavailable: carry on */ }
  setTimeout(() => {
    try {
      const mobileAds = M.default || M.mobileAds;
      Promise.resolve(mobileAds().initialize()).then(() => { setReady(); loadInter(); }, () => {});
    } catch (e) { /* ads unavailable */ }
  }, 2500);
  // survived 15 s with ads running: the ads are fine on this phone
  setTimeout(() => { AsyncStorage.multiSet([['ads-boot', '0'], ['ads-fails', '0']]).catch(() => {}); }, 15000);
}

function loadInter() {
  if (!M || inter) return;
  try {
    inter = M.InterstitialAd.createForAdRequest(unit('inter'), REQ);
    inter.addAdEventListener(M.AdEventType.LOADED, () => { loaded = true; });
    inter.addAdEventListener(M.AdEventType.CLOSED, () => { loaded = false; lastShown = Date.now(); try { inter.load(); } catch (e) { /* ignore */ } });
    inter.addAdEventListener(M.AdEventType.ERROR, () => { loaded = false; });
    inter.load();
  } catch (e) { inter = null; }
}

/** shows the interstitial only if one is ready and the last one was more than 4 minutes ago */
export function maybeInter() {
  if (!M || !inter || !loaded || Date.now() - lastShown < GAP) return;
  lastShown = Date.now();
  try { inter.show(); } catch (e) { /* ignore */ }
}

/** the banner appears only once the ad SDK has started */
export function AdBanner() {
  const [ok, setOk] = useState(ready);
  useEffect(() => { subs.add(setOk); return () => { subs.delete(setOk); }; }, []);
  if (!M || !M.BannerAd || !ok) return null;
  const { BannerAd, BannerAdSize } = M;
  return (
    <View style={{ alignItems: 'center', backgroundColor: 'transparent' }}>
      <BannerAd unitId={unit('banner')} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} requestOptions={REQ} />
    </View>
  );
}
