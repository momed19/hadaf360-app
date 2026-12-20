export const C = { bg: '#0C0A12', bg2: '#15101D', card: '#1C1526', glass: 'rgba(255,255,255,0.07)', glass2: 'rgba(255,255,255,0.12)', line: 'rgba(255,255,255,0.10)', ink: '#F5F0FA', mut: '#A89BBE', p1: '#C9305E', p2: '#7A1F6B', p3: '#F5A04E', red: '#FF3B5C', gold: '#F5C14E', green: '#16C784' };
export const GRAD = ['#5B1A8C', '#C9305E', '#F5A04E'];
export const CATS = [
  { id: 'all', ar: 'الكل' }, { id: 'breaking', ar: 'عاجل' }, { id: 'celebs', ar: 'مشاهير' }, { id: 'tiktok', ar: 'تيك توك' },
  { id: 'sport', ar: 'رياضة' }, { id: 'world', ar: 'دولي' }, { id: 'fun', ar: 'ترفيه' }, { id: 'art', ar: 'فن' },
];
export const CAT_COLORS = { breaking: ['#FF3B5C', '#B3123A'], celebs: ['#C9305E', '#7A1F6B'], tiktok: ['#25F4EE', '#FE2C55'], sport: ['#16C784', '#0B6B4A'], world: ['#3D7BFF', '#1A3A8C'], fun: ['#F5A04E', '#C9305E'], art: ['#9B5CFF', '#4B1A8C'] };
export const catName = (id) => (CATS.find((c) => c.id === id) || { ar: 'أخبار' }).ar;
