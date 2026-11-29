// Hadaf 360 — prayer times, blog news feed, prediction model
import AsyncStorage from '@react-native-async-storage/async-storage';

/* ---------- prayer times (approximate location from IP → Aladhan) ---------- */
const METHOD = { MA: 21, DZ: 19, TN: 18, EG: 5, LY: 5, SD: 5, SA: 4, YE: 4, AE: 8, OM: 8, BH: 8, KW: 9, QA: 10, JO: 23, PS: 23, SY: 3, LB: 3, IQ: 3, TR: 13, FR: 12, ID: 20, MY: 17, SG: 11, RU: 14, PK: 1, IN: 1, BD: 1, IR: 7, US: 2, CA: 2, PT: 22 };
export const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
export const PRAYER_NAMES = { ar: ['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'], fr: ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'], en: ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] };
export async function prayerTimes() {
  const d = new Date(), day = ('0' + d.getDate()).slice(-2) + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + d.getFullYear();
  try { const c = JSON.parse((await AsyncStorage.getItem('pray')) || 'null'); if (c && c.day === day) return c; } catch (e) { /* refetch */ }
  const g = await (await fetch('https://ipwho.is/?fields=success,city,country_code,latitude,longitude')).json();
  if (!g || g.success === false || g.latitude == null) throw new Error('location');
  const m = METHOD[g.country_code] != null ? METHOD[g.country_code] : 3;
  const j = await (await fetch('https://api.aladhan.com/v1/timings/' + day + '?latitude=' + g.latitude + '&longitude=' + g.longitude + '&method=' + m)).json();
  const out = { day, city: g.city || '', t: j.data.timings };
  AsyncStorage.setItem('pray', JSON.stringify(out)).catch(() => {});
  return out;
}
const mins = (s) => { const p = String(s || '').split(':'); return (+p[0]) * 60 + (+(p[1] || '0').slice(0, 2)); };
/** { now: bool, i: prayer index, at: 'HH:MM', left: minutes } */
export function prayerState(c) {
  const t = new Date(), n = t.getHours() * 60 + t.getMinutes(); let cur = -1, nx = -1;
  PRAYERS.forEach((k, i) => { const m = mins(c.t[k]); if (n >= m && n < m + 15) cur = i; if (nx < 0 && m > n) nx = i; });
  if (cur >= 0) return { now: true, i: cur, at: String(c.t[PRAYERS[cur]]).slice(0, 5), left: 0 };
  const i = nx < 0 ? 0 : nx, target = nx < 0 ? mins(c.t.Fajr) + 1440 : mins(c.t[PRAYERS[nx]]);
  return { now: false, i, at: String(c.t[PRAYERS[i]]).slice(0, 5), left: target - n };
}

/* ---------- blog articles (Blogger JSON feed) ---------- */
export const SITE = 'https://hadaf360.blogspot.com/';
function cleanTitle(s) { s = String(s || ''); const i = s.indexOf(' | '); return i > 0 && /[؀-ۿ]/.test(s.slice(i)) ? s.slice(i + 3) : s; }
export async function news() {
  const j = await (await fetch(SITE + 'feeds/posts/default?alt=json&max-results=40')).json();
  return ((j && j.feed && j.feed.entry) || []).map((e) => {
    let link = ''; (e.link || []).forEach((l) => { if (l.rel === 'alternate') link = l.href; });
    const html = String((e.content && e.content.$t) || '');
    const th = e.media$thumbnail && e.media$thumbnail.url;
    let img = th ? th.replace(/\/s\d+(-c)?\//, '/w800-h450-c/') : ''; if (!img) { const m = html.match(/<img[^>]+src="([^"]+)"/); img = m ? m[1].replace(/&amp;/g, '&') : ''; }
    const cats = (e.category || []).map((x) => x.term);
    return { t: +new Date((e.published || {}).$t), title: cleanTitle((e.title || {}).$t), url: link, img, logo: /teamlogos/.test(img), lab: cats[0] || '', page: cats.indexOf('صفحات') >= 0,
      snip: html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160) };
  }).filter((x) => !x.page);
}

/* ---------- prediction (same Poisson model as the website bot) ---------- */
const fact = (n) => { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; };
const pois = (k, l) => Math.exp(-l) * Math.pow(l, k) / fact(k);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const num = (x) => { x = parseFloat(x); return isNaN(x) ? 0 : x; };
export function findRow(groups, team) {
  let out = null, avg = 0, n = 0;
  (groups || []).forEach((g) => g.rows.forEach((r) => { if (num(r.p) > 0) { avg += num(r.gf) / num(r.p); n++; } if ((team.id && r.id === team.id) || (!team.id && r.n === team.n)) out = r; }));
  return { row: out, avg: n ? avg / n : 0 };
}
export function predict(m, s, rh, ra, avg) {
  avg = avg || 1.35; let LH = 1.45, LA = 1.15; const why = [];
  if (rh && ra && num(rh.p) > 0 && num(ra.p) > 0) {
    const aH = num(rh.gf) / num(rh.p), dH = num(rh.ga) / num(rh.p), aA = num(ra.gf) / num(ra.p), dA = num(ra.ga) / num(ra.p);
    LH = clamp(aH * dA / avg * 1.1, 0.25, 3.6); LA = clamp(aA * dH / avg * 0.9, 0.2, 3.4); why.push(['form', rh, ra]);
  }
  const hs = num(m.h.s), as = num(m.a.s), live = m.st === 'in', mi = live ? (m.ht ? 45 : clamp(m.min || 1, 1, 120)) : 0;
  if (live && s && s.h && s.a) {
    const sotH = num(s.h.sot), sotA = num(s.a.sot), shH = num(s.h.shots), shA = num(s.a.shots), pH = s.h.poss != null ? num(s.h.poss) : 50;
    const share = 0.6 * ((sotH + 0.5) / (sotH + sotA + 1)) + 0.25 * ((shH + 0.5) / (shH + shA + 1)) + 0.15 * (pH / 100);
    const w = clamp(mi / 90, 0, 1) * 0.7; let tot = LH + LA;
    const tempo = Math.sqrt(clamp(((shH + shA) / mi) / (24 / 90), 0.4, 2.2)); tot = tot * (1 - w) + tot * tempo * w;
    LH = LH * (1 - w) + tot * share * w; LA = LA * (1 - w) + tot * (1 - share) * w;
    const rcH = num(s.h.rc), rcA = num(s.a.rc);
    if (rcH) { LH *= Math.pow(0.65, rcH); LA *= Math.pow(1.2, rcH); }
    if (rcA) { LA *= Math.pow(0.65, rcA); LH *= Math.pow(1.2, rcA); }
    why.push(['stats', s]); if (rcH || rcA) why.push(['red']);
  }
  if (live && hs !== as) { if (hs < as) { LH *= 1.12; LA *= 0.95; } else { LA *= 1.12; LH *= 0.95; } }
  const rem = live ? (mi >= 90 ? 0.04 : Math.max(0, 93 - mi) / 90) : 1;
  const lh = LH * rem, la = LA * rem, P = []; let pw = 0, pd = 0, pl = 0;
  for (let i = 0; i <= 7; i++) for (let j = 0; j <= 7; j++) {
    const p = pois(i, lh) * pois(j, la), fh = hs + i, fa = as + j; P.push({ h: fh, a: fa, p });
    if (fh > fa) pw += p; else if (fh === fa) pd += p; else pl += p;
  }
  const sum = pw + pd + pl; P.sort((x, y) => y.p - x.p);
  if (live) why.push(['time', Math.round(rem * 90)]);
  return { top: P.slice(0, 5).map((x) => ({ h: x.h, a: x.a, p: x.p / sum })), w: pw / sum, d: pd / sum, l: pl / sum, xh: hs + lh, xa: as + la, why };
}
