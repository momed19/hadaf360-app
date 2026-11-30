// Leagues covered by Hadaf 360 (same list as the website)
// s: 'e' = ESPN slug, 't' = TheSportsDB id;  lo: logo id (e: ESPN league logo, t: TheSportsDB badge)
export const LEAGUES = [
  { id: 'uefa.champions', g: 'europe', s: 'e', ar: 'دوري أبطال أوروبا', fr: 'Ligue des champions', en: 'Champions League', c: '#1B3A8A', lo: 'e:2' },
  { id: 'eng.1', g: 'europe', s: 'e', ar: 'الدوري الإنجليزي', fr: 'Premier League', en: 'Premier League', c: '#3D195B', lo: 'e:23' },
  { id: 'esp.1', g: 'europe', s: 'e', ar: 'الدوري الإسباني', fr: 'LaLiga', en: 'LaLiga', c: '#E2231A', lo: 'e:15' },
  { id: 'ita.1', g: 'europe', s: 'e', ar: 'الدوري الإيطالي', fr: 'Serie A', en: 'Serie A', c: '#0A57A4', lo: 'e:12' },
  { id: 'ger.1', g: 'europe', s: 'e', ar: 'الدوري الألماني', fr: 'Bundesliga', en: 'Bundesliga', c: '#D20515', lo: 'e:10' },
  { id: 'fra.1', g: 'europe', s: 'e', ar: 'الدوري الفرنسي', fr: 'Ligue 1', en: 'Ligue 1', c: '#0F1B2D', lo: 'e:9' },
  { id: 'mar.1', g: 'arab', s: 'a', af: 200, t: '4520', ar: 'البطولة الاحترافية المغربية', fr: 'Botola Pro', en: 'Botola Pro', c: '#C1272D', lo: 't:bhuork1638558615' },
  { id: 'ksa.1', g: 'arab', s: 'e', ar: 'دوري روشن السعودي', fr: 'Saudi Pro League', en: 'Saudi Pro League', c: '#006C35', lo: 'e:2488' },
  { id: 'uae.1', g: 'arab', s: 'a', af: 301, t: '4678', ar: 'دوري أدنوك الإماراتي', fr: 'UAE Pro League', en: 'UAE Pro League', c: '#00732F', lo: 't:95pes01643234997' },
  { id: 'qat.1', g: 'arab', s: 'a', af: 305, t: '4663', ar: 'دوري نجوم قطر', fr: 'Qatar Stars League', en: 'Qatar Stars League', c: '#8A1538', lo: 't:hekdan1784606842' },
  { id: 'afc.champions', g: 'asia', s: 'e', ar: 'دوري أبطال آسيا للنخبة', fr: 'Ligue des champions AFC Élite', en: 'AFC Champions League Elite', c: '#0E4C92', lo: 'e:2200' },
  { id: 'afc.cup', g: 'asia', s: 'e', ar: 'دوري أبطال آسيا 2', fr: 'Ligue des champions AFC 2', en: 'AFC Champions League Two', c: '#2B6CB0', lo: 'e:2243' },
  { id: 'afc.asian.cup', g: 'asia', s: 'e', ar: 'كأس آسيا', fr: "Coupe d'Asie", en: 'AFC Asian Cup', c: '#1F5FA8' },
  { id: 'caf.champions', g: 'africa', s: 'e', ar: 'دوري أبطال أفريقيا', fr: 'Ligue des champions CAF', en: 'CAF Champions League', c: '#0B6B3A', lo: 'e:2391' },
  { id: 'caf.confed', g: 'africa', s: 'e', ar: 'كأس الكونفدرالية الأفريقية', fr: 'Coupe de la Confédération', en: 'CAF Confederation Cup', c: '#B7791F' },
  { id: 'fifa.world', g: 'intl', s: 'e', ar: 'كأس العالم', fr: 'Coupe du monde', en: 'FIFA World Cup', c: '#8A1538', lo: 'e:4' },
  { id: 'uefa.euro', g: 'intl', s: 'e', ar: 'كأس أمم أوروبا', fr: "Championnat d'Europe", en: 'UEFA Euro', c: '#143CDB', lo: 'e:74' },
  { id: 'caf.nations', g: 'africa', s: 'e', ar: 'كأس أمم أفريقيا', fr: "Coupe d'Afrique des nations", en: 'Africa Cup of Nations', c: '#C05621', lo: 'e:76' }
];
export const GROUPS = ['europe', 'arab', 'africa', 'asia'];
/* ---------- every other competition of the day (API-Football), e.g. "af-39" ---------- */
const SYN = {}, AFN = {}; // id -> league, af id -> [name, country, flag]
/** names of the competitions met in the day list (kept so a league page opened later still has its name) */
export function setAfNames(map) {
  Object.keys(map || {}).forEach((k) => {
    AFN[k] = map[k];
    const L = SYN['af-' + k]; if (L) { L.ar = L.fr = L.en = map[k][0]; L.cn = map[k][1]; L.fl = map[k][2]; }
  });
}
export const afNames = () => AFN;
export function afLeague(id) {
  if (SYN[id]) return SYN[id];
  const n = +String(id).replace('af-', ''); if (!n) return null;
  const nm = AFN[n] || [];
  SYN[id] = { id, af: n, s: 'a', g: 'world', ar: nm[0] || 'Competition', fr: nm[0] || 'Competition', en: nm[0] || 'Competition', cn: nm[1] || '', fl: nm[2] || '', c: '#37474F', other: 1 };
  return SYN[id];
}
export const leagueById = (id) => LEAGUES.find((L) => L.id === id) || (String(id).indexOf('af-') === 0 ? afLeague(id) : null);
export const leagueName = (L, lang) => (L ? L[lang] || L.ar : '');
/* country line under each league name (home page) */
const CN = { 'eng.1': ['eng', 'إنجلترا', 'Angleterre', 'England'], 'esp.1': ['esp', 'إسبانيا', 'Espagne', 'Spain'], 'ita.1': ['ita', 'إيطاليا', 'Italie', 'Italy'], 'ger.1': ['ger', 'ألمانيا', 'Allemagne', 'Germany'],
  'fra.1': ['fra', 'فرنسا', 'France', 'France'], 'mar.1': ['mar', 'المغرب', 'Maroc', 'Morocco'], 'ksa.1': ['ksa', 'السعودية', 'Arabie saoudite', 'Saudi Arabia'], 'uae.1': ['uae', 'الإمارات', 'Émirats', 'UAE'], 'qat.1': ['qat', 'قطر', 'Qatar', 'Qatar'] };
const RG = { europe: ['أوروبا', 'Europe', 'Europe'], arab: ['العالم العربي', 'Monde arabe', 'Arab world'], africa: ['أفريقيا', 'Afrique', 'Africa'], asia: ['آسيا', 'Asie', 'Asia'], intl: ['العالم', 'Monde', 'World'], world: ['العالم', 'Monde', 'World'] };
const LI = { ar: 1, fr: 2, en: 3 };
export function leagueRegion(L, lang, tn) {
  if (!L) return '';
  if (L.cn) return tn ? tn(String(L.cn).replace(/-/g, ' '), lang) : String(L.cn).replace(/-/g, ' ');
  const c = CN[L.id]; if (c) return c[LI[lang] || 1];
  const r = RG[L.g] || RG.world; return r[(LI[lang] || 1) - 1];
}
// Android cannot draw SVG flags in <Image>: use the competition logo (PNG) instead
export const leagueFlag = (L) => (L && L.fl && !/\.svg($|\?)/i.test(L.fl) ? L.fl : L && L.other ? '' : L && CN[L.id] ? 'https://a.espncdn.com/i/teamlogos/countries/500/' + CN[L.id][0] + '.png' : '');
export function leagueLogo(L) {
  if (L && L.other) return 'https://media.api-sports.io/football/leagues/' + L.af + '.png';
  if (!L || !L.lo) return '';
  const [src, id] = L.lo.split(':');
  return src === 'e' ? 'https://a.espncdn.com/combiner/i?img=/i/leaguelogos/soccer/500/' + id + '.png&w=80&h=80'
    : 'https://r2.thesportsdb.com/images/media/league/badge/' + id + '.png/tiny';
}
