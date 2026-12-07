// cine2.js: the cinematic intro as a flat, painted illustration (dusk-to-night London, North London matchday).
// Replaces the 3D film with layered 2D artwork drawn in code: a gradient sunset sky with long streaky clouds,
// silhouettes in violet and indigo, warm lit windows, glowing street lamps, a red telephone box, the clock tower
// over the river, terraced streets, the walk to the ground and the stadium under the lights. Layers move at different
// speeds (parallax) for depth. Each layer is painted once into an off-screen canvas sized to what the camera can see,
// so it stays smooth on phones and needs no 3D library or internet. Same music, timing, captions and photo card.
// No logos, crests, sponsors or real names; figures are silhouettes.

const C2 = { BAR: 60 / 72 * 4 };
function c2rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function c2cv(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return [c, c.getContext('2d')]; }
const C2P = {   // the palette (dusk over the river, then blue hour, then night)
  ink: '#1d1a33', ink2: '#2a2547', vio: '#3b3160', vio2: '#4a3d73', ind: '#2f3a68', stone: '#5b6894', stoneL: '#8796c2', stoneD: '#343c66',
  lit: '#ffcf7a', lit2: '#ffb85c', glow: '#fff1c8', red: '#c8202a', redD: '#8a1520', redL: '#ec4a3e', cream: '#f4e6c8'
};
// ---------- painting helpers ----------
function c2sky(g, stops, y0, y1) { const gr = g.createLinearGradient(0, y0 == null ? -150 : y0, 0, y1 == null ? 760 : y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(-200, -300, 2200, 1500); }
function c2streak(g, x, y, w, h, ang, dark, lit) { // a long tapered cloud, lit along its lower edge by the low sun
  g.save(); g.translate(x, y); g.rotate(ang || 0);
  const shape = (dy, k) => { g.beginPath(); g.moveTo(0, dy); g.bezierCurveTo(w * .22, dy - h * k, w * .62, dy - h * 1.15 * k, w, dy - h * .2); g.bezierCurveTo(w * .7, dy + h * .38, w * .32, dy + h * .3, 0, dy); g.closePath(); g.fill(); };
  if (lit) { g.fillStyle = lit; shape(h * .32, 1); } g.fillStyle = dark; shape(0, 1); g.restore();
}
function c2clouds(g, R, n, y0, y1, dark, lit, ang) { for (let i = 0; i < n; i++) { const w = 220 + R() * 520, h = 14 + R() * 26; c2streak(g, -200 + R() * 2100, y0 + R() * (y1 - y0), w, h, (ang || -.08) + (R() - .5) * .08, dark[Math.floor(R() * dark.length)], lit && lit[Math.floor(R() * lit.length)]); } }
function c2glow(g, x, y, r, col, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.globalAlpha = a == null ? 1 : a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); g.globalAlpha = 1; }
function c2wins(g, R, x, y, w, h, cols, rows, p, lit, dark) { const cw = w / cols, rh = h / rows; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { g.fillStyle = R() < p ? (R() < .3 ? C2P.lit2 : lit || C2P.lit) : dark; g.fillRect(x + c * cw + cw * .22, y + r * rh + rh * .2, cw * .56, rh * .58); } }
function c2poly(g, pts, fill) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill(); }
function c2lamp(g, x, base, h, glow) { // a Victorian street lamp
  const s = h / 170; g.fillStyle = C2P.ink;
  g.fillRect(x - 4 * s, base - h, 8 * s, h); g.fillRect(x - 10 * s, base - 16 * s, 20 * s, 16 * s); g.fillRect(x - 7 * s, base - 30 * s, 14 * s, 14 * s);
  g.fillRect(x - 14 * s, base - h - 4 * s, 28 * s, 5 * s);
  c2poly(g, [[x - 12 * s, base - h - 4 * s], [x + 12 * s, base - h - 4 * s], [x + 16 * s, base - h - 34 * s], [x - 16 * s, base - h - 34 * s]], C2P.glow);
  g.fillStyle = C2P.ink; g.fillRect(x - 1.5 * s, base - h - 34 * s, 3 * s, 30 * s);
  c2poly(g, [[x - 19 * s, base - h - 34 * s], [x + 19 * s, base - h - 34 * s], [x + 6 * s, base - h - 48 * s], [x - 6 * s, base - h - 48 * s]], C2P.ink);
  g.beginPath(); g.arc(x, base - h - 51 * s, 4 * s, 0, 6.283); g.fill();
  if (glow !== false) c2glow(g, x, base - h - 19 * s, 70 * s, 'rgba(255,236,180,.55)');
}
function c2person(g, x, base, h, ph, col, scarf) { // a walking silhouette (no faces), optional scarf in the club's colours
  const s = h / 100, sw = Math.sin(ph) * 14 * s;
  g.fillStyle = col || C2P.ink;
  g.beginPath(); g.arc(x, base - 92 * s, 8 * s, 0, 6.283); g.fill();
  c2poly(g, [[x - 11 * s, base - 82 * s], [x + 11 * s, base - 82 * s], [x + 9 * s, base - 46 * s], [x - 9 * s, base - 46 * s]], col || C2P.ink);
  g.lineCap = 'round'; g.strokeStyle = col || C2P.ink; g.lineWidth = 7 * s;
  g.beginPath(); g.moveTo(x - 4 * s, base - 48 * s); g.lineTo(x - 4 * s + sw, base); g.moveTo(x + 4 * s, base - 48 * s); g.lineTo(x + 4 * s - sw, base); g.stroke();
  g.lineWidth = 5 * s; g.beginPath(); g.moveTo(x - 9 * s, base - 78 * s); g.lineTo(x - 10 * s - sw * .6, base - 50 * s); g.moveTo(x + 9 * s, base - 78 * s); g.lineTo(x + 10 * s + sw * .6, base - 50 * s); g.stroke();
  if (scarf) { g.fillStyle = scarf[0]; g.fillRect(x - 10 * s, base - 84 * s, 20 * s, 5 * s); g.fillRect(x + 3 * s, base - 82 * s, 5 * s, 22 * s); g.fillStyle = scarf[1]; g.fillRect(x + 3 * s, base - 72 * s, 5 * s, 4 * s); g.fillRect(x - 3 * s, base - 84 * s, 4 * s, 5 * s); }
}
// the clock tower over the river (a generic Gothic tower; no names)
function c2tower(g, cx, base, h) {
  const w = h * .105, P = C2P;
  const body = (x0, x1, y0, y1, c, cL) => { g.fillStyle = c; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.fillStyle = cL; g.fillRect(x1 - (x1 - x0) * .18, y0, (x1 - x0) * .18, y1 - y0); };
  body(cx - w / 2, cx + w / 2, base - h * .62, base, P.vio, P.vio2);
  for (let k = 0; k < 9; k++) { g.fillStyle = P.ink2; g.fillRect(cx - w * .32, base - h * .6 + k * h * .062, w * .14, h * .04); g.fillRect(cx + w * .06, base - h * .6 + k * h * .062, w * .14, h * .04); }
  body(cx - w * .62, cx + w * .62, base - h * .75, base - h * .62, P.vio2, P.stone);
  g.fillStyle = P.glow; g.beginPath(); g.arc(cx, base - h * .685, w * .42, 0, 6.283); g.fill(); c2glow(g, cx, base - h * .685, w * 1.4, 'rgba(255,240,200,.35)');
  g.strokeStyle = P.ink; g.lineWidth = w * .05; g.beginPath(); g.arc(cx, base - h * .685, w * .42, 0, 6.283); g.stroke();
  g.beginPath(); g.moveTo(cx, base - h * .685); g.lineTo(cx + w * .2, base - h * .7); g.moveTo(cx, base - h * .685); g.lineTo(cx - w * .05, base - h * .72); g.stroke();
  body(cx - w * .52, cx + w * .52, base - h * .83, base - h * .75, P.vio, P.vio2);
  for (let k = 0; k < 3; k++) { g.fillStyle = P.ink; const ax = cx - w * .36 + k * w * .28; g.fillRect(ax, base - h * .815, w * .16, h * .05); g.beginPath(); g.arc(ax + w * .08, base - h * .815, w * .08, Math.PI, 0); g.fill(); }
  c2poly(g, [[cx - w * .56, base - h * .83], [cx + w * .56, base - h * .83], [cx, base - h]], P.ind);
  c2poly(g, [[cx, base - h], [cx + w * .56, base - h * .83], [cx + w * .2, base - h * .83]], P.stoneD);
  for (const sx of [-1, 1]) c2poly(g, [[cx + sx * w * .56, base - h * .83], [cx + sx * w * .46, base - h * .83], [cx + sx * w * .51, base - h * .9]], P.ind);
  g.fillStyle = P.lit2; g.fillRect(cx - 1.5, base - h - 14, 3, 16);
}
function c2phonebox(g, x, y, w, h) { // a red telephone box, lit by the sunset on its right edge
  const P = C2P, side = w * .2;
  g.fillStyle = P.redD; g.fillRect(x + w, y + h * .06, side, h * .94);
  g.fillStyle = P.red; g.fillRect(x, y + h * .06, w, h * .94);
  g.fillStyle = P.redL; g.fillRect(x + w - w * .05, y + h * .06, w * .05, h * .94);
  g.fillStyle = P.red; g.beginPath(); g.moveTo(x - w * .04, y + h * .07); g.quadraticCurveTo(x + w * .5, y - h * .02, x + w * 1.04, y + h * .07); g.fill();
  g.fillStyle = P.redD; g.fillRect(x - w * .04, y + h * .06, w * 1.08 + side, h * .018);
  g.fillStyle = '#2a1520'; g.fillRect(x + w * .1, y + h * .085, w * .8, h * .045);
  g.fillStyle = P.cream; g.font = `bold ${(h * .03).toFixed(1)}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TELEPHONE', x + w * .5, y + h * .108);
  const gx = x + w * .14, gy = y + h * .17, gw = w * .72, gh = h * .72, cols = 3, rows = 8;
  const gr = g.createLinearGradient(gx, gy, gx + gw, gy + gh); gr.addColorStop(0, '#f2a272'); gr.addColorStop(.45, '#7a3a5a'); gr.addColorStop(1, '#2a1a34'); g.fillStyle = gr; g.fillRect(gx, gy, gw, gh);
  g.fillStyle = 'rgba(255,220,180,.35)'; g.fillRect(gx + gw * .1, gy + gh * .05, gw * .12, gh * .5);
  g.fillStyle = P.red; for (let c = 1; c < cols; c++) g.fillRect(gx + gw * c / cols - w * .015, gy, w * .03, gh); for (let r = 1; r < rows; r++) g.fillRect(gx, gy + gh * r / rows - h * .004, gw, h * .008);
  g.fillStyle = '#cfd6e6'; g.beginPath(); g.ellipse(x + w * .07, y + h * .58, w * .03, h * .02, 0, 0, 6.283); g.fill();
  g.fillStyle = P.redD; g.fillRect(x - w * .03, y + h * .975, w * 1.06 + side, h * .03);
  for (let r = 0; r < rows; r++) { g.fillStyle = r % 2 ? '#6e1018' : '#a8202a'; g.fillRect(x + w + side * .2, y + h * .17 + r * h * .09, side * .6, h * .07); }
}
function c2stadiumBowl(g, R, cx, y, w, h, c1, c2) { // a distant stadium: lit bowl, roof edge, floodlight beams
  c2glow(g, cx, y - h * .2, w * .75, 'rgba(255,236,190,.55)');
  for (let k = -2; k <= 2; k++) { g.globalAlpha = .1; c2poly(g, [[cx + k * w * .16, y - h * .9], [cx + k * w * .16 - w * .08 + k * 30, -100], [cx + k * w * .16 + w * .08 + k * 30, -100]], '#fff4d8'); g.globalAlpha = 1; }
  g.fillStyle = C2P.ink2; g.beginPath(); g.ellipse(cx, y, w / 2, h, 0, Math.PI, 0); g.fill();
  g.fillStyle = c1; g.beginPath(); g.ellipse(cx, y, w / 2 * .92, h * .82, 0, Math.PI, 0); g.fill();
  g.fillStyle = 'rgba(255,240,210,.9)'; g.fillRect(cx - w * .46, y - h * .86, w * .92, h * .06);
  for (let k = 0; k < 7; k++) { const x = cx - w * .42 + k * w * .14; g.fillStyle = C2P.glow; g.fillRect(x - 7, y - h - 10, 14, 6); c2glow(g, x, y - h - 7, 40, 'rgba(255,245,215,.8)'); }
  g.fillStyle = c2; g.globalAlpha = .7; for (let k = 0; k < 40; k++) { const a = Math.PI + R() * Math.PI; g.fillRect(cx + Math.cos(a) * w * .4, y + Math.sin(a) * h * .6, 3, 3); } g.globalAlpha = 1;
}
// ---------- the scenes ----------
// Virtual canvas: 1800 x 900 (x, y). cam(q) gives {x, y, z}: an offset from the centre and a zoom.
function c2scenes(home, lo, port) {
  const P = C2P, B = C2.BAR, c1 = home.body, c2 = home.trim;
  const S = [];
  // 1. The river at dusk: red telephone box, the clock tower, the embankment, lamps and the bridge
  S.push({ id: 'river', t0: 0, t1: 2 * B, cam: (q) => (port ? { x: -20 + 50 * q, y: 0, z: 1.02 + .06 * q } : { x: -70 + 120 * q, y: 0, z: 1.04 + .07 * q }),
    layers: [
      { p: .15, draw: (g) => { const R = c2rng(11); c2sky(g, [[0, '#2f4a80'], [.32, '#5a6aa8'], [.55, '#a07fae'], [.72, '#e7a07c'], [.86, '#f6c37c'], [1, '#f9d79a']], -120, 640);
        c2glow(g, 1500, 610, 420, 'rgba(255,214,150,.55)');
        c2clouds(g, R, 26, -60, 300, ['#2b3a6a', '#34437a', '#3c3f78'], ['#8a6c9e', '#c08098', '#d98f86'], -.1);
        c2clouds(g, R, 16, 300, 520, ['#7f6c9e', '#a07898'], ['#f0a27a', '#f7c084'], -.05); } },
      { p: .35, draw: (g) => { const R = c2rng(12);
        // the palace by the river, the tower, a dome and the long buildings on the far bank
        g.fillStyle = P.vio; g.fillRect(680, 520, 360, 100); for (let x = 690; x < 1040; x += 22) { g.fillStyle = P.vio2; g.fillRect(x, 512, 6, 108); c2poly(g, [[x - 2, 512], [x + 8, 512], [x + 3, 494]], P.vio); }
        c2wins(g, R, 690, 545, 340, 60, 16, 3, .45, P.lit, '#2c2650');
        g.fillStyle = P.vio; g.fillRect(760, 430, 60, 190); c2poly(g, [[756, 430], [824, 430], [790, 380]], P.ind); c2wins(g, R, 766, 445, 48, 150, 3, 8, .4, P.lit, '#2c2650');
        c2tower(g, port ? 975 : 1080, 620, port ? 430 : 470);
        g.fillStyle = '#3c3a6c'; g.beginPath(); g.arc(1240, 560, 40, Math.PI, 0); g.fill(); g.fillRect(1196, 560, 88, 60); g.fillStyle = '#4b4880'; g.fillRect(1236, 500, 8, 24);
        g.fillStyle = P.vio; g.fillRect(1300, 540, 520, 80);
        for (let x = 1310; x < 1820; x += 34) { g.fillRect(x, 522, 14, 20); g.fillRect(x + 4, 510, 6, 14); }
        c2wins(g, R, 1310, 552, 500, 60, 26, 3, .55, P.lit, '#2c2650');
        // the bridge across the river
        g.fillStyle = '#3a3c70'; g.fillRect(1100, 612, 760, 16); for (let x = 1120; x < 1860; x += 90) { g.fillStyle = '#2d2e5e'; g.beginPath(); g.arc(x + 45, 640, 40, Math.PI, 0); g.lineTo(x + 90, 628); g.lineTo(x, 628); g.fill(); }
        for (let x = 1120; x < 1860; x += 60) c2glow(g, x, 606, 14, 'rgba(255,230,170,.9)'); } },
      { p: .55, draw: (g) => { // the river, with the sunset on the water
        const gr = g.createLinearGradient(0, 620, 0, 900); gr.addColorStop(0, '#f2b383'); gr.addColorStop(.35, '#b77d99'); gr.addColorStop(1, '#3b3d74'); g.fillStyle = gr; g.fillRect(960, 620, 1000, 400);
        const R = c2rng(14); for (let i = 0; i < 70; i++) { g.fillStyle = R() < .5 ? 'rgba(255,214,160,.55)' : 'rgba(60,50,100,.35)'; const y = 630 + R() * 260; g.fillRect(1000 + R() * 900, y, 20 + R() * 90 * (y / 700), 2 + (y - 620) / 120); } } },
      { p: .8, draw: (g) => { // the embankment walk, the stone parapet and the lamps
        c2poly(g, [[-200, 900], [-200, 640], [1040, 618], [1160, 900]], '#59639a');
        const gr = g.createLinearGradient(0, 620, 0, 900); gr.addColorStop(0, 'rgba(240,170,140,.35)'); gr.addColorStop(1, 'rgba(40,40,90,.0)'); c2poly(g, [[-200, 900], [-200, 640], [1040, 618], [1160, 900]], gr);
        g.strokeStyle = 'rgba(30,30,70,.35)'; g.lineWidth = 2; for (let k = 1; k < 9; k++) { const t = k / 9; g.beginPath(); g.moveTo(1040 + (1160 - 1040) * t * t, 618 + 282 * t * t); g.lineTo(-200, 640 + 260 * t * t); g.stroke(); }
        c2poly(g, [[1040, 612], [1065, 612], [1900, 760], [1900, 840]], P.stoneD);
        c2poly(g, [[1040, 604], [1066, 604], [1900, 730], [1900, 768]], P.stoneL);
        for (let k = 0; k < 26; k++) { const t = 1 - 1 / (1 + k * .16); const x = 1066 + (1900 - 1066) * t, yt = 608 + (744 - 608) * t, yb = 614 + (820 - 614) * t, ww = 3 + 26 * t; g.fillStyle = P.stone; g.beginPath(); g.ellipse(x, (yt + yb) / 2, ww * .45, (yb - yt) * .5, 0, 0, 6.283); g.fill(); }
        for (const [t, hh] of [[.08, 90], [.32, 170], [.62, 280]]) { const x = 1050 + (1900 - 1050) * t, y = 606 + (740 - 606) * t; c2lamp(g, x, y + 4, hh); }
        g.fillStyle = P.ink2; for (let k = 0; k < 2; k++) { const x = 960 + k * 26; g.fillRect(x, 596, 6, 22); g.beginPath(); g.arc(x + 3, 592, 4, 0, 6.283); g.fill(); } } },
      { p: 1.15, draw: (g) => { // the telephone box in the foreground, with the stone wall behind it
        g.fillStyle = '#2a2a4a'; g.fillRect(-200, -200, 420, 1300); g.fillStyle = '#34345a'; for (let y = -200; y < 1100; y += 70) { g.fillRect(-200, y, 420, 3); }
        c2phonebox(g, 330, 40, 340, 980); } }
    ],
    dyn: (g, v, q, tl) => { v(.35); const bx = 1100 + ((tl * 70) % 900); g.fillStyle = P.red; g.fillRect(bx, 592, 46, 20); g.fillStyle = P.lit; g.fillRect(bx + 4, 596, 38, 5); g.fillRect(bx + 4, 604, 38, 4);
      v(.55); g.fillStyle = 'rgba(255,230,190,.5)'; for (let i = 0; i < 18; i++) { const y = 650 + i * 13, x = 1060 + ((i * 137 + tl * (20 + i * 3)) % 840); g.fillRect(x, y, 30 + i * 4, 2); } } });
  // 2. Terraced street at blue hour: lamps with scarves, kids with a ball, a bus at the end of the road, rain
  const VPX = 900, VPY = 560, F = 520, pr = (X, Y, Z) => [VPX + X / Z * F, VPY + Y / Z * F];
  S.push({ id: 'street', t0: 2 * B, t1: 4 * B, cam: (q) => ({ x: 0, y: 40, z: 1.02 + .16 * q }),
    layers: [
      { p: .2, draw: (g) => { const R = c2rng(21); c2sky(g, [[0, '#1d2552'], [.45, '#3a3f80'], [.72, '#8a5f98'], [.9, '#d2808a'], [1, '#e89a86']], -150, 600); c2clouds(g, R, 22, -80, 440, ['#232a5c', '#2b2f66', '#33306a'], ['#6a4e86', '#9a6290'], -.06); } },
      { p: 1, draw: (g) => { const R = c2rng(22);
        // the far end: shops across the junction
        const fy = pr(0, 1.7, 46)[1]; g.fillStyle = '#2a2650'; g.fillRect(VPX - 260, fy - 70, 520, 70); c2wins(g, R, VPX - 250, fy - 64, 500, 46, 24, 2, .6, P.lit, '#1f1c40');
        // road and pavements
        c2poly(g, [pr(-3.8, 1.7, 1), pr(3.8, 1.7, 1), pr(3.8, 1.7, 46), pr(-3.8, 1.7, 46)], '#262848');
        for (const s of [-1, 1]) c2poly(g, [pr(s * 3.8, 1.7, 1), pr(s * 5.6, 1.7, 1), pr(s * 5.6, 1.7, 46), pr(s * 3.8, 1.7, 46)], '#3d4170');
        for (let z = 2; z < 46; z += 3) { const a = pr(-.08, 1.7, z), b = pr(.08, 1.7, z + 1.3); g.fillStyle = 'rgba(240,230,200,.45)'; g.fillRect(a[0], b[1], b[0] - a[0], a[1] - b[1]); }
        // the terraces on both sides, far to near
        for (const s of [-1, 1]) for (let z = 44; z >= 1.2; z -= 5.5) {
          const z0 = z, z1 = z + 5.5, X = s * 5.6, top = -5.4 + ((Math.round(z) * 7 + (s > 0 ? 3 : 0)) % 3) * .2;
          const wall = ['#4a3555', '#53394f', '#40365a', '#4d3a60'][Math.floor(R() * 4)];
          c2poly(g, [pr(X, 1.7, z0), pr(X, 1.7, z1), pr(X, top, z1), pr(X, top, z0)], wall);
          c2poly(g, [pr(X, top, z0), pr(X, top, z1), pr(X + s * 2.6, top - 2.2, z1), pr(X + s * 2.6, top - 2.2, z0)], '#2b2648');
          c2poly(g, [pr(X, 1.7, z0), pr(X, 1.7, z0 + .35), pr(X, top, z0 + .35), pr(X, top, z0)], '#2e2548');
          const ch = pr(X + s * 1.4, top - 1.2, z0 + 1); const ch2 = pr(X + s * 1.4, top - 2.6, z0 + 1.6); g.fillStyle = '#3a2c45'; g.fillRect(Math.min(ch[0], ch2[0]), ch2[1], Math.abs(ch2[0] - ch[0]) + 3, ch[1] - ch2[1]);
          for (const [ya, yb] of [[-.2, -1.7], [-3.1, -4.5]]) for (const [za, zb] of [[.6, 2.2], [3.1, 4.7]]) {
            const on = R() < .62; c2poly(g, [pr(X, ya, z0 + za), pr(X, ya, z0 + zb), pr(X, yb, z0 + zb), pr(X, yb, z0 + za)], '#e9e2d4');
            c2poly(g, [pr(X, ya - .12, z0 + za + .12), pr(X, ya - .12, z0 + zb - .12), pr(X, yb + .12, z0 + zb - .12), pr(X, yb + .12, z0 + za + .12)], on ? (R() < .3 ? P.lit2 : P.lit) : '#2a2a50'); }
          const dc = ['#1f3a5a', '#7a1f2a', '#1e4a3a', '#222'][Math.floor(R() * 4)]; c2poly(g, [pr(X, 1.7, z0 + 3.0), pr(X, 1.7, z0 + 3.0), pr(X, 1.7, z0 + 2.4), pr(X, 1.7, z0 + 2.4)], dc);
          c2poly(g, [pr(X, 1.7, z0 + 2.35), pr(X, 1.7, z0 + 2.95), pr(X, -.6, z0 + 2.95), pr(X, -.6, z0 + 2.35)], dc);
        }
        // lamp posts with scarves in the club's colours, and their light on the wet road
        for (const s of [-1, 1]) for (let z = 40; z >= 3; z -= 9) { const b = pr(s * 4.2, 1.7, z), t = pr(s * 4.2, -3.2, z); const hh = b[1] - t[1]; c2lamp(g, b[0], b[1], hh * .82);
          const sc = hh / 170; g.save(); g.translate(b[0], b[1] - hh * .5); for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? c2 : c1; g.fillRect(-s * 2 * sc, k * 8 * sc, 10 * sc * -s, 8 * sc); } g.restore();
          g.globalAlpha = .08; c2poly(g, [[b[0] - 6 * sc, b[1]], [b[0] + 6 * sc, b[1]], [b[0] + 18 * sc - s * 60 * sc, b[1] + 160 * sc], [b[0] - 18 * sc - s * 60 * sc, b[1] + 160 * sc]], '#ffd890'); g.globalAlpha = 1; } } }
    ],
    dyn: (g, v, q, tl) => { v(1);
      // a red bus crossing at the end of the road
      const bz = 44, bx = -14 + (tl - 2 * B) * 4.2; const a = pr(bx, 1.7, bz), b = pr(bx + 10, -2.6, bz); g.fillStyle = P.red; g.fillRect(a[0], b[1], b[0] - a[0], a[1] - b[1]); g.fillStyle = P.lit; g.fillRect(a[0] + 3, b[1] + (a[1] - b[1]) * .18, b[0] - a[0] - 6, (a[1] - b[1]) * .16); g.fillRect(a[0] + 3, b[1] + (a[1] - b[1]) * .52, b[0] - a[0] - 6, (a[1] - b[1]) * .16);
      // kids passing the ball in the road
      const kz = 6.5, ks = [[-1.6, 0], [1.4, 1], [.2, 2]]; const bp = (Math.sin((tl - 2 * B) * 2.4) + 1) / 2;
      for (const [kx, i] of ks) { const x = i === 2 ? (-1.6 + 3 * bp) * .6 : kx; const p0 = pr(x, 1.7, kz + i * .8); c2person(g, p0[0], p0[1], 1.25 / (kz + i * .8) * F, tl * 8 + i * 2, i === 1 ? '#2a1f3a' : P.ink, i === 0 ? [c1, c2] : null); }
      const bx2 = -1.6 + 3 * bp, bb = pr(bx2, 1.7 - Math.abs(Math.sin((tl - 2 * B) * 4.8)) * .4, kz + .4); g.fillStyle = '#f2efe6'; g.beginPath(); g.arc(bb[0], bb[1] - 4, .11 / (kz + .4) * F, 0, 6.283); g.fill();
      // light rain
      g.setTransform(1, 0, 0, 1, 0, 0); const W = g.canvas.width, H = g.canvas.height; g.strokeStyle = 'rgba(200,210,255,.28)'; g.lineWidth = Math.max(1, H / 900);
      g.beginPath(); for (let i = 0; i < 90; i++) { const x = ((i * 977) % W + tl * 60) % W, y = ((i * 613) % H + tl * H * 1.4) % H; g.moveTo(x, y); g.lineTo(x - H * .006, y + H * .03); } g.stroke(); } });
  // 3. The walk to the ground: fans in scarves, the pub, the cannon, a train on the viaduct, the stadium glowing beyond
  S.push({ id: 'walk', t0: 4 * B, t1: 6 * B, bounds: [0, 1800, -180, 960], cam: (q) => { const e = q * q * (3 - 2 * q); return { x: 0, y: 70 - 150 * e, z: 1.08 - .06 * e }; },
    layers: [
      { p: .15, draw: (g) => { const R = c2rng(31); c2sky(g, [[0, '#120f2e'], [.4, '#262058'], [.7, '#4b3478'], [.9, '#8a4f86'], [1, '#b8668a']], -180, 560);
        g.fillStyle = 'rgba(255,255,240,.8)'; for (let i = 0; i < 70; i++) g.fillRect(R() * 1800, -180 + R() * 380, 2, 2);
        c2clouds(g, R, 18, -120, 380, ['#1d1a44', '#251f52'], ['#4a3570', '#5e3d78'], -.05); } },
      { p: .3, draw: (g) => { const R = c2rng(32); c2stadiumBowl(g, R, 900, 560, 760, 120, c1, c2); } },
      { p: .5, draw: (g) => { // the railway viaduct
        g.fillStyle = '#231e44'; g.fillRect(-200, 520, 2200, 22); for (let x = -200; x < 2000; x += 70) { g.beginPath(); g.moveTo(x, 542); g.lineTo(x, 640); g.lineTo(x + 12, 640); g.arc(x + 35, 600, 23, Math.PI, 0); g.lineTo(x + 58, 640); g.lineTo(x + 70, 640); g.lineTo(x + 70, 542); g.fill(); } } },
      { p: .8, draw: (g) => { const R = c2rng(33); // rooftops, the pub with its lit windows and the cannon on its plinth
        for (let x = -200; x < 2000; x += 130) { const hh = 140 + R() * 40; g.fillStyle = ['#2c2550', '#33285a', '#28224a'][Math.floor(R() * 3)]; g.fillRect(x, 760 - hh, 128, hh); c2poly(g, [[x - 4, 760 - hh], [x + 132, 760 - hh], [x + 64, 760 - hh - 40]], '#241f46'); g.fillStyle = '#241f46'; g.fillRect(x + 90, 760 - hh - 56, 14, 40); c2wins(g, R, x + 10, 760 - hh + 16, 108, hh - 40, 4, 3, .5, P.lit, '#211c40'); }
        // the pub (left)
        g.fillStyle = '#3a1e2e'; g.fillRect(380, 560, 300, 200); g.fillStyle = '#5a2a3a'; g.fillRect(380, 548, 300, 16);
        for (let k = 0; k < 3; k++) { g.fillStyle = P.lit2; g.fillRect(400 + k * 92, 600, 70, 90); g.fillStyle = '#3a1e2e'; g.fillRect(434 + k * 92, 600, 3, 90); g.fillRect(400 + k * 92, 640, 70, 3); c2glow(g, 435 + k * 92, 690, 90, 'rgba(255,190,110,.35)'); }
        g.fillStyle = P.ink; g.fillRect(690, 590, 50, 4); g.fillStyle = '#4a2236'; g.fillRect(700, 596, 36, 46); g.fillStyle = P.lit; g.font = 'bold 10px Arial'; g.textAlign = 'center'; g.fillText('PUB', 718, 622);
        // the cannon (right)
        g.fillStyle = '#4a4a6a'; g.fillRect(1250, 700, 150, 60); g.fillStyle = '#5a5a80'; g.fillRect(1240, 694, 170, 10);
        g.save(); g.translate(1325, 676); g.rotate(-.18); g.fillStyle = P.ink; g.beginPath(); g.moveTo(-70, -14); g.lineTo(80, -9); g.lineTo(80, 9); g.lineTo(-70, 14); g.closePath(); g.fill(); g.beginPath(); g.arc(-72, 0, 16, 0, 6.283); g.fill(); g.fillRect(78, -12, 8, 24); g.restore();
        for (const dx of [-30, 30]) { g.strokeStyle = P.ink; g.lineWidth = 6; g.beginPath(); g.arc(1325 + dx, 688, 16, 0, 6.283); g.stroke(); }
        c2lamp(g, 860, 760, 210); c2lamp(g, 1560, 760, 210); } },
      { p: 1, draw: (g) => { const gr = g.createLinearGradient(0, 750, 0, 960); gr.addColorStop(0, '#3c3a6a'); gr.addColorStop(1, '#1c1a38'); g.fillStyle = gr; g.fillRect(-200, 756, 2200, 300);
        g.globalAlpha = .25; for (const x of [860, 1560]) c2poly(g, [[x - 30, 760], [x + 30, 760], [x + 120, 960], [x - 120, 960]], '#ffd890'); g.globalAlpha = 1; } }
    ],
    dyn: (g, v, q, tl) => { const t = tl - 4 * B;
      v(.5); const tx = -400 + t * 180; g.fillStyle = '#b3121d'; for (let k = 0; k < 5; k++) { const x = tx + k * 112; g.fillRect(x, 494, 106, 26); g.fillStyle = P.lit; g.fillRect(x + 6, 500, 94, 8); g.fillStyle = '#b3121d'; }
      v(1); const R = c2rng(35); for (let i = 0; i < 22; i++) { const sp = 30 + R() * 30, h = 120 + R() * 70, base = 800 + R() * 120; const x = ((R() * 2000 - t * sp) % 2000 + 2000) % 2000 - 100;
        c2person(g, x, base, h, tl * 6 + i, i % 4 ? P.ink : '#2a1f3a', R() < .7 ? (R() < .5 ? [c1, c2] : [c2, c1]) : null); } } });
  // 4. The old front of the ground: the clock, the turnstiles, then down the tunnel towards the light
  S.push({ id: 'tunnel', t0: 6 * B, t1: 7 * B, cam: (q) => { const r = Math.min(1, q / .55), e = r * r * (3 - 2 * r); return { x: 0, y: 150 * e, z: 1.02 + 1.4 * e }; },
    layers: [
      { p: .15, draw: (g) => { const R = c2rng(41); c2sky(g, [[0, '#14112f'], [.6, '#2c2460'], [1, '#5a3a78']], -100, 700); c2clouds(g, R, 12, -60, 300, ['#1d1a44', '#262056'], ['#3e2f68'], -.04); } },
      { p: 1, draw: (g) => { // an art-deco facade, cream stone under the lamps, red and white bunting
        const gr = g.createLinearGradient(0, 260, 0, 780); gr.addColorStop(0, '#cdbd9e'); gr.addColorStop(1, '#8a7a72'); g.fillStyle = gr; g.fillRect(320, 300, 1160, 480);
        g.fillStyle = '#e3d5b8'; g.fillRect(760, 230, 280, 550); c2poly(g, [[760, 230], [1040, 230], [1000, 200], [800, 200]], '#d6c7a8');
        for (let x = 340; x < 1480; x += 60) if (x < 750 || x > 1040) { g.fillStyle = 'rgba(80,60,60,.18)'; g.fillRect(x, 320, 10, 300); }
        for (let x = 780; x < 1030; x += 40) { g.fillStyle = 'rgba(80,60,60,.16)'; g.fillRect(x, 470, 8, 140); }
        g.fillStyle = '#f4ecd6'; g.beginPath(); g.arc(900, 360, 62, 0, 6.283); g.fill(); g.strokeStyle = '#3a2a2a'; g.lineWidth = 6; g.stroke();
        for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; g.fillStyle = '#3a2a2a'; g.fillRect(900 + Math.cos(a) * 50 - 3, 360 + Math.sin(a) * 50 - 3, 6, 6); }
        c2glow(g, 900, 360, 150, 'rgba(255,240,200,.3)');
        g.fillStyle = '#2a1e24'; g.fillRect(830, 610, 140, 170); g.fillStyle = '#fff6dc'; g.fillRect(842, 622, 116, 158); c2glow(g, 900, 700, 220, 'rgba(255,245,215,.5)');
        for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x = 900 + s * (170 + k * 110) - 35; g.fillStyle = '#2a1e24'; g.fillRect(x, 650, 70, 130); g.fillStyle = P.lit; g.fillRect(x + 8, 660, 54, 60); g.fillStyle = '#3a2a30'; g.fillRect(x + 8, 730, 54, 50); }
        g.strokeStyle = P.ink; g.lineWidth = 2; g.beginPath(); g.moveTo(320, 300); g.quadraticCurveTo(900, 350, 1480, 300); g.stroke();
        for (let k = 0; k < 40; k++) { const t = k / 40, x = 320 + t * 1160, y = 300 + Math.sin(t * Math.PI) * 25 * 2 * (1 - Math.abs(t - .5)); c2poly(g, [[x, y], [x + 26, y + 1], [x + 13, y + 30]], k % 2 ? '#f4f0e6' : P.red); }
        g.fillStyle = '#2a2548'; g.fillRect(-200, 780, 2200, 300); c2lamp(g, 260, 790, 260); c2lamp(g, 1540, 790, 260); } }
    ],
    dyn: (g, v, q, tl) => {
      v(1); const a = tl * .5; g.strokeStyle = '#2a1e1e'; g.lineCap = 'round'; g.lineWidth = 6; g.beginPath(); g.moveTo(900, 360); g.lineTo(900 + Math.cos(a / 12 - 1.57) * 30, 360 + Math.sin(a / 12 - 1.57) * 30); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(900, 360); g.lineTo(900 + Math.cos(a - 1.57) * 46, 360 + Math.sin(a - 1.57) * 46); g.stroke();
      if (q < .55) return;
      // the tunnel: flat walls converging on the light, lamps rushing past
      const r = (q - .55) / .45; g.setTransform(1, 0, 0, 1, 0, 0); const W = g.canvas.width, H = g.canvas.height, cx = W / 2, cy = H * .54;
      const e = r * r, ow = W * (.1 + .95 * e), oh = H * (.14 + .95 * e), x0 = cx - ow / 2, y0 = cy - oh / 2, x1 = cx + ow / 2, y1 = cy + oh / 2;
      const quad = (pts, c) => c2poly(g, pts, c);
      quad([[0, H], [W, H], [x1, y1], [x0, y1]], '#3a3552'); quad([[0, 0], [W, 0], [x1, y0], [x0, y0]], '#1f2340');
      quad([[0, 0], [x0, y0], [x0, y1], [0, H]], '#2c3152'); quad([[W, 0], [x1, y0], [x1, y1], [W, H]], '#262a48');
      const lerpP = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      for (const [sx, ex, col] of [[0, x0, c1], [W, x1, c1]]) { const k0 = H * .55, k1 = H * .6; quad([[sx, k0], [ex, y0 + oh * .55], [ex, y0 + oh * .6], [sx, k1]], col); quad([[sx, k1], [ex, y0 + oh * .6], [ex, y0 + oh * .63], [sx, k1 + H * .03]], c2); }
      for (let k = 0; k < 9; k++) { const d = ((k / 9 + r * 2.2) % 1), t = 1 - d * d; const a = lerpP([cx - W * .08, 0], [cx - ow * .1, y0], t), b2 = lerpP([cx + W * .08, 0], [cx + ow * .1, y0], t), hh = Math.max(2, H * .03 * (1 - t)); g.fillStyle = 'rgba(255,248,225,.95)'; g.fillRect(a[0], a[1], b2[0] - a[0], hh); }
      const og = g.createLinearGradient(0, y0, 0, y1); og.addColorStop(0, '#fffaf0'); og.addColorStop(.45, '#f7eedb'); og.addColorStop(.46, mix(c1, '#ffffff', .2)); og.addColorStop(.62, mix(c1, '#000000', .2)); og.addColorStop(.63, '#2f8a48'); og.addColorStop(1, '#2a7a40'); g.fillStyle = og; g.fillRect(x0, y0, ow, oh);
      const gl = g.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * (.25 + r * .8)); gl.addColorStop(0, `rgba(255,252,240,${(.35 + e * .5).toFixed(2)})`); gl.addColorStop(1, 'rgba(255,250,235,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H);
      if (r > .85) { g.fillStyle = `rgba(255,255,255,${((r - .85) / .15).toFixed(2)})`; g.fillRect(0, 0, W, H); }
    } });
  // 5 and 6. The stadium under the lights: the stands in the club's colours, flags, flares; then the title
  const stadLayers = (seed) => [
    { p: .2, draw: (g) => { const R = c2rng(seed); c2sky(g, [[0, '#120e30'], [.45, '#2a2262'], [.75, '#5a3d86'], [1, '#9a5a8e']], -150, 520); c2clouds(g, R, 16, -100, 300, ['#211c50', '#2a2260'], ['#6a4e9a', '#8a62a6'], -.05); } },
    { p: .6, draw: (g) => { const R = c2rng(seed + 1); // the bowl: roof, floodlight strip, two tiers of supporters
      c2glow(g, 900, 300, 900, 'rgba(255,236,200,.16)');
      g.fillStyle = '#16142c'; g.beginPath(); g.moveTo(-200, 300); g.quadraticCurveTo(900, 170, 2000, 300); g.lineTo(2000, 340); g.quadraticCurveTo(900, 220, -200, 340); g.fill();
      for (let k = 0; k < 26; k++) { const t = k / 25, x = -150 + t * 2100, y = 300 + Math.pow(2 * t - 1, 2) * 40 - 66; g.fillStyle = C2P.glow; g.fillRect(x - 14, y + 40, 28, 7); c2glow(g, x, y + 44, 70, 'rgba(255,248,220,.75)'); }
      const tier = (yTop, yBot, sag, col, rows) => { g.fillStyle = mix(col, '#000000', .35); g.beginPath(); g.moveTo(-200, yTop); g.quadraticCurveTo(900, yTop - sag, 2000, yTop); g.lineTo(2000, yBot); g.quadraticCurveTo(900, yBot - sag, -200, yBot); g.fill();
        const cc = [col, col, c2, '#f0e6da', '#2a2a30', mix(col, '#ffffff', .3), '#c9a27e', '#5b3a28'];
        for (let r = 0; r < rows; r++) { const f = (r + .5) / rows, yy = yTop + (yBot - yTop) * f; for (let x = -200; x < 2000; x += 7 + R() * 3) { const t = (x + 200) / 2200, y = yy - sag * (1 - Math.pow(2 * t - 1, 2)) * .98; g.fillStyle = cc[Math.floor(R() * cc.length)]; g.beginPath(); g.arc(x, y, 2.6, 0, 6.283); g.fill(); } } };
      tier(350, 470, 70, c1, 12); g.fillStyle = c2; g.beginPath(); g.moveTo(-200, 470); g.quadraticCurveTo(900, 400, 2000, 470); g.lineTo(2000, 480); g.quadraticCurveTo(900, 410, -200, 480); g.fill();
      tier(482, 600, 66, c1, 12);
      g.fillStyle = '#1b1a30'; g.beginPath(); g.moveTo(-200, 600); g.quadraticCurveTo(900, 536, 2000, 600); g.lineTo(2000, 630); g.quadraticCurveTo(900, 566, -200, 630); g.fill(); } },
    { p: 1, draw: (g) => { // the pitch, striped, running away from us
      g.fillStyle = '#1d5a33'; g.beginPath(); g.moveTo(-300, 640); g.quadraticCurveTo(900, 584, 2100, 640); g.lineTo(2100, 1100); g.lineTo(-300, 1100); g.fill();
      for (let k = -12; k <= 12; k++) { if (k % 2) continue; c2poly(g, [[900 + k * 70, 600], [900 + (k + 1) * 70, 600], [900 + (k + 1) * 330, 1100], [900 + k * 330, 1100]], 'rgba(255,255,255,.06)'); }
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-300, 700); g.quadraticCurveTo(900, 650, 2100, 700); g.stroke();
      g.beginPath(); g.ellipse(900, 820, 300, 70, 0, 0, 6.283); g.stroke(); g.beginPath(); g.moveTo(900, 640); g.lineTo(900, 1100); g.stroke();
      const gr = g.createLinearGradient(0, 600, 0, 1000); gr.addColorStop(0, 'rgba(255,240,210,.12)'); gr.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = gr; g.fillRect(-300, 600, 2400, 500); } }
  ];
  const stadDyn = (g, v, q, tl, flares) => { v(.6);
    for (let k = 0; k < 26; k++) { const x = -100 + k * 80, y = 610 + Math.pow((x - 900) / 1100, 2) * 30 - 40, w = Math.sin(tl * 5 + k) * 6; g.fillStyle = k % 2 ? c2 : c1; g.beginPath(); g.moveTo(x, y - 30); g.quadraticCurveTo(x + 18, y - 30 + w, x + 36, y - 26); g.lineTo(x + 36, y - 6); g.quadraticCurveTo(x + 18, y - 10 + w, x, y - 10); g.fill(); g.fillStyle = C2P.ink; g.fillRect(x - 2, y - 32, 3, 36); }
    if (flares) for (let k = 0; k < 7; k++) { const x = 1250 + k * 34, y = 520 - Math.pow((x - 900) / 1100, 2) * 10; for (let m = 0; m < 3; m++) { const a = ((tl * .35 + m + k * .37) % 3); c2glow(g, x + a * 24, y - a * 55, 20 + a * 26, 'rgba(225,215,228,.5)', Math.max(0, .9 - a * .3)); } c2glow(g, x, y, 26 + Math.sin(tl * 13 + k) * 5, 'rgba(255,80,50,.95)'); } };
  S.push({ id: 'stands', t0: 7 * B, t1: 8 * B, bounds: [0, 1800, -150, 1000], cam: (q) => { const e = q * q * (3 - 2 * q); return { x: -40 + 80 * q, y: 120 - 110 * e, z: 1.16 - .08 * e }; }, layers: stadLayers(51), dyn: (g, v, q, tl) => stadDyn(g, v, q, tl, true) });
  S.push({ id: 'final', t0: 8 * B, t1: CINE_LEN + 1, bounds: [0, 1800, -150, 1000], cam: (q) => ({ x: 30 - 60 * q, y: -10 + 20 * q, z: 1.12 - .08 * q }), layers: stadLayers(51), dyn: (g, v, q, tl) => stadDyn(g, v, q, tl, true) });
  return S;
}
// ---------- the film ----------
const _cineRun3D = cineRun;
cineRun = function (host, ac, onEnd) {
  const ctl = { stopped: false, raf: 0 }; const music = cineMusic();
  ctl.sound = (a) => { music.start(a, ctl.tl || 0); const b = host.parentElement && host.parentElement.querySelector('.cine-snd'); if (b) b.textContent = '🔊 Sound on'; };
  ctl.stop = () => { ctl.stopped = true; cancelAnimationFrame(ctl.raf); clearTimeout(ctl.pre); music.stop(); try { if (ctl.cv) ctl.cv.remove(); } catch (e) { } ctl.cache = null; };
  const end = () => { if (!ctl.stopped) { ctl.stop(); onEnd && onEnd(); } };
  let photo = null, caption = 'Matchday memories';
  try { caption = localStorage.getItem('gaffer.photoCap') || caption; } catch (e) { }
  idbGet('introPhoto').then(v => { photo = v; }).catch(() => { });
  const lo = window.innerWidth < 760;
  const u = G && G.user && T(G.user) && !T(G.user).nat ? T(G.user) : null;
  const home = u ? { body: u.c1 || '#d0101b', trim: u.c2 || '#ffffff' } : { body: '#d0101b', trim: '#ffffff' };
  const par = host.parentElement;
  if (!par.querySelector('.cine-grade')) { const gEl = document.createElement('div'); gEl.className = 'cine-grade flat' + (lo ? ' lo' : ''); const [gc, gg] = c2cv(96, 96); const id = gg.createImageData(96, 96); for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } gg.putImageData(id, 0, 0); gEl.innerHTML = `<i style="background-image:url(${gc.toDataURL()})"></i>`; host.insertAdjacentElement('afterend', gEl); }
  const cv = document.createElement('canvas'); cv.className = 'cine-cv cine-2d'; cv.setAttribute('aria-hidden', 'true'); host.appendChild(cv); ctl.cv = cv; const g = cv.getContext('2d');
  const scenes = c2scenes(home, lo, (host.clientWidth || window.innerWidth) < (host.clientHeight || window.innerHeight) * .8); ctl.scenes = scenes; ctl.cache = {};
  const dprOf = () => Math.min(lo ? 1.5 : 2, window.devicePixelRatio || 1);
  // the view for a layer of depth p: zoom less for far layers, cover the screen, never show past the artwork
  const view = (sc, cam, p, Wd, Hd) => {
    const b = sc.bounds || [0, 1800, 0, 900]; const zl = 1 + (cam.z - 1) * p; const k = Math.max(Hd / (b[3] - b[2]), Wd / (b[1] - b[0])) * zl;
    const hw = Wd / 2 / k, hh = Hd / 2 / k; let cx = 900 + cam.x * p, cy = 450 + cam.y * p; cx = Math.max(b[0] + hw, Math.min(b[1] - hw, cx)); cy = Math.max(b[2] + hh, Math.min(b[3] - hh, cy));
    return { k, x0: cx - hw, y0: cy - hh, x1: cx + hw, y1: cy + hh, cx, cy };
  };
  // paint a scene's layers once, each only as big as the camera will ever see of it
  const build = (sc, Wd, Hd) => {
    const key = sc.id + '|' + Wd + 'x' + Hd; if (ctl.cache[sc.id] && ctl.cache[sc.id].key === key) return ctl.cache[sc.id];
    const out = { key, layers: [] };
    for (const L of sc.layers) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, kmax = 0;
      for (let i = 0; i <= 24; i++) { const v = view(sc, sc.cam(i / 24), L.p, Wd, Hd); x0 = Math.min(x0, v.x0); y0 = Math.min(y0, v.y0); x1 = Math.max(x1, v.x1); y1 = Math.max(y1, v.y1); kmax = Math.max(kmax, v.k); }
      x0 -= 4; y0 -= 4; x1 += 4; y1 += 4;
      let s = kmax; const lim = lo ? 2600 : 4096; s = Math.min(s, lim / (x1 - x0), lim / (y1 - y0));
      const [c, lg] = c2cv((x1 - x0) * s, (y1 - y0) * s); lg.setTransform(s, 0, 0, s, -x0 * s, -y0 * s); try { L.draw(lg); } catch (e) { console.error(e); }
      out.layers.push({ c, x0, y0, w: x1 - x0, h: y1 - y0, p: L.p });
    }
    ctl.cache = Object.assign({}, ...Object.entries(ctl.cache).filter(([id]) => id === sc.id || id === ctl.cur).map(([a, b]) => ({ [a]: b }))); ctl.cache[sc.id] = out; return out;
  };
  const txt = par.querySelector('.cine-txt'); const say = (h, cls) => { if (txt.dataset.h !== h) { txt.dataset.h = h; txt.className = 'cine-txt ' + (cls || ''); txt.innerHTML = h; } };
  const ph = par.querySelector('.cine-photo');
  const lt = (() => { let el = par.querySelector('.cine-lt'); if (!el) { par.insertAdjacentHTML('beforeend', '<div class="cine-lt"></div>'); el = par.querySelector('.cine-lt'); } return (h) => { if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; el.classList.toggle('on', !!h); } }; })();
  const clubN = esc(((u && u.name) || 'GAFFER FC').toUpperCase());
  const B = C2.BAR; const t0 = performance.now(); let lastT = t0;
  const loop = () => {
    if (ctl.stopped) return; const now = performance.now(); const dt = Math.min(.08, (now - lastT) / 1000); lastT = now; const tl = UI.cineAt != null ? UI.cineAt : (now - t0) / 1000; ctl.tl = tl; // UI.cineAt: test hook
    if (tl > CINE_LEN) return end();
    const dpr = dprOf(), W = host.clientWidth || window.innerWidth, H = host.clientHeight || window.innerHeight, Wd = Math.round(W * dpr), Hd = Math.round(H * dpr);
    if (cv.width !== Wd || cv.height !== Hd) { cv.width = Wd; cv.height = Hd; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
    const si = Math.max(0, scenes.findIndex(s => tl >= s.t0 && tl < s.t1)); const sc = scenes[si]; ctl.cur = sc.id; ctl.scene = sc.id === 'tunnel' && (tl - sc.t0) / (sc.t1 - sc.t0) < .55 ? 'tunnel' : sc.id;
    const q = Math.max(0, Math.min(1, (tl - sc.t0) / (sc.t1 - sc.t0))); const cam = sc.cam(q);
    const built = build(sc, Wd, Hd);
    // paint the next scene in the background so the cut does not stutter
    const nx = scenes[si + 1]; if (nx && !ctl.pre && !(ctl.cache[nx.id] && ctl.cache[nx.id].key === nx.id + '|' + Wd + 'x' + Hd)) ctl.pre = setTimeout(() => { ctl.pre = 0; if (!ctl.stopped) build(nx, Wd, Hd); }, 250);
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#120f2a'; g.fillRect(0, 0, Wd, Hd);
    const setV = (p) => { const v = view(sc, cam, p, Wd, Hd); g.setTransform(v.k, 0, 0, v.k, -v.x0 * v.k, -v.y0 * v.k); };
    for (const L of built.layers) { setV(L.p); g.drawImage(L.c, L.x0, L.y0, L.w, L.h); }
    try { sc.dyn && sc.dyn(g, setV, q, tl); } catch (e) { console.error(e); }
    g.setTransform(1, 0, 0, 1, 0, 0);
    // a gentle cross-fade from black at each cut
    const since = tl - sc.t0; if (since < .35 && si > 0) { g.fillStyle = `rgba(10,8,24,${(1 - since / .35).toFixed(2)})`; g.fillRect(0, 0, Wd, Hd); }
    if (tl < .9) { g.fillStyle = `rgba(10,8,24,${(1 - tl / .9).toFixed(2)})`; g.fillRect(0, 0, Wd, Hd); }
    // captions and lower thirds (as before)
    let lower = ''; ph.classList.remove('on');
    if (sc.id === 'river') { say(tl > .8 && tl < 4.6 ? '<span class="c-small">AYEP INTERACTIVE presents</span>' : tl > 4.9 ? '<span class="c-mid">This city</span>' : '', 'fade'); lower = tl > 1.2 ? '<i style="background:#e9a06a"></i><div><b>LONDON</b><span>Matchday · dusk</span></div>' : ''; }
    else if (sc.id === 'street') { say(q > .15 ? '<span class="c-mid">These streets</span>' : '', 'fade'); lower = '<i style="background:#c8102e"></i><div><b>KICK-OFF 20:00</b><span>The walk to the ground</span></div>'; }
    else if (sc.id === 'walk') { say(q > .35 ? '<span class="c-mid">This club</span>' : '', 'fade'); lower = q < .5 ? '<i style="background:#c8102e"></i><div><b>MATCHDAY</b><span>Same pub. Same walk.</span></div>' : ''; }
    else if (sc.id === 'tunnel') say('', 'fade');
    else if (sc.id === 'stands') { lower = `<i style="background:${esc(home.body)}"></i><div><b>${clubN}</b><span>Home, tonight</span></div>`;
      if (photo && q > .45) { if (ph.dataset.src !== '1') { ph.querySelector('img').src = photo; ph.dataset.src = '1'; ph.querySelector('.cp-cap').textContent = caption; } ph.classList.add('on'); say(''); }
      else say(q > .2 ? '<span class="c-mid">Home</span>' : '', 'fade'); }
    else say('<b class="c-big">GAFFER</b><b class="c-yr">26/27</b><span class="c-small">Football management · tap to continue</span>', 'slam final');
    lt(lower);
    ctl.raf = requestAnimationFrame(loop);
  };
  if (ac) ctl.sound(ac);
  ctl.raf = requestAnimationFrame(loop);
  return ctl;
};
