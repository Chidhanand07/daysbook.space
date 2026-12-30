// mode (light, dark, auto) and colour theme; saved with the profile and applied to the whole page
// id | name | main light, dark | second light, dark | middle light, dark | hue and strength of the neutrals | colour names
const THEMES = [
  'aubergine|Aubergine and apricot|47193f|d6a4ce|e58a4e|f0a067|a8435f|e07f93|285|1|Aubergine|Orchid|apricot',
  'ocean|Ocean and sand|0f4c75|93c5ea|cfa468|e2c18d|6c7a78|b3c0b4|210|1.1|Ocean blue|Sky blue|sand',
  'midnight|Midnight and brass|1f2f4f|a9bfe6|c2974a|dcb468|7d6a58|c0b8a4|222|1.1|Midnight blue|Pale blue|brass',
  'cobalt|Cobalt and tangerine|2340a0|a5b8f5|ea7a35|f79a5f|8b5a86|cf9cae|230|1.2|Cobalt|Periwinkle|tangerine',
  'indigo|Indigo and mint|352f7a|b9b3f2|4fae95|74cfb5|42709a|95bfd6|248|1.1|Indigo|Lavender|mint',
  'petrol|Petrol and coral|12474f|8ecad2|e27a62|f29480|7f6468|c8a7a6|188|1|Petrol|Aqua|coral',
  'forest|Forest and clay|1f4434|9fcdb4|cf7a52|e5946d|7c6a48|c2b18f|150|.8|Forest green|Sage|clay',
  'olive|Olive and mauve|454a1c|c8cd92|b8789f|d79cc0|7c5f5e|d0b5a8|70|.7|Olive|Pale olive|mauve',
  'burgundy|Burgundy and rose gold|5f1a2b|e5a3b0|cf917a|e0a892|9a4c4f|e2a5a1|345|.9|Burgundy|Rose|rose gold',
  'slate|Slate and raspberry|2f4254|acc3d8|d25f86|ee82a4|7b4f6c|cfa0bb|208|.9|Slate|Pale slate|raspberry',
  'cocoa|Cocoa and sky|4a2e22|dcb8a5|6a9fc2|8abbdb|7c7480|b3b9c0|22|.8|Cocoa|Latte|sky blue',
  'graphite|Graphite and copper|2e3136|c9ced6|c47a4e|da9065|75564a|d3b09c|220|.4|Graphite|Silver|copper',
].map((r) => { const [id, name, a, ad, b, bd, m, md, hue, sat, wa, wad, wb] = r.split('|'); return { id, name, c: [[a, b, m], [ad, bd, md]].map((q) => q.map((x) => '#' + x)), hue: +hue, sat: +sat, w: [wa, wad, wb] }; });
const NEUTRALS = '@@NEUTRALS@@'.split(' ').map((x) => { const [k, d] = x.split(':'); return [k, ['#' + k, '#' + d]]; });
let lookNow = {};
const lookGet = (k, d) => lookNow[k] || me()[k] || d;
const lookPick = () => lookGet('theme', 'light');
const themeNow = () => THEMES.find((t) => t.id === lookGet('palette', 'aubergine')) || THEMES[0];
const lookSys = () => (window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null);
const isDark = () => { const v = lookPick(), q = lookSys(); return v === 'dark' || (v === 'auto' && !!q && q.matches); };
const hexIn = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hexOut = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const blend = (a, b, k) => { const p = hexIn(a), q = hexIn(b); return hexOut(p.map((v, i) => v + (q[i] - v) * k)); };
const shade = (hex, t) => { const c = hexIn(hex).map((v) => v / 255), hi = Math.max(...c), lo = Math.min(...c), l = (hi + lo) / 2, s = Math.min(1, (hi === lo ? 0 : (hi - lo) / (1 - Math.abs(2 * l - 1))) * t.sat), a = s * Math.min(l, 1 - l); return hexOut([0, 8, 4].map((n) => { const k = (n + t.hue / 30) % 12; return (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255; })); };
const themeVars = (t, dk) => {
  const [a, b, m] = t.c[dk], [al, bl, ml] = t.c[0], W = '#ffffff', K = '#000000', hov = blend(a, W, dk ? 0.35 : 0.22), v = {};
  NEUTRALS.forEach(([k, q]) => { v['x' + k] = shade(q[dk], t); });
  return { ...v, x47193f: a, x876a82: hov, x64305f: hov, x41193a: blend(a, K, 0.08), xfffaff: dk ? blend(a, K, 0.86) : '#fdfdff', xe58a4e: b, xa8435f: m, x8a5a86: blend(a, dk ? K : W, dk ? 0.28 : 0.36), xb8622f: blend(b, K, 0.22), xc9a3c4: blend(a, dk ? K : W, dk ? 0.48 : 0.65), x94708d: blend(a, dk ? K : W, dk ? 0.24 : 0.4),
    ev: blend(bl, W, 0.6), evt: blend(bl, K, 0.8), p0: dk ? blend(al, W, 0.18) : al, p1: blend(bl, W, 0.52), p2: blend(al, W, 0.2), p3: blend(bl, W, 0.14), p4: blend(al, W, 0.8), p5: blend(al, ml, 0.4), pt4: blend(al, K, 0.5) };
};
let lookKey = '';
const look = () => {
  const el = document.documentElement, dk = isDark() ? 1 : 0, t = themeNow(), key = t.id + dk; if (key === lookKey) return; lookKey = key; el.dataset.look = dk ? 'dark' : 'light';
  const v = themeVars(t, dk); Object.keys(v).forEach((k) => { if (t === THEMES[0]) el.style.removeProperty('--' + k); else el.style.setProperty('--' + k, v[k]); });
};
const lookWords = () => { const w = themeNow().w; return [w[isDark() ? 1 : 0], w[2]]; }, capital = (s) => s[0].toUpperCase() + s.slice(1);
const linear = (h) => hexIn(h).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
look();
