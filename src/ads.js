// Hadaf 360 — AdMob: one banner above the tab bar + a rare interstitial (at most once every 4 minutes)
// The native module is missing in Expo Go / Snack, so everything degrades to "no ads" there.
import React from 'react';
import { View } from 'react-native';
import { D, crumb } from './diag';

let M = null;
try { M = require('react-native-google-mobile-ads'); } catch (e) { M = null; }

const IDS = {
  banner: 'ca-app-pub-2397143523502677/3486313159',
  inter: 'ca-app-pub-2397143523502677/2725437813'
};
const unit = (k) => (__DEV__ && M ? (k === 'banner' ? M.TestIds.ADAPTIVE_BANNER : M.TestIds.INTERSTITIAL) : IDS[k]);
const REQ = { requestNonPersonalizedAdsOnly: true };
const GAP = 4 * 60000;

let inter = null, loaded = false, lastShown = Date.now();

export function initAds() {
  if (!M) return;
  try {
    const mobileAds = M.default || M.mobileAds;
    Promise.resolve(mobileAds().initialize()).then(loadInter, loadInter);
  } catch (e) { /* ads unavailable */ }
}

function loadInter() {
  if (!M || inter) return;
  try {
    inter = M.InterstitialAd.createForAdRequest(unit('inter'), REQ);
    inter.addAdEventListener(M.AdEventType.LOADED, () => { loaded = true; crumb('inter loaded'); });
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

export function AdBanner() {
  if (!M || !M.BannerAd || D.level >= 1) return null;
  const { BannerAd, BannerAdSize } = M;
  return (
    <View style={{ alignItems: 'center', backgroundColor: 'transparent' }}>
      <BannerAd unitId={unit('banner')} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} requestOptions={REQ} onAdLoaded={() => crumb('banner loaded')} onAdFailedToLoad={(e) => crumb('banner fail ' + (e && e.code))} />
    </View>
  );
}
