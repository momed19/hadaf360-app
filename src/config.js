// Where the app reads the page's content. The owner's Studio publishes into this file (server phase).
export const FEED_URL = 'https://momed19.github.io/howtoai-assets/mona/feed.json';
// Fallback Instagram username — the feed's page.instagram overrides it without rebuilding the app.
export const DEFAULT_IG = 'moulatlbuzz_officiel';
export const SOUNDS = [
  { id: 'mona_signature', ar: 'توقيع مولات البوز', desc: 'رنة مميزة بأربع نغمات' },
  { id: 'mona_crystal', ar: 'كريستال', desc: 'نغمة زجاجية صافية' },
  { id: 'mona_breaking', ar: 'عاجل', desc: 'نغمتين متكررتين للأخبار العاجلة' },
  { id: 'mona_pop', ar: 'بوب', desc: 'قصيرة وخفيفة' },
  { id: 'mona_calm', ar: 'هادئ', desc: 'ناعمة وطويلة' },
];
// Server endpoint that stores device push tokens (filled in the publishing-server phase).
export const PUSH_REGISTER_URL = '';
