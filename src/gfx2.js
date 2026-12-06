// gfx2.js: high-quality 3D, Phase 2 (players). Only on High quality; Low keeps the lighter models and block figures.
//  - A smoother, more athletic body: more segments, shaped chest, shoulders (deltoids), glutes, knees and calves,
//    a jaw line and ears, a boot with a sole.
//  - Kits as fabric: a shirt texture with a collar (crew or V), side piping and hem, the club pattern redrawn at
//    4x the detail, sleeve cuffs, shorts with side stripes and a waistband, socks with bands and a turnover,
//    a fine weave that catches the light, and a small number on the shorts.
//  - Materials with their own roughness: fabric, skin, glossy boots, keeper gloves.
//  - Smoother hair (higher detail) and rounded hair shapes instead of boxes.
//  - Running looks more natural: hips and shoulders twist against each other with each stride.
// Skin tone, hair and boots still come from lookOf(p) only (never from nationality). Loaded after gfx1.js.

const GFX2 = { on: () => typeof q3lo === 'function' && !q3lo(), tex: {}, geo: null };

// ---------- the body ----------
function rigGeo2(T3) {
  const pos = [], uv = [], si = [], sw = [], idx = {};
  const SEG = 24;
  const B = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, shL: 5, uaL: 6, faL: 7, hdL: 8, shR: 9, uaR: 10, faR: 11, hdR: 12, thL: 13, snL: 14, ftL: 15, thR: 16, snR: 17, ftR: 18 };
  const vert = (x, y, z, u, v, b0, b1, w) => { pos.push(x, y, z); uv.push(u, v); si.push(b0, b1, 0, 0); sw.push(w, 1 - w, 0, 0); return pos.length / 3 - 1; };
  // rings may push their front (+x) or back out a little (fx, bx) to shape the chest, glutes and calves
  const tube = (rings, slot, capTop, capBot) => {
    const start = pos.length / 3; const L = idx[slot] = idx[slot] || [];
    rings.forEach((r, j) => { for (let i = 0; i <= SEG; i++) { const a = Math.PI + i / SEG * Math.PI * 2; const c = Math.cos(a); const bulge = c > 0 ? (r.fx || 0) * c * c : (r.bx || 0) * c * c; vert(r.c[0] + c * (r.rx + bulge), r.c[1], r.c[2] + Math.sin(a) * r.rz, i / SEG, j / (rings.length - 1), r.b[0], r.b[1], r.w); } });
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < SEG; i++) { const a = start + j * (SEG + 1) + i, b = a + SEG + 1; L.push(a, b, a + 1, a + 1, b, b + 1); }
    const cap = (r, up) => { const c = vert(r.c[0], r.c[1] + (up ? .01 : -.01), r.c[2], .5, up ? 1 : 0, r.b[0], r.b[1], r.w); const base = start + rings.indexOf(r) * (SEG + 1); for (let i = 0; i < SEG; i++) up ? L.push(base + i, c, base + i + 1) : L.push(base + i, base + i + 1, c); };
    if (capTop) cap(rings[rings.length - 1], true); if (capBot) cap(rings[0], false);
  };
  const ell = (cx, cy, cz, rx, ry, rz, b, slot, n, b1, w) => {
    const start = pos.length / 3; const L = idx[slot] = idx[slot] || []; n = n || 16;
    for (let j = 0; j <= n; j++) { const t = j / n * Math.PI, y = Math.cos(t), s = Math.sin(t); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; vert(cx + Math.cos(a) * s * rx, cy + y * ry, cz + Math.sin(a) * s * rz, i / n, 1 - j / n, b, b1 == null ? b : b1, w == null ? 1 : w); } }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = start + j * (n + 1) + i, b2 = a + n + 1; L.push(a, a + 1, b2, a + 1, b2 + 1, b2); }
  };
  const R = (y, rx, rz, b0, b1, w, x, z, fx, bx) => ({ c: [x || 0, y, z || 0], rx, rz, b: [b0, b1 == null ? b0 : b1], w: w == null ? 1 : w, fx, bx });
  // shorts (hips) with glutes, then the shirt with a chest and a tapering waist
  tube([R(.72, .2, .3, B.hips, null, 1, 0, 0, 0, .03), R(.8, .205, .305, B.hips, null, 1, 0, 0, 0, .035), R(.9, .2, .3, B.hips, null, 1, 0, 0, 0, .02), R(1.0, .19, .29, B.hips)], 'shorts', false, true);
  tube([R(.97, .19, .29, B.hips, B.spine, .6), R(1.1, .18, .278, B.spine), R(1.22, .176, .272, B.spine), R(1.34, .185, .295, B.spine, B.chest, .6, 0, 0, .01), R(1.46, .198, .325, B.spine, B.chest, .35, 0, 0, .025),
    R(1.58, .208, .35, B.chest, null, 1, 0, 0, .04), R(1.69, .21, .365, B.chest, null, 1, 0, 0, .035), R(1.79, .2, .372, B.chest, null, 1, 0, 0, .02), R(1.87, .18, .345, B.chest), R(1.93, .145, .26, B.chest), R(1.975, .095, .105, B.chest, B.neck, .5)], 'shirt', true, false);
  tube([R(1.92, .078, .08, B.neck), R(2.0, .074, .076, B.neck), R(2.07, .07, .07, B.neck, B.head, .5)], 'skin');
  ell(0, 2.235, 0, .198, .235, .182, B.head, 'skin', 24);
  ell(.07, 2.13, 0, .145, .115, .14, B.head, 'skin', 16); // jaw and chin
  for (const s of [-1, 1]) ell(-.01, 2.22, s * .18, .035, .055, .02, B.head, 'skin', 8); // ears
  for (const s of [-1, 1]) {
    const L = s < 0; const ua = L ? B.uaL : B.uaR, fa = L ? B.faL : B.faR, hd = L ? B.hdL : B.hdR, th = L ? B.thL : B.thR, sn = L ? B.snL : B.snR, ft = L ? B.ftL : B.ftR;
    const z = s * .42;
    ell(0, 1.86, s * .4, .11, .12, .1, ua, 'sleeve', 14, B.chest, .7);                                    // shoulder (deltoid)
    tube([R(1.62, .088, .084, ua, null, 1, 0, z), R(1.7, .094, .09, ua, null, 1, 0, z, .01), R(1.8, .1, .097, ua, null, 1, 0, z, .012), R(1.9, .106, .1, ua, B.chest, .75, 0, s * .4), R(1.96, .1, .09, B.chest, ua, .5, 0, s * .37)], 'sleeve', true, false);
    tube([R(1.24, .044, .044, fa, null, 1, 0, z), R(1.31, .052, .05, fa, null, 1, 0, z), R(1.4, .062, .058, fa, null, 1, 0, z, .008), R(1.5, .067, .063, fa, ua, .7, 0, z), R(1.58, .068, .064, ua, fa, .5, 0, z), R(1.68, .072, .068, ua, null, 1, 0, z)], 'fore', false, true);
    ell(.005, 1.17, z, .055, .085, .048, hd, 'hand', 10);
    ell(.045, 1.2, z + s * -.02, .022, .04, .02, hd, 'hand', 6); // thumb
    const zl = s * .14;
    tube([R(.68, .128, .132, th, null, 1, 0, zl), R(.78, .135, .14, th, null, 1, 0, zl), R(.88, .138, .145, th, B.hips, .7, 0, zl), R(.98, .132, .142, B.hips, null, 1, 0, zl * .8)], 'shorts');
    tube([R(.46, .085, .085, th, sn, .5, 0, zl, .012), R(.52, .09, .088, th, sn, .78, 0, zl, .01), R(.6, .102, .098, th, null, 1, 0, zl, .012), R(.7, .12, .12, th, null, 1, 0, zl, .01)], 'thigh');
    tube([R(.09, .05, .05, sn, ft, .6, 0, zl), R(.16, .056, .055, sn, null, 1, 0, zl), R(.25, .07, .066, sn, null, 1, 0, zl, 0, .018), R(.33, .08, .076, sn, null, 1, 0, zl, 0, .028), R(.42, .084, .082, sn, null, 1, 0, zl, 0, .012), R(.5, .088, .086, sn, th, .6, 0, zl)], 'sock', false, true);
    ell(.075, .055, zl, .155, .055, .066, ft, 'boot', 14);
    ell(.07, .012, zl, .162, .016, .07, ft, 'boot', 10); // sole
  }
  const g = new T3.BufferGeometry(); const slots = ['shirt', 'sleeve', 'fore', 'shorts', 'thigh', 'sock', 'skin', 'hand', 'boot']; const all = []; const groups = [];
  slots.forEach((k, m) => { const L = idx[k] || []; groups.push([all.length, L.length, m]); for (const v of L) all.push(v); });
  g.setIndex(all); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new T3.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T3.Float32BufferAttribute(sw, 4));
  for (const [s0, n, m] of groups) g.addGroup(s0, n, m); g.computeVertexNormals();
  return { g, slots, B };
}

// ---------- kit textures (cached per kit) ----------
function g2cvs(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function g2tex(T3, key, w, h, draw) {
  const k = key + '|' + w; const hit = GFX2.tex[k]; if (hit && hit.T3 === T3) return hit.t;
  const [c, g] = g2cvs(w, h); draw(g, w, h); const t = new T3.CanvasTexture(c); t.anisotropy = 8; GFX2.tex[k] = { T3, t }; return t;
}
// a fine knit for the bump map, shared by every kit
function g2weave(T3) {
  return g2tex(T3, 'weave', 256, 256, (g, W, H) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const v = 126 + ((x + y) % 4 ? 4 : -4) + Math.random() * 4; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 2, 2); }
  });
}
function g2shirt(T3, kit, pat, gk, gkCol) {
  const body = gk ? gkCol : kit.body, trim = gk ? '#1b1b1b' : kit.trim; const v = !gk && ((kit.body + kit.trim).length % 2 === 0) ? 'v' : 'crew';
  return g2tex(T3, ['shirt', body, trim, gk ? '' : pat, v].join('|'), 512, 512, (g, W, H) => {
    g.fillStyle = body; g.fillRect(0, 0, W, H); g.fillStyle = trim; const k = W / 128;
    if (!gk) {
      if (pat === 'stripes') for (let i = 0; i < 8; i++) g.fillRect((i * 16 + 8) * k, 0, 8 * k, H);
      else if (pat === 'hoops') for (let i = 0; i < 4; i++) g.fillRect(0, (i * 32 + 16) * k, W, 16 * k);
      else if (pat === 'halves') { g.fillRect(0, 0, 32 * k, H); g.fillRect(96 * k, 0, 32 * k, H); }
      else if (pat === 'sash') { g.beginPath(); g.moveTo(52 * k, 0); g.lineTo(80 * k, 0); g.lineTo(108 * k, H); g.lineTo(80 * k, H); g.fill(); }
      else if (pat === 'band') g.fillRect(52 * k, 0, 24 * k, H);
    }
    // soft fabric shading: a little darker towards the hem, folds across the waist
    const sh = g.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, 'rgba(255,255,255,.05)'); sh.addColorStop(.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.14)'); g.fillStyle = sh; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) { const y = H * (.72 + i * .05); g.strokeStyle = 'rgba(0,0,0,.05)'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * .3, y - 10, W * .6, y + 12, W, y - 4); g.stroke(); }
    // side piping (u = .25 and .75 are the sides), hem, collar at the top front (u = .5)
    g.fillStyle = trim; g.globalAlpha = .85; g.fillRect(W * .25 - 3, H * .1, 6, H * .75); g.fillRect(W * .75 - 3, H * .1, 6, H * .75); g.globalAlpha = 1;
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, H - 10, W, 10);
    g.fillStyle = trim; g.fillRect(0, 0, W, H * .035); // the collar band all round
    if (v === 'v') { g.beginPath(); g.moveTo(W * .43, 0); g.lineTo(W * .5, H * .16); g.lineTo(W * .57, 0); g.closePath(); g.fill(); g.fillStyle = body; g.beginPath(); g.moveTo(W * .447, 0); g.lineTo(W * .5, H * .12); g.lineTo(W * .553, 0); g.closePath(); g.fill(); g.fillStyle = shadeHex(body, .55); g.beginPath(); g.moveTo(W * .455, 0); g.lineTo(W * .5, H * .105); g.lineTo(W * .545, 0); g.closePath(); g.fill(); }
    else { g.fillStyle = trim; g.beginPath(); g.ellipse(W * .5, 0, W * .07, H * .07, 0, 0, Math.PI); g.fill(); g.fillStyle = shadeHex(body, .55); g.beginPath(); g.ellipse(W * .5, 0, W * .055, H * .05, 0, 0, Math.PI); g.fill(); }
  });
}
function g2sleeve(T3, col, trim, cuff) {
  return g2tex(T3, ['sleeve', col, trim, cuff].join('|'), 128, 128, (g, W, H) => {
    g.fillStyle = col; g.fillRect(0, 0, W, H); if (cuff) { g.fillStyle = trim; g.fillRect(0, H - 14, W, 10); }
    const sh = g.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, 'rgba(255,255,255,.05)'); sh.addColorStop(1, 'rgba(0,0,0,.1)'); g.fillStyle = sh; g.fillRect(0, 0, W, H);
  });
}
function g2shorts(T3, col, stripe) {
  return g2tex(T3, ['shorts', col, stripe].join('|'), 256, 256, (g, W, H) => {
    g.fillStyle = col; g.fillRect(0, 0, W, H);
    g.fillStyle = stripe; for (const u of [.25, .75]) g.fillRect(W * u - 5, 0, 10, H);
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 0, W, 14);           // waistband
    g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, H - 8, W, 8);        // hem
  });
}
function g2sock(T3, col, trim) {
  return g2tex(T3, ['sock', col, trim].join('|'), 128, 256, (g, W, H) => {
    g.fillStyle = col; g.fillRect(0, 0, W, H);
    g.fillStyle = trim; g.fillRect(0, 0, W, H * .07); g.fillRect(0, H * .1, W, H * .04); g.fillRect(0, H * .17, W, H * .03);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, H * .07, W, 3);      // the turnover's shadow
    const sh = g.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.12)'); g.fillStyle = sh; g.fillRect(0, 0, W, H);
  });
}
function shadeHex(c, k) { try { return mix(c, '#000000', k); } catch (e) { return '#222222'; } }

// ---------- the model: swap in the detailed body and the fabric materials ----------
const _figureRigG2 = figureRig;
figureRig = function (T3, kit, gk, gkCol, num, o) {
  o = o || {};
  if (!GFX2.on() || o.lo) { if (GFX2.geo && _rigGeo === GFX2.geo) _rigGeo = GFX2.std || null; return _figureRigG2.apply(this, arguments); }
  if (!GFX2.geo || GFX2.geo.T3 !== T3) { GFX2.geo = rigGeo2(T3); GFX2.geo.T3 = T3; }
  if (_rigGeo !== GFX2.geo) GFX2.std = _rigGeo; _rigGeo = GFX2.geo;
  const g = _figureRigG2.apply(this, arguments);
  try { g2dress(T3, g, kit, gk, gkCol, num, o); } catch (e) { console.error(e); }
  return g;
};
function g2dress(T3, g, kit, gk, gkCol, num, o) {
  const mesh = g.children.find(c => c.isSkinnedMesh); if (!mesh) return;
  const wx = o.wx || {}; const mats = mesh.material; const weave = g2weave(T3);
  const shirtCol = gk ? gkCol : kit.body, trimCol = gk ? '#1b1b1b' : kit.trim;
  const fab = (map, rough) => { const m = new T3.MeshLambertMaterial({ map, skinning: true }); m.userData.rough = rough || .78; m.userData.bump = weave; return m; };
  mats[0] = fab(g2shirt(T3, kit, o.pat, gk, gkCol));
  const sleeveCol = !gk && o.pat === 'sleeves' ? kit.trim : shirtCol, cuffCol = !gk && o.pat === 'sleeves' ? kit.body : trimCol;
  mats[1] = fab(g2sleeve(T3, sleeveCol, cuffCol, !wx.long));
  if (wx.long) mats[2] = fab(g2sleeve(T3, sleeveCol, cuffCol, true));
  mats[3] = fab(g2shorts(T3, trimCol, shirtCol), .72);
  mats[5] = fab(g2sock(T3, gk ? shirtCol : kit.body, trimCol), .85);
  mats[6].userData.rough = .58;                     // skin (shared with the arms, legs and hands)
  if (gk) mats[7].userData.rough = .5;              // gloves
  mats[8].userData.rough = .3;                      // boots
  if (wx.snow) mats[4].userData.rough = .6;
  // a small number on the front of the shorts
  if (num) { const R = g.userData.rig; const txt = colDist(trimCol, shirtCol) > 90 ? shirtCol : (colDist('#ffffff', trimCol) > 120 ? '#ffffff' : '#111111'); const nb = new T3.Mesh(new T3.PlaneGeometry(.11, .11), new T3.MeshBasicMaterial({ map: numTex(T3, num, txt), transparent: true })); nb.position.set(.212, .82 - .95, .1); nb.rotation.y = Math.PI / 2; R.hips.add(nb); }
  mesh.material = mats;
}

// smoother hair shapes at higher detail
const _headDressG2 = headDress;
headDress = function (T3, g, L, lo, skinM) {
  const n0 = g.children.length; const r = _headDressG2.apply(this, arguments);
  if (lo || !GFX2.on()) return r;
  try {
    for (let i = n0; i < g.children.length; i++) {
      const m = g.children[i]; const gp = m.geometry && m.geometry.parameters; if (!gp) continue;
      if (m.geometry.type === 'SphereGeometry' && gp.widthSegments < 20) { const nw = new T3.SphereGeometry(gp.radius, Math.max(20, gp.widthSegments * 2), Math.max(12, gp.heightSegments * 2), gp.phiStart, gp.phiLength, gp.thetaStart, gp.thetaLength); m.geometry.dispose(); m.geometry = nw; }
      else if (m.geometry.type === 'BoxGeometry' && gp.width > .2) { const nw = new T3.SphereGeometry(.5, 20, 10); m.geometry.dispose(); m.geometry = nw; m.scale.set(gp.width * .95, gp.height * 1.5, gp.depth * .95); }
      else if (m.geometry.type === 'CylinderGeometry' && gp.radialSegments < 10) { const nw = new T3.CylinderGeometry(gp.radiusTop, gp.radiusBottom, gp.height, 10); m.geometry.dispose(); m.geometry = nw; }
      if (m.material && m.material.type === 'MeshLambertMaterial') m.material.userData.rough = .65;
    }
  } catch (e) { console.error(e); }
  return r;
};

// a natural stride: hips turn with the forward leg, shoulders turn the other way
const _rigPoseG2 = rigPose;
rigPose = function (f, P) {
  _rigPoseG2(f, P);
  if (!GFX2.on() || !f || !f.rig) return;
  const R = f.rig; const legs = P.legs || [0, 0]; const s = Math.max(-1.2, Math.min(1.2, (legs[0] || 0) - (legs[1] || 0)));
  const k = Math.min(1, ((f.dt || 16) / 1000) * 12);
  const hipsY = -s * .11, chestY = s * .2;
  R.hips.rotation.y += (hipsY - R.hips.rotation.y) * k; R.chest.rotation.y += (chestY - R.chest.rotation.y) * k;
};
