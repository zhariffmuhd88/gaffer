// takeover.js: the 15-season career reward. A wealthy investor buys the club you manage: a huge one-off injection,
// a transfer budget four times bigger every season (+300%), more for wages, upgraded facilities and a renovated
// stadium. The new owners expect to win. Investors are fictional. Loaded after chem.js.

const TKO = [
  { k: 'fund', name: 'Al-Noor Sports Investment', who: 'a Gulf sovereign wealth fund', cash: 700, wb: 1.6, com: 25, txt: 'Deepest pockets. Big commercial deals follow, and they want a world-famous club.' },
  { k: 'bil', name: 'Aurum Northern Holdings', who: 'a commodities billionaire', cash: 500, wb: 1.9, com: 10, txt: 'Spends big on wages and stars. Impatient: expects trophies straight away.' },
  { k: 'pe', name: 'Meridian Sports Partners', who: 'a private-equity consortium', cash: 350, wb: 1.35, com: 45, txt: 'Grows the business: the largest commercial boost every season. A little more patient.' }
];
REWARDS.push({ id: 'takeover', need: ['seasons', 15], name: 'Club takeover', desc: 'A wealthy investor buys your club: a huge cash injection, a transfer budget four times bigger every season (+300%), more for wages, upgraded facilities and a renovated stadium. The new owners expect to win.' });
function tkoOf(tid) { const t = T(tid); return t && t.tko ? Object.assign({}, TKO.find(x => x.k === t.tko.k) || TKO[0], t.tko) : null; }
function tkoChoose() {
  UI.modal = `<div class="hol"><div class="band"><span>Club takeover</span><button class="x" data-a="close">✕</button></div><div class="mc">
  <p style="margin-top:0">Three groups want to buy ${esc(tName(G.user, false))}. Every one of them makes your transfer budget four times bigger every season (+300%), upgrades the training ground and academy, and renovates the stadium. Choose who takes over:</p>
  ${TKO.map(o => `<div class="relbox"><b>${esc(o.name)}</b> <span class="dim">· ${esc(o.who)} (fictional)</span><div class="dim" style="font-size:13px;margin-top:3px">${esc(o.txt)}</div><div style="font-size:13px;margin-top:4px">${money(o.cash)} now · wages +${Math.round((o.wb - 1) * 100)}% · commercial +${money(o.com)} a season</div><button class="btn pri" style="margin-top:6px" data-a="tkogo" data-v="${o.k}">Accept ${esc(o.name)}</button></div>`).join('')}
  <p class="dim" style="font-size:12.5px">The investors are fictional. The takeover belongs to the club: if you leave, the club keeps its owners.</p></div></div>`;
  render();
}
function tkoApply(k) {
  const o = TKO.find(x => x.k === k); const t = T(G.user); if (!o || !t || t.tko) return 'Not available.';
  t.tko = { k, d: G.date, y: G.year, ref: Math.round(Math.max(100, t.bal) + o.cash * 0.3) };   // ref: the club's own wealth, so budgets do not snowball
  const tb0 = t.tb; const base = Math.max(tb0, Math.round(t.tko.ref * .45 + (t.rep - 60) * .8)); t.bal += o.cash; t.tb = Math.round(base * 4); t.bal += Math.max(0, t.tb - tb0); t.wb = Math.round(t.wb * o.wb * 10) / 10;
  try { ensureStadium(G.user); t.fac.tr = clamp((t.fac.tr || 10) + 6, 1, 20); t.fac.yth = clamp((t.fac.yth || 10) + 6, 1, 20); } catch (e) { }
  t.scond = Math.max(t.scond || 0, 92); t.rep = clamp(t.rep + 4, 40, 96);
  G.fans = clamp((G.fans ?? 60) + 15, 0, 100); G.board = clamp(Math.max(G.board ?? 60, 80), 0, 100);
  try { if (typeof chemOf === 'function') t.chemD = null; } catch (e) { }
  news('Takeover', `${o.name}, backed by ${o.who}, complete their takeover of ${t.name}. ${G.mgr} is given a transfer budget of ${money(t.tb)}.`, G.user);
  msg('Takeover complete', `${o.name} now own ${t.name}. ${money(o.cash)} has gone into the club, your transfer budget is ${money(t.tb)} (four times what it was) and will be four times bigger every season, and the wage budget is ${wageStr(t.wb)}. The training ground and academy have been upgraded and ${t.stadium} will be renovated. The new owners expect to ${boardTarget(G.user).txt}.`);
  G.rw = G.rw || {}; G.rw.takeover = G.date; autosave();
  return `${o.name} take over ${t.short || t.name}.`;
}
const _rrTko = rwRedeem;
rwRedeem = function (id) {
  if (id !== 'takeover') return _rrTko(id);
  const c = career(); const r = REWARDS.find(x => x.id === id); if (!rwHave(c, r.need)) return 'Not unlocked yet.'; if (rwUsed(id)) return 'Already redeemed in this save.';
  const t = T(G.user); if (!t || t.nat) return 'You need a club to redeem this reward.'; if (t.tko) return 'Your club already has rich owners.';
  setTimeout(tkoChoose, 0); return 'Choose the new owners.';
};
// every season: the owners fund a transfer budget four times bigger, plus the commercial boost
const _seTko = seasonEnd;
seasonEnd = function () {
  const r = _seTko.apply(this, arguments);
  try { for (const tid of fullTeams()) { const t = T(tid), o = tkoOf(tid); if (!o) continue; const base = Math.max(5, Math.round(Math.min(t.bal, o.ref || t.bal) * .45 + (t.rep - 60) * .8)); t.tb = base * 4; t.bal += t.tb - base + o.com; t.wb = Math.round(t.wb * o.wb * 10) / 10; t.fin.in.com = (t.fin.in.com || 0) + o.com; if (tid === G.user) msg('Owners fund the new season', `${o.name} have funded a transfer budget of ${money(t.tb)} (four times the normal amount) and a wage budget of ${wageStr(t.wb)}. Commercial deals add ${money(o.com)}.`); } } catch (e) { console.error(e); }
  return r;
};
// rich owners expect to win
const _btTko = boardTarget;
boardTarget = function (tid) {
  const b = _btTko(tid); const id = tid || G.user; const o = tkoOf(id); if (!o) return b;
  const d = divOf(id); if (d === 'CH' || d === 'LO' || d === 'SD' || d === 'SB') return { pos: Math.min(b.pos, 2), txt: 'win promotion' };
  const pos = o.k === 'pe' ? Math.min(b.pos, 4) : o.k === 'bil' ? 1 : Math.min(b.pos, 2);
  return { pos, txt: pos === 1 ? 'win the league' : `finish in the top ${pos}` };
};
// the old owners' troubles are over (e.g. Manchester United's protests)
if (typeof clubTrait === 'function') { const _ctTko = clubTrait; clubTrait = function (tid) { const t = T(tid); if (t && t.tko) return null; return _ctTko(tid); }; }
// the owners on the board screen
const _sbTko = scrClubBoard;
scrClubBoard = function () { const s = _sbTko(); try { const o = tkoOf(G.user); if (o) return `<div class="box pad" style="margin-top:10px;border-color:var(--yel)"><label class="lb">Owners</label><b>${esc(o.name)}</b> <span class="dim">· ${esc(o.who)} · since ${esc(dShort(o.d))} ${o.d.slice(0, 4)}</span><div class="dim" style="font-size:13px">Transfer budget four times bigger every season · wages +${Math.round((o.wb - 1) * 100)}% · commercial +${money(o.com)} a season. Target: ${esc(boardTarget().txt)}.</div></div>` + s; } catch (e) { } return s; };
ACT.tkogo = (v) => { const m = tkoApply(v); UI.modal = null; toast(m); render(); };
