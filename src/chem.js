// chem.js: team chemistry, stadium condition and club situations. Loaded after subprom.js.
//  - Chemistry (10-95, 55 is normal) for every club: new signings still settling, a long-serving core, shared
//    languages, the manager's time in the job, results and mood, unhappy players, the club's situation, and
//    team-bonding events you organise. It nudges every match: about +/-5% at the extremes.
//  - Stadium condition (0-100): ageing grounds earn less on matchdays. Ask the board for a renovation.
//  - Club situations (game estimates): Manchester United start with ownership protests, an ageing training ground
//    and a run-down stadium, a lower reputation and a tighter budget, players rated a little lower than at the start of the game, and poor chemistry.

const CLUB_TRAITS = {
  MUN: {
    chem: -12, scond: 38, fac: { tr: 11 }, own: true,
    txt: 'Fans are protesting against the owners, and the club blames the ownership for its problems. The training ground is ageing and the stadium needs work.'
  }
};
function clubTrait(tid) { return CLUB_TRAITS[tid] || null; }
// one-off adjustments for a new game and for older saves
function chemSetup() {
  if (!G || G.chemV === 1) return; G.chemV = 1; G.chem0 = G.chem0 || G.date;
  for (const tid of fullTeams()) {
    const t = T(tid); if (!t || t.lite) continue; ensureStadium(tid);
    if (t.scond == null) t.scond = clamp(62 + (hash(tid + 'sc') % 30), 40, 95);
    const tr = clubTrait(tid); if (!tr) continue;
    if (tr.scond != null) t.scond = tr.scond;
    if (tr.fac) for (const k in tr.fac) t.fac[k] = Math.min(t.fac[k] || 10, tr.fac[k]);
  }
  const m = T('MUN'); if (m && !m.chemAdj) { m.chemAdj = 1; m.rep = Math.min(m.rep, 84); for (const p of squad('MUN')) if (p.c === 'MUN' && p.ca >= 70) p.ca -= 2; m.bal = Math.min(m.bal, 55); m.tb = Math.min(m.tb || 0, 45); }
}
// ---------- chemistry ----------
function chemCore(tid) {
  const t = T(tid); const sq = squad(tid).filter(p => p.c === tid && !p.loan);
  if (tid === G.user && t.tac && t.tac.xi) { const xi = t.tac.xi.map(P).filter(Boolean); const rest = sq.filter(p => !xi.includes(p)).sort((a, b) => b.ca - a.ca); return xi.concat(rest).slice(0, 14); }
  return sq.sort((a, b) => b.ca - a.ca).slice(0, 14);
}
function chemParts(tid) {
  const t = T(tid); if (!t || t.lite) return { v: 55, parts: [] };
  const core = chemCore(tid), parts = [];
  const add = (v, txt) => { v = Math.round(v * 10) / 10; if (v) parts.push([v, txt]); };
  const fresh = core.filter(p => p.jnd && dDiff(p.jnd, G.date) < 300);
  if (fresh.length) add(-2.5 * fresh.length, `${fresh.length} regular${fresh.length === 1 ? '' : 's'} still settling in (${fresh.slice(0, 3).map(p => surname(p.n)).join(', ')}${fresh.length > 3 ? '…' : ''})`);
  const long = core.filter(p => !p.jnd || dDiff(p.jnd, G.date) >= 730).length;
  if (long >= 9) add(Math.min(4, long - 8), `A long-serving core (${long} of the regulars)`);
  const nat = {}; for (const p of core) nat[p.nat] = (nat[p.nat] || 0) + 1;
  const big = Math.max(0, ...Object.values(nat)), nN = Object.keys(nat).length;
  if (big >= 6) add(Math.min(4, big - 5), `Many share a language (${big} from ${Object.keys(nat).find(k => nat[k] === big)})`);
  if (nN >= 10) add(-(nN - 9), `A mix of ${nN} nationalities among the regulars`);
  const ms = typeof msOf === 'function' ? msOf(tid) : null; const ten = ms ? dDiff(ms.since, G.date) + (G.chem0 && ms.since <= G.chem0 ? 400 : 0) : 400;
  if (tid === G.user) { const ut = G.chemUser && G.chemUser.tid === tid ? dDiff(G.chemUser.d, G.date) : 400; if (ut < 120) add(-6, 'The players are still getting used to you'); else if (ut >= 730) add(3, 'The players know exactly what you want'); }
  else if (ten < 120) add(-6, 'A new manager the players are still getting used to'); else if (ten >= 730) add(3, 'An established manager');
  let mood = 0;
  if (tid === G.user && typeof teamSpirit === 'function') mood = clamp((teamSpirit() - 58) / 3, -6, 5);
  else { try { const L = lgRow(tid); const f = (L && L.r.form || []).slice(-5); mood = clamp(f.filter(x => x === 'W').length - f.filter(x => x === 'L').length, -5, 5); } catch (e) { } }
  if (Math.abs(mood) >= .5) add(mood, mood > 0 ? 'Good results and a happy dressing room' : 'Poor results and a gloomy dressing room');
  const unrest = tid === G.user ? core.filter(p => hap(p) < 35).length : core.filter(p => p.aiR).length;
  if (unrest) add(-2 * unrest, `${unrest} unhappy regular${unrest === 1 ? '' : 's'}`);
  const tr = clubTrait(tid); if (tr && tr.chem) add(tr.chem, tid === 'MUN' ? 'Turmoil around the club: ownership protests and constant blame' : 'Turmoil around the club');
  if (t.chemB && t.chemB.until > G.date) add(t.chemB.v, 'Team-bonding event');
  const v = clamp(Math.round(55 + parts.reduce((a, x) => a + x[0], 0)), 10, 95);
  parts.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]));
  return { v, parts };
}
function chemOf(tid) { const t = T(tid); if (!t || t.lite) return 55; if (t.chemD !== G.date || t.chemV == null) { try { t.chemV = chemParts(tid).v; t.chemD = G.date; } catch (e) { return 55; } } return t.chemV; }
function chemLabel(v) { return v >= 75 ? 'Excellent' : v >= 62 ? 'Good' : v >= 48 ? 'Average' : v >= 35 ? 'Poor' : 'Very poor'; }
function chemCls(v) { return v >= 62 ? 'grn' : v >= 48 ? '' : v >= 35 ? 'amb' : 'red'; }
function chemMult(tid) { return 1 + clamp((chemOf(tid) - 55) / 40, -1.1, 1) * 0.05; }
const _mkChem = mkSide;
mkSide = function (tid, home) { const S = _mkChem.apply(this, arguments); try { const t = T(tid); if (S && t && !t.lite) { S.chem = chemOf(tid); S.dayF *= chemMult(tid); } } catch (e) { } return S; };
// signings are dated so they can settle; a new job resets the players' familiarity with you
const _ctChem = completeTransfer;
completeTransfer = function (p) { const r = _ctChem.apply(this, arguments); try { if (p) p.jnd = G.date; } catch (e) { } return r; };
// the club you start with treats you as settled; a new job mid-game means the players have to get used to you
function chemTrackUser() { if (!G.user) return; if (!G.chemUser) G.chemUser = { tid: G.user, d: addDays(G.date, -400) }; else if (G.chemUser.tid !== G.user) G.chemUser = { tid: G.user, d: G.date }; }
// team-bonding events
const BOND = [['dinner', 'Team dinner', 0.15, 3, 30, 21], ['trip', 'Team-building trip', 0.6, 6, 60, 60], ['camp', 'Warm-weather training camp', 1.5, 9, 75, 120]];
function bondDo(k) {
  const b = BOND.find(x => x[0] === k); const t = userTeam(); if (!b || !t) return null;
  const last = G.bondD && dDiff(G.bondD, G.date) < 21; if (last) return { txt: `You organised something ${dDiff(G.bondD, G.date)} day(s) ago. Give it a few weeks.`, cls: 'dim' };
  if (k !== 'dinner' && G.bondK && G.bondK[k] && dDiff(G.bondK[k], G.date) < b[5]) return { txt: `Too soon for another ${b[1].toLowerCase()}.`, cls: 'dim' };
  if (t.bal < b[2]) return { txt: 'The club cannot afford it right now.', cls: 'red' };
  t.bal -= b[2]; t.fin.out.other = (t.fin.out.other || 0) + b[2];
  t.chemB = { v: Math.max(t.chemB && t.chemB.until > G.date ? t.chemB.v : 0, b[3]), until: addDays(G.date, b[4]) };
  G.bondD = G.date; G.bondK = G.bondK || {}; G.bondK[k] = G.date; t.chemD = null;
  for (const p of squad(G.user)) p.mor = clamp(p.mor + (k === 'camp' ? 3 : 2), 5, 100);
  autosave(); return { txt: `${b[1]} done (${money(b[2])}). Chemistry +${b[3]} for ${b[4]} days, and morale is up.`, cls: 'grn' };
}
// ---------- stadium condition ----------
function scondLabel(v) { return v >= 80 ? 'Excellent' : v >= 65 ? 'Good' : v >= 50 ? 'Tired' : v >= 35 ? 'Poor' : 'Crumbling'; }
const _pmChem = postMatch;
postMatch = function (f, pre) {
  const t = f && T(f.h); const b0 = t ? t.bal : 0; const g0 = t && t.fin ? t.fin.in.gate : 0;
  const r = _pmChem.apply(this, arguments);
  try { if (t && !t.lite && t.scond != null && t.fin) { const gate = t.fin.in.gate - g0; if (gate > 0) { const cut = gate * (1 - (0.82 + 0.18 * t.scond / 100)); t.bal -= cut; t.fin.in.gate -= cut; } } } catch (e) { }
  return r;
};
REQ.ren = { n: 'Stadium renovation', cd: 150 };
function renCost(tid) { return Math.round(T(tid).cap * 0.0006 * 10) / 10; }
const _rbChem = requestBlocked;
requestBlocked = function (k) { if (k !== 'ren') return _rbChem(k); const B = brd(); if (B.pend.some(p => p.k === k)) return 'The board is still considering your last request.'; if (B.cd[k] && B.cd[k] > G.date) return `The board will not discuss this again before ${dNice(B.cd[k], false)}.`; if (B.proj.some(p => p.tid === G.user && p.k === 'ren')) return 'The renovation is already under way.'; if ((userTeam().scond || 0) >= 90) return 'The stadium is in excellent condition.'; return null; };
const _bsChem = boardScore;
boardScore = function (k, opt) {
  const r = _bsChem(k, opt); const t = userTeam();
  try {
    if (k === 'ren') { const cost = renCost(G.user); const f = (t.bal - cost * 0.5) / Math.max(cost, 1); r.sc += clamp(f * 8, -25, 14); r.reasons.push(t.bal >= cost ? [1, `The club can afford it (${money(t.bal)} in the bank, cost ${money(cost)}).`] : [-1, `The cost of ${money(cost)} would stretch the club's finances.`]); if (t.scond < 50) { r.sc += 8; r.reasons.push([1, `The stadium is in ${scondLabel(t.scond).toLowerCase()} condition and fans are complaining.`]); } }
    const tr = clubTrait(G.user); if (tr && tr.own && ['tb', 'wb', 'tr', 'yth', 'ren', 'exp', 'new'].includes(k)) { r.sc -= 6; r.reasons.push([-1, 'The owners keep a tight grip on spending.']); }
  } catch (e) { }
  return r;
};
const _bdChem = boardDecide;
boardDecide = function (req) {
  if (req.k !== 'ren') return _bdChem(req);
  const t = userTeam(), B = brd(); const { sc, reasons } = boardScore('ren', req.opt || {}); const ok = sc >= 0; const cost = renCost(G.user); let head;
  if (ok) { B.proj.push({ k: 'ren', tid: G.user, cost, paid: 0, start: G.date, end: addMonthsD(G.date, 10), months: 10 }); head = `The board has approved a renovation of ${t.stadium} for ${money(cost)}. The work takes about ten months and the ground stays open.`; G.board = clamp(G.board + 1, 0, 100); }
  else { B.cd.ren = addDays(G.date, REQ.ren.cd); head = `The board has turned down your request (stadium renovation). They will not discuss it again before ${dNice(B.cd.ren, false)}.`; }
  B.log.unshift({ d: G.date, k: 'ren', ok, txt: REQ.ren.n }); B.log = B.log.slice(0, 30);
  msg(`Board ${ok ? 'approves' : 'rejects'}: ${REQ.ren.n}`, `${head}\n\nThe board's reasons:\n${reasons.map(([s, x]) => `${s > 0 ? '+' : s < 0 ? '−' : '·'} ${x}`).join('\n')}`);
};
const _ptChem = projectsTick;
projectsTick = function () {
  const done = brd().proj.filter(p => p.k === 'ren' && p.end <= G.date);
  _ptChem.apply(this, arguments);
  for (const p of done) { const t = T(p.tid); if (!t) continue; t.scond = clamp((t.scond || 50) + 35, 0, 100); if (p.tid === G.user) msg('Renovation finished', `${t.stadium} has been renovated. Its condition is now ${scondLabel(t.scond).toLowerCase()} (${Math.round(t.scond)}/100), and matchday income will rise.`); }
};
const _plChem = projLine;
projLine = function (p) { const s = _plChem(p); return p.k === 'ren' ? s.replace('Youth academy upgrade', 'Stadium renovation') : s; };
// weekly: grounds age slowly, chemistry is refreshed
const _wdChem = weeklyDynamics;
weeklyDynamics = function () { const r = _wdChem.apply(this, arguments); try { chemSetup(); chemTrackUser(); for (const tid of fullTeams()) { const t = T(tid); if (t && t.scond != null) t.scond = Math.max(5, t.scond - 0.06); } } catch (e) { console.error(e); } return r; };

// ---------- views ----------
function chemPanel(tid) {
  const { v, parts } = chemParts(tid); const t = T(tid); const tr = clubTrait(tid);
  return `<div class="box pad"><label class="lb">Team chemistry</label><div class="big ${chemCls(v)}">${v}</div><div class="bar"><i style="width:${v}%;background:${v >= 62 ? 'var(--grn)' : v >= 48 ? 'var(--cyan)' : v >= 35 ? 'var(--amb)' : 'var(--red)'}"></i></div><div class="dim" style="font-size:12.5px;margin-top:4px">${chemLabel(v)} · ${v >= 55 ? '+' : ''}${Math.round((chemMult(tid) - 1) * 1000) / 10}% in matches</div>
  ${parts.length ? `<ul class="rellog" style="margin-top:6px">${parts.slice(0, 6).map(([x, s]) => `<li><b class="${x > 0 ? 'grn' : 'red'}">${x > 0 ? '+' : ''}${x}</b> ${esc(s)}</li>`).join('')}</ul>` : ''}
  ${tid === G.user ? `<div class="row relacts" style="margin-top:8px">${BOND.map(([k, l, c, d, days]) => `<button class="btn sm" data-a="bond" data-v="${k}">${l} · ${money(c)} · +${d}</button>`).join('')}</div>${UI.bondRes ? `<div class="${UI.bondRes.cls}" style="font-size:13px;margin-top:6px">${esc(UI.bondRes.txt)}</div>` : ''}` : ''}
  ${tr ? `<div class="dim" style="font-size:12.5px;margin-top:6px">${esc(tr.txt)} <i>(game estimate)</i></div>` : ''}</div>`;
}
const _sdChem = scrDynamics;
scrDynamics = function () { const s = _sdChem(); try { chemSetup(); chemTrackUser(); return s.replace('<div class="grid3" style="margin-top:10px">', `<div style="margin-top:10px">${chemPanel(G.user)}</div><div class="grid3" style="margin-top:10px">`); } catch (e) { console.error(e); return s; } };
const _sbChem = scrClubBoard;
scrClubBoard = function () {
  const s = _sbChem(); try {
    chemSetup(); const t = userTeam(); const c = Math.round(t.scond ?? 75); const b = requestBlocked('ren');
    const box = `<div class="box pad"><h3 class="h3">Stadium condition</h3><div class="row" style="justify-content:space-between"><span>${esc(t.stadium)}</span><b class="mono ${c >= 65 ? 'grn' : c >= 50 ? '' : c >= 35 ? 'amb' : 'red'}">${scondLabel(c)} · ${c}/100</b></div><div class="bar"><i style="width:${c}%;background:var(--amb)"></i></div><p class="dim" style="font-size:13px">A run-down ground earns less on matchdays (up to 18% less). Renovation: +35 for ${money(renCost(G.user))}, about ten months.</p><button class="btn ${b ? '' : 'pri'}" data-a="breq" data-v="ren" ${b ? `title="${esc(b)}" disabled` : ''}>Ask the board</button>${b ? `<div class="dim" style="font-size:12px;margin-top:4px">${esc(b)}</div>` : ''}</div>`;
    return s.replace('<h2 class="sect">Budgets and facilities</h2>', `<div class="grid2" style="margin-top:10px">${box}</div><h2 class="sect">Budgets and facilities</h2>`);
  } catch (e) { console.error(e); return s; }
};
// the other club's chemistry and ground in its club view
const _cmChem = clubModal;
clubModal = function (tid) { _cmChem(tid); try { const t = T(tid); if (!UI.modal || !t || t.lite || tid === G.user || UI.modal.includes('class="chemline"')) return; chemSetup(); const v = chemOf(tid), tr = clubTrait(tid); UI.modal = UI.modal.replace('<div class="mc">', `<div class="mc"><div class="chemline dim" style="font-size:13px;margin-bottom:6px">Team chemistry <b class="${chemCls(v)}">${chemLabel(v)} (${v})</b> · stadium ${scondLabel(t.scond ?? 75).toLowerCase()}${tr ? ` · ${esc(tr.txt)} <i>(game estimate)</i>` : ''}</div>`); render(); } catch (e) { console.error(e); } };
ACT.bond = (v) => { const r = bondDo(v); if (r) UI.bondRes = r; render(); };
const _scrChem = screen;
screen = function (s) { try { if (G && G.user && G.chemV !== 1) chemSetup(); } catch (e) { console.error(e); } return _scrChem(s); };
