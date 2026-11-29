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

/* ---------- standings → [{ name, rows:[{r,id,n,l,p,w,d,ls,gf,ga,gd,pts,zc,zn}] }] ---------- */
function season() { const t = new Date(), y = t.getFullYear(); return t.getMonth() >= 6 ? y + '-' + (y + 1) : (y - 1) + '-' + y; }
function zoneColor(txt) { txt = String(txt || ''); if (/relegat/i.test(txt)) return '#E11D48'; if (/champions|promot|knockout|round of 16/i.test(txt)) return '#16A34A'; if (/europa|conference|confed|play-?off|qualif/i.test(txt)) return '#2563EB'; return ''; }
export async function table(L) {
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
