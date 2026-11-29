// subprom.js: reason with a player who is unhappy about his starts. Explain he is competing with better-rated players
// for his place and promise him minutes off the bench (3 appearances in the next 5 games, starts or as a sub).
// If he accepts, sub appearances count for much more when he judges his game time. Keep the promise or he is
// let down. Even without a deal, sub appearances now count a little towards game time. Loaded after sstatus.js.

function rivalsAhead(p) {
  const g = POS_GROUP[p.pos];
  return squad(G.user).filter(q => q.id !== p.id && !q.loan && POS_GROUP[q.pos] === g && q.ca > p.ca).sort((a, b) => b.ca - a.ca);
}
// starts count in full, sub appearances partly (much more once he has accepted he is competing for a place)
const _srSub = startRatio;
startRatio = function (p) {
  const n = teamGames() - (p.mi || 0); if (!(n > 0)) return null;
  const subs = Math.max(0, (p.st.a || 0) - (p.st.s || 0)); const w = p.subOk ? .6 : .25;
  return Math.min(1, ((p.st.s || 0) + w * subs) / n);
};
const _ttSub = talkTo;
talkTo = function (pid, k) {
  if (k !== 'minutes') return _ttSub(pid, k);
  const p = P(pid); if (!p || p.c !== G.user) return null;
  if (p.sprom) return { reply: 'You already promised me minutes. Let us see it happen.', cls: 'dim' };
  if (!canTalk(p)) return { reply: `${surname(p.n)} says you spoke only a few days ago.`, cls: 'dim' };
  p.lastTalk = G.date;
  const ahead = rivalsAhead(p), st = natStatus ? natStatus(p) : squadStatus(p), top = ahead[0];
  let reply, dh, dm = 0, ok = true;
  if (!ahead.length) { reply = "With respect, nobody in my position is better than me. I should be starting, not coming off the bench."; dh = -4; dm = -2; ok = false; }
  else if ((p.trust || 0) < -1) { reply = "You've broken promises before. Show me the minutes first."; dh = 1; ok = false; }
  else if (st === 'key' && top.ca - p.ca <= 2) { reply = `${surname(top.n)} is not that much better than me. Minutes off the bench is not enough for a player like me.`; dh = -3; ok = false; }
  else if (p.age <= 23 || top.ca - p.ca >= 5) { reply = `I know ${surname(top.n)} is ahead of me right now. If I get real minutes, I'll be patient and keep pushing.`; dh = 9; dm = 5; }
  else { reply = `Fair enough, ${surname(top.n)} is playing well. Give me proper minutes and I'll be ready when my chance comes.`; dh = 6; dm = 3; }
  if (ok) { p.sprom = { need: 3, of: 5, ab: p.st.a || 0, mb: teamGames(), d: G.date }; p.subOk = true; }
  setHap(p, dh); p.mor = clamp(p.mor + dm, 5, 100);
  return { reply, cls: dh > 0 ? 'grn' : dh < 0 ? 'red' : '' };
};
// offer it after he tells you he wants more starts
const _ptSub = ACT.ptalk;
ACT.ptalk = function (v, el) {
  _ptSub(v, el);
  try {
    const p = P(v); if (!p || p.sprom || !UI.talkReply || UI.talkReply.pid !== v || !UI.talkReply.html.includes('data-k="promise"') || UI.talkReply.html.includes('data-k="minutes"')) return;
    const ahead = rivalsAhead(p);
    const btn = `<button class="btn" data-a="ptalk" data-k="minutes" data-v="${v}">Explain the competition${ahead.length ? ` (${esc(surname(ahead[0].n))} is ahead of him)` : ''} and promise minutes off the bench</button>`;
    UI.talkReply.html = UI.talkReply.html.replace('<button class="btn" data-a="ptalk" data-k="fight"', btn + '<button class="btn" data-a="ptalk" data-k="fight"');
    playerModal(v);
  } catch (e) { console.error(e); }
};
// the same answer to his request in the inbox
REQ_T.play.opts.splice(1, 0, ['minutes', 'Explain the competition, promise minutes off the bench (3 appearances in 5)']);
const _arSub = answerRequest;
answerRequest = function (id, k) {
  if (k !== 'minutes') return _arSub(id, k);
  const r = reqList().find(x => x.id === id); if (!r || r.st !== 'open') return 'Already answered.';
  const p = P(r.pid); if (!p || p.c !== G.user) { r.st = 'done'; return 'He is no longer at the club.'; }
  r.st = 'done'; r.ans = k; p.lastTalk = null; const x = talkTo(p.id, 'minutes'); autosave(); return x ? x.reply : '';
};
// keeping (or breaking) the promise
function subPromWeek() {
  for (const p of squad(G.user)) {
    const s = p.sprom; if (!s) continue;
    if ((p.st.a || 0) < s.ab) { p.sprom = null; continue; }   // new season
    if (teamGames() - s.mb < s.of) continue;
    const got = (p.st.a || 0) - s.ab; p.sprom = null;
    if (got >= s.need) { setHap(p, 10); p.trust = (p.trust || 0) + 1; msg('Promise kept', `${p.n} is pleased: you promised him minutes and he got ${got} appearances in ${s.of} games. He is happy to keep competing for his place.`); }
    else { setHap(p, -18); p.trust = (p.trust || 0) - 1; p.subOk = false; msg('Promise broken', `${p.n} feels let down. You promised him minutes off the bench and he got ${got} appearance${got === 1 ? '' : 's'} in ${s.of} games.`); }
  }
}
const _wdSub = weeklyDynamics;
weeklyDynamics = function () { const r = _wdSub.apply(this, arguments); try { subPromWeek(); } catch (e) { console.error(e); } return r; };
const _cnSub = concerns;
concerns = function (p) { const out = _cnSub(p); try { if (p && p.sprom) out.push(`was promised minutes off the bench (${p.sprom.need} appearances in ${p.sprom.of} games)`); } catch (e) { } return out; };
const _hrSub = hapReasons;
hapReasons = function (p) { const r = _hrSub(p); try { if (p && p.c === G.user && p.subOk && !p.sprom) r.pos.push('Accepts he is competing with better players for his place'); } catch (e) { } return r; };
const _ctSub = completeTransfer;
completeTransfer = function (p) { const r = _ctSub.apply(this, arguments); try { if (p && p.c !== G.user) { p.sprom = null; p.subOk = false; } } catch (e) { } return r; };
