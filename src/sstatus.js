// sstatus.js: set a squad status for each of your players (Indispensable, Important, Rotation, Squad player,
// Hot prospect, Not needed). A player who accepts his status judges his game time against it, so a squad player who
// rarely plays stays content. Give him less than he thinks he deserves and he may refuse it (then he still judges
// himself by his own view of his place) until he comes round. Loaded after holiday.js.

Object.assign(STATUS_LABEL, { key: 'Indispensable', first: 'Important', rotation: 'Rotation', backup: 'Squad player', youth: 'Hot prospect', surplus: 'Not needed' });
STATUS_EXP.surplus = 0;
const SST_ORDER = ['key', 'first', 'rotation', 'backup', 'youth', 'surplus'];
const SST_RANK = { key: 5, first: 4, rotation: 3, backup: 2, youth: 2, surplus: 0 };
const SST_PLAY = { key: 'nearly every game', first: 'most games', rotation: 'about a third of games', backup: 'the odd game', youth: 'a few chances to learn', surplus: 'nothing: he is free to find a new club' };
const SST_PH = { key: 'indispensable', first: 'an important player', rotation: 'a rotation player', backup: 'a squad player', youth: 'a hot prospect', surplus: 'not needed' };
const _ssBase = squadStatus;
function natStatus(p) { return _ssBase(p); }
squadStatus = function (p) { if (p && p.c === G.user && p.sst && p.sstOk !== false) return p.sst; return _ssBase(p); };
function sstAvail(p) { return SST_ORDER.filter(k => k !== 'youth' || p.age <= 21); }
function setSquadStatus(p, k) {
  if (!p || p.c !== G.user || !STATUS_LABEL[k]) return null; if (p.sst === k && p.sstOk !== false) return { txt: `That is already his status.`, cls: 'dim' };
  const nat = natStatus(p); const gap = SST_RANK[nat] - SST_RANK[k]; const L = STATUS_LABEL[k]; const h0 = hap(p);
  let txt, cls = 'grn', ok = true, dh = 0;
  if (k === 'surplus') { dh = -12; p.mor = clamp(p.mor - 6, 5, 100); txt = `${p.n} has been told he is not needed. He will start looking for a new club.`; cls = 'amb'; }
  else if (gap < 0) { dh = 6; txt = `${p.n} is delighted to be told he is ${SST_PH[k]}. He will expect ${SST_PLAY[k]}.`; }
  else if (gap === 0) { dh = 2; txt = `${p.n} accepts his status: ${L}.`; }
  else if (gap === 1 || (k === 'youth' && p.age <= 21)) {
    ok = p.age >= 30 || hap(p) >= 62 || hash(p.id + k + G.date) % 3 > 0; dh = ok ? -2 : -5;
    txt = ok ? `${p.n} accepts being ${SST_PH[k]}, though he would like more.` : `${p.n} does not accept being ${SST_PH[k]}. He believes he deserves more. Give him time, or talk to him.`; cls = ok ? '' : 'amb';
  } else {
    ok = p.age >= 32 && hash(p.id + k) % 2 === 0; dh = ok ? -4 : -9;
    txt = ok ? `${p.n} reluctantly accepts being ${SST_PH[k]} at this stage of his career.` : `${p.n} is angry at being made ${SST_PH[k]}. He thinks he is ${SST_PH[nat]}.`; cls = ok ? 'amb' : 'red';
  }
  p.sst = k; p.sstOk = ok; p.sstD = G.date; setHap(p, dh); autosave();
  return { txt, cls, dh: Math.round(hap(p) - h0) };
}
// weekly: refusals soften, players who outgrow their status ask for more, "not needed" players drift away
function sstWeek() {
  for (const p of squad(G.user)) {
    if (!p.sst) continue;
    if (p.sstOk === false) { if (hap(p) >= 66 || hash(p.id + G.date) % 7 === 0) { p.sstOk = true; msg('Squad status', `${p.n} has come round to being ${SST_PH[p.sst]}.`); } continue; }
    if (p.sst === 'surplus') { setHap(p, -1.2); continue; }
    const gap = SST_RANK[natStatus(p)] - SST_RANK[p.sst];
    if (gap >= 2 && !p.sstAsk) { p.sstAsk = G.date; p.sstOk = false; setHap(p, -4); msg('Squad status', `${p.n} feels he has outgrown being ${SST_PH[p.sst]} and wants a bigger role. He now sees himself as ${SST_PH[natStatus(p)]}.`); }
    if (p.sst === 'youth' && p.age > 21) { p.sst = null; p.sstOk = null; }
  }
}
const _wdSst = weeklyDynamics;
weeklyDynamics = function () { const r = _wdSst.apply(this, arguments); try { sstWeek(); } catch (e) { console.error(e); } return r; };
const _ctSst = completeTransfer;
completeTransfer = function (p) { const r = _ctSst.apply(this, arguments); try { if (p && p.c !== G.user) { p.sst = null; p.sstOk = null; p.sstAsk = null; } } catch (e) { } return r; };
// reasons on his card
const _hrSst = hapReasons;
hapReasons = function (p) {
  const r = _hrSst(p);
  try {
    if (p && p.c === G.user && p.sst) {
      const L = STATUS_LABEL[p.sst].toLowerCase();
      if (p.sst === 'surplus') r.neg.unshift('Has been told he is not needed at the club');
      else if (p.sstOk === false) r.neg.unshift(`Does not accept his status as ${L}`);
      else if (SST_RANK[p.sst] >= SST_RANK[natStatus(p)]) r.pos.unshift(`Happy with his status as ${L}`);
      else r.pos.unshift(`Accepts his role as ${L}`);
    }
  } catch (e) { }
  return r;
};
// the setting, in his player view
function sstBlock(p) {
  const cur = squadStatus(p), nat = natStatus(p); const set = p.sst;
  const state = !set ? `<span class="dim">Not set. He sees himself as <b>${esc(STATUS_LABEL[nat])}</b>.</span>` : p.sstOk === false ? `<b>${esc(STATUS_LABEL[set])}</b> <span class="red">· not accepted</span> <span class="dim">(he sees himself as ${esc(STATUS_LABEL[nat])})</span>` : `<b>${esc(STATUS_LABEL[set])}</b> <span class="grn">· accepted</span>${SST_RANK[nat] !== SST_RANK[set] ? ` <span class="dim">(he sees himself as ${esc(STATUS_LABEL[nat])})</span>` : ''}`;
  const res = UI.sstRes && UI.sstRes.pid === p.id ? `<div class="${UI.sstRes.cls}" style="font-size:13px;margin-top:6px">${esc(UI.sstRes.txt)}</div>` : '';
  return `<h2 class="sect">Squad status</h2><div class="relbox"><div>${state}</div><div class="dim" style="font-size:12.5px;margin-top:3px">He expects ${SST_PLAY[cur]}. A player who accepts his status is only unhappy if he plays less than it promises.</div><div class="row relacts">${sstAvail(p).map(k => `<button class="btn sm ${set === k ? 'pri' : ''}" data-a="pstat" data-k="${k}" data-v="${p.id}">${STATUS_LABEL[k]}</button>`).join('')}</div>${res}</div>`;
}
const _tbSst = talkBlock;
talkBlock = function (p) { const s = _tbSst(p); try { if (p && p.c === G.user) return sstBlock(p) + s; } catch (e) { console.error(e); } return s; };
ACT.pstat = (v, el) => { const p = P(v); const r = setSquadStatus(p, el.dataset.k); if (!r) return; UI.sstRes = Object.assign({ pid: v }, r); UI.talkReply = null; playerModal(v); };
