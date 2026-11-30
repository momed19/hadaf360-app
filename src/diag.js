// Hadaf 360 — crash finder: records the last steps before a native crash and, after each crash,
// turns off one more suspect on the next launch (level 1: intro, 2: world list, 3: new home header)
import AsyncStorage from '@react-native-async-storage/async-storage';

const trail = [];
export const D = { level: 0, crashed: false, prevTrail: [] };

export function crumb(s) {
  trail.push(new Date().toISOString().slice(11, 19) + ' ' + s);
  if (trail.length > 30) trail.shift();
  AsyncStorage.setItem('diag-trail', JSON.stringify(trail)).catch(() => {});
}

export async function initDiag() {
  try {
    const kv = Object.fromEntries(await AsyncStorage.multiGet(['diag-boot', 'diag-trail', 'diag-level']));
    D.crashed = kv['diag-boot'] === '1';
    try { D.prevTrail = D.crashed ? JSON.parse(kv['diag-trail'] || '[]') : []; } catch (e) { D.prevTrail = []; }
    let lvl = +kv['diag-level'] || 0;
    if (D.crashed) lvl = Math.min(3, lvl + 1);
    D.level = lvl;
    await AsyncStorage.multiSet([['diag-boot', '1'], ['diag-level', String(lvl)], ['diag-trail', '[]']]);
  } catch (e) { /* storage unavailable */ }
  crumb('boot level ' + D.level);
  setTimeout(() => { AsyncStorage.setItem('diag-boot', '0').catch(() => {}); crumb('stable 10s'); }, 10000);
}

export function resetDiag() {
  D.level = 0;
  AsyncStorage.multiSet([['diag-level', '0'], ['diag-boot', '0']]).catch(() => {});
}
