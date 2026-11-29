// Leagues covered by Hadaf 360 (same list as the website)
// s: 'e' = ESPN slug, 't' = TheSportsDB id;  lo: logo id (e: ESPN league logo, t: TheSportsDB badge)
export const LEAGUES = [
  { id: 'uefa.champions', g: 'europe', s: 'e', ar: 'دوري أبطال أوروبا', fr: 'Ligue des champions', en: 'Champions League', c: '#1B3A8A', lo: 'e:2' },
  { id: 'eng.1', g: 'europe', s: 'e', ar: 'الدوري الإنجليزي', fr: 'Premier League', en: 'Premier League', c: '#3D195B', lo: 'e:23' },
  { id: 'esp.1', g: 'europe', s: 'e', ar: 'الدوري الإسباني', fr: 'LaLiga', en: 'LaLiga', c: '#E2231A', lo: 'e:15' },
  { id: 'ita.1', g: 'europe', s: 'e', ar: 'الدوري الإيطالي', fr: 'Serie A', en: 'Serie A', c: '#0A57A4', lo: 'e:12' },
  { id: 'ger.1', g: 'europe', s: 'e', ar: 'الدوري الألماني', fr: 'Bundesliga', en: 'Bundesliga', c: '#D20515', lo: 'e:10' },
  { id: 'fra.1', g: 'europe', s: 'e', ar: 'الدوري الفرنسي', fr: 'Ligue 1', en: 'Ligue 1', c: '#0F1B2D', lo: 'e:9' },
  { id: 'mar.1', g: 'arab', s: 't', t: '4520', ar: 'البطولة الاحترافية المغربية', fr: 'Botola Pro', en: 'Botola Pro', c: '#C1272D', lo: 't:bhuork1638558615' },
  { id: 'ksa.1', g: 'arab', s: 'e', ar: 'دوري روشن السعودي', fr: 'Saudi Pro League', en: 'Saudi Pro League', c: '#006C35', lo: 'e:2488' },
  { id: 'uae.1', g: 'arab', s: 't', t: '4678', ar: 'دوري أدنوك الإماراتي', fr: 'UAE Pro League', en: 'UAE Pro League', c: '#00732F', lo: 't:95pes01643234997' },
  { id: 'qat.1', g: 'arab', s: 't', t: '4663', ar: 'دوري نجوم قطر', fr: 'Qatar Stars League', en: 'Qatar Stars League', c: '#8A1538', lo: 't:hekdan1784606842' },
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
export const leagueById = (id) => LEAGUES.find((L) => L.id === id) || null;
export const leagueName = (L, lang) => (L ? L[lang] || L.ar : '');
export function leagueLogo(L) {
  if (!L || !L.lo) return '';
  const [src, id] = L.lo.split(':');
  return src === 'e' ? 'https://a.espncdn.com/combiner/i?img=/i/leaguelogos/soccer/500/' + id + '.png&w=80&h=80'
    : 'https://r2.thesportsdb.com/images/media/league/badge/' + id + '.png/tiny';
}
