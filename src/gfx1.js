// gfx1.js: high-quality 3D, Phase 1 (rendering and surfaces). Only on High quality; Low stays as it was for phones.
//  - Sharper picture: render resolution up to 2x on High, maximum texture filtering on the pitch and the stands.
//  - The pitch is drawn at twice the resolution, with a mowing sheen across the stripes, fine grain and softer lines.
//  - The crowd: rows of smooth, drawn supporters (shoulders, heads, hair, scarves, some arms up) on a 4x larger
//    texture, instead of 4-pixel blocks. Skin and hair tones are a random mix, never tied to a team or a nation.
//  - Light: a gradient sky dome and an environment map for the physically based materials, tighter, sharper shadows.
// Loaded after the 3D modules and photo.js.

const GFX1 = { on: () => typeof q3lo === 'function' && !q3lo() };
// draw any texture generator at 2x by handing it a canvas that is pre-scaled
function gfxHiRes(fn, scale) {
  return function () {
    if (!GFX1.on()) return fn.apply(this, arguments);
    const _c = cvs; let first = null;
    cvs = function (w, h) { const c = document.createElement('canvas'); c.width = w * scale; c.height = h * scale; const g = c.getContext('2d'); g.scale(scale, scale); if (!first) first = [c, g, w, h]; return [c, g]; };
    let t; try { t = fn.apply(this, arguments); } finally { cvs = _c; }
    try { if (first && t && t.image === first[0]) gfxGrass(first[0], first[2], first[3], scale); } catch (e) { }
    if (t) { t.anisotropy = 16; t.needsUpdate = true; }
    return t;
  };
}
// mowing sheen, grain and a slight vignette of wear, painted over the stripes (the lines stay crisp on top)
function gfxGrass(c, w, h, s) {
  const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const W = c.width, H = c.height;
  const sheen = g.createLinearGradient(0, 0, 0, H); sheen.addColorStop(0, 'rgba(255,255,230,.07)'); sheen.addColorStop(.5, 'rgba(0,0,0,0)'); sheen.addColorStop(1, 'rgba(0,20,0,.08)');
  g.globalCompositeOperation = 'soft-light'; g.fillStyle = sheen; g.fillRect(0, 0, W, H);
  const n = 64 * s; for (let i = 0; i < 16; i++) { const gr = g.createLinearGradient(i * n, 0, (i + 1) * n, 0); gr.addColorStop(0, i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.035)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(i * n, 0, n, H); }
  g.globalCompositeOperation = 'source-over';
  const im = g.getImageData(0, 0, W, H), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (Math.random() - .5) * 14; d[i] += v * .6; d[i + 1] += v; d[i + 2] += v * .5; } g.putImageData(im, 0, 0);
  g.restore();
}
// a stand full of drawn supporters: shoulders in shirt colours, heads, hair, some scarves and raised arms
const GFX_SKIN = ['#f1c9a5', '#e0ac85', '#c68e64', '#a26a45', '#7c4d32', '#5a3826'], GFX_HAIR = ['#1b1512', '#2e2117', '#4a3220', '#6b4a2e', '#a07a48', '#cfcfcf', '#121212'];
function gfxCrowd(W, H, rows, fill, night, shirts, seatA, seatB) {
  const [c, g] = (function () { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; })();
  g.fillStyle = seatA; g.fillRect(0, 0, W, H); const rh = H / rows, sw = rh * .42;
  const dim = night ? .72 : 1; const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255; return `rgb(${Math.round(r * k)},${Math.round(gg * k)},${Math.round(b * k)})`; };
  for (let r = 0; r < rows; r++) {
    const y = r * rh; g.fillStyle = seatB; g.fillRect(0, y + rh * .78, W, rh * .22);                     // the step edge
    const step = sw * 1.05; for (let x = sw * .6 + (r % 2) * step * .5; x < W - sw * .4; x += step * (0.92 + Math.random() * .16)) {
      if (Math.random() > fill) { g.fillStyle = shade(seatB, 1.25); g.fillRect(x - sw * .38, y + rh * .42, sw * .76, rh * .34); continue; }   // empty seat
      const sh = shirts[(Math.random() * shirts.length) | 0], cy = y + rh * .62, k = dim * (.85 + Math.random() * .2);
      g.fillStyle = shade(sh, k); g.beginPath(); g.ellipse(x, cy, sw * .46, rh * .3, 0, Math.PI, 0); g.lineTo(x + sw * .46, y + rh * .8); g.lineTo(x - sw * .46, y + rh * .8); g.fill();
      if (Math.random() < .14) { g.fillStyle = shade(shirts[(Math.random() * shirts.length) | 0], k); g.fillRect(x - sw * .4, cy - rh * .12, sw * .8, rh * .07); }   // scarf
      if (Math.random() < .07) { g.strokeStyle = shade(sh, k); g.lineWidth = sw * .16; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + sw * .3, cy - rh * .05); g.lineTo(x + sw * .42, y + rh * .02); g.stroke(); }  // an arm up
      const skin = GFX_SKIN[(Math.random() * GFX_SKIN.length) | 0]; g.fillStyle = shade(skin, dim); g.beginPath(); g.arc(x, y + rh * .3, sw * .22, 0, 7); g.fill();
      const hr = Math.random(); if (hr < .78) { g.fillStyle = GFX_HAIR[(Math.random() * GFX_HAIR.length) | 0]; g.beginPath(); g.arc(x, y + rh * .27, sw * .22, Math.PI * 1.05, Math.PI * 1.95); g.fill(); }
      else if (hr < .9) { g.fillStyle = shade(shirts[(Math.random() * shirts.length) | 0], k); g.beginPath(); g.arc(x, y + rh * .26, sw * .24, Math.PI, 0); g.fill(); }   // a bobble hat
    }
  }
  return c;
}
const _seatsTexG = seatsTex;
seatsTex = function (T3, fill, night, home) {
  if (!GFX1.on()) return _seatsTexG.apply(this, arguments);
  const shirts = [home.body, home.body, home.body, home.trim, '#e9e9e9', '#22252e', '#3b4252', home.body];
  const c = gfxCrowd(2048, 1024, 18, fill, night, shirts, night ? '#4a0910' : '#8e101a', night ? '#2c0508' : '#650b12');
  const t = new T3.CanvasTexture(c); t.wrapS = T3.RepeatWrapping; t.anisotropy = 16; return t;
};
const _crowdTexG = crowdTex;
crowdTex = function (T3, cols, fill, night) {
  if (!GFX1.on()) return _crowdTexG.apply(this, arguments);
  const c = gfxCrowd(2048, 1024, 16, fill, night, cols, night ? '#141826' : '#2a3042', night ? '#0e111b' : '#1f2433');
  const t = new T3.CanvasTexture(c); t.wrapS = T3.RepeatWrapping; t.repeat.set(3, 1); t.anisotropy = 16; return t;
};
pitchTex = gfxHiRes(pitchTex, 2);
if (typeof pitchTex2 === 'function') pitchTex2 = gfxHiRes(pitchTex2, 2);
// light, sky and resolution, once the scene exists
function gfxSky(S3, wx) {
  const T3 = S3.T3, night = S3.night; const geo = new T3.SphereGeometry(520, 32, 16);
  const P = night ? ['#02040c', '#0b1230', '#141a2a'] : wx === 'rain' ? ['#4f5966', '#7e8996', '#b7bfc9'] : wx === 'snow' ? ['#7d8898', '#aab4c1', '#dde3ea'] : wx === 'cloud' || wx === 'wind' || wx === 'fog' ? ['#6a87a8', '#a6b9cc', '#dfe6ee'] : ['#4f86c8', '#a9cbe9', '#e8eef4'];
  const top = new T3.Color(P[0]), mid = new T3.Color(P[1]), bot = new T3.Color(P[2]);
  const cols = []; const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 520; const c = y > .15 ? mid.clone().lerp(top, Math.min(1, (y - .15) / .6)) : bot.clone().lerp(mid, Math.max(0, (y + .1) / .25)); cols.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new T3.Float32BufferAttribute(cols, 3));
  const m = new T3.MeshBasicMaterial({ vertexColors: true, side: T3.BackSide, fog: false }); m.userData.pbr = true; const dome = new T3.Mesh(geo, m);
  // the sky behind the stands: a vertical gradient as the background (a dome in the scene hazed the picture)
  { const [c, g] = cvs(4, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#' + top.getHexString()); gr.addColorStop(.55, '#' + mid.getHexString()); gr.addColorStop(1, '#' + bot.getHexString()); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const bt = new T3.CanvasTexture(c); try { bt.encoding = T3.sRGBEncoding; } catch (e) { } S3.scene.background = bt; }
  // a soft environment for the physically based materials, kept faint so the picture is not washed out
  try { const pm = new T3.PMREMGenerator(S3.ren); const env = new T3.Scene(); env.add(dome.clone()); S3.scene.environment = pm.fromScene(env, .04).texture; pm.dispose(); S3.envI = night ? .12 : .22; } catch (e) { }
}
function gfxEnvI(S3) { if (S3.envI == null) return; S3.scene.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m && m.isMeshStandardMaterial && m.userData.envI !== S3.envI) { m.envMapIntensity = m.transparent ? 0 : S3.envI; m.userData.envI = S3.envI; } }); }
const _p8fGfx = phase8Frame;
phase8Frame = function (S3) { _p8fGfx.apply(this, arguments); try { if (S3.p8n % 20 === 2) gfxEnvI(S3); gfxRoof(S3); } catch (e) { } };
// a camera above the roof would look through the translucent panels and trusses (a white veil): hide them then
function gfxRoof(S3) {
  if (!S3.roofObjs) { S3.roofObjs = []; S3.scene.traverse(o => { const m = o.material; if (m && !Array.isArray(m) && m.userData && m.userData.roof) S3.roofObjs.push(o); }); }
  const up = S3.cam && S3.cam.position.y > 33; if (S3.roofUp === up) return; S3.roofUp = up; for (const o of S3.roofObjs) o.visible = !up;
}
const _p8Gfx = phase8Build;
phase8Build = function (S3, LM) {
  _p8Gfx.apply(this, arguments);
  try {
    if (!S3.hq || !GFX1.on()) return;
    const wx = LM.vis.meta && LM.vis.meta.wx; gfxSky(S3, wx);
    const dpr = window.devicePixelRatio || 1; S3.ren.setPixelRatio(Math.min(2, Math.max(1.5, dpr))); S3.gfxPR = S3.ren.getPixelRatio();
    const sh = S3.sun && S3.sun.shadow; if (sh) { sh.mapSize.set(4096, 4096); Object.assign(sh.camera, { left: -62, right: 62, top: 42, bottom: -42 }); sh.camera.updateProjectionMatrix(); if (sh.map) { sh.map.dispose(); sh.map = null; } }
    if (S3.sun) { S3.sun.intensity *= 1.08; }
    gfxEnvI(S3);
    const maxA = S3.ren.capabilities.getMaxAnisotropy ? S3.ren.capabilities.getMaxAnisotropy() : 8;
    S3.scene.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m && m.map && m.map.anisotropy < maxA) { m.map.anisotropy = maxA; m.map.needsUpdate = true; } });
  } catch (e) { console.error(e); }
};
