// Hadaf 360 — languages (ar / fr / en) and app settings context
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { light, dark } from './theme';

const T = {
  ar: {
    today: 'اليوم', leagues: 'الدوريات', bot: 'البوت', news: 'الأخبار', more: 'المزيد',
    todayTitle: 'مباريات اليوم', yesterday: 'أمس', tomorrow: 'غداً', all: 'الكل', liveNow: 'مباشر الآن', favs: 'المفضلة',
    live: 'مباشر', ht: 'استراحة', ft: 'انتهت', soon: 'لم تبدأ', noMatches: 'لا توجد مباريات في هذا اليوم ضمن دورياتنا.', noLive: 'لا توجد مباريات جارية الآن.',
    noFav: 'لا توجد مباريات لفرقك المفضلة.', unavailable: 'البيانات غير متاحة حالياً.', retry: 'إعادة المحاولة', updated: 'تحديث تلقائي كل دقيقة',
    europe: 'أوروبا', arab: 'المغرب والخليج', africa: 'أفريقيا', asia: 'آسيا', soonScreen: 'هذه الشاشة قيد البناء وستصل في التحديث القادم.',
    language: 'اللغة', theme: 'المظهر', system: 'تلقائي', lightT: 'فاتح', darkT: 'داكن', about: 'نتائج مباشرة، ترتيب الدوريات، وتوقع النتائج.', contact: 'تواصل معنا'
  },
  fr: {
    today: "Aujourd'hui", leagues: 'Ligues', bot: 'Bot', news: 'Actus', more: 'Plus',
    todayTitle: 'Matchs du jour', yesterday: 'Hier', tomorrow: 'Demain', all: 'Tous', liveNow: 'En direct', favs: 'Favoris',
    live: 'Live', ht: 'Mi-temps', ft: 'Terminé', soon: 'À venir', noMatches: 'Aucun match ce jour dans nos ligues.', noLive: 'Aucun match en cours.',
    noFav: 'Aucun match de vos équipes favorites.', unavailable: 'Données indisponibles.', retry: 'Réessayer', updated: 'Mise à jour chaque minute',
    europe: 'Europe', arab: 'Maroc & Golfe', africa: 'Afrique', asia: 'Asie', soonScreen: 'Cet écran arrive dans la prochaine mise à jour.',
    language: 'Langue', theme: 'Thème', system: 'Auto', lightT: 'Clair', darkT: 'Sombre', about: 'Scores en direct, classements et pronostics.', contact: 'Contact'
  },
  en: {
    today: 'Today', leagues: 'Leagues', bot: 'Bot', news: 'News', more: 'More',
    todayTitle: "Today's matches", yesterday: 'Yesterday', tomorrow: 'Tomorrow', all: 'All', liveNow: 'Live now', favs: 'Favourites',
    live: 'Live', ht: 'HT', ft: 'FT', soon: 'Upcoming', noMatches: 'No matches on this day in our leagues.', noLive: 'No live matches right now.',
    noFav: 'No matches for your favourite teams.', unavailable: 'Data unavailable right now.', retry: 'Retry', updated: 'Auto-updates every minute',
    europe: 'Europe', arab: 'Morocco & Gulf', africa: 'Africa', asia: 'Asia', soonScreen: 'This screen arrives in the next update.',
    language: 'Language', theme: 'Theme', system: 'Auto', lightT: 'Light', darkT: 'Dark', about: 'Live scores, tables and predictions.', contact: 'Contact us'
  }
};

const Ctx = createContext(null);

export function AppProvider({ children }) {
  const scheme = useColorScheme();
  const [lang, setLangS] = useState('ar');
  const [mode, setModeS] = useState('system'); // system | light | dark
  const [favs, setFavs] = useState([]);
  useEffect(() => {
    AsyncStorage.multiGet(['lang', 'mode', 'favs']).then((kv) => {
      const m = Object.fromEntries(kv);
      if (m.lang && T[m.lang]) setLangS(m.lang);
      if (m.mode) setModeS(m.mode);
      try { if (m.favs) setFavs(JSON.parse(m.favs)); } catch (e) { /* ignore */ }
    }).catch(() => {});
  }, []);
  const value = useMemo(() => {
    const isDark = mode === 'dark' || (mode === 'system' && scheme === 'dark');
    return {
      lang, rtl: lang === 'ar', c: isDark ? dark : light, mode, favs,
      t: (k) => (T[lang] && T[lang][k]) || (T2[lang] && T2[lang][k]) || T.ar[k] || T2.ar[k] || k,
      loc: lang === 'ar' ? 'ar-u-nu-latn' : lang,
      setLang: (l) => { setLangS(l); AsyncStorage.setItem('lang', l).catch(() => {}); },
      setMode: (m) => { setModeS(m); AsyncStorage.setItem('mode', m).catch(() => {}); },
      isFav: (n) => favs.indexOf(n) >= 0,
      toggleFav: (n) => {
        const next = favs.indexOf(n) >= 0 ? favs.filter((x) => x !== n) : favs.concat(n);
        setFavs(next); AsyncStorage.setItem('favs', JSON.stringify(next)).catch(() => {});
      }
    };
  }, [lang, mode, scheme, favs]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);

// date helpers that work on Android Hermes even without full Intl data
export function hm(t) { const d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
const DAYS = { ar: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], fr: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
const MONTHS = { ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
export function longDate(t, lang) { const d = new Date(t); return DAYS[lang][d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[lang][d.getMonth()]; }
export function shortDate(t, lang) { const d = new Date(t); return d.getDate() + ' ' + MONTHS[lang][d.getMonth()]; }

// phase 2 strings (leagues, league page, match centre)
export const T2 = {
  ar: { fixtures: 'المباريات', table: 'الترتيب', results: 'النتائج', team: 'الفريق', p: 'لعب', wn: 'ف', dr: 'ت', ls: 'خ', gd: 'فارق', pts: 'نقاط',
    mt_sum: 'الملخص', mt_form: 'آخر المباريات', mt_h2h: 'المواجهات', mt_table: 'الترتيب', events: 'أحداث المباراة', stats: 'إحصائيات المباراة',
    poss: 'الاستحواذ', shots: 'التسديدات', sot: 'على المرمى', corners: 'الركنيات', fouls: 'الأخطاء', offs: 'تسلل', yc: 'إنذارات', rc: 'طرد',
    h2h: 'المواجهات المباشرة (آخر 3 مواسم)', noH2h: 'لا توجد مواجهات مباشرة متاحة في المواسم الأخيرة.', noEvents: 'لا توجد أهداف أو بطاقات بعد.', notStarted: 'المباراة لم تبدأ بعد.',
    assist: 'تمريرة', out: 'خروج', in: 'دخول', pen: 'ضربة جزاء', og: 'ضد مرماه', draw: 'تعادل', analyse: 'حلّل بالبوت', round: 'الجولة', addFav: 'المفضلة', W: 'ف', D: 'ت', L: 'خ' },
  fr: { fixtures: 'Calendrier', table: 'Classement', results: 'Résultats', team: 'Équipe', p: 'J', wn: 'G', dr: 'N', ls: 'P', gd: 'Diff', pts: 'Pts',
    mt_sum: 'Résumé', mt_form: 'Forme', mt_h2h: 'Face-à-face', mt_table: 'Classement', events: 'Faits du match', stats: 'Statistiques',
    poss: 'Possession', shots: 'Tirs', sot: 'Cadrés', corners: 'Corners', fouls: 'Fautes', offs: 'Hors-jeu', yc: 'Jaunes', rc: 'Rouges',
    h2h: 'Face-à-face (3 dernières saisons)', noH2h: 'Aucun face-à-face disponible.', noEvents: 'Aucun but ni carton pour l’instant.', notStarted: 'Le match n’a pas commencé.',
    assist: 'Passe', out: 'Sortie', in: 'Entrée', pen: 'pén.', og: 'csc', draw: 'Nul', analyse: 'Analyser', round: 'Journée', addFav: 'Favori', W: 'V', D: 'N', L: 'D' },
  en: { fixtures: 'Fixtures', table: 'Table', results: 'Results', team: 'Team', p: 'P', wn: 'W', dr: 'D', ls: 'L', gd: 'GD', pts: 'Pts',
    mt_sum: 'Summary', mt_form: 'Form', mt_h2h: 'H2H', mt_table: 'Table', events: 'Match events', stats: 'Match stats',
    poss: 'Possession', shots: 'Shots', sot: 'On target', corners: 'Corners', fouls: 'Fouls', offs: 'Offsides', yc: 'Yellow', rc: 'Red',
    h2h: 'Head to head (last 3 seasons)', noH2h: 'No head-to-head games available.', noEvents: 'No goals or cards yet.', notStarted: 'The match has not started.',
    assist: 'Assist', out: 'Out', in: 'In', pen: 'pen', og: 'OG', draw: 'Draw', analyse: 'Analyse', round: 'Round', addFav: 'Favourite', W: 'W', D: 'D', L: 'L' }
};
