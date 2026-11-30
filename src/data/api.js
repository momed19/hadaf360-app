// Hadaf 360 — data layer: ESPN + TheSportsDB normalised to one match model
// match = { id, lg, t, st:'pre'|'in'|'post', det, min, ht, off, h:{id,n,l,s}, a:{...}, r, hid, aid }
import { setAfNames } from './leagues';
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
  if (L.s === 'a') return afDay(L, date);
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
export function dropDay(L, date) { if (L.s === 'a') drop('af-d-' + L.id); [-1, 0, 1].forEach((k) => { const d = addDays(date, k); cache.delete('d-' + L.id + dayKey(d)); cache.delete('d-' + L.id + iso(d)); }); }

/* fixtures / results / tables / summary — used by the next screens */
function months(ks) { const t = new Date(); return ks.map((n) => { const x = new Date(t.getFullYear(), t.getMonth() + n, 1); return x.getFullYear() + pad(x.getMonth() + 1); }); }
async function espnMonths(L, list) {
  const res = await Promise.allSettled(list.map((ym) => cached('m-' + L.id + ym, 10, async () => evList(await espn('site/v2/sports/soccer/' + L.id + '/scoreboard?dates=' + ym + '&limit=300'), L.id))));
  if (res.every((r) => r.status === 'rejected')) throw new Error('unavailable');
  return uniq([].concat(...res.map((r) => (r.status === 'fulfilled' ? r.value : []))));
}
export async function fixtures(L) {
  if (L.s === 'a') return afFixtures(L);
  if (L.s === 't') return cached('fx-' + L.id, 15, async () => tsList(await getJSON(tsdb() + 'eventsnextleague.php?id=' + L.t), L.id).sort((x, y) => x.t - y.t));
  return (await espnMonths(L, months([0, 1, 2]))).filter((m) => m.st !== 'post').sort((x, y) => x.t - y.t).slice(0, 40);
}
export async function results(L) {
  if (L.s === 'a') return afResults(L);
  if (L.s === 't') return cached('rs-' + L.id, 15, async () => tsList(await getJSON(tsdb() + 'eventspastleague.php?id=' + L.t), L.id).sort((x, y) => y.t - x.t));
  return (await espnMonths(L, months([0, -1, -2]))).filter((m) => m.st === 'post' && !m.off).sort((x, y) => y.t - x.t).slice(0, 40);
}

/* ---------- standings → [{ name, rows:[{r,id,n,l,p,w,d,ls,gf,ga,gd,pts,zc,zn}] }] ---------- */
function season() { const t = new Date(), y = t.getFullYear(); return t.getMonth() >= 6 ? y + '-' + (y + 1) : (y - 1) + '-' + y; }
function zoneColor(txt) { txt = String(txt || ''); if (/relegat/i.test(txt)) return '#E11D48'; if (/champions|promot|knockout|round of 16/i.test(txt)) return '#16A34A'; if (/europa|conference|confed|play-?off|qualif/i.test(txt)) return '#2563EB'; return ''; }
export async function table(L) {
  if (L.s === 'a') return afTable(L);
  if (L.s === 't') {
    return cached('tb-' + L.id, 30, async () => {
      const j = await getJSON(tsdb() + 'lookuptable.php?l=' + L.t + '&s=' + season());
      const rows = ((j && j.table) || []).map((r) => ({ r: +r.intRank, n: r.strTeam, l: r.strBadge || '', p: r.intPlayed, w: r.intWin, d: r.intDraw, ls: r.intLoss, gf: r.intGoalsFor, ga: r.intGoalsAgainst, gd: r.intGoalDifference, pts: r.intPoints, zn: r.strDescription || '', zc: zoneColor(r.strDescription) }));
      return rows.length ? [{ name: '', rows }] : [];
    });
  }
  return cached('tb-' + L.id, 30, async () => {
    const j = await espnV2('sports/soccer/' + L.id + '/standings');
    const groups = (j && j.children) || [];
    return groups.map((g) => {
      const rows = ((g.standings && g.standings.entries) || []).map((en) => {
        const s = {}; (en.stats || []).forEach((x) => { s[x.name] = x.displayValue != null ? x.displayValue : x.value; });
        const tm = en.team || {}, nt = en.note || {};
        return { r: +s.rank || 0, id: tm.id, n: tm.shortDisplayName || tm.displayName || '', l: tm.logos && tm.logos[0] ? tm.logos[0].href : '', p: s.gamesPlayed, w: s.wins, d: s.ties, ls: s.losses, gf: s.pointsFor, ga: s.pointsAgainst, gd: s.pointDifferential, pts: s.points, zc: nt.color ? '#' + String(nt.color).replace('#', '') : '', zn: nt.description || '' };
      }).sort((x, y) => (x.r || 99) - (y.r || 99) || (+y.pts) - (+x.pts));
      return { name: groups.length > 1 ? String(g.name || '').replace(/^\d{4}(-\d{2})?\s*/, '') : '', rows };
    }).filter((g) => g.rows.length);
  });
}
async function espnV2(path) { return getJSON('https://site.api.espn.com/apis/v2/' + path, { fallback: 'https://site.web.api.espn.com/apis/v2/' + path }); }

/* ---------- one ESPN match: stats, events, venue, last five → { m, teams, ev, venue, form } ---------- */
const KM = { 'corner-awarded': 'corner', foul: 'foul', offside: 'offs', 'shot-on-target': 'son', 'shot-off-target': 'soff', 'shot-blocked': 'sblk', substitution: 'sub', kickoff: 'ko', halftime: 'ht', 'start-2nd-half': 's2', 'end-regular-time': 'ft', 'full-time': 'ft', 'end-of-match': 'ft' };
export async function summary(L, id, fresh) {
  if (L.s === 'a') return afSummary(L, id, fresh);
  if (fresh) cache.delete('sm-' + id);
  return cached('sm-' + id, 1, async () => {
    const j = await espn('site/v2/sports/soccer/' + L.id + '/summary?event=' + encodeURIComponent(id));
    const out = { teams: {}, ev: [], form: {}, venue: '' };
    ((j.boxscore && j.boxscore.teams) || []).forEach((tm) => {
      const s = {}; (tm.statistics || []).forEach((x) => { s[x.name] = parseFloat(x.displayValue); });
      out.teams[(tm.team || {}).id] = { poss: s.possessionPct, shots: s.totalShots, sot: s.shotsOnTarget, corners: s.wonCorners, fouls: s.foulsCommitted, yc: s.yellowCards, rc: s.redCards, off: s.offsides };
    });
    const hc = j.header && j.header.competitions && j.header.competitions[0];
    if (hc) out.m = nEspn({ id, date: hc.date, competitions: [hc] }, L.id);
    const v = j.gameInfo && j.gameInfo.venue; if (v) out.venue = (v.fullName || '') + (v.address && v.address.city ? ' · ' + v.address.city : '');
    (j.keyEvents || []).forEach((e) => {
      const ty = String((e.type && e.type.type) || '');
      const k = e.scoringPlay ? (/own/.test(ty) ? 'og' : /penalty/.test(ty) ? 'pen' : 'goal') : /red/.test(ty) ? 'rc' : /yellow/.test(ty) ? 'yc' : (KM[ty] || '');
      if (!k) return;
      const p = e.participants || [], card = k === 'yc' || k === 'rc';
      out.ev.push({ k, min: (e.clock && e.clock.displayValue) || '', per: (e.period || {}).number || 0, tm: (e.team || {}).id, who: p[0] && p[0].athlete ? p[0].athlete.displayName : '', as: !card && p[1] && p[1].athlete ? p[1].athlete.displayName : '', x: e.fieldPositionX, y: e.fieldPositionY });
    });
    (j.lastFiveGames || []).forEach((g) => {
      const tid = (g.team || {}).id;
      out.form[tid] = (g.events || []).map((e) => { const home = e.homeTeamId === tid, op = e.opponent || {}; return { t: +new Date(e.gameDate), home, op: op.displayName || '', ol: op.logo || '', my: home ? e.homeTeamScore : e.awayTeamScore, their: home ? e.awayTeamScore : e.homeTeamScore, r: e.gameResult || '' }; });
    });
    out.lu = {};
    (j.rosters || []).forEach((rs) => {
      const tid = (rs.team || {}).id; if (!tid || !rs.roster || !rs.roster.length) return;
      const pl = (p) => { const a = p.athlete || {}; return { n: a.shortName || a.displayName || '', no: p.jersey || '', pos: (p.position && p.position.abbreviation) || '', place: +p.formationPlace || 0, out: !!p.subbedOut, inn: !!p.subbedIn }; };
      const xi = rs.roster.filter((p) => p.starter).map(pl).sort((x, y) => x.place - y.place);
      const subs = rs.roster.filter((p) => !p.starter).map(pl).sort((x, y) => (y.inn ? 1 : 0) - (x.inn ? 1 : 0));
      out.lu[tid] = { f: String(rs.formation || ''), xi, subs };
    });
    return out;
  });
}

/* ---------- head to head: home team's league schedule, last 3 seasons ---------- */
export async function h2h(L, hId, aId) {
  if (L.s === 'a') return afH2h(L, hId, aId);
  const t0 = new Date(), cur = t0.getMonth() >= 6 ? t0.getFullYear() : t0.getFullYear() - 1;
  const res = await Promise.allSettled([cur, cur - 1, cur - 2].map((y) => cached('sch-' + L.id + hId + y, y === cur ? 30 : 600, async () =>
    evList(await espn('site/v2/sports/soccer/' + L.id + '/teams/' + encodeURIComponent(hId) + '/schedule?season=' + y), L.id).filter((m) => m.st === 'post'))));
  return uniq([].concat(...res.map((r) => (r.status === 'fulfilled' ? r.value : []))))
    .filter((m) => (m.h.id === hId && m.a.id === aId) || (m.h.id === aId && m.a.id === hId)).sort((x, y) => y.t - x.t);
}

/* ---------- find a TheSportsDB match (free key = few events) ---------- */
export async function findMatch(L, id) {
  const base = new Date(); base.setHours(12, 0, 0, 0);
  for (const k of [0, 1, -1]) { try { const m = (await day(L, addDays(base, k))).find((x) => x.id === id); if (m) return m; } catch (e) { /* next */ } }
  for (const fn of [fixtures, results]) { try { const m = (await fn(L)).find((x) => x.id === id); if (m) return m; } catch (e) { /* next */ } }
  return null;
}

/* ---------- top scorers (ESPN core API leaders → goals) ---------- */
export async function scorers(L) {
  if (L.s === 'a') return afScorers(L);
  if (L.s !== 'e') return null;
  const now = new Date(), yr = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  return cached('sco-' + L.id + yr, 360, async () => {
    const j = await getJSON('https://sports.core.api.espn.com/v2/sports/soccer/leagues/' + L.id + '/seasons/' + yr + '/types/1/leaders');
    const cat = (j.categories || []).find((c) => c.name === 'goalsLeaders');
    const ls = cat && cat.leaders ? cat.leaders.slice(0, 20) : [];
    const rows = await Promise.all(ls.map(async (ld) => {
      const aref = String((ld.athlete && ld.athlete.$ref) || '').replace(/^http:/, 'https:');
      const tid = (String((ld.team && ld.team.$ref) || '').match(/teams\/(\d+)/) || [])[1] || '';
      const mt = String(ld.displayValue || '').match(/Matches:\s*(\d+)/);
      let n = '', flag = '';
      if (aref) { try { const a = await getJSON(aref); n = a.displayName || a.fullName || ''; flag = (a.flag && a.flag.href) || ''; } catch (e) { /* skip */ } }
      return { g: Math.round(ld.value), p: mt ? mt[1] : '', tid, n, flag };
    }));
    rows.sort((x, y) => y.g - x.g).forEach((x, i) => { x.r = i + 1; });
    return rows;
  });
}

/* =====================================================================
   API-Football (Botola, UAE, Qatar + every competition of the day),
   read through our Apps Script gateway — the key never ships in the app
   ===================================================================== */
export const AFP = 'https://script.google.com/macros/s/AKfycbzRzmTdHWZFjahEpuOsibQFtY2MqInKId3BRRv3Yh-JXmce3MExj6GTQ7PAOstV9gos/exec';
const AF_LIVE = /^(1H|HT|2H|ET|BT|P|LIVE|INT|SUSP)$/, AF_POST = /^(FT|AET|PEN)$/, AF_OFF = /^(PST|CANC|ABD|AWD|WO)$/;
const STALE = 'لم تُحدَّث النتيجة بعد';
async function afGet(q, key, ttl, map) {
  return cached('af-' + key, ttl, async () => {
    const j = await getJSON(AFP + '?q=' + encodeURIComponent(q));
    if (!j || !j.response) throw new Error('af');
    return map(j.response);
  });
}
function afState(s, t0) {
  const stale = (s === 'NS' || s === 'TBD') && Date.now() - t0 > 3 * 3600000; // kick-off long gone but never updated
  return { st: AF_LIVE.test(s) ? 'in' : (AF_POST.test(s) || AF_OFF.test(s) || stale) ? 'post' : 'pre', off: AF_OFF.test(s) || stale, stale };
}
export function nAf(f, lg) {
  const x = f.fixture || {}, stt = x.status || {}, s = stt.short || 'NS', T = f.teams || {}, G = f.goals || {};
  const tm = (t, g) => { t = t || {}; return { id: String(t.id || ''), n: t.name || '', l: t.logo || '', s: g == null ? '' : String(g) }; };
  const t0 = +new Date(x.date), z = afState(s, t0);
  return { id: String(x.id), lg, t: t0, st: z.st, det: z.stale ? STALE : (stt.long || ''), min: stt.elapsed || 0, ht: s === 'HT', off: z.off,
    r: String((f.league || {}).round || '').replace(/^Regular Season - /, ''), h: tm(T.home, G.home), a: tm(T.away, G.away) };
}
const afList = (lg) => (r) => r.map((f) => nAf(f, lg));
const oldSrc = (L) => ({ ...L, s: 't' }); // if the gateway fails, fall back to TheSportsDB for that call
async function tryAf(job, L, fallback) {
  try { return await job(); } catch (e) { if (L.t && fallback) return fallback(oldSrc(L)); throw e; }
}

async function afDay(L, date) {
  const off = -new Date().getTimezoneOffset(), span = off > 0 ? [-1, 0] : off < 0 ? [0, 1] : [0];
  const near = Math.abs(date - new Date()) < 2 * 864e5;
  return tryAf(async () => {
    const res = await Promise.allSettled(span.map((k) => { const dd = iso(addDays(date, k)); return afGet('fixtures?league=' + L.af + '&season=cur&date=' + dd, 'd-' + L.id + dd, near ? 1 : 30, afList(L.id)); }));
    if (res.every((r) => r.status === 'rejected')) throw new Error('af');
    const key = dayKey(date);
    return uniq([].concat(...res.map((r) => (r.status === 'fulfilled' ? r.value : [])))).filter((m) => dayKey(m.t) === key).sort((x, y) => x.t - y.t);
  }, L, (o) => day(o, date));
}
async function afFixtures(L) {
  return tryAf(async () => (await afGet('fixtures?league=' + L.af + '&next=30', 'fx-' + L.id, 10, afList(L.id))).sort((x, y) => x.t - y.t), L, fixtures);
}
async function afResults(L) {
  return tryAf(async () => (await afGet('fixtures?league=' + L.af + '&last=30', 'rs-' + L.id, 10, afList(L.id))).filter((m) => !m.off).sort((x, y) => y.t - x.t), L, results);
}
async function afTable(L) {
  return tryAf(async () => {
    const v = await afGet('standings?league=' + L.af + '&season=cur', 'tb-' + L.id, 15, (r) => {
      const groups = ((r[0] || {}).league || {}).standings || [];
      return groups.map((g) => ({
        name: groups.length > 1 && g[0] ? String(g[0].group || '') : '',
        rows: g.map((x) => { const a = x.all || {}, gl = a.goals || {}, tm = x.team || {}; return { r: x.rank, id: String(tm.id), n: tm.name || '', l: tm.logo || '', p: a.played, w: a.win, d: a.draw, ls: a.lose, gf: gl.for, ga: gl.against, gd: x.goalsDiff, pts: x.points, zn: x.description || '', zc: zoneColor(x.description), form: x.form || '' }; })
      })).filter((g) => g.rows.length);
    });
    if (!v.length) throw new Error('empty');
    return v;
  }, L, table);
}
async function afScorers(L) {
  let rows = [];
  try {
    rows = await afGet('players/topscorers?league=' + L.af + '&season=cur', 'sco-' + L.id, 60, (r) => r.slice(0, 20).map((p, i) => {
      const s = (p.statistics || [])[0] || {};
      return { r: i + 1, g: (s.goals || {}).total || 0, p: (s.games || {}).appearences || '', n: (p.player || {}).name || '', ph: (p.player || {}).photo || '', tl: (s.team || {}).logo || '' };
    }));
  } catch (e) { rows = []; }
  return rows.length ? rows : calcScorers(L);
}
/* some leagues (e.g. the Botola) have no official scorers list: count the goals of every finished match (20 matches per request) */
async function calcScorers(L) {
  const ids = await afGet('fixtures?league=' + L.af + '&season=cur', 'ssn-' + L.id, 360, (r) => r.filter((f) => AF_POST.test(((f.fixture || {}).status || {}).short || '')).map((f) => f.fixture.id));
  if (!ids.length) return [];
  const parts = []; for (let i = 0; i < ids.length; i += 20) parts.push(ids.slice(i, i + 20));
  const got = await Promise.allSettled(parts.map((p) => afGet('fixtures?ids=' + p.join('-'), 'gls-' + p[0] + '-' + p[p.length - 1], 720, (r) => {
    const out = [];
    r.forEach((f) => (f.events || []).forEach((e) => { if (e.type === 'Goal' && !/own|missed/i.test(e.detail || '')) out.push([(e.player || {}).id || '', (e.player || {}).name || '', (e.team || {}).logo || '', /penalty/i.test(e.detail || '') ? 1 : 0]); }));
    return out;
  })));
  const tally = {};
  got.forEach((x) => (x.status === 'fulfilled' ? x.value : []).forEach((g) => { const k = g[0] || g[1]; if (!k || !g[1]) return; const o = tally[k] = tally[k] || { n: g[1], tl: g[2], g: 0, pen: 0 }; o.g++; o.pen += g[3]; }));
  const rows = Object.keys(tally).map((k) => ({ ...tally[k], p: '', ph: '' })).sort((a, b) => b.g - a.g || a.n.localeCompare(b.n)).slice(0, 20);
  rows.forEach((x, j) => { x.r = j + 1; });
  return rows;
}
function afKind(e) {
  const t = String(e.type || '').toLowerCase(), d = String(e.detail || '').toLowerCase();
  if (t === 'goal') return /own/.test(d) ? 'og' : /missed/.test(d) ? '' : /penalty/.test(d) ? 'pen' : 'goal';
  if (t === 'card') return /red|second/.test(d) ? 'rc' : 'yc';
  return t === 'subst' ? 'sub' : '';
}
/* one match → same shape as the ESPN summary: { m, teams, ev, venue, form, lu } */
async function afSummary(L, id, fresh) {
  if (fresh) cache.delete('af-sm-' + id);
  const v = await afGet('fixtures?id=' + id, 'sm-' + id, 1, (r) => {
    const f = r[0]; if (!f) throw new Error('no match');
    const out = { m: nAf(f, L.id), teams: {}, ev: [], form: {}, venue: '', lu: {} };
    const vn = (f.fixture || {}).venue || {}; out.venue = (vn.name || '') + (vn.city ? ' · ' + vn.city : '');
    (f.statistics || []).forEach((s) => {
      const o = {}; (s.statistics || []).forEach((x) => { o[x.type] = parseFloat(String(x.value == null ? 0 : x.value).replace('%', '')); });
      out.teams[String((s.team || {}).id)] = { poss: o['Ball Possession'], shots: o['Total Shots'] || ((o['Shots on Goal'] || 0) + (o['Shots off Goal'] || 0) + (o['Blocked Shots'] || 0)), sot: o['Shots on Goal'], corners: o['Corner Kicks'], fouls: o.Fouls, yc: o['Yellow Cards'], rc: o['Red Cards'], off: o.Offsides, saves: o['Goalkeeper Saves'] };
    });
    (f.lineups || []).forEach((lu) => {
      const xi = (lu.startXI || []).map((p) => { p = p.player || {}; const g = String(p.grid || '0:0').split(':'); return { n: p.name || '', no: p.number || '', pos: p.pos || '', gr: +g[0] * 10 + +g[1] }; });
      xi.sort((x, y) => x.gr - y.gr); xi.forEach((p, i) => { p.place = i + 1; });
      out.lu[String((lu.team || {}).id)] = { f: String(lu.formation || ''), xi, subs: (lu.substitutes || []).map((p) => { p = p.player || {}; return { n: p.name || '', no: p.number || '', pos: p.pos || '' }; }) };
    });
    const swapped = {};
    (f.events || []).forEach((e) => {
      const k = afKind(e); if (!k) return;
      const el = (e.time || {}).elapsed || 0, ex = (e.time || {}).extra;
      let who = (e.player || {}).name || '', as = (e.assist || {}).name || '';
      if (k === 'sub') { const tmp = who; who = as; as = tmp; swapped[who] = 'in'; swapped[as] = 'out'; } // API-Football lists the player going off first
      out.ev.push({ k, min: el + (ex ? '+' + ex : '') + "'", per: el <= 45 ? 1 : 2, tm: String((e.team || {}).id), who, as: /^(goal|pen|sub)$/.test(k) ? as : '' });
    });
    Object.keys(out.lu).forEach((tid) => { const d = out.lu[tid]; d.xi.forEach((p) => { p.out = swapped[p.n] === 'out'; }); d.subs.forEach((p) => { p.inn = swapped[p.n] === 'in'; }); d.subs.sort((x, y) => (y.inn ? 1 : 0) - (x.inn ? 1 : 0)); });
    return out;
  });
  // last five games of both teams (form tab)
  const form = {};
  await Promise.allSettled([v.m.h.id, v.m.a.id].map(async (tid) => {
    const l = await afGet('fixtures?team=' + tid + '&last=5', 'fm-' + tid, 60, afList(L.id));
    form[tid] = l.map((m) => { const home = m.h.id === tid, my = home ? m.h.s : m.a.s, th = home ? m.a.s : m.h.s; return { t: m.t, home, op: home ? m.a.n : m.h.n, ol: home ? m.a.l : m.h.l, my, their: th, r: +my > +th ? 'W' : +my < +th ? 'L' : 'D' }; });
  }));
  return { ...v, form };
}
async function afH2h(L, hId, aId) {
  const v = await afGet('fixtures/headtohead?h2h=' + hId + '-' + aId + '&last=10', 'h2-' + hId + '-' + aId, 360, afList(L.id));
  return v.filter((m) => m.st === 'post' && !m.off).sort((x, y) => y.t - x.t);
}

/* ---------- every competition of a day (home, FlashScore style) ---------- */
const afLogo = (tid) => (tid ? 'https://media.api-sports.io/football/teams/' + tid + '.png' : '');
function compact(j) {
  setAfNames(j.L || {});
  return (j.F || []).map((r) => {
    const s = r[2], t0 = r[1] * 1000, z = afState(s, t0);
    return { id: String(r[0]), lg: 'af-' + r[4], afl: r[4], t: t0, st: z.st, det: z.stale ? STALE : s, min: r[3] || 0, ht: s === 'HT', off: z.off,
      h: { id: String(r[5] || ''), n: r[6] || '', l: afLogo(r[5]), s: r[9] == null ? '' : String(r[9]) }, a: { id: String(r[7] || ''), n: r[8] || '', l: afLogo(r[7]), s: r[10] == null ? '' : String(r[10]) } };
  });
}
/** every match of the day in every competition → [match] (lg = 'af-<league id>') */
export async function allDay(date, fresh) {
  const dd = iso(date), near = Math.abs(date - new Date()) < 2 * 864e5, key = 'af-all-' + dd;
  if (fresh) drop(key);
  return cached(key, near ? 1 : 30, async () => {
    // newer gateway: compact "day" answer; older one: plain API answer compacted here
    try {
      const j = await getJSON(AFP + '?q=' + encodeURIComponent('day?date=' + dd));
      if (j && j.F) return compact(j);
    } catch (e) { /* older gateway */ }
    const j = await getJSON(AFP + '?q=' + encodeURIComponent('fixtures?date=' + dd + '&timezone=Africa/Casablanca'));
    if (!j || !j.response) throw new Error('af');
    const Lm = {}, F = [];
    j.response.forEach((f) => { const l = f.league || {}, x = f.fixture || {}, st = x.status || {}, T = f.teams || {}, G = f.goals || {}; if (!Lm[l.id]) Lm[l.id] = [l.name || '', l.country || '', l.flag || '']; F.push([x.id, x.timestamp, st.short || 'NS', st.elapsed || 0, l.id, (T.home || {}).id, (T.home || {}).name || '', (T.away || {}).id, (T.away || {}).name || '', G.home, G.away]); });
    return compact({ L: Lm, F });
  });
}
