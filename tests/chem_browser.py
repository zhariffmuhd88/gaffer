# Team chemistry, stadium condition and Manchester United's situation. python3 tests/chem_browser.py OUT_DIR
import asyncio, pathlib, sys
from playwright.async_api import async_playwright

out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.'); out.mkdir(parents=True, exist_ok=True)
html = pathlib.Path('gaffer.html').read_text()
w = out / 'wrap_chem.html'
w.write_text('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' + html + '</body></html>')
BAD = []
def check(tag, ok, msg):
    print(tag, 'ok  ' if ok else 'FAIL', msg)
    if not ok: BAD.append(tag + ' ' + msg)

async def run(p, vw, tag, club):
    b = await p.chromium.launch(); pg = await b.new_page(viewport=vw)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    await pg.goto('file://' + str(w.resolve())); await pg.wait_for_timeout(600)
    await pg.click(f'[data-v="{club}"]'); await pg.click('[data-a="start"]'); await pg.wait_for_timeout(200)
    await pg.evaluate("()=>{UI.modal=null;UI.scr='dyn';render()}"); await pg.wait_for_timeout(150)
    r = await pg.evaluate("()=>{const pl=fullTeams().filter(t=>divOf(t)==='PL');const avg=pl.reduce((a,t)=>a+chemOf(t),0)/pl.length;const m=T('MUN');return {mun:chemOf('MUN'),avg:Math.round(avg),rep:m.rep,tr:m.fac.tr,sc:m.scond,bal:m.bal,parts:chemParts('MUN').parts.map(x=>x[1]).join(' | '),panel:!!document.querySelector('main .bar')&&/team chemistry/i.test(document.querySelector('main').innerText)}}")
    check(tag, r['mun'] < r['avg'] - 5 and r['rep'] <= 84 and r['tr'] <= 11 and r['sc'] <= 40 and r['bal'] <= 55 and 'ownership' in r['parts'], 'Man Utd: poor chemistry, lower reputation, ageing facilities and stadium ' + str(r)[:260])
    check(tag, r['panel'], 'chemistry panel on the squad dynamics screen')
    # a match side carries the chemistry
    r = await pg.evaluate("()=>{const a=mkSide('MUN',true),b=mkSide('ARS',false);return {mun:a.chem,ars:b.chem}}")
    check(tag, r['mun'] < r['ars'], 'match sides carry chemistry ' + str(r))
    # team bonding
    c0 = await pg.evaluate("()=>chemOf(G.user)")
    await pg.click('[data-a="bond"][data-v="trip"]'); await pg.wait_for_timeout(150)
    r = await pg.evaluate("()=>({c:chemOf(G.user),txt:(UI.bondRes||{}).txt})")
    check(tag, r['c'] >= c0 + 5 and 'done' in (r['txt'] or ''), f'team-building trip lifts chemistry {c0} -> ' + str(r))
    await pg.click('[data-a="bond"][data-v="dinner"]'); await pg.wait_for_timeout(100)
    r = await pg.evaluate("()=>(UI.bondRes||{}).txt")
    check(tag, 'few weeks' in (r or ''), 'cannot do it again straight away')
    await pg.screenshot(path=str(out / f'chem_dyn_{tag}.png'), full_page=True)
    # stadium condition and renovation on the board screen
    await pg.evaluate("()=>{UI.scr='club';UI.tab.club='board';render()}"); await pg.wait_for_timeout(150)
    has = await pg.evaluate("()=>/stadium condition/i.test(document.querySelector('main').innerText)&&!!document.querySelector('[data-a=\"breq\"][data-v=\"ren\"]')")
    check(tag, has, 'stadium condition and a renovation request on the board screen')
    r = await pg.evaluate("()=>{const t=userTeam();t.scond=40;G.board=90;t.bal=500;boardRequest('ren');const B=brd();const q=B.pend.find(x=>x.k==='ren');q.due=G.date;projectsTick();const pj=B.proj.find(x=>x.k==='ren');if(pj)pj.end=G.date;projectsTick();return {ok:!!pj,sc:t.scond,msg:G.news[0].title}}")
    check(tag, r['ok'] and r['sc'] >= 75 and r['msg'] == 'Renovation finished', 'renovation approved and finished ' + str(r))
    # a run-down ground earns less on matchday
    r = await pg.evaluate("()=>{const f0=Object.values(G.fx).find(f=>f.h===G.user&&!f.r&&f.comp==='PL');const f=Object.assign({},f0,{r:[1,0],sc:[1,0]});const t=userTeam();const run=(c)=>{t.scond=c;const g0=t.fin.in.gate;postMatch(f,[]);return t.fin.in.gate-g0};return {good:run(95),bad:run(30)}}")
    check(tag, r['bad'] < r['good'], 'matchday income depends on condition ' + str(r))
    await pg.screenshot(path=str(out / f'chem_board_{tag}.png'), full_page=True)
    # Man Utd's club view mentions it
    other = 'MUN' if club != 'MUN' else 'LIV'
    await pg.evaluate(f"()=>{{UI.modal=null;clubModal('{other}')}}"); await pg.wait_for_timeout(150)
    t = await pg.evaluate("()=>(document.querySelector('.modal .chemline')||{}).innerText||''")
    check(tag, 'chemistry' in t and ('owners' in t or other != 'MUN'), f'{other} club view: chemistry' + (' and situation ' if other == 'MUN' else ' ') + t[:120])
    ov = await pg.evaluate("()=>document.documentElement.scrollWidth>innerWidth+2")
    check(tag, not ov, 'no horizontal overflow')
    check(tag, not errs, 'errors ' + str(errs[:3]))
    await b.close()

async def main():
    async with async_playwright() as p:
        await run(p, {'width': 1280, 'height': 900}, 'desk', 'ARS')
        await run(p, {'width': 390, 'height': 844}, 'phone', 'MUN')
    print('FAIL' if BAD else 'ALL OK', BAD)
    sys.exit(1 if BAD else 0)
asyncio.run(main())
