// protest.js: fan protests that block the team bus. Clubs in turmoil (Manchester United's ownership protests, or a
// club rock bottom on a long losing run) can have masked protesters barricade the team bus at the training ground
// on a league matchday. The manager tries to negotiate, the bus makes attempt after attempt, and if it never gets out
// the club fails to show up and the match is awarded 3-0 to the opponents. Sometimes it gets away late and the
// rattled side plays anyway. If it happens to your club you choose how to handle it. Loaded after takeover.js.

function protRoll(s) { const h = hash(String(s) + '|' + G.date + '|' + G.year); return (((h ^ (h >>> 13)) * 2654435761 >>> 0) % 1000) / 1000; }
function protRisk(tid) {
  const t = T(tid); if (!t || t.lite || t.nat || t.tko) return 0; if (t.protY === G.year) return 0;   // once a season at most
  let p = 0; const tr = typeof clubTrait === 'function' ? clubTrait(tid) : null;
  if (tr && tr.own) p += .04;
  try { const L = lgRow(tid); if (L && L.r.p >= 8) { const n = tableOf(divOf(tid)).length; const f = (L.r.form || []).slice(-5); if (L.pos >= n - 4) p *= 2; if (['PL', 'CH'].includes(L.d) && L.pos >= n - 2 && f.filter(x => x === 'L').length >= 4) p += .006; } } catch (e) { }
  if (tid === G.user && (G.fans ?? 60) < 25) p += .02;
  return p;
}
function protCheck(f) {   // decide once per fixture which side (if any) is hit
  if (!f || f.r || f.protD) return f && f.prot; f.protD = 1;
  if (!LEAGUE_COMPS.includes(f.comp)) return null;
  for (const tid of [f.h, f.a]) { const p = protRisk(tid); if (p && protRoll(f.id + tid) < p) { T(tid).protY = G.year; f.prot = { tid, out: protRoll('outcome:' + tid + ':' + f.d) < .65 ? 'forfeit' : 'delay' }; return f.prot; } }
  return null;
}
function protMgr(tid) { const t = T(tid); return (t && t.mgr) ? String(t.mgr).replace(/\s*\(caretaker\)/i, '') : 'The manager'; }
function protStory(f, tid, out) {
  const t = T(tid), opp = f.h === tid ? f.a : f.h, club = t.name, m = protMgr(tid);
  news('Protest', `Around 80 protesters in black hoods and face coverings barricade the ${club} team bus inside the club's training ground before the ${COMP_NAME[f.comp] || f.comp} match against ${tName(opp)}.`, tid);
  news('Protest', `${m} goes out to try to negotiate with the protesters. Police arrive. The team bus makes a third attempt to leave.`, tid);
  if (out === 'forfeit') {
    news('Protest', `${club} fail to arrive for the match. It is awarded 3-0 to ${tName(opp)}.`, tid);
    news('Media', `The ${club} fans responsible are set to be punished, a parody account jokes: they will be asked to attend the next three home matches.`, tid);
  } else news('Protest', `The ${club} bus finally gets away. The match kicks off late, and a rattled ${t.short || club} side has to play anyway.`, tid);
}
function protForfeit(f, tid) {
  f.r = f.h === tid ? [0, 3] : [3, 0]; f.sc = []; f.forfeit = tid; f.note = `Awarded 3-0: ${tName(tid)} failed to arrive`;
  const t = T(tid); t.bal -= 1.5; try { t.fin.out.other = (t.fin.out.other || 0) + 1.5; } catch (e) { }
  try { for (const p of squad(tid)) p.mor = clamp(p.mor - 6, 5, 100); } catch (e) { }
  if (tid === G.user) { G.board = clamp((G.board ?? 60) - 8, 0, 100); G.fans = clamp((G.fans ?? 60) - 4, 0, 100); }
  if (f.h === G.user || f.a === G.user) try { boardReact(f); } catch (e) { }
}
// AI fixtures: decided when the fixture is played
const _pfProt = playFixture;
playFixture = function (fid) {
  const f = G.fx[fid];
  try { if (f && !f.r && f.h !== G.user && f.a !== G.user) { const pr = protCheck(f); if (pr) { protStory(f, pr.tid, pr.out); if (pr.out === 'forfeit') { protForfeit(f, pr.tid); return f; } } } } catch (e) { console.error(e); }
  return _pfProt.apply(this, arguments);
};
// a delayed kick-off: the protested side is rattled for that match
let PROT_CUR = null;
const _cmProt = createMatch;
createMatch = function (fid) { const f = G.fx[fid]; PROT_CUR = f && f.prot && f.prot.out === 'delay' ? f.prot.tid : null; try { return _cmProt.apply(this, arguments); } finally { PROT_CUR = null; } };
const _msProt = mkSide;
mkSide = function (tid) { const S = _msProt.apply(this, arguments); try { if (S && PROT_CUR && tid === PROT_CUR) { S.dayF *= .9; S.protested = true; } } catch (e) { } return S; };
// your matchday: Continue first checks for a protest
function protModal(f) {
  const pr = f.prot, mine = pr.tid === G.user, opp = f.h === G.user ? f.a : f.h, m = protMgr(G.user);
  if (!mine) {   // the other side is stuck at their training ground
    protStory(f, pr.tid, pr.out); f.protShown = 1;
    if (pr.out === 'forfeit') { protForfeit(f, pr.tid); UI.modal = `<div class="hol"><div class="band"><span>Walkover!</span></div><div class="mc"><p style="margin-top:0">Protesters have barricaded the ${esc(tName(pr.tid))} team bus at their training ground. After three attempts it never gets out, and ${esc(tName(pr.tid))} fail to arrive.</p><p><b>The match is awarded 3-0 to ${esc(tName(G.user))}.</b> Three points without kicking a ball.</p><div class="row"><button class="btn pri" data-a="protok">Continue</button></div></div></div>`; }
    else UI.modal = `<div class="hol"><div class="band"><span>Delayed kick-off</span></div><div class="mc"><p style="margin-top:0">Protesters held up the ${esc(tName(pr.tid))} team bus at their training ground. It got away at the third attempt, and they arrive late and rattled. Kick-off is delayed.</p><div class="row"><button class="btn pri" data-a="protok">To the match</button></div></div></div>`;
    autosave(); render(); return;
  }
  UI.modal = `<div class="hol"><div class="band"><span>Protest at the training ground</span></div><div class="mc">
    <p style="margin-top:0">Around 80 protesters in black hoods and face coverings have barricaded the team bus inside the training ground. They want the match against ${esc(tName(opp))} called off. Police are on their way. Kick-off is getting closer.</p>
    <div style="display:grid;gap:6px"><button class="btn" style="text-align:left" data-a="protgo" data-v="talk">Go out and talk to them yourself</button><button class="btn" style="text-align:left" data-a="protgo" data-v="police">Wait for the police to clear the road</button><button class="btn warn" style="text-align:left" data-a="protgo" data-v="off">Give up: you are not getting there</button></div>
    <p class="dim" style="font-size:12.5px;margin-bottom:0">If the team fails to arrive, the match is awarded 3-0 to ${esc(tName(opp))}.</p></div></div>`;
  render();
}
const _ocProt = onContinue;
onContinue = function () {
  try { if (G && !G.sacked && !UI.modal) { const f = userFixtureOn(G.date); if (f && !f.protShown) { const pr = protCheck(f); if (pr) return protModal(f); } } } catch (e) { console.error(e); }
  return _ocProt.apply(this, arguments);
};
ACT.protgo = (v) => {
  const f = userFixtureOn(G.date); if (!f || !f.prot) { UI.modal = null; return render(); }
  const m = protMgr(G.user), roll = protRoll(f.id + v), fans = (G.fans ?? 60);
  const ok = v === 'talk' ? roll < .3 + (fans > 45 ? .15 : 0) : v === 'police' ? roll < .45 : false;
  f.protShown = 1; f.prot.out = ok ? 'delay' : 'forfeit';
  const how = v === 'talk' ? `You go out to the gates to negotiate with the protesters.` : v === 'police' ? `You keep the players on the bus and wait for the police.` : `You tell the players to get off the bus.`;
  protStory(f, G.user, f.prot.out);
  if (ok) UI.modal = `<div class="hol"><div class="band"><span>The bus gets out</span></div><div class="mc"><p style="margin-top:0">${how} At the third attempt the bus finally gets out. You arrive late, kick-off is delayed, and the players are rattled.</p><div class="row"><button class="btn pri" data-a="protok">To the match</button></div></div></div>`;
  else { protForfeit(f, G.user); UI.modal = `<div class="hol"><div class="band"><span>Failed to arrive</span></div><div class="mc"><p style="margin-top:0">${how} ${v === 'off' ? '' : 'Three attempts later the bus still has not left the training ground. '}The team never reaches the ground.</p><p><b>The match is awarded 3-0 to ${esc(tName(f.h === G.user ? f.a : f.h))}.</b> The club is fined, the board is furious, and the papers will love it.</p><p class="dim" style="font-size:12.5px">A parody account jokes that the fans responsible will be punished: they will be asked to attend the next three home matches.</p><div class="row"><button class="btn pri" data-a="protok">Continue</button></div></div></div>`; }
  autosave(); render();
};
ACT.protok = () => { UI.modal = null; render(); onContinue(); };
