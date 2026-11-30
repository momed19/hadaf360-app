// Hadaf 360 — the crash finder did its job (the AdMob library was closing the app at start-up).
// Kept as a harmless no-op so the call sites stay in place for future checks.
export const D = { level: 0, crashed: false, prevTrail: [] };
export function crumb() {}
export async function initDiag() {}
export function resetDiag() {}
