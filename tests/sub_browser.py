# Reason with a player who wants more starts: promise minutes off the bench. python3 tests/sub_browser.py OUT_DIR
import asyncio, pathlib, sys
from playwright.async_api import async_playwright

out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.'); out.mkdir(parents=True, exist_ok=True)
html = pathlib.Path('gaffer.html').read_text()
w = out / 'wrap_sub.html'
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
    await pg.click('[data-v="ARS"]'); await pg.click('[data-a="start"]'); await pg.wait_for_timeout(200)
    await pg.evaluate(SIM, '2026-09-26')
    # a squad player with better players ahead of him, no starts
    pid = await pg.evaluate("""()=>{const p=squad(G.user).filter(p=>!p.loan&&p.age>=22&&p.age<=28&&['rotation','first'].includes(natStatus(p))&&rivalsAhead(p).length&&p.inj<=0).sort((a,b)=>b.ca-a.ca)[0];
      p.st.s=0;p.st.a=0;p.lastTalk=null;p.sprom=null;p.subOk=false;p.trust=0;p.hap=40;return p.id}""")
    await pg.evaluate(f"()=>{{UI.modal=null;playerModal('{pid}')}}"); await pg.wait_for_timeout(150)
    await pg.click('.modal [data-a="ptalk"][data-k="time"]'); await pg.wait_for_timeout(150)
    has = await pg.evaluate("()=>!!document.querySelector('.modal [data-a=\"ptalk\"][data-k=\"minutes\"]')")
    check(tag, has, 'after he asks for more starts, you can promise minutes off the bench')
    await pg.screenshot(path=str(out / f'sub_offer_{tag}.png'))
    h0 = await pg.evaluate(f"()=>hap(P('{pid}'))")
    if has:
        await pg.click('.modal [data-a="ptalk"][data-k="minutes"]'); await pg.wait_for_timeout(150)
    r = await pg.evaluate(f"()=>{{const p=P('{pid}');return {{prom:p.sprom,ok:p.subOk,d:hap(p)-{h0},riv:surname(rivalsAhead(p)[0].n),txt:(document.querySelector('.modal').innerText.match(/“[^”]+”/g)||[]).pop()||'',conc:concerns(p).join('; ')}}}}")
    check(tag, r['prom'] and r['ok'] and r['d'] > 0 and r['riv'] in r['txt'] and 'minutes off the bench' in r['conc'], 'he accepts, naming the player ahead of him ' + str(r)[:220])
    await pg.screenshot(path=str(out / f'sub_reply_{tag}.png'))
    # sub appearances now count for much more
    r = await pg.evaluate(f"()=>{{const p=P('{pid}');const sv=[p.st.s,p.st.a];p.st.s=0;p.st.a=3;const a=startRatio(p);p.subOk=false;const b=startRatio(p);p.subOk=true;p.st.s=sv[0];p.st.a=sv[1];return {{withDeal:a,without:b}}}}")
    check(tag, r['withDeal'] > r['without'] > 0, 'sub appearances count towards game time, more with the deal ' + str(r))
    # keep it: 3 appearances in 5 games
    r = await pg.evaluate(f"()=>{{const p=P('{pid}');p.sprom.mb=teamGames()-5;p.st.a=p.sprom.ab+3;const h=hap(p);subPromWeek();return {{d:hap(p)-h,left:!!p.sprom,msg:G.news[0].title}}}}")
    check(tag, r['d'] > 0 and not r['left'] and r['msg'] == 'Promise kept', 'promise kept ' + str(r))
    # break it
    r = await pg.evaluate("""()=>{const p=squad(G.user).filter(q=>!q.loan&&rivalsAhead(q).length&&!q.sprom&&q.age<=23)[0];p.lastTalk=null;p.trust=0;const x=talkTo(p.id,'minutes');p.sprom.mb=teamGames()-5;p.st.a=p.sprom.ab+1;const h=hap(p);subPromWeek();return {acc:!!x,d:hap(p)-h,ok:p.subOk,msg:G.news[0].title}}""")
    check(tag, r['d'] < 0 and r['ok'] is False and r['msg'] == 'Promise broken', 'promise broken ' + str(r))
    # the best player in his position will not accept it
    r = await pg.evaluate("""()=>{const p=squad(G.user).filter(q=>!q.loan&&!rivalsAhead(q).length&&POS_GROUP[q.pos]!=='G')[0];p.lastTalk=null;p.sprom=null;const x=talkTo(p.id,'minutes');return {prom:!!p.sprom,txt:x.reply}}""")
    check(tag, not r['prom'] and 'nobody in my position' in r['txt'], 'the best in his position refuses ' + str(r))
    # the same answer to a request in the inbox
    r = await pg.evaluate("""()=>{const p=squad(G.user).filter(q=>!q.loan&&rivalsAhead(q).length&&!q.sprom&&q.id!=='x').slice(-1)[0];p.trust=0;p.subOk=false;makeRequest(p,'play');const q=reqList().slice(-1)[0];const has=REQ_T.play.opts.some(o=>o[0]==='minutes');const m=answerRequest(q.id,'minutes');return {has,m,prom:!!p.sprom}}""")
    check(tag, r['has'] and r['m'] and r['prom'], 'answer an inbox request the same way ' + str(r)[:160])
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
