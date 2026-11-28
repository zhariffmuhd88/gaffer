# Squad status and no league-position moaning before the season. Run from repo root after build.py: python3 tests/sst_browser.py OUT_DIR
import asyncio, pathlib, sys
from playwright.async_api import async_playwright

out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.'); out.mkdir(parents=True, exist_ok=True)
html = pathlib.Path('gaffer.html').read_text()
w = out / 'wrap_sst.html'
w.write_text('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' + html + '</body></html>')
BAD = []
def check(tag, ok, msg):
    print(tag, 'ok  ' if ok else 'FAIL', msg)
    if not ok: BAD.append(tag + ' ' + msg)

SIM = """(until)=>{UI.modal=null;let g=0;while(G.date<until&&g++<4000){const r=advance();if(r.type==='match'){const f=G.fx[r.fid];const pre=preMatch(f);const M=createMatch(r.fid,false);simulateFull(M);finalizeMatch(M);postMatch(f,pre);finishDay();}if(r.type==='offer'){for(const o of offersDue())respondOffer(o.id,false)}}}"""

async def run(p, vw, tag):
    b = await p.chromium.launch(); pg = await b.new_page(viewport=vw)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    await pg.goto('file://' + str(w.resolve())); await pg.wait_for_timeout(600)
    await pg.click('[data-v="LEE"]'); await pg.click('[data-a="start"]'); await pg.wait_for_timeout(200)
    # pre-season: friendlies played, no league games yet
    await pg.evaluate(SIM, '2026-08-12')
    r = await pg.evaluate("()=>{const L=lgRow(G.user);const all=squad(G.user).flatMap(p=>{const x=hapReasons(p);return x.pos.concat(x.neg)});return {lg:L.r.p,friendlies:teamGames(),bad:all.filter(t=>/league|sitting|place in the/.test(t)).slice(0,3),board:boardScore('budget',{}).reasons.map(x=>x[1]).filter(t=>/The team is/.test(t))}}")
    check(tag, r['lg'] == 0 and not r['bad'] and not r['board'], 'no talk of the league position before the season ' + str(r))
    # friendlies played, but nobody complains about game time (they do not count)
    r = await pg.evaluate("()=>{const fr=Object.values(G.fx).filter(f=>f.r&&f.comp==='PSF'&&(f.h===G.user||f.a===G.user)).length;return {fr,games:teamGames(),moan:squad(G.user).filter(p=>concerns(p).includes('wants more first-team football')||hapReasons(p).neg.some(t=>/first-team football|starting ahead/.test(t))).length}}")
    check(tag, r['games'] == 0 and r['moan'] == 0, 'friendlies do not count towards game time ' + str(r))
    # the squad-status setting in his player view
    pid = await pg.evaluate("()=>squad(G.user).filter(p=>['backup','rotation'].includes(natStatus(p))&&p.age>21&&!p.loan).sort((a,b)=>a.ca-b.ca)[0].id")
    await pg.evaluate(f"()=>playerModal('{pid}')"); await pg.wait_for_timeout(150)
    n = await pg.evaluate("()=>document.querySelectorAll('.modal [data-a=\"pstat\"]').length")
    check(tag, n >= 5, f'status buttons in the player view ({n})')
    h0 = await pg.evaluate(f"()=>hap(P('{pid}'))")
    await pg.click(f'.modal [data-a="pstat"][data-k="first"]'); await pg.wait_for_timeout(150)
    r = await pg.evaluate(f"()=>{{const p=P('{pid}');return {{st:squadStatus(p),ok:p.sstOk,h:hap(p),txt:(document.querySelector('.modal .relbox')||{{}}).innerText||''}}}}")
    check(tag, r['st'] == 'first' and r['ok'] and r['h'] > h0 and 'delighted' in r['txt'], 'promotion: accepted and happier ' + str(r)[:150])
    await pg.screenshot(path=str(out / f'sst_player_{tag}.png'))
    # demote a key man by two levels: he refuses, and still judges himself by his own view
    r = await pg.evaluate("()=>{const p=squad(G.user).filter(p=>['key','first'].includes(natStatus(p))&&p.age<29).sort((a,b)=>b.ca-a.ca)[0];const x=setSquadStatus(p,'backup');return {ok:p.sstOk,st:squadStatus(p),nat:natStatus(p),neg:hapReasons(p).neg[0],txt:x.txt}}")
    check(tag, r['ok'] is False and r['st'] == r['nat'] and 'Does not accept' in (r['neg'] or ''), 'demotion refused ' + str(r)[:160])
    await pg.evaluate(SIM, '2026-09-26')
    # an accepted low status: rarely playing does not upset him the way it would without one
    r = await pg.evaluate("""()=>{const p=squad(G.user).filter(p=>natStatus(p)==='rotation'&&p.age>=22&&p.inj<=0&&!p.sst)[0];
      const save=JSON.stringify({hap:p.hap,mor:p.mor,st:p.st,sst:p.sst,sstOk:p.sstOk});const run=()=>{p.hap=60;p.mor=65;p.st=Object.assign({},p.st,{s:0});for(let i=0;i<4;i++)weeklyDynamics();return hap(p)};
      const games=teamGames();if(games<4){return {skip:true}}
      p.sst=null;p.sstOk=null;const a=run();Object.assign(p,JSON.parse(save));p.sst='backup';p.sstOk=true;const b=run();Object.assign(p,JSON.parse(save));
      return {without:a,withStatus:b,games}}""")
    check(tag, not r.get('skip') and r['withStatus'] > r['without'] + 1, 'accepted squad player who rarely plays stays happier ' + str(r))
    # not needed
    r = await pg.evaluate("()=>{const p=squad(G.user).filter(p=>!p.sst&&!p.loan&&p.age>21).sort((a,b)=>a.ca-b.ca)[0];const h0=hap(p);const x=setSquadStatus(p,'surplus');return {d:hap(p)-h0,neg:hapReasons(p).neg[0],exp:STATUS_EXP[squadStatus(p)]}}")
    check(tag, r['d'] < 0 and 'not needed' in r['neg'] and r['exp'] == 0, 'not needed ' + str(r))
    ov = await pg.evaluate("()=>document.documentElement.scrollWidth>innerWidth+2")
    check(tag, not ov, 'no horizontal overflow')
    check(tag, not errs, 'errors ' + str(errs[:3]))
    await b.close()

async def main():
    async with async_playwright() as p:
        await run(p, {'width': 1280, 'height': 900}, 'desk')
        await run(p, {'width': 390, 'height': 844}, 'phone')
    print('FAIL' if BAD else 'ALL OK', BAD)
    sys.exit(1 if BAD else 0)
asyncio.run(main())
