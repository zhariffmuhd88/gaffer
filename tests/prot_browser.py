# Fan protests block the team bus: walkover 3-0 for failing to arrive, delayed kick-offs, your own choices. python3 tests/prot_browser.py OUT
import asyncio, pathlib, sys
from playwright.async_api import async_playwright

out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.'); out.mkdir(parents=True, exist_ok=True)
html = pathlib.Path('gaffer.html').read_text()
w = out / 'wrap_prot.html'
w.write_text('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' + html + '</body></html>')
OFFX = "()=>{if(typeof offersDue==='function'){for(const o of offersDue())respondOffer(o.id,false);if(UI.modal&&UI.modal.includes('class=\"offdue\"')){UI.modal=null;render()}}}"
TO_LEAGUE = """()=>{UI.modal=null;let g=0;while(g++<4000){const f=userFixtureOn(G.date);if(f&&LEAGUE_COMPS.includes(f.comp))break;const r=advance();if(r.type==='match'){const f2=G.fx[r.fid];if(LEAGUE_COMPS.includes(f2.comp))break;const pre=preMatch(f2);const M=createMatch(r.fid,false);simulateFull(M);finalizeMatch(M);postMatch(f2,pre);finishDay();}if(r.type==='offer'){for(const o of offersDue())respondOffer(o.id,false)}}const f=userFixtureOn(G.date);return f?f.id:null}"""
BAD = []
def check(tag, ok, msg):
    print(tag, 'ok  ' if ok else 'FAIL', msg)
    if not ok: BAD.append(tag + ' ' + msg)

async def start(p, vw, club):
    b = await p.chromium.launch(); pg = await b.new_page(viewport=vw); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    await pg.goto('file://' + str(w.resolve())); await pg.wait_for_timeout(600)
    await pg.click(f'[data-v="{club}"]'); await pg.click('[data-a="start"]'); await pg.wait_for_timeout(200)
    await pg.evaluate("()=>{UI.modal=null;G.ob=null;render()}")
    return b, pg, errs

async def run(p, vw, tag):
    # 1) you manage Man Utd: the bus is blocked, you give up, the match is awarded 3-0 to the opponents
    b, pg, errs = await start(p, vw, 'MUN')
    r = await pg.evaluate("()=>({mun:protRisk('MUN'),ars:protRisk('ARS')})")
    check(tag, r['mun'] > 0 and r['ars'] == 0, 'only clubs in turmoil are at risk ' + str(r))
    fid = await pg.evaluate(TO_LEAGUE)
    await pg.evaluate(f"()=>{{const f=G.fx['{fid}'];f.protD=1;f.prot={{tid:'MUN',out:'forfeit'}};UI.modal=null;UI.scr='inbox';render()}}")
    await pg.evaluate(OFFX); await pg.click('#go'); await pg.wait_for_timeout(200)
    n = await pg.evaluate("()=>document.querySelectorAll('[data-a=\"protgo\"]').length")
    check(tag, n == 3, f'protest at the training ground: three choices ({n})')
    await pg.screenshot(path=str(out / f'prot_choice_{tag}.png'))
    await pg.click('[data-a="protgo"][data-v="off"]'); await pg.wait_for_timeout(200)
    r = await pg.evaluate(f"()=>{{const f=G.fx['{fid}'];return {{r:f.r,forf:f.forfeit,home:f.h,news:G.news.filter(n=>/barricade|awarded 3-0|next three home matches/.test(n.body||n.text||n.t||'')).length,modal:(UI.modal||'').includes('awarded 3-0')}}}}")
    want = [0, 3] if r['home'] == 'MUN' else [3, 0]
    check(tag, r['r'] == want and r['forf'] == 'MUN' and r['news'] >= 3 and r['modal'], 'failed to arrive: 3-0 to the opponents, the story in the news ' + str(r))
    await pg.screenshot(path=str(out / f'prot_forfeit_{tag}.png'))
    await pg.click('[data-a="protok"]'); await pg.wait_for_timeout(300)
    r = await pg.evaluate(f"()=>({{date:G.date,others:(G.byDate[G.fx['{fid}'].d]||[]).filter(id=>!G.fx[id].r).length}})")
    check(tag, r['others'] == 0, 'the rest of the day is played ' + str(r))
    check(tag, not errs, 'errors ' + str(errs[:3])); await b.close()
    # 2) you manage Arsenal: the opponents are stuck at their training ground -> walkover; then a delayed kick-off
    b, pg, errs = await start(p, vw, 'ARS')
    fid = await pg.evaluate(TO_LEAGUE)
    await pg.evaluate(f"()=>{{const f=G.fx['{fid}'];const o=f.h==='ARS'?f.a:f.h;f.protD=1;f.prot={{tid:o,out:'forfeit'}};UI.modal=null;render()}}")
    await pg.evaluate(OFFX); await pg.click('#go'); await pg.wait_for_timeout(200)
    r = await pg.evaluate(f"()=>{{const f=G.fx['{fid}'];return {{r:f.r,home:f.h,walk:(UI.modal||'').includes('Walkover')}}}}")
    check(tag, r['walk'] and r['r'] == ([3, 0] if r['home'] == 'ARS' else [0, 3]), 'walkover: awarded 3-0 to you ' + str(r))
    await pg.click('[data-a="protok"]'); await pg.wait_for_timeout(300)
    fid = await pg.evaluate(TO_LEAGUE)
    await pg.evaluate(f"()=>{{const f=G.fx['{fid}'];const o=f.h==='ARS'?f.a:f.h;f.protD=1;f.prot={{tid:o,out:'delay'}};UI.modal=null;render()}}")
    await pg.evaluate(OFFX); await pg.click('#go'); await pg.wait_for_timeout(200)
    check(tag, await pg.evaluate("()=>(UI.modal||'').includes('Delayed kick-off')"), 'delayed kick-off notice')
    await pg.click('[data-a="protok"]'); await pg.wait_for_timeout(300)
    r = await pg.evaluate(f"()=>{{const f=G.fx['{fid}'];const o=f.h==='ARS'?f.a:f.h;PROT_CUR=null;const M=createMatch(f.id,false);const s=M.sides.find(s=>s.tid===o);return {{kick:!!document.querySelector('[data-a=\"kickoff\"]'),rattled:!!s.protested}}}}")
    check(tag, r['kick'] and r['rattled'], 'the match goes ahead with the rattled side weakened ' + str(r))
    # 3) an AI club: the fixture is awarded when it is played
    r = await pg.evaluate("()=>{const f=Object.values(G.fx).find(f=>!f.r&&LEAGUE_COMPS.includes(f.comp)&&(f.h==='MUN'||f.a==='MUN')&&f.h!=='ARS'&&f.a!=='ARS');f.protD=1;f.prot={tid:'MUN',out:'forfeit'};playFixture(f.id);return {r:f.r,home:f.h}}")
    check(tag, r['r'] == ([0, 3] if r['home'] == 'MUN' else [3, 0]), 'AI fixture awarded 3-0 when the bus never leaves ' + str(r))
    check(tag, not errs, 'errors ' + str(errs[:3])); await b.close()

async def main():
    async with async_playwright() as p:
        await run(p, {'width': 1280, 'height': 900}, 'desk')
        await run(p, {'width': 390, 'height': 844}, 'phone')
    print('FAIL' if BAD else 'ALL OK', BAD)
    sys.exit(1 if BAD else 0)
asyncio.run(main())
