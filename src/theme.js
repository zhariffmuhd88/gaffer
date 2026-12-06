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

// ================= Phase 2: Inbox, Squad, player profile, Tactics (Modern only) =================
const thOn = () => themeGet() === 'modern';
// --- inbox: a round icon for each message by kind
const MSG_ICO = { imp: 'M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z', tr: 'M4 8h14l-3-3M20 16H6l3 3', staff: 'M8 4h8v3H8zM6 6h12v15H6zM9 11h6M9 15h6', media: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12h7M7 15h4' };
function msgIco(cat) { return `<span class="mav m-${cat}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${MSG_ICO[cat] || MSG_ICO.imp}"/></svg></span>`; }
const _scrInboxTh = scrInbox;
scrInbox = function () {
  const s = _scrInboxTh.apply(this, arguments); if (!thOn()) return s;
  return s.replace(/(<div class="mitem[^"]*" data-a="msg" data-v="(\d+)">)/g, (m, open, id) => { const n = G.news.find(x => String(x.id) === id); return open + msgIco(n && typeof msgCat === 'function' ? msgCat(n) : 'imp'); });
};
// --- squad: summary cards, rating pills, position chips
const POS_G_OF = {}; for (const k in POS_LABEL) POS_G_OF[POS_LABEL[k]] = POS_GROUP[k];
function ovrTier(v) { return v >= 85 ? 'e' : v >= 78 ? 'a' : v >= 70 ? 'b' : v >= 62 ? 'c' : 'd'; }
function posChip(lbl) { return `<span class="pchip g-${(POS_G_OF[lbl] || 'M').toLowerCase()}">${lbl}</span>`; }
const _ptTh = playerTable;
playerTable = function (list, opts) {
  const s = _ptTh.apply(this, arguments); if (!thOn()) return s;
  return s.replace(/<td class="mono">(GK|D C|D L|D R|DM|M C|AM C|AM L|AM R|F C)<\/td>/g, (m, l) => `<td>${posChip(l)}</td>`)
    .replace(/<td class="n"><b>(\d+)<\/b><\/td>/g, (m, v) => `<td class="n"><span class="ovr t-${ovrTier(+v)}">${v}</span></td>`);
};
function squadCards() {
  const sq = squad(G.user).filter(p => !p.loan || p.c === G.user); const xi = (T(G.user).tac.xi || []).map(P).filter(Boolean);
  const avg = (a, f) => a.length ? a.reduce((x, p) => x + f(p), 0) / a.length : 0;
  const card = (l, v, sub, cls) => `<div class="sqc"><label>${l}</label><b class="${cls || ''}">${v}</b><span>${sub}</span></div>`;
  const inj = sq.filter(p => p.inj > 0).length, sus = sq.filter(p => p.sus > 0).length, unh = sq.filter(p => (typeof hap === 'function' ? hap(p) : 65) < 35).length;
  return `<div class="sqcards">${card('Starting XI', Math.round(avg(xi, p => p.ca)), 'average rating')}${card('Squad', sq.length, `average age ${avg(sq, p => p.age).toFixed(1)}`)}${card('Available', sq.length - inj - sus, `${inj} injured · ${sus} suspended`, inj + sus ? 'amb' : 'grn')}${card('Morale', Math.round(avg(sq, p => p.mor)), unh ? `${unh} unhappy` : 'no one unhappy', unh ? 'amb' : '')}${card('Wage bill', wageStr(wageBill(G.user)), 'per week')}</div>`;
}
const _scrSquadTh = scrSquad;
scrSquad = function () { const s = _scrSquadTh.apply(this, arguments); if (!thOn()) return s; try { const i = s.indexOf('</small></div>'); if (i > 0) return s.slice(0, i + 14) + squadCards() + s.slice(i + 14); } catch (e) { } return s; };
// --- player profile: a hero card, key facts as tiles, attributes in three groups with a radar, section tabs
const ATT_GROUPS = { out: [['Technical', ['Crs', 'Dri', 'Fin', 'Hea', 'Lon', 'Mar', 'Pas', 'Tck']], ['Mental', ['Cre', 'Det', 'Fla', 'Pos', 'Tea']], ['Physical', ['Pac', 'Sta', 'Str']]], gk: [['Goalkeeping', ['Han', 'Ref', 'Aer', 'OvO', 'Kic', 'Pas']], ['Mental', ['Pos', 'Det', 'Tea']], ['Physical', ['Pac', 'Sta', 'Str']]] };
const RADAR = { out: [['Defending', ['Tck', 'Mar', 'Pos']], ['Attacking', ['Fin', 'Lon', 'Hea']], ['Technique', ['Pas', 'Dri', 'Crs']], ['Creativity', ['Cre', 'Fla']], ['Physical', ['Pac', 'Sta', 'Str']], ['Mental', ['Det', 'Tea']]], gk: [['Shot stopping', ['Ref', 'OvO']], ['Handling', ['Han']], ['Aerial', ['Aer']], ['Distribution', ['Kic', 'Pas']], ['Physical', ['Pac', 'Sta', 'Str']], ['Mental', ['Det', 'Tea', 'Pos']]] };
function aTier(v) { return v >= 16 ? 5 : v >= 13 ? 4 : v >= 10 ? 3 : v >= 7 ? 2 : 1; }
function thRadarSvg(a, axes) {
  const R = 70, cx = 100, cy = 92, n = axes.length; const pt = (i, r) => { const t = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; };
  const vals = axes.map(([, ks]) => ks.reduce((s, k) => s + (a[k] || 0), 0) / ks.length);
  const ring = (f) => axes.map((_, i) => pt(i, R * f).map(v => v.toFixed(1)).join(',')).join(' ');
  return `<svg class="radar" viewBox="-34 0 268 186" role="img" aria-label="Attribute radar">${[.25, .5, .75, 1].map(f => `<polygon points="${ring(f)}" class="rg"/>`).join('')}${axes.map((_, i) => { const [x, y] = pt(i, R); return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="rg"/>`; }).join('')}
  <polygon points="${vals.map((v, i) => pt(i, R * v / 20).map(q => q.toFixed(1)).join(',')).join(' ')}" class="rv"/>${axes.map(([l], i) => { const [x, y] = pt(i, R + 14); return `<text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="${x < cx - 5 ? 'end' : x > cx + 5 ? 'start' : 'middle'}">${l} ${vals[i].toFixed(0)}</text>`; }).join('')}</svg>`;
}
function ringSvg(v) { const r = 30, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, (v - 40) / 55)); return `<svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="${r}" class="rb"/><circle cx="36" cy="36" r="${r}" class="rf" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 36 36)"/></svg>`; }
function playerHero(p) {
  const a = attrs(p), own = p.c === G.user, club = T(p.c), gk = p.pos === 'GK'; const t = club || {};
  const fams = Object.entries(FAM[p.pos]).filter(([r, v]) => v >= .85).map(([r]) => ROLE_LABEL[r]).filter(x => x !== POS_LABEL[p.pos]);
  const tile = (l, v, sub, bar, cls) => `<div class="ptile"><label>${l}</label><b class="${cls || ''}">${v}</b>${bar != null ? `<div class="bar"><i style="width:${Math.max(0, Math.min(100, bar))}%"></i></div>` : ''}${sub ? `<span>${sub}</span>` : ''}</div>`;
  const groups = ATT_GROUPS[gk ? 'gk' : 'out'];
  return `<div class="phero" style="--pc1:${esc(t.c1 || '#444')};--pc2:${esc(t.c2 || '#888')}">
    <div class="pring">${ringSvg(p.ca)}<div><b>${p.ca}</b><span>OVR</span></div></div>
    <div class="pinfo"><div class="pname">${esc(p.n)}</div><div class="prow">${posChip(POS_LABEL[p.pos])}${fams.slice(0, 3).map(posChip).join('')}<span class="stars">${stars(p.ca)}</span></div>
      <div class="pmeta">${club ? tLink(p.c, true) : esc(p.c === 'FA' ? 'Free agent' : p.gone || p.c)} · ${p.age} years · ${esc(p.nat)}${p.no ? ` · No. ${p.no}` : ''}</div></div>
  </div>
  <div class="ptiles">${tile('Value', money(calcValue(p)), !own && divOf(p.c) ? `asking around ${money(askingPrice(p))}` : '')}${tile('Contract', wageStr(p.wage), `until ${p.con}`)}${tile('Condition', Math.round(p.cond) + '%', '', p.cond, condCls(p.cond))}${tile('Morale', Math.round(p.mor), '', p.mor)}${p.inj > 0 ? tile('Injury', `${Math.ceil(p.inj / 7)} wk`, esc(p.injT), null, 'red') : ''}${p.sus > 0 ? tile('Suspended', p.sus, 'match(es)', null, 'mag') : ''}</div>
  <h2 class="sect">Attributes</h2>
  <div class="pattr"><div class="pacols">${groups.map(([g, ks]) => `<div class="pagrp"><h4>${g}</h4>${ks.filter(k => a[k] != null).map(k => `<div class="parow"><span>${ATTR_NAMES[k]}</span><b class="av v${aTier(a[k])}">${a[k]}</b></div>`).join('')}</div>`).join('')}</div>${thRadarSvg(a, RADAR[gk ? 'gk' : 'out'])}</div>`;
}
const _pmTh = playerModal;
playerModal = function (pid) {
  _pmTh.apply(this, arguments); if (!thOn() || !UI.modal) return;
  try {
    const p = P(pid); if (!p) return; let s = UI.modal;
    const a0 = s.indexOf('<div class="row" style="gap:18px;align-items:flex-start">'), a1 = s.indexOf('<h2 class="sect">This season</h2>');
    if (a0 > 0 && a1 > a0) s = s.slice(0, a0) + playerHero(p) + s.slice(a1);
    let i = 0; const heads = []; s = s.replace(/<h2 class="sect"([^>]*)>([^<]+)</g, (m, at, txt) => { heads.push(txt.trim()); return `<h2 class="sect" id="pj${i++}"${at}>${txt}<`; });
    if (heads.length > 2) s = s.replace('<div class="mc">', `<div class="mc"><div class="pjump" id="pjtop"><button data-a="pjump" data-v="top">Overview</button>${heads.map((h, k) => `<button data-a="pjump" data-v="${k}">${h}</button>`).join('')}</div>`);
    UI.modal = s; render();
  } catch (e) { console.error(e); }
};
ACT.pjump = (v) => { const el = document.getElementById(v === 'top' ? 'pjtop' : 'pj' + v); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

// ================= Phase 3: phone menu, competitions, transfers, club, pop-ups (Modern only) =================
// phone: the six groups become a bottom tab bar with icons; a tap opens the group's last-used screen
const GRP_ICO = { Ghome: 'inbox', Gsquad: 'squad', Gcomp: 'comps', Gclub: 'club', Gworld: 'intl', Gme: 'mgr' };
const _navHtmlTh3 = navHtml;
navHtml = function (nav, scr) {
  const s = _navHtmlTh3(nav, scr); if (!thOn()) return s;
  return s.replace(/(<button class="ngt [^"]*" data-a="navg" data-v="(G[a-z]+)">)/g, (m, open, g) => open + navIco(GRP_ICO[g] || 'inbox'));
};
UI.lastIn = UI.lastIn || {};
const _navTh3 = ACT.nav;
ACT.nav = function (v) { try { UI.lastIn[navGroupOf(v)] = v; } catch (e) { } return _navTh3.apply(this, arguments); };
const _navgTh3 = ACT.navg;
ACT.navg = function (g) {
  if (thOn() && window.matchMedia && window.matchMedia('(max-width: 760px)').matches) {
    const grp = NAV_GROUPS.find(x => x[0] === g); const to = (UI.lastIn && UI.lastIn[g]) || (grp && grp[2][0]);
    if (to) { ACT.nav(to); UI.navM = g; render(); try { window.scrollTo({ top: 0 }); } catch (e) { } return; }
  }
  return _navgTh3.apply(this, arguments);
};
// league tables: position as a small pill, coloured by zone
const _thTbl = tableHtml;
tableHtml = function () { const s = _thTbl.apply(this, arguments); if (!thOn()) return s; return s.replace(/(<tr class="(?:me)?"><td class="n ?([^"]*)">)(\d+)(<\/td>)/g, (m, open, z, n, close) => `${open}<span class="tpos">${n}</span>${close}`); };

// ================= Phase 4: the match screen (Modern only) =================
// kit colours as CSS variables so the scoreboard, stat bars and momentum use each side's colour
const _rmTh = renderMatch;
renderMatch = function () {
  const r = _rmTh.apply(this, arguments);
  try {
    if (!thOn()) return r; const LM = UI.match; if (!LM || !LM.M) return r; const el = app().querySelector('.start'); if (!el) return r;
    const kits = LM.vis ? LM.vis.kits : kitFor(LM.M); const col = (k) => (typeof uiCol === 'function' ? uiCol(k.body) : k.body) || '#888';
    el.classList.add('mstage'); el.style.setProperty('--k0', col(kits[0])); el.style.setProperty('--k1', col(kits[1]));
  } catch (e) { }
  return r;
};
