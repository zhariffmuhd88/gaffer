# Modern theme (Phase 1): switch in Game > Options, accent from the club, menu icons, back to Classic. python3 tests/th_browser.py OUT
import asyncio, pathlib, sys
from playwright.async_api import async_playwright

out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.'); out.mkdir(parents=True, exist_ok=True)
html = pathlib.Path('gaffer.html').read_text()
w = out / 'wrap_th.html'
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
    await pg.evaluate("()=>{UI.modal=null;UI.scr='game';render()}"); await pg.wait_for_timeout(150)
    check(tag, await pg.evaluate("()=>!document.documentElement.classList.contains('th-modern')"), 'Classic is the default')
    await pg.click('[data-a="theme"][data-v="modern"]'); await pg.wait_for_timeout(200)
    r = await pg.evaluate("()=>({cls:document.documentElement.classList.contains('th-modern'),acc:getComputedStyle(document.documentElement).getPropertyValue('--acc2').trim(),ico:document.querySelectorAll('.nav .nico').length,saved:localStorage.getItem('gaffer.theme'),font:getComputedStyle(document.body).fontFamily})")
    check(tag, r['cls'] and r['acc'].startswith('#') and r['ico'] >= 15 and r['saved'] == 'modern' and 'Inter' in r['font'], 'Modern on: accent, icons, saved, Inter ' + str(r))
    for scr in ['inbox', 'squad', 'tactics', 'table', 'club']:
        await pg.evaluate(f"()=>{{UI.modal=null;UI.scr='{scr}';render()}}"); await pg.wait_for_timeout(150)
        ov = await pg.evaluate("()=>document.documentElement.scrollWidth>innerWidth+2")
        check(tag, not ov, f'{scr}: no horizontal overflow')
        await pg.screenshot(path=str(out / f'th_{scr}_{tag}.png'))
    await pg.evaluate("()=>{UI.scr='squad';render()}")
    r = await pg.evaluate("()=>({cards:document.querySelectorAll('.sqcards .sqc').length,ovr:document.querySelectorAll('.t .ovr').length,chips:document.querySelectorAll('.t .pchip').length})")
    check(tag, r['cards'] == 5 and r['ovr'] >= 20 and r['chips'] >= 20, 'squad: summary cards, rating pills, position chips ' + str(r))
    await pg.evaluate("()=>{UI.scr='inbox';render()}")
    check(tag, await pg.evaluate("()=>document.querySelectorAll('.mitem .mav').length>=3"), 'inbox: message icons')
    await pg.evaluate("()=>{UI.scr='table';render()}")
    check(tag, await pg.evaluate("()=>document.querySelectorAll('.t .tpos').length>=20"), 'league table: position pills')
    if tag == 'phone':
        r = await pg.evaluate("()=>{const b=document.querySelector('.gnav .nghs');const rc=b.getBoundingClientRect();return {pos:getComputedStyle(b).position,bottom:Math.round(rc.bottom),h:innerHeight,icons:b.querySelectorAll('.nico').length}}")
        check(tag, r['pos'] == 'fixed' and abs(r['bottom'] - r['h']) <= 2 and r['icons'] == 6, 'phone: bottom tab bar with six icons ' + str(r))
        await pg.click('.gnav .ngt[data-v="Gclub"]'); await pg.wait_for_timeout(150)
        r1 = await pg.evaluate("()=>UI.scr")
        await pg.click('.gnav .ngt[data-v="Gsquad"]'); await pg.wait_for_timeout(150)
        await pg.click('.gnav .ngt[data-v="Gclub"]'); await pg.wait_for_timeout(150)
        check(tag, r1 == 'transfers' and await pg.evaluate("()=>UI.scr") == 'transfers', 'phone: a tab opens its group (first or last-used screen) ' + r1)
        await pg.evaluate("()=>toast('Hello')"); await pg.wait_for_timeout(100)
        r = await pg.evaluate("()=>{const t=document.querySelector('.toast').getBoundingClientRect();const b=document.querySelector('.gnav .nghs').getBoundingClientRect();return t.bottom<=b.top+1}")
        check(tag, r, 'phone: toasts sit above the tab bar')
    pid = await pg.evaluate("()=>squad(G.user).sort((a,b)=>b.ca-a.ca)[0].id")
    await pg.evaluate(f"()=>playerModal('{pid}')"); await pg.wait_for_timeout(150)
    r = await pg.evaluate("()=>({hero:!!document.querySelector('.modal .phero'),radar:!!document.querySelector('.modal .radar polygon.rv'),grp:document.querySelectorAll('.modal .pagrp').length,jump:document.querySelectorAll('.modal .pjump button').length,acts:!!document.querySelector('.modal [data-a=\"list\"],.modal [data-a=\"renewOpen\"]')})")
    check(tag, r['hero'] and r['radar'] and r['grp'] == 3 and r['jump'] >= 3 and r['acts'], 'player profile: hero, radar, attribute groups, section tabs, actions kept ' + str(r))
    await pg.screenshot(path=str(out / f'th_player_{tag}.png'))
    await pg.click('.modal .pjump button >> nth=2'); await pg.wait_for_timeout(500)
    await pg.screenshot(path=str(out / f'th_player2_{tag}.png'))
    await pg.evaluate("()=>{UI.modal=null;render()}")
    # survives a reload of the page
    await pg.reload(); await pg.wait_for_timeout(700)
    check(tag, await pg.evaluate("()=>document.documentElement.classList.contains('th-modern')"), 'still Modern after reloading')
    await pg.evaluate("()=>{if(window.G){UI.modal=null;UI.scr='game';render()}}")
    if await pg.query_selector('[data-a="theme"][data-v="classic"]'):
        await pg.click('[data-a="theme"][data-v="classic"]'); await pg.wait_for_timeout(150)
        check(tag, await pg.evaluate("()=>!document.documentElement.classList.contains('th-modern')&&!document.querySelector('.nav .nico')"), 'back to Classic')
    check(tag, not errs, 'errors ' + str(errs[:3]))
    await b.close()

async def main():
    async with async_playwright() as p:
        await run(p, {'width': 1366, 'height': 860}, 'desk', 'ARS')
        await run(p, {'width': 390, 'height': 844}, 'phone', 'CHE')
    print('FAIL' if BAD else 'ALL OK', BAD)
    sys.exit(1 if BAD else 0)
asyncio.run(main())
