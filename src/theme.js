// theme.js: a second look for the game, "Modern" (Phase 1 of the modern UI): a dark slate interface with the club's
// colour as the accent, a clean sans-serif type, a left menu with icons, a slim top bar with a big Continue button,
// rounded cards, quiet tables and pill buttons. "Classic" (the CM 01/02 teletext look) stays the default and is one
// tap away in Game > Options. The choice is kept per device. Original design, inspired by modern management games;
// no third-party UI assets. Loaded last.

function themeGet() { try { return localStorage.getItem('gaffer.theme') === 'modern' ? 'modern' : 'classic'; } catch (e) { return 'classic'; } }
function themeApply(t) {
  const el = document.documentElement; if (!el || !el.classList) return;
  el.classList.toggle('th-modern', t === 'modern');
  if (t === 'modern') themeAccent(); else ['--acc', '--acc2', '--acc-rgb', '--acc-tx', '--acc-d'].forEach(k => el.style.removeProperty(k));
}
function themeSet(t) { try { localStorage.setItem('gaffer.theme', t); } catch (e) { } themeApply(t); }
// the club's colour as the accent: lifted if it is too dark to read, swapped for the trim if it is near white
function thHexRgb(h) { h = String(h || '').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return isNaN(n) ? [208, 16, 27] : [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function thRgbHex(r) { return '#' + r.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
function thLum(r) { const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r[0]) + .7152 * f(r[1]) + .0722 * f(r[2]); }
function themeAccent() {
  const el = document.documentElement; let c1 = '#d0101b', c2 = '#ffffff';
  try { const t = G && G.user && T(G.user); if (t) { c1 = t.c1 || c1; c2 = t.c2 || c2; } } catch (e) { }
  let r = thHexRgb(c1); if (thLum(r) > .8) r = thHexRgb(c2); if (thLum(r) > .8 || (Math.abs(r[0] - r[1]) < 14 && Math.abs(r[1] - r[2]) < 14 && thLum(r) < .05)) r = [76, 141, 255];
  let a = r.slice(); for (let i = 0; i < 12 && thLum(a) < .12; i++) a = a.map(v => v + (255 - v) * .14);
  const tx = thLum(a) > .45 ? '#0e1116' : '#ffffff'; const d = r.map(v => v * .55);
  const key = a.join(',') + tx; if (el.dataset.acc === key) return; el.dataset.acc = key;
  el.style.setProperty('--acc', thRgbHex(r)); el.style.setProperty('--acc2', thRgbHex(a)); el.style.setProperty('--acc-rgb', a.join(',')); el.style.setProperty('--acc-tx', tx); el.style.setProperty('--acc-d', thRgbHex(d));
}
const _applyThemeTh = applyTheme;
applyTheme = function (tid) {
  if (themeGet() === 'modern') { const st = document.documentElement.style; ['--band', '--band2', '--bandtx', '--yel', '--acctx', '--ink', '--panel', '--row', '--rowalt', '--line'].forEach(k => st.removeProperty(k)); return; }
  return _applyThemeTh(tid);
};
// line icons for the menu (simple original shapes, 24px grid)
const NAV_ICO = {
  inbox: 'M3 6h18v12H3zM3 7l9 6 9-6', media: 'M4 5h16v11H8l-4 4zM8 9h8M8 12h5', squad: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M17 11a2.5 2.5 0 1 0 0-5M21 20c0-2.6-1.6-4.8-4-5.6',
  tactics: 'M4 4h16v16H4zM12 4v16M4 12h4M16 12h4M7 8l2 2M15 16l2 2', train: 'M5 12h14M7 8v8M17 8v8M3 10v4M21 10v4', dyn: 'M4 19V9M10 19V5M16 19v-7M22 19H2',
  fixtures: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', table: 'M4 5h16M4 10h16M4 15h16M4 20h16M8 5v15', comps: 'M8 4h8v5a4 4 0 0 1-8 0zM6 5H4a3 3 0 0 0 4 4M18 5h2a3 3 0 0 1-4 4M12 13v4M8 20h8',
  intl: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18', transfers: 'M4 8h14l-3-3M20 16H6l3 3', finance: 'M12 3v18M16 7c0-1.7-1.8-3-4-3s-4 1.3-4 3 1.8 3 4 3 4 1.3 4 3-1.8 3-4 3-4-1.3-4-3',
  staff: 'M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM5 20c0-3.9 3.1-7 7-7s7 3.1 7 7', reports: 'M6 3h9l4 4v14H6zM9 12h6M9 16h6M9 8h3', club: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z',
  stats: 'M4 20V4M4 20h16M8 16l4-5 3 3 5-7', awards: 'M12 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM9 14l-2 7 5-3 5 3-2-7', history: 'M12 7v5l3 2M3.5 12a8.5 8.5 0 1 0 2.5-6M3 4v4h4',
  wff: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5', mgr: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.4 3.6-8 8-8s8 3.6 8 8', rel: 'M8 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 2.7-5 6-5 1.5 0 2.9.4 4 1.1M22 20c0-3-2.7-5-6-5-1.5 0-2.9.4-4 1.1',
  jobs: 'M4 8h16v12H4zM9 8V5h6v3M4 13h16', game: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  rewards: 'M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z', scout: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5'
};
const NAV_ICO_DEF = 'M5 12h14M12 5v14';
function navIco(k) { return `<svg class="nico" viewBox="0 0 24 24" aria-hidden="true"><path d="${NAV_ICO[k] || NAV_ICO_DEF}"/></svg>`; }
const _navHtmlTh = navHtml;
navHtml = function (nav, scr) {
  const s = _navHtmlTh(nav, scr); if (themeGet() !== 'modern') return s;
  return s.replace(/(<button class="[^"]*" data-a="nav" data-v="([a-z0-9]+)">)/g, (m, open, k) => open + navIco(k));
};
// render: keep the class and the accent in step with the club; tag the top bar's pieces for the modern layout
const _renderTh = render;
render = function () {
  const r = _renderTh.apply(this, arguments);
  try { const t = themeGet(); themeApply(t); } catch (e) { }
  return r;
};
// Game > Options: the theme switch
const _scrGameTh = scrGame;
scrGame = function () {
  const t = themeGet();
  return `<div class="box pad thpick" style="margin-bottom:10px"><b>Look</b> <span class="dim" style="font-size:12.5px">Classic is the CM 01/02 teletext style. Modern is a clean, dark interface in your club's colours. Kept on this device only.</span>
  <div class="seg" style="margin-top:8px"><button class="${t === 'classic' ? 'on' : ''}" data-a="theme" data-v="classic">Classic</button><button class="${t === 'modern' ? 'on' : ''}" data-a="theme" data-v="modern">Modern</button></div></div>` + _scrGameTh();
};
ACT.theme = (v) => { themeSet(v === 'modern' ? 'modern' : 'classic'); render(); };
try { themeApply(themeGet()); } catch (e) { }
