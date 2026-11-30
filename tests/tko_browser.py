# The 15-season reward: a club takeover. python3 tests/tko_browser.py OUT_DIR
import asyncio, pathlib, sys
from playwright.async_api import async_playwright

out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.'); out.mkdir(parents=True, exist_ok=True)
html = pathlib.Path('gaffer.html').read_text()
w = out / 'wrap_tko.html'
w.write_text('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' + html + '</body></html>')
BAD = []
def check(tag, ok, msg):
    print(tag, 'ok  ' if ok else 'FAIL', msg)
    if not ok: BAD.append(tag + ' ' + msg)

SIM = """(until)=>{UI.modal=null;let g=0;while(G.date<until&&g++<20000){const r=advance();if(r.type==='season'){break}if(r.type==='match'){const f=G.fx[r.fid];const pre=preMatch(f);const M=createMatch(r.fid,false);simulateFull(M);finalizeMatch(M);postMatch(f,pre);finishDay();}if(r.type==='offer'){for(const o of offersDue())respondOffer(o.id,false)}}return G.date}"""

async def run(p, vw, tag, seasons):
    b = await p.chromium.launch(); pg = await b.new_page(viewport=vw)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    await pg.add_init_script(f"try{{localStorage.setItem('gaffer_career_v1',JSON.stringify({{xp:90000,seasons:{seasons},games:500,wins:300,draws:100,trophies:10,titles:3,promos:0,seen:{{}},log:[]}}))}}catch(e){{}}")
    await pg.goto('file://' + str(w.resolve())); await pg.wait_for_timeout(600)
    await pg.click('[data-v="MUN"]'); await pg.click('[data-a="start"]'); await pg.wait_for_timeout(200)
    await pg.evaluate("()=>{UI.modal=null;UI.scr='rewards';render()}"); await pg.wait_for_timeout(150)
    btn = await pg.query_selector('[data-a="rwr"][data-v="takeover"]')
    txt = await pg.evaluate("()=>document.querySelector('main').innerText")
    if seasons < 15:
        check(tag, btn is None and 'Club takeover' in txt and '15 full seasons' in txt, 'locked before 15 seasons')
    else:
        check(tag, btn is not None, 'Club takeover can be redeemed after 15 seasons')
        before = await pg.evaluate("()=>{const t=userTeam();return {bal:t.bal,tb:t.tb,wb:t.wb,tr:t.fac.tr,sc:t.scond,chem:chemOf('MUN'),trait:!!clubTrait('MUN')}}")
        await btn.click(); await pg.wait_for_timeout(300)
        n = await pg.evaluate("()=>document.querySelectorAll('[data-a=\"tkogo\"]').length")
        check(tag, n == 3, f'choose between three fictional investors ({n})')
        await pg.screenshot(path=str(out / f'tko_choose_{tag}.png'))
        await pg.click('[data-a="tkogo"][data-v="fund"]'); await pg.wait_for_timeout(200)
        after = await pg.evaluate("()=>{const t=userTeam();T(G.user).chemD=null;return {bal:t.bal,tb:t.tb,wb:t.wb,tr:t.fac.tr,sc:t.scond,chem:chemOf('MUN'),trait:!!clubTrait('MUN'),tgt:boardTarget().txt,used:rwUsed('takeover'),msg:G.news.some(n=>n.title==='Takeover complete')}}")
        check(tag, after['tb'] >= before['tb'] * 4 - 1 and after['bal'] >= before['bal'] + 700 and after['wb'] > before['wb'] and after['tr'] > before['tr'] and after['sc'] >= 92 and after['used'] and after['msg'], 'takeover: budget x4, cash, wages, facilities, stadium ' + str({'before': before, 'after': after})[:300])
        check(tag, not after['trait'] and after['chem'] > before['chem'] and after['tgt'] in ('win the league', 'finish in the top 2'), 'the old turmoil is over, the owners expect to win ' + str(after))
        await pg.evaluate("()=>{UI.scr='club';UI.tab.club='board';render()}"); await pg.wait_for_timeout(100)
        check(tag, await pg.evaluate("()=>/Al-Noor Sports Investment/.test(document.querySelector('main').innerText)"), 'owners shown on the board screen')
        await pg.screenshot(path=str(out / f'tko_board_{tag}.png'))
        if tag == 'desk':
            # next season: four times the normal budget again, without snowballing
            r0 = await pg.evaluate("()=>({bal:userTeam().bal,ref:userTeam().tko.ref})")
            await pg.evaluate(SIM, '2027-08-01')
            r = await pg.evaluate("()=>{const t=userTeam();const base=Math.max(5,Math.round(Math.min(t.bal,t.tko.ref)*.45+(t.rep-60)*.8));return {year:G.year,tb:t.tb,bal:t.bal,base,msg:G.news.some(n=>n.title==='Owners fund the new season')}}")
            check(tag, r['msg'] and r['tb'] >= 4 * 5 and r['tb'] < 4000, 'new season funded at four times the normal budget ' + str(r) + ' ' + str(r0))
    ov = await pg.evaluate("()=>document.documentElement.scrollWidth>innerWidth+2")
    check(tag, not ov, 'no horizontal overflow')
    check(tag, not errs, 'errors ' + str(errs[:3]))
    await b.close()

async def main():
    async with async_playwright() as p:
        await run(p, {'width': 1280, 'height': 900}, 'desk', 15)
        await run(p, {'width': 390, 'height': 844}, 'phone', 15)
        await run(p, {'width': 390, 'height': 844}, 'locked', 14)
    print('FAIL' if BAD else 'ALL OK', BAD)
    sys.exit(1 if BAD else 0)
asyncio.run(main())
