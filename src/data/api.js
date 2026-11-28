// Hadaf 360 — data layer: ESPN + TheSportsDB normalised to one match model
// match = { id, lg, t, st:'pre'|'in'|'post', det, min, ht, off, h:{id,n,l,s}, a:{...}, r, hid, aid }
const ESPN_HOSTS = ['https://site.api.espn.com/apis/', 'https://site.web.api.espn.com/apis/'];
let TSDB_KEY = '123';
export const setTsdbKey = (k) => { if (k) TSDB_KEY = k; };
const tsdb = () => 'https://www.thesportsdb.com/api/v1/json/' + encodeURIComponent(TSDB_KEY) + '/';

const cache = new Map(); // key -> { t, v }
async function getJSON(url, { key, ttl = 5, fallback } = {}) {
  if (key) { const c = cache.get(key); if (c && c.t > Date.now() - ttl * 60000) return c.v; }
  let res = await fetch(url, { headers: { Accept: 'application/json' } }).catch(() => null);
  if ((!res || !res.ok) && fallback) res = await fetch(fallback, { headers: { Accept: 'application/json' } }).catch(() => null);
  if (!res || !res.ok) throw new Error('http ' + (res ? res.status : 'net'));
  const v = await res.json();
  return v;
}
async function cached(key, ttl, fn) {
  const c = cache.get(key); if (c && c.t > Date.now() - ttl * 60000) return c.v;
  const v = await fn(); cache.set(key, { t: Date.now(), v }); return v;
}
export const drop = (prefix) => { for (const k of cache.keys()) if (k.startsWith(prefix)) cache.delete(k); };
async function espn(path) { return getJSON(ESPN_HOSTS[0] + path, { fallback: ESPN_HOSTS[1] + path }); }

function score(x) { if (x == null) return ''; if (typeof x === 'object') return String(x.displayValue != null ? x.displayValue : x.value); return String(x); }
export function nEspn(ev, lg) {
  const c = ev.competitions && ev.competitions[0]; if (!c) return null;
  let h = null, a = null; (c.competitors || []).forEach((x) => { if (x.homeAway === 'home') h = x; else a = x; });
  if (!h || !a) return null;
  const stt = c.status || ev.status || {}, ty = stt.type || {};
  const team = (x) => { const tm = x.team || {}; return { id: tm.id, n: tm.shortDisplayName || tm.displayName || '', l: tm.logo || (tm.logos && tm.logos[0] ? tm.logos[0].href : ''), s: score(x.score) }; };
  let mn = parseInt(stt.displayClock, 10); if (isNaN(mn)) mn = stt.clock ? Math.round(stt.clock / 60) : 0;
  return { id: String(ev.id), lg, t: +new Date(ev.date), st: ty.state || 'pre', det: ty.shortDetail || '', min: mn, ht: ty.name === 'STATUS_HALFTIME', off: /POSTPONED|CANCELED|ABANDONED/.test(ty.name || ''), h: team(h), a: team(a) };
}
const TS_LIVE = /^(1H|2H|HT|ET|BT|P|LIVE|INT)$/i, TS_DONE = /^(FT|AET|PEN|AP|Match Finished|AWD|WO)$/i;
function nTsdb(e, lg) {
  let ts = e.strTimestamp ? e.strTimestamp.replace(' ', 'T') : (e.dateEvent + 'T' + (e.strTime || '00:00:00'));
  if (!/Z|[+-]\d\d:?\d\d$/.test(ts)) ts += 'Z';
  const t = +new Date(ts), s = String(e.strStatus || ''); let st = 'pre';
  if (TS_LIVE.test(s)) st = 'in'; else if (TS_DONE.test(s) || (e.intHomeScore != null && e.intHomeScore !== '' && t < Date.now() - 2 * 3600000)) st = 'post';
  const off = /PST|CANC|ABD|Postponed|Cancel/i.test(s); if (off) st = 'post';
  const badge = (u) => (u ? String(u).replace(/\/tiny$/, '') + '/tiny' : '');
  return { id: String(e.idEvent), lg, t, st, det: s, min: parseInt(e.strProgress, 10) || 0, ht: s === 'HT', off, r: e.intRound, hid: e.idHomeTeam, aid: e.idAwayTeam,
    h: { n: e.strHomeTeam || '', l: badge(e.strHomeTeamBadge), s: e.intHomeScore == null ? '' : String(e.intHomeScore) },
    a: { n: e.strAwayTeam || '', l: badge(e.strAwayTeamBadge), s: e.intAwayScore == null ? '' : String(e.intAwayScore) } };
}
const evList = (j, lg) => ((j && j.events) || []).map((e) => nEspn(e, lg)).filter(Boolean);
const tsList = (j, lg) => ((j && (j.events || j.results)) || []).map((e) => nTsdb(e, lg));
const pad = (n) => ('0' + n).slice(-2);
export const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); };
const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const addDays = (d, n) => { const x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; };
const uniq = (arr) => { const s = {}; return arr.filter((m) => m && !s[m.id] && (s[m.id] = 1)); };

/** matches of one league on the visitor's local calendar day */
export async function day(L, date) {
  const off = -new Date().getTimezoneOffset(), near = Math.abs(date - new Date()) < 2 * 864e5, ttl = near ? 1 : 30;
  let jobs;
  if (L.s === 'e') {
    const span = off >= -300 ? [-1, 0] : [0, 1];
    jobs = span.map((k) => { const dd = dayKey(addDays(date, k)); return cached('d-' + L.id + dd, ttl, async () => evList(await espn('site/v2/sports/soccer/' + L.id + '/scoreboard?dates=' + dd), L.id)); });
  } else {
    const span = off > 0 ? [-1, 0] : off < 0 ? [0, 1] : [0];
    jobs = span.map((k) => { const dd = iso(addDays(date, k)); return cached('d-' + L.id + dd, ttl, async () => tsList(await getJSON(tsdb() + 'eventsday.php?d=' + dd + '&l=' + L.t), L.id)); });
  }
  const res = await Promise.allSettled(jobs);
  if (res.every((r) => r.status === 'rejected')) throw new Error('unavailable');
  const key = dayKey(date);
  return uniq([].concat(...res.map((r) => (r.status === 'fulfilled' ? r.value : [])))).filter((m) => dayKey(m.t) === key).sort((x, y) => x.t - y.t);
}
export function dropDay(L, date) { [-1, 0, 1].forEach((k) => { const d = addDays(date, k); cache.delete('d-' + L.id + dayKey(d)); cache.delete('d-' + L.id + iso(d)); }); }

/* fixtures / results / tables / summary — used by the next screens */
function months(ks) { const t = new Date(); return ks.map((n) => { const x = new Date(t.getFullYear(), t.getMonth() + n, 1); return x.getFullYear() + pad(x.getMonth() + 1); }); }
async function espnMonths(L, list) {
  const res = await Promise.allSettled(list.map((ym) => cached('m-' + L.id + ym, 10, async () => evList(await espn('site/v2/sports/soccer/' + L.id + '/scoreboard?dates=' + ym + '&limit=300'), L.id))));
  if (res.every((r) => r.status === 'rejected')) throw new Error('unavailable');
  return uniq([].concat(...res.map((r) => (r.status === 'fulfilled' ? r.value : []))));
}
export async function fixtures(L) {
  if (L.s === 't') return cached('fx-' + L.id, 15, async () => tsList(await getJSON(tsdb() + 'eventsnextleague.php?id=' + L.t), L.id).sort((x, y) => x.t - y.t));
  return (await espnMonths(L, months([0, 1, 2]))).filter((m) => m.st !== 'post').sort((x, y) => x.t - y.t).slice(0, 40);
}
export async function results(L) {
  if (L.s === 't') return cached('rs-' + L.id, 15, async () => tsList(await getJSON(tsdb() + 'eventspastleague.php?id=' + L.t), L.id).sort((x, y) => y.t - x.t));
  return (await espnMonths(L, months([0, -1, -2]))).filter((m) => m.st === 'post' && !m.off).sort((x, y) => y.t - x.t).slice(0, 40);
}
