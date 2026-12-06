# High-quality 3D, Phase 1: hi-res pitch and crowd textures, sky, sharper resolution and shadows on High; Low unchanged.
import asyncio, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from real3d import open_match, canvas_shot
from playwright.async_api import async_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
BAD = []
def check(tag, ok, msg):
    print(tag, 'ok  ' if ok else 'FAIL', msg)
    if not ok: BAD.append(tag + ' ' + msg)
async def run(p, vw, vh, tag, q):
    errs = []
    b, pg = await open_match(p, OUT, vw, vh, errs=errs)
    if q: await pg.evaluate(f"()=>{{UI.v3q='{q}';}}"); await pg.wait_for_timeout(2500)
    await pg.evaluate("()=>{const S3=UI.match.v3s;if(S3)S3.flyDone=true;}"); await pg.wait_for_timeout(1200)
    r = await pg.evaluate("""()=>{const S3=UI.match.v3s;let pitchW=0,crowdW=0;S3.scene.traverse(o=>{const m=o.material;if(!m||Array.isArray(m)||!m.map||!m.map.image)return;const w=m.map.image.width;if(o.geometry&&o.geometry.parameters&&o.geometry.parameters.width>=P3.L&&o.rotation.x<-1.5)pitchW=Math.max(pitchW,w);});
      for(const c of S3.crowd||[])crowdW=Math.max(crowdW,c.tex.image.width);return {hq:S3.hq,pr:S3.ren.getPixelRatio(),pitchW,crowdW,bgTex:!!(S3.scene.background&&S3.scene.background.isTexture),env:!!S3.scene.environment,sh:S3.sun&&S3.sun.shadow.mapSize.x}}""")
    if q == 'hi':
        check(tag, r['hq'] and r['pr'] >= 1.5 and r['pitchW'] >= 2048 and r['crowdW'] >= 2048 and r['env'] and r['sh'] == 4096, 'High: hi-res pitch and crowd, sharper resolution, environment, big shadow map ' + str(r))
    else:
        check(tag, not r['hq'] and r['pitchW'] <= 1024 and r['crowdW'] <= 512 and not r['env'], 'Low: unchanged for phones ' + str(r))
    await canvas_shot(pg, f'{OUT}/gfx1_{tag}.png')
    check(tag, not errs, 'errors ' + str(errs[:3]))
    await b.close()
async def main():
    async with async_playwright() as p:
        await run(p, 1280, 800, 'desk', 'hi')
        await run(p, 390, 844, 'phone', 'lo')
    print('FAIL' if BAD else 'ALL OK', BAD)
    sys.exit(1 if BAD else 0)
asyncio.run(main())
