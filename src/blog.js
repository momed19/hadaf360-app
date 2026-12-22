// Turns a Blogger JSON feed into the app's post format. Shared: the website build inlines this same file.
const LABELS = {
  breaking: ['عاجل', 'breaking', 'urgent'], celebs: ['مشاهير', 'celebrities', 'celebs', 'people'], tiktok: ['تيك توك', 'تيكتوك', 'tiktok'],
  sport: ['رياضة', 'sport', 'sports'], world: ['دولي', 'عالمي', 'world', 'international'], fun: ['ترفيه', 'entertainment'], art: ['فن', 'art', 'music'],
};
const STORY = ['ستوري', 'story'], REEL = ['ريلز', 'reels', 'reel'];
const low = (s) => String(s || '').trim().toLowerCase();

export function catOf(labels) {
  const l = (labels || []).map(low);
  for (const k of Object.keys(LABELS)) { if (LABELS[k].some((n) => l.includes(n))) { return k; } }
  return 'news';
}
export function decode(s) {
  const map = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»', hellip: '…', ndash: '–', mdash: '—' };
  return String(s || '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') { const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ''; }
    return map[e.toLowerCase()] || m;
  });
}
export function toText(html) {
  return decode(String(html || '').replace(/<(script|style|iframe|video|figcaption)\b[\s\S]*?<\/\1>/gi, '').replace(/<br\s*\/?>|<\/(p|div|li|h[1-6]|blockquote|figure)>/gi, '\n').replace(/<li\b[^>]*>/gi, '• ').replace(/<[^>]+>/g, ''))
    .replace(/[ \t ]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
export function safeUrl(u) { const v = decode(u).trim().replace(/^\/\//, 'https://').replace(/^http:/i, 'https:'); return /^https:\/\/[^\s"'<>]+$/i.test(v) ? v : ''; }
export function bigImage(u) { return u.replace(/\/s\d+(-[a-z0-9-]+)?\//i, '/s1200/').replace(/=[sw]\d+(-[a-z0-9-]+)*$/i, '=s1200'); }
const attr = (html, re) => { const m = re.exec(html); return m ? safeUrl(m[1]) : ''; };

export function postOf(e) {
  const html = (e.content && e.content.$t) || (e.summary && e.summary.$t) || '';
  const labels = (e.category || []).map((c) => c.term);
  const alt = (e.link || []).find((l) => l.rel === 'alternate');
  const frame = attr(html, /<iframe\b[^>]*?\bsrc=["']((?:https?:)?\/\/www\.blogger\.com\/video[^"']+)["']/i);
  // a YouTube video counts when it is embedded, or linked from a post labelled as a reel
  const frames = (html.match(/<iframe\b[^>]*>/gi) || []).join(' '), ytSrc = labels.some((l) => REEL.includes(low(l))) ? html : frames;
  const yt = (/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|shorts\/|watch\?v=)|youtu\.be\/)([\w-]{11})/.exec(ytSrc) || [])[1];
  const video = attr(html, /<(?:video|source)\b[^>]*?\bsrc=["']([^"']+)["']/i) || attr(html, /href=["']([^"']+\.mp4(?:\?[^"']*)?)["']/i);
  const embed = video ? '' : yt ? 'https://www.youtube.com/embed/' + yt : frame;
  const thumb = e.media$thumbnail && safeUrl(e.media$thumbnail.url);
  const image = attr(html, /<img\b[^>]*?\bsrc=["']([^"']+)["']/i) || thumb || (yt ? 'https://i.ytimg.com/vi/' + yt + '/hqdefault.jpg' : '');
  const isVideo = !!(video || embed), cat = catOf(labels), img = image ? bigImage(image) : '';
  return {
    id: String(e.id.$t).split('post-').pop(), type: isVideo ? 'video' : 'news', cat, breaking: cat === 'breaking', labels,
    title: decode(e.title && e.title.$t).trim() || 'بدون عنوان', body: toText(html), img: isVideo ? '' : img, poster: isVideo ? img : '',
    video, embed, url: alt ? safeUrl(alt.href) : '', time: e.published.$t, story: labels.some((l) => STORY.includes(low(l))),
  };
}
/** Blogger feed → { posts, stories }. "ستوري" posts live 24 h as stories; without any, the newest posts fill the row. */
export function fromBlogger(json, now) {
  const all = ((json && json.feed && json.feed.entry) || []).map(postOf), t = now || Date.now();
  const posts = all.filter((p) => !p.story);
  let st = all.filter((p) => p.story && t - Date.parse(p.time) < 864e5);
  if (!st.length) { st = posts.slice(0, 8); }
  return { posts, stories: st.map((p) => ({ id: 's' + p.id, cat: p.cat, title: '', text: p.title, img: p.img || p.poster, time: p.time, postId: p.story ? '' : p.id, url: p.url })) };
}
