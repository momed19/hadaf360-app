// Hadaf 360 — World Cup, Euro, Africa Cup of Nations: editions, matches, groups, knockout tree, roll of honour (same data as the website)
const API = 'https://site.api.espn.com/apis/';
const API2 = 'https://site.web.api.espn.com/apis/';
const E = (y, d) => ({ y, d: d || [String(y)] });
export const flagUrl = (code) => (code ? 'https://a.espncdn.com/i/teamlogos/countries/500/' + code + '.png' : '');

export const CUPS = {
  'fifa.world': {
    ed: [E(2026), E(2022), E(2018), E(2014), E(2010), E(2006), E(2002)], next: 2030,
    hist: [[1930, 'Uruguay', 'uru', 'Argentina', 'arg'], [1934, 'Italy', 'ita', 'Czechoslovakia', ''], [1938, 'Italy', 'ita', 'Hungary', 'hun'], [1950, 'Uruguay', 'uru', 'Brazil', 'bra'],
      [1954, 'West Germany', 'ger', 'Hungary', 'hun'], [1958, 'Brazil', 'bra', 'Sweden', 'swe'], [1962, 'Brazil', 'bra', 'Czechoslovakia', ''], [1966, 'England', 'eng', 'West Germany', 'ger'],
      [1970, 'Brazil', 'bra', 'Italy', 'ita'], [1974, 'West Germany', 'ger', 'Netherlands', 'ned'], [1978, 'Argentina', 'arg', 'Netherlands', 'ned'], [1982, 'Italy', 'ita', 'West Germany', 'ger'],
      [1986, 'Argentina', 'arg', 'West Germany', 'ger'], [1990, 'West Germany', 'ger', 'Argentina', 'arg'], [1994, 'Brazil', 'bra', 'Italy', 'ita'], [1998, 'France', 'fra', 'Brazil', 'bra'],
      [2002, 'Brazil', 'bra', 'Germany', 'ger'], [2006, 'Italy', 'ita', 'France', 'fra'], [2010, 'Spain', 'esp', 'Netherlands', 'ned'], [2014, 'Germany', 'ger', 'Argentina', 'arg'],
      [2018, 'France', 'fra', 'Croatia', 'cro'], [2022, 'Argentina', 'arg', 'France', 'fra']]
  },
  'uefa.euro': {
    ed: [E(2024), E(2020, ['2021']), E(2016), E(2012), E(2008)], next: 2028,
    hist: [[1960, 'Soviet Union', '', 'Yugoslavia', ''], [1964, 'Spain', 'esp', 'Soviet Union', ''], [1968, 'Italy', 'ita', 'Yugoslavia', ''], [1972, 'West Germany', 'ger', 'Soviet Union', ''],
      [1976, 'Czechoslovakia', '', 'West Germany', 'ger'], [1980, 'West Germany', 'ger', 'Belgium', 'bel'], [1984, 'France', 'fra', 'Spain', 'esp'], [1988, 'Netherlands', 'ned', 'Soviet Union', ''],
      [1992, 'Denmark', 'den', 'Germany', 'ger'], [1996, 'Germany', 'ger', 'Czech Republic', 'cze'], [2000, 'France', 'fra', 'Italy', 'ita'], [2004, 'Greece', 'gre', 'Portugal', 'por'],
      [2008, 'Spain', 'esp', 'Germany', 'ger'], [2012, 'Spain', 'esp', 'Italy', 'ita'], [2016, 'Portugal', 'por', 'France', 'fra'], [2020, 'Italy', 'ita', 'England', 'eng'], [2024, 'Spain', 'esp', 'England', 'eng']]
  },
  'caf.nations': {
    ed: [E(2025, ['2025', '2026']), E(2023, ['2024']), E(2021, ['2022']), E(2019), E(2017), E(2015), E(2013), E(2012), E(2010), E(2008)], next: 2027,
    hist: [[1957, 'Egypt', 'egy', 'Ethiopia', 'eth'], [1959, 'Egypt', 'egy', 'Sudan', 'sud'], [1962, 'Ethiopia', 'eth', 'Egypt', 'egy'], [1963, 'Ghana', 'gha', 'Sudan', 'sud'],
      [1965, 'Ghana', 'gha', 'Tunisia', 'tun'], [1968, 'Zaire', 'cod', 'Ghana', 'gha'], [1970, 'Sudan', 'sud', 'Ghana', 'gha'], [1972, 'Congo', 'cgo', 'Mali', 'mli'],
      [1974, 'Zaire', 'cod', 'Zambia', 'zam'], [1976, 'Morocco', 'mar', 'Guinea', 'gui'], [1978, 'Ghana', 'gha', 'Uganda', 'uga'], [1980, 'Nigeria', 'nga', 'Algeria', 'alg'],
      [1982, 'Ghana', 'gha', 'Libya', 'lby'], [1984, 'Cameroon', 'cmr', 'Nigeria', 'nga'], [1986, 'Egypt', 'egy', 'Cameroon', 'cmr'], [1988, 'Cameroon', 'cmr', 'Nigeria', 'nga'],
      [1990, 'Algeria', 'alg', 'Nigeria', 'nga'], [1992, 'Ivory Coast', 'civ', 'Ghana', 'gha'], [1994, 'Nigeria', 'nga', 'Zambia', 'zam'], [1996, 'South Africa', 'rsa', 'Tunisia', 'tun'],
      [1998, 'Egypt', 'egy', 'South Africa', 'rsa'], [2000, 'Cameroon', 'cmr', 'Nigeria', 'nga'], [2002, 'Cameroon', 'cmr', 'Senegal', 'sen'], [2004, 'Tunisia', 'tun', 'Morocco', 'mar'],
      [2006, 'Egypt', 'egy', 'Ivory Coast', 'civ'], [2008, 'Egypt', 'egy', 'Cameroon', 'cmr'], [2010, 'Egypt', 'egy', 'Ghana', 'gha'], [2012, 'Zambia', 'zam', 'Ivory Coast', 'civ'],
      [2013, 'Nigeria', 'nga', 'Burkina Faso', 'bfa'], [2015, 'Ivory Coast', 'civ', 'Ghana', 'gha'], [2017, 'Cameroon', 'cmr', 'Egypt', 'egy'], [2019, 'Algeria', 'alg', 'Senegal', 'sen'],
      [2021, 'Senegal', 'sen', 'Egypt', 'egy'], [2023, 'Ivory Coast', 'civ', 'Nigeria', 'nga']]
  }
};
export const CUP_IDS = Object.keys(CUPS);
export const isCup = (id) => !!CUPS[id];
export const ROUNDS = ['group-stage', 'round-of-32', 'round-of-16', 'quarterfinals', 'semifinals', '3rd-place-match', 'final'];
export const RKEY = { 'group-stage': 'rGroups', 'round-of-32': 'r32', 'round-of-16': 'r16', quarterfinals: 'rQF', semifinals: 'rSF', '3rd-place-match': 'r3rd', final: 'rFinal' };
export const edOf = (id, y) => { const c = CUPS[id]; return c.ed.find((e) => String(e.y) === String(y)) || c.ed[0]; };

const mem = new Map();
async function get(path) {
  if (mem.has(path)) return mem.get(path);
  let res = await fetch(API + path).catch(() => null);
  if (!res || !res.ok) res = await fetch(API2 + path).catch(() => null);
  if (!res || !res.ok) throw new Error('net');
  const j = await res.json(); mem.set(path, j); return j;
}
const team = (x) => { const z = x.team || {}; const sc = x.score; return { id: String(z.id), n: z.shortDisplayName || z.displayName || '', l: z.logo || (z.logos && z.logos[0] ? z.logos[0].href : ''), s: sc == null ? '' : String(typeof sc === 'object' ? sc.displayValue : sc), p: x.shootoutScore == null ? '' : String(x.shootoutScore), win: !!x.winner }; };

/** all matches of one edition: { id, lg, t, st, slug, h:{id,n,l,s,p,win}, a } */
export async function cupMatches(id, ed) {
  const parts = await Promise.all(ed.d.map((yy) => get('site/v2/sports/soccer/' + id + '/scoreboard?dates=' + yy + '&limit=300').catch(() => null)));
  const out = [];
  parts.forEach((j) => ((j && j.events) || []).forEach((ev) => {
    const c = ev.competitions && ev.competitions[0]; if (!c) return;
    let h = null, a = null; (c.competitors || []).forEach((x) => { if (x.homeAway === 'home') h = x; else a = x; });
    if (!h || !a) return;
    const ty = ((c.status || ev.status || {}).type) || {};
    out.push({ id: String(ev.id), lg: id, t: +new Date(ev.date), st: ty.state || 'pre', det: ty.shortDetail || '', slug: (ev.season && ev.season.slug) || '', h: team(h), a: team(a) });
  }));
  return out.sort((x, y) => x.t - y.t);
}
/** group tables of one edition (same shape as api.table) */
export async function cupGroups(id, y) {
  const j = await get('v2/sports/soccer/' + id + '/standings?season=' + y);
  return ((j && j.children) || []).map((g) => {
    const rows = ((g.standings && g.standings.entries) || []).map((en) => {
      const s = {}; (en.stats || []).forEach((x) => { s[x.name] = x.displayValue != null ? x.displayValue : x.value; });
      const tm = en.team || {};
      return { r: +s.rank || 0, id: tm.id, n: tm.shortDisplayName || tm.displayName || '', l: tm.logos && tm.logos[0] ? tm.logos[0].href : '', p: s.gamesPlayed, w: s.wins, d: s.ties, ls: s.losses, gf: s.pointsFor, ga: s.pointsAgainst, gd: s.pointDifferential, pts: s.points };
    }).sort((x, z) => (x.r || 99) - (z.r || 99));
    return { name: String(g.name || '').replace(/^\d{4}(-\d{2})?\s*/, '').replace(/^Group\s+/i, ''), rows };
  }).filter((g) => g.rows.length);
}
export const finalOf = (list) => list.filter((m) => m.slug === 'final' && m.st === 'post').pop() || null;
export const champOf = (f) => { if (!f) return null; const hw = f.h.win || (!f.a.win && +f.h.s > +f.a.s); return { w: hw ? f.h : f.a, r: hw ? f.a : f.h }; };
/** bracket order rebuilt from the final backwards: { teams: 16, w: [[8],[4],[2],[1]] } or null */
export function koTree(list) {
  const by = {}; list.forEach((m) => { (by[m.slug] = by[m.slug] || []).push(m); });
  const fin = (by.final || [])[0]; if (!fin) return null;
  const wid = (m) => { if (!m || m.st !== 'post') return null; const hw = m.h.win || (!m.a.win && +m.h.s > +m.a.s); return (hw ? m.h : m.a).id; };
  const prev = (r, x) => (by[r] || []).find((m) => m.h.id === x.id || m.a.id === x.id) || null;
  const sf = [prev('semifinals', fin.h), prev('semifinals', fin.a)]; if (!sf[0] || !sf[1]) return null;
  const qf = []; sf.forEach((m) => qf.push(prev('quarterfinals', m.h), prev('quarterfinals', m.a))); if (qf.some((m) => !m)) return null;
  const r16 = []; qf.forEach((m) => r16.push(prev('round-of-16', m.h), prev('round-of-16', m.a))); if (r16.some((m) => !m)) return null;
  const teams = []; r16.forEach((m) => teams.push({ id: m.h.id, n: m.h.n, l: m.h.l }, { id: m.a.id, n: m.a.n, l: m.a.l }));
  return { teams, w: [r16.map(wid), qf.map(wid), sf.map(wid), [wid(fin)]] };
}
