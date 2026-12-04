# Modern match screen: kit colours on the scoreboard and stat bars, modern controls and log; plays to full time. python3 tests/thm_browser.py OUT
import asyncio, pathlib, sys
from playwright.async_api import async_playwright

out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.'); out.mkdir(parents=True, exist_ok=True)
html = pathlib.Path('gaffer.html').read_text()
w = out / 'wrap_thm.html'
w.write_text('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' + html + '</body></html>')
OFFX = "()=>{if(typeof offersDue==='function'){for(const o of offersDue())respondOffer(o.id,false);if(UI.modal&&UI.modal.includes('class=\"offdue\"')){UI.modal=null;render()}}}"
BAD = []
def check(tag, ok, msg):
    print(tag, 'ok  ' if ok else 'FAIL', msg)
    if not ok: BAD.append(tag + ' ' + msg)

async def run(p, vw, tag):
    b = await p.chromium.launch(); pg = await b.new_page(viewport=vw)
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
    await pg.goto('file://' + str(w.resolve())); await pg.wait_for_timeout(600)
    await pg.click('[data-v="CHE"]'); await pg.click('[data-a="start"]'); await pg.wait_for_timeout(200)
    await pg.evaluate("()=>{localStorage.setItem('gaffer.theme','modern');UI.modal=null;G.ob=null;render()}")
    for i in range(30):
        await pg.evaluate(OFFX)
        if await pg.query_selector('.modal'): await pg.evaluate("()=>{UI.modal=null;render()}")
        if await pg.query_selector('[data-a="kickoff"]'): break
        await pg.click('#go'); await pg.wait_for_timeout(100)
    await pg.click('[data-a="kickoff"]'); await pg.wait_for_timeout(1200)
    if await pg.query_selector('[data-a="mview"][data-v="2d"]'): await pg.click('[data-a="mview"][data-v="2d"]'); await pg.wait_for_timeout(800)
    r = await pg.evaluate("()=>{const s=document.querySelector('.start');const cs=getComputedStyle(s);return {stage:s.classList.contains('mstage'),k0:s.style.getPropertyValue('--k0'),k1:s.style.getPropertyValue('--k1'),scoreR:getComputedStyle(document.querySelector('.score')).borderRadius,tick:getComputedStyle(document.querySelector('.ticker')).borderLeftWidth,font:getComputedStyle(document.querySelector('.score .sc')).fontFamily}}")
    check(tag, r['stage'] and r['k0'].startswith('#') and r['k1'].startswith('#') and r['scoreR'] != '0px' and 'Inter' in r['font'], 'modern scoreboard with kit colours ' + str(r))
    ov = await pg.evaluate("()=>document.documentElement.scrollWidth>innerWidth+2")
    check(tag, not ov, 'no horizontal overflow during the match')
    await pg.screenshot(path=str(out / f'thm_live_{tag}.png'))
    await pg.click('[data-a="mpanel"][data-v="subs"]'); await pg.wait_for_timeout(200)
    await pg.click('[data-a="mskip"]'); await pg.wait_for_timeout(1200)
    await pg.evaluate("()=>{try{bcClose()}catch(e){}}"); await pg.wait_for_timeout(300)
    r = await pg.evaluate("()=>({done:!!(UI.match&&UI.match.M.done),fin:!!document.querySelector('[data-a=\"mfinish\"]'),bars:document.querySelectorAll('.mstage .sbar i').length})")
    check(tag, r['done'] and r['fin'] and r['bars'] >= 8, 'full time: continue button and coloured stat bars ' + str(r))
    await pg.screenshot(path=str(out / f'thm_ft_{tag}.png'), full_page=True)
    check(tag, not errs, 'errors ' + str(errs[:3]))
    await b.close()

async def main():
    async with async_playwright() as p:
        await run(p, {'width': 1366, 'height': 860}, 'desk')
        await run(p, {'width': 390, 'height': 844}, 'phone')
    print('FAIL' if BAD else 'ALL OK', BAD)
    sys.exit(1 if BAD else 0)
asyncio.run(main())
