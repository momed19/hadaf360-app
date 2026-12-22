// App state: the page feed (cached for offline), the viewer's likes/saves, profile, rating and sound choice.
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { FEED_URL, DEFAULT_IG } from './config';
import { DEMO_FEED } from './demo';
import { fromBlogger } from "./blog";
import { catName } from "./theme";

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);
const K = { feed: 'mona:feed', prefs: 'mona:prefs' };
const P0 = { name: '', likes: {}, saved: {}, sound: 'mona_signature', rating: 0, review: '', lastSeenId: null, notif: true, cats: {} };

export function AppProvider({ children }) {
  const [feed, setFeed] = useState(null), [prefs, setPrefs] = useState(null), [loading, setLoading] = useState(false), [offline, setOffline] = useState(false);
  const prefsRef = useRef(P0);

  useEffect(() => { (async () => {
    try { const p = await AsyncStorage.getItem(K.prefs); const v = { ...P0, ...(p ? JSON.parse(p) : {}) }; prefsRef.current = v; setPrefs(v); } catch (e) { setPrefs(P0); }
    try { const f = await AsyncStorage.getItem(K.feed); if (f) { setFeed(JSON.parse(f)); } } catch (e) { /* */ }
    refresh();
  })(); }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 12000);
      const r = await fetch(FEED_URL + '?t=' + Date.now(), { signal: ctl.signal }); clearTimeout(tm);
      if (!r.ok) { throw new Error('http ' + r.status); }
      const j = await r.json();
      if (!j || !Array.isArray(j.posts)) { throw new Error('bad feed'); }
      const blog = j.page && j.page.blog;
      if (blog) {   // the website is the source of posts; the demo content disappears with the first article
        const ctl2 = new AbortController(); const tm2 = setTimeout(() => ctl2.abort(), 15000);
        const b = await fetch(blog.replace(/\/+$/, "") + "/feeds/posts/default?alt=json&max-results=60&t=" + Date.now(), { signal: ctl2.signal }); clearTimeout(tm2);
        if (!b.ok) { throw new Error("blog " + b.status); }
        const f = fromBlogger(await b.json());
        if (f.posts.length || f.stories.length) { j.posts = f.posts; j.stories = f.stories.map((s) => ({ ...s, title: catName(s.cat) })); j.page.demo = false; }
      }
      setFeed(j); setOffline(false); AsyncStorage.setItem(K.feed, JSON.stringify(j)).catch(() => {});
    } catch (e) {
      setOffline(true); setFeed((f) => f || DEMO_FEED);
    } finally { setLoading(false); }
  }, []);

  const update = useCallback((fn) => { const v = fn(prefsRef.current); prefsRef.current = v; setPrefs(v); AsyncStorage.setItem(K.prefs, JSON.stringify(v)).catch(() => {}); }, []);
  const toggle = useCallback((key, id) => update((p) => { const m = { ...p[key] }; if (m[id]) { delete m[id]; } else { m[id] = Date.now(); } return { ...p, [key]: m }; }), [update]);

  const ig = (feed && feed.page && feed.page.instagram) || DEFAULT_IG;
  const openInstagram = useCallback(() => {
    Linking.openURL('instagram://user?username=' + ig).catch(() => Linking.openURL('https://www.instagram.com/' + ig + '/'));
  }, [ig]);

  const value = useMemo(() => ({ feed: feed || null, prefs: prefs || P0, ready: !!prefs, loading, offline, refresh, update, toggle, ig, openInstagram }), [feed, prefs, loading, offline, refresh, update, toggle, ig, openInstagram]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** "منذ 5 دقائق" style relative time */
export function ago(iso) {
  const t = Date.parse(iso); if (!t) { return ''; }
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) { return 'الآن'; }
  const m = Math.floor(s / 60); if (m < 60) { return 'منذ ' + (m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتين' : m + (m <= 10 ? ' دقائق' : ' دقيقة')); }
  const h = Math.floor(m / 60); if (h < 24) { return 'منذ ' + (h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h + (h <= 10 ? ' ساعات' : ' ساعة')); }
  const d = Math.floor(h / 24); if (d < 30) { return 'منذ ' + (d === 1 ? 'يوم' : d === 2 ? 'يومين' : d + (d <= 10 ? ' أيام' : ' يوم')); }
  return new Date(t).toLocaleDateString('ar-MA');
}
