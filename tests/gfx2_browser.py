# High-quality 3D, Phase 2: detailed player bodies, fabric kits (collar, piping, cuffs, shorts stripes, sock bands,
# shorts number), PBR roughness, smoother hair and a hip/shoulder twist in the stride. Low keeps the lighter models.
import asyncio, sys, pathlib, base64
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from real3d import open_match, canvas_shot
from playwright.async_api import async_playwright
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
BAD = []
def check(tag, ok, msg):
    print(tag, 'ok  ' if ok else 'FAIL', msg)
    if not ok: BAD.append(tag + ' ' + msg)
INFO = """()=>{const S3=UI.match.v3s;let n=0,verts=0,shirtW=0,bump=0,std=0,shortsNo=0,twist=0;
  for(const [,f] of S3.figs){const m=f.g.children.find(c=>c.isSkinnedMesh);if(!m)continue;n++;verts=Math.max(verts,m.geometry.attributes.position.count);
    const mt=m.material;shirtW=Math.max(shirtW,mt[0].map&&mt[0].map.image?mt[0].map.image.width:0);if(mt[0].bumpMap)bump++;if(mt[0].type==='MeshStandardMaterial')std++;
    const R=f.rig;if(R&&R.hips.children.some(c=>c.isMesh&&c.geometry.type==='PlaneGeometry'))shortsNo++;if(R&&Math.abs(R.hips.rotation.y)>.01)twist++;}
  return {hq:S3.hq,rig:!!S3.rig&&!S3.rigOff,n,verts,shirtW,bump,std,shortsNo,twist}}"""
CLOSE = """()=>{const S3=UI.match.v3s;const T3=S3.T3;let best=null;for(const [,f] of S3.figs){if(f.rig&&(!best||Math.abs(f.g.position.z)<Math.abs(best.g.position.z)))best=f;}
  const p=best.g.position;const c=new T3.PerspectiveCamera(28,16/10,.1,500);c.position.set(p.x+5.5,p.y+2.6,p.z+4.2);c.lookAt(p.x,p.y+1.35,p.z);
  const w=S3.ren.domElement.width,h=S3.ren.domElement.height;c.aspect=w/h;c.updateProjectionMatrix();S3.ren.render(S3.scene,c);return S3.ren.domElement.toDataURL('image/png');}"""
async def run(p, vw, vh, tag, q):
    errs = []
    b, pg = await open_match(p, OUT, vw, vh, errs=errs)
    await pg.evaluate(f"()=>{{UI.v3q='{q}';}}"); await pg.wait_for_timeout(3000)
    await pg.evaluate("()=>{const S3=UI.match.v3s;if(S3)S3.flyDone=true;}"); await pg.wait_for_timeout(2500)
    r = await pg.evaluate(INFO)
    if q == 'hi':
        check(tag, r['hq'] and r['rig'] and r['n'] >= 20 and r['verts'] >= 3000 and r['shirtW'] >= 512, 'High: detailed bodies and 512px fabric kits ' + str(r))
        check(tag, r['bump'] >= 20 and r['std'] >= 20, 'High: physically based fabric with a weave bump map ' + str(r))
        check(tag, r['shortsNo'] >= 18, 'High: numbers on the shorts ' + str(r))
        check(tag, r['twist'] >= 4, 'High: hips turn with the stride ' + str(r))
        for i in range(2):
            d = await pg.evaluate(CLOSE); (pathlib.Path(OUT) / f'gfx2_close{i}.png').write_bytes(base64.b64decode(d.split(',')[1])); await pg.wait_for_timeout(1500)
    else:
        check(tag, r['verts'] < 3000 and r['shirtW'] < 512, 'Low: lighter models unchanged ' + str(r))
    await canvas_shot(pg, f'{OUT}/gfx2_{tag}.png')
    check(tag, not errs, 'errors ' + str(errs[:3]))
    await b.close()
async def main():
    async with async_playwright() as p:
        await run(p, 1280, 800, 'desk', 'hi')
        await run(p, 390, 844, 'phone', 'lo')
    print('FAIL' if BAD else 'ALL OK', BAD)
    sys.exit(1 if BAD else 0)
asyncio.run(main())
