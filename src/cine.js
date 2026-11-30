// cine.js: the cinematic intro (about 34 seconds), rendered in-engine with three.js. London at dusk: the river and
// skyline, a terraced street in the rain with a red bus, the walk past a railway viaduct towards the floodlights; then a
// fly-in over the roof and a slow sweep along the singing stands (flags, flares, smoke), an optional personal photo
// card, and the final title. No players are shown. An original slow folk-anthem soundtrack (WebAudio, 72 bpm) plays
// once sound is switched on. The photo is chosen in Game > Options and kept only in this browser (IndexedDB), never
// in the published game. Loaded after md3d.js, before intro.js.

// ---------- the personal photo: stored on this device only ----------
function idbOpen() { return new Promise((res, rej) => { try { const r = indexedDB.open('gaffer', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); }
function idbGet(k) { return idbOpen().then(db => new Promise((res) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); })).catch(() => { try { return localStorage.getItem('gaffer.' + k); } catch (e) { return null; } }); }
function idbSet(k, v) { return idbOpen().then(db => new Promise((res, rej) => { const tx = db.transaction('kv', 'readwrite'); v == null ? tx.objectStore('kv').delete(k) : tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(true); tx.onerror = () => rej(tx.error); })).catch(() => { try { if (v == null) localStorage.removeItem('gaffer.' + k); else localStorage.setItem('gaffer.' + k, v); return true; } catch (e) { return false; } }); }
function shrinkPhoto(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader(); fr.onerror = () => rej(fr.error);
    fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('not an image')); im.onload = () => { const s = Math.min(1, 1400 / Math.max(im.width, im.height)); const [c, g] = cvs(Math.round(im.width * s), Math.round(im.height * s)); g.drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .86)); }; im.src = fr.result; };
    fr.readAsDataURL(file);
  });
}

// ---------- soundtrack: an original slow folk-anthem, 72 bpm in G major ----------
// Piano arpeggios on their own, then strings, a simple piano melody and a heartbeat drum, then a choir pad, a
// singing crowd and stomp-claps, and a final held chord under the title. Written for GAFFER (no existing song used).
function cineMusic() {
  const S = { ac: null, out: null, t0: 0, next: 0, iv: null };
  const BEAT = 60 / 72, BAR = BEAT * 4, E8 = BEAT / 2;
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  // chords as MIDI notes (bass, then triad): G, D/F#, Em, C, G, D, C, D, G, G
  const CH = [[43, 55, 59, 62], [42, 50, 54, 57], [40, 52, 55, 59], [36, 48, 52, 55], [43, 55, 59, 62], [38, 50, 54, 57], [36, 48, 52, 55], [38, 50, 54, 57], [43, 55, 59, 62], [43, 55, 59, 62]];
  // a simple original melody for bars 4-9 (quarter notes, 0 = rest)
  const MEL = [[71, 74, 76, 74], [69, 74, 78, 76], [72, 71, 69, 67], [69, 0, 71, 74], [74, 76, 79, 78], [79, 0, 0, 0]];
  const noise = (ac, len) => { const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  function piano(t, m, v, len) { const ac = S.ac; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3200; const g = ac.createGain(); env(g, t, .006, v, len || 1.9); f.connect(g); g.connect(S.out);
    for (const [type, mul, lv] of [['triangle', 1, 1], ['sine', 2, .35], ['sine', 3, .12]]) { const o = ac.createOscillator(); o.type = type; o.frequency.value = hz(m) * mul; const og = ac.createGain(); og.gain.value = lv; o.connect(og); og.connect(f); o.start(t); o.stop(t + (len || 1.9) + .1); } }
  function pad(t, notes, len, v, choir) { const ac = S.ac; const f = ac.createBiquadFilter(); f.type = choir ? 'bandpass' : 'lowpass'; f.frequency.value = choir ? 900 : 1400; f.Q.value = choir ? 1.2 : .5; const g = ac.createGain();
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + len * .35); g.gain.setValueAtTime(v, t + len * .8); g.gain.exponentialRampToValueAtTime(.0001, t + len + .4); f.connect(g); g.connect(S.out);
    for (const m of notes) for (const det of [-6, 6]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m + (choir ? 12 : 0)); o.detune.value = det; if (choir) { const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 5; lg.gain.value = 9; lfo.connect(lg); lg.connect(o.detune); lfo.start(t); lfo.stop(t + len + .5); } o.connect(f); o.start(t); o.stop(t + len + .5); } }
  function bass(t, m, len) { const ac = S.ac, o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = hz(m - 12); const g = ac.createGain(); env(g, t, .02, .45, len); o.connect(g); g.connect(S.out); o.start(t); o.stop(t + len + .1); }
  function drum(t, v) { const ac = S.ac, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(40, t + .25); env(g, t, .004, v, .4); o.connect(g); g.connect(S.out); o.start(t); o.stop(t + .5); }
  function clap(t) { const ac = S.ac, s = ac.createBufferSource(); s.buffer = S.nb; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = .7; const g = ac.createGain(); env(g, t, .002, .35, .18); s.connect(f); f.connect(g); g.connect(S.out); s.start(t); s.stop(t + .22); }
  function crowd(t, len, v) { const ac = S.ac, s = ac.createBufferSource(); s.buffer = S.nb; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = .6; const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + len * .6); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f); f.connect(g); g.connect(S.out); s.start(t); s.stop(t + len + .1); }
  function boom(t) { const ac = S.ac, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(80, t); o.frequency.exponentialRampToValueAtTime(30, t + 1.2); env(g, t, .005, .9, 1.6); o.connect(g); g.connect(S.out); o.start(t); o.stop(t + 1.8); }
  function roll(t, len) { for (let k = 0; k < 16; k++) drum(t + k * len / 16, .08 + .4 * k / 16); }
  function plan(from, to) {
    let n = Math.ceil(from / E8); for (; n * E8 < to; n++) {
      const tl = n * E8, at = S.t0 + tl; if (at < S.ac.currentTime - .02) continue; const bar = Math.floor(tl / BAR + 1e-6), e = n % 8; if (bar > 9) continue; const ch = CH[bar];
      if (bar < 8) { const arp = [ch[1], ch[2], ch[3], ch[1] + 12, ch[3], ch[2], ch[3], ch[1] + 12]; piano(at, arp[e], bar < 2 ? .16 : .11, 1.6); }
      if (e === 0) {
        if (bar >= 2) bass(at, ch[0], BAR * .95);
        if (bar >= 2 && bar < 8) pad(at, ch.slice(1), BAR, bar < 6 ? .035 : .05, false);
        if (bar >= 6) pad(at, ch.slice(1), BAR, .045, true);
        if (bar === 6) crowd(at, BAR * 2 + 1, .16);
        if (bar === 8) { boom(at); pad(at, [55, 59, 62, 67], BAR * 2, .06, false); pad(at, [55, 59, 62], BAR * 2, .05, true); crowd(at, BAR * 2, .2); piano(at, 43, .3, 5); piano(at, 55, .2, 5); piano(at, 79, .14, 5); }
      }
      if (bar >= 4 && bar < 8 && e % 2 === 0) { const m = MEL[bar - 4][e / 2]; if (m) piano(at + .01, m, .2, 1.8); }
      if (bar >= 4 && bar < 6 && (e === 0 || e === 4)) drum(at, .35);
      if (bar >= 6 && bar < 8 && e % 2 === 0) drum(at, .5);
      if (bar >= 6 && bar < 8 && (e === 2 || e === 6)) clap(at);
    }
    const rl = 7 * BAR + BAR / 2; if (rl >= from && rl < to) roll(S.t0 + rl, BAR / 2 - .05);
  }
  return {
    start(ac, tl) { if (S.ac || !ac) return; S.ac = ac; S.nb = noise(ac, 1); S.out = ac.createGain(); S.out.gain.value = .3; S.out.connect(ac.destination); S.t0 = ac.currentTime - tl + .05; S.next = tl; S.iv = setInterval(() => { const now = ac.currentTime - S.t0; if (now > CINE_LEN) return; plan(S.next, now + .4); S.next = now + .4; }, 100); },
    stop() { if (S.iv) clearInterval(S.iv); if (S.out) { try { S.out.gain.setTargetAtTime(.0001, S.ac.currentTime, .2); } catch (e) { } } S.iv = null; }
  };
}

// ---------- London at dusk: the river and skyline, a terraced street in the rain, the walk to the ground ----------
// Generic low-poly city (a clock tower, a dome, a glass spire, a twin-towered bridge); no real logos or signs.
function londonScene(T3, lo, home) {
  const scene = new T3.Scene();
  const sky = (() => { const [c, g] = cvs(4, 256); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#141832'); gr.addColorStop(.45, '#4a3a63'); gr.addColorStop(.72, '#c0627a'); gr.addColorStop(.86, '#f39a55'); gr.addColorStop(1, '#2a2233'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const t = new T3.CanvasTexture(c); return t; })();
  scene.background = sky; scene.fog = new T3.Fog('#3b2d47', 80, 520);
  scene.add(new T3.HemisphereLight('#8f88c8', '#241a20', .75)); const sun = new T3.DirectionalLight('#ffb070', .55); sun.position.set(200, 40, -300); scene.add(sun);
  const winTex = (cols, rows, lit, base) => { const [c, g] = cvs(cols * 8, rows * 10); g.fillStyle = base || '#1a1a24'; g.fillRect(0, 0, c.width, c.height); for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const on = Math.random() < lit; g.fillStyle = on ? (Math.random() < .5 ? '#ffd890' : '#ffe9b8') : '#0c0c12'; g.fillRect(x * 8 + 2, y * 10 + 3, 4, 5); } const t = new T3.CanvasTexture(c); return t; };
  const M = (o) => new T3.MeshLambertMaterial(o);
  const box = (w, h, d, mat, x, y, z) => { const m = new T3.Mesh(new T3.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); scene.add(m); return m; };
  // a pitched roof: a triangular prism with its ridge along z (alongX turns it to run along x)
  const roofG = (len, alongX) => { const g = new T3.CylinderGeometry(5.77, 5.77, len, 3); g.rotateX(-Math.PI / 2); g.scale(1, .55, 1); if (alongX) g.rotateY(Math.PI / 2); return g; };
  const glowT = (() => { const [c, g] = cvs(64, 64); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,220,150,1)'); r.addColorStop(.35, 'rgba(255,190,110,.45)'); r.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T3.CanvasTexture(c); })();
  const glow = (x, y, z, s, col) => { const sp = new T3.Sprite(new T3.SpriteMaterial({ map: glowT, color: col || '#ffffff', transparent: true, depthWrite: false, blending: T3.AdditiveBlending })); sp.position.set(x, y, z); sp.scale.setScalar(s); scene.add(sp); return sp; };
  // 1) the river and the skyline (around the origin; the river runs along x)
  const river = new T3.Mesh(new T3.PlaneGeometry(1400, 90), new T3.MeshPhongMaterial({ color: '#1a2436', shininess: 90, specular: '#c88a6a' })); river.rotation.x = -Math.PI / 2; river.position.set(0, 0, 0); scene.add(river);
  box(1400, 3, 30, M({ color: '#2b2630' }), 0, 1.5, -60); box(1400, 3, 30, M({ color: '#2b2630' }), 0, 1.5, 60);
  const nTow = lo ? 40 : 80; for (let i = 0; i < nTow; i++) { const w = 10 + Math.random() * 18, h = 10 + Math.pow(Math.random(), 2) * 60, d = 10 + Math.random() * 14; const x = -420 + Math.random() * 840, z = -90 - Math.random() * 180; const t = winTex(Math.max(2, Math.round(w / 3)), Math.max(2, Math.round(h / 4)), .35); box(w, h, d, M({ color: '#2a2838', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .9 }), x, h / 2 + 3, z); }
  const stone = M({ color: '#8a7a62' }), slate = M({ color: '#3f4656' }), blue = M({ color: '#7fa6c9' });
  // clock tower
  box(9, 70, 9, stone, -150, 38, -78); box(10.5, 12, 10.5, stone, -150, 66, -78);
  for (const [dx, dz, ry] of [[0, 5.3, 0], [5.3, 0, Math.PI / 2]]) { const f = new T3.Mesh(new T3.CircleGeometry(3.6, 24), new T3.MeshBasicMaterial({ color: '#ffe9b0' })); f.position.set(-150 + dx, 66, -78 + dz); f.rotation.y = ry; scene.add(f); }
  { const sp = new T3.Mesh(new T3.ConeGeometry(7.5, 22, 4), slate); sp.position.set(-150, 83, -78); sp.rotation.y = Math.PI / 4; scene.add(sp); }
  // dome
  { const dr = new T3.Mesh(new T3.CylinderGeometry(14, 14, 14, 24), stone); dr.position.set(70, 30, -150); scene.add(dr); const dm = new T3.Mesh(new T3.SphereGeometry(14, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M({ color: '#6d7480' })); dm.position.set(70, 37, -150); scene.add(dm); box(30, 24, 40, stone, 70, 15, -150); const ln = new T3.Mesh(new T3.CylinderGeometry(2, 2, 7, 10), stone); ln.position.set(70, 54, -150); scene.add(ln); }
  // glass spire
  { const g = new T3.Mesh(new T3.ConeGeometry(16, 170, 4), new T3.MeshPhongMaterial({ color: '#7d8fb0', emissive: '#1c2640', shininess: 120, specular: '#ffd0a0' })); g.position.set(160, 88, -120); g.rotation.y = .3; scene.add(g); glow(160, 172, -120, 6, '#ff4040'); }
  // a twin-towered bridge across the river (along z) at x = -40
  for (const z of [-24, 24]) { box(9, 42, 9, stone, -40, 21, z); const r = new T3.Mesh(new T3.ConeGeometry(6.8, 10, 4), slate); r.position.set(-40, 47, z); r.rotation.y = Math.PI / 4; scene.add(r); for (const dx of [-3.6, 3.6]) for (const dz of [-3.6, 3.6]) { const p = new T3.Mesh(new T3.ConeGeometry(.9, 5, 4), slate); p.position.set(-40 + dx, 44.5, z + dz); scene.add(p); } }
  box(10, 2, 120, blue, -40, 9, 0); box(5, 3, 48, blue, -40, 37, 0);
  for (const s of [-1, 1]) for (const side of [-4.4, 4.4]) { const c = new T3.Mesh(new T3.BoxGeometry(.4, .4, 40), blue); c.position.set(-40 + side, 26, s * 44); c.rotation.x = s * .55; scene.add(c); }
  for (let z = -48; z <= 48; z += 8) glow(-40, 11, z, 2.2);
  // embankment lamps and their reflections
  const streaks = []; for (let x = -400; x <= 400; x += 14) { glow(x, 6, -46, 2.4); const st = new T3.Sprite(new T3.SpriteMaterial({ map: glowT, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, opacity: .5 })); st.position.set(x, .3, -38 + Math.random() * 4); st.scale.set(1.2, 9, 1); scene.add(st); streaks.push(st); }
  // 2) the terraced street in the rain (x = 1000, running along z)
  const SX = 1000; const road = new T3.Mesh(new T3.PlaneGeometry(12, 260), new T3.MeshPhongMaterial({ color: '#15161d', shininess: 110, specular: '#8a7a6a' })); road.rotation.x = -Math.PI / 2; road.position.set(SX, .02, 0); scene.add(road);
  for (const s of [-1, 1]) { const pv = new T3.Mesh(new T3.PlaneGeometry(4, 260), M({ color: '#3a3a42' })); pv.rotation.x = -Math.PI / 2; pv.position.set(SX + s * 8, .05, 0); scene.add(pv); }
  const bricks = ['#7a3b2c', '#8a4a34', '#6e3a30', '#9a5a3c', '#5e4a44'], doors = ['#1d3b6e', '#7a1a22', '#1f5a3a', '#222', '#c8a03a', '#5a2a6a'];
  const facade = (brick, door) => { const [c, g] = cvs(64, 96); g.fillStyle = brick; g.fillRect(0, 0, 64, 96); g.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < 96; y += 4) g.fillRect(0, y, 64, 1);
    const win = (x, y, w, h) => { const on = Math.random() < .62; g.fillStyle = '#eee'; g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = on ? (Math.random() < .5 ? '#ffcf7a' : '#ffe2a8') : '#141422'; g.fillRect(x, y, w, h); g.fillStyle = '#eee'; g.fillRect(x + w / 2 - .5, y, 1, h); };
    win(6, 12, 20, 24); win(38, 12, 20, 24); win(6, 54, 20, 26); g.fillStyle = door; g.fillRect(40, 56, 14, 40); g.fillStyle = '#ffd27a'; g.fillRect(43, 50, 8, 4); const t = new T3.CanvasTexture(c); return t; };
  const nH = lo ? 14 : 22; const roofM = M({ color: '#3a3f4a' });
  for (const s of [-1, 1]) for (let i = 0; i < nH; i++) { const z = -110 + i * 10; const tex = facade(bricks[(i * 3 + (s > 0 ? 1 : 0)) % bricks.length], doors[(i * 5 + (s > 0 ? 2 : 0)) % doors.length]);
    const mats = [M({ color: '#5a3a30' }), M({ color: '#5a3a30' }), roofM, roofM, M({ color: '#ffffff', map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .35 }), M({ color: '#ffffff', map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .35 })];
    const h = new T3.Mesh(new T3.BoxGeometry(10, 10, 9.6), mats); h.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; h.position.set(SX + s * 15, 5, z); scene.add(h);
    const rf = new T3.Mesh(roofG(9.6, false), roofM); rf.position.set(SX + s * 15, 11.6, z); scene.add(rf);
    if (i % 2 === 0) box(1.6, 3, 1.2, M({ color: '#6a3a2c' }), SX + s * 17, 14.5, z + 4.8); }
  const lamps = []; for (let z = -100; z <= 110; z += 18) for (const s of [-1, 1]) { box(.25, 6, .25, M({ color: '#1a1a1a' }), SX + s * 6.6, 3, z + (s > 0 ? 9 : 0)); lamps.push(glow(SX + s * 6.6, 6.2, z + (s > 0 ? 9 : 0), 4)); const r = glow(SX + s * 5.5, .1, z + (s > 0 ? 9 : 0), 3); r.scale.set(2, 7, 1); }
  // a red double-decker and a black cab
  const bus = new T3.Group(); { const red = M({ color: '#c8102e' }); const b = new T3.Mesh(new T3.BoxGeometry(2.6, 4.3, 11), red); b.position.y = 2.6; bus.add(b); const wm = new T3.MeshBasicMaterial({ color: '#ffe3a0' }); for (const y of [2.1, 3.9]) for (const s of [-1, 1]) { const w = new T3.Mesh(new T3.PlaneGeometry(10, .9), wm); w.position.set(s * 1.31, y, 0); w.rotation.y = s * Math.PI / 2; bus.add(w); } const fr = new T3.Mesh(new T3.PlaneGeometry(2.2, 1.2), wm); fr.position.set(0, 3.9, 5.51); bus.add(fr); for (const x of [-.9, .9]) { const hl = glow(x, 1.2, 5.6, 1.6); scene.remove(hl); bus.add(hl); } for (const z of [-3.8, 3.8]) for (const x of [-1.3, 1.3]) { const wh = new T3.Mesh(new T3.CylinderGeometry(.55, .55, .3, 12), M({ color: '#111' })); wh.rotation.z = Math.PI / 2; wh.position.set(x, .55, z); bus.add(wh); } }
  bus.position.set(SX - 2.8, 0, -120); scene.add(bus);
  const cab = new T3.Group(); { const bl = M({ color: '#111115' }); const b = new T3.Mesh(new T3.BoxGeometry(1.9, 1.1, 4.4), bl); b.position.y = .9; cab.add(b); const t = new T3.Mesh(new T3.BoxGeometry(1.7, .8, 2.4), bl); t.position.set(0, 1.85, -.2); cab.add(t); const sg = new T3.Mesh(new T3.BoxGeometry(.6, .2, .25), new T3.MeshBasicMaterial({ color: '#ffb400' })); sg.position.set(0, 2.35, .3); cab.add(sg); for (const x of [-.6, .6]) { const hl = glow(x, .9, -2.3, 1.2); scene.remove(hl); cab.add(hl); } }
  cab.position.set(SX + 2.8, 0, 90); cab.rotation.y = Math.PI; scene.add(cab);
  // rain
  const RN = lo ? 700 : 1800; const rp = new Float32Array(RN * 3); for (let i = 0; i < RN; i++) { rp[i * 3] = (Math.random() - .5) * 40; rp[i * 3 + 1] = Math.random() * 30; rp[i * 3 + 2] = (Math.random() - .5) * 60; }
  const rg = new T3.BufferGeometry(); rg.setAttribute('position', new T3.BufferAttribute(rp, 3)); const rain = new T3.Points(rg, new T3.PointsMaterial({ color: '#b8c4e0', size: .12, transparent: true, opacity: .6 })); scene.add(rain);
  // 3) the walk to the ground: rooftops, a railway viaduct with a train, the floodlit stadium glowing beyond (x = 2000)
  const VX = 2000; const gnd = new T3.Mesh(new T3.PlaneGeometry(600, 600), M({ color: '#16141c' })); gnd.rotation.x = -Math.PI / 2; gnd.position.set(VX, 0, 0); scene.add(gnd);
  for (let r = 0; r < (lo ? 5 : 8); r++) for (let i = 0; i < 14; i++) { const x = VX - 70 + i * 10 + (r % 2) * 5, z = 30 - r * 14; const t = facade(bricks[(i + r) % bricks.length], doors[(i * 2 + r) % doors.length]); const m = M({ color: '#ffffff', map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .3 }); box(9.6, 10, 10, [M({ color: '#4a3030' }), M({ color: '#4a3030' }), roofM, roofM, m, m], x, 5, z); const rf = new T3.Mesh(roofG(9.6, false), roofM); rf.position.set(x, 11.6, z); scene.add(rf); }
  const brick = M({ color: '#5b3328' }); for (let x = -140; x <= 140; x += 12) box(3, 14, 6, brick, VX + x, 7, -90); box(300, 3, 7, brick, VX, 15.5, -90);
  const train = new T3.Group(); for (let k = 0; k < 5; k++) { const car = new T3.Mesh(new T3.BoxGeometry(19, 3.6, 3), M({ color: '#d9dde2' })); car.position.set(k * 20, 0, 0); train.add(car); const w = new T3.Mesh(new T3.PlaneGeometry(17, .9), new T3.MeshBasicMaterial({ color: '#fff2c0' })); w.position.set(k * 20, .4, 1.51); train.add(w); } train.position.set(VX - 260, 19, -90); scene.add(train);
  // the stadium glow beyond the viaduct, in the club's colours
  const SZ = -250; const ring = new T3.Mesh(new T3.CylinderGeometry(70, 76, 30, 40, 1, true), new T3.MeshLambertMaterial({ color: '#2a2a36', emissive: home.body, emissiveIntensity: .25, side: T3.DoubleSide })); ring.scale.set(1, 1, .7); ring.position.set(VX, 15, SZ); scene.add(ring);
  const halo = glow(VX, 30, SZ, 260, '#fff3d8'); halo.material.opacity = .55;
  for (const [dx, dz] of [[-60, -40], [60, -40], [-60, 40], [60, 40]]) { box(1.5, 52, 1.5, M({ color: '#333' }), VX + dx, 26, SZ + dz * .7); glow(VX + dx, 54, SZ + dz * .7, 26, '#fffbe8'); }
  return {
    scene, bus, cab, train, rain, streaks, SX, VX, SZ,
    step(tl, dt) {
      streaks.forEach((s, i) => { s.material.opacity = .32 + .25 * Math.sin(tl * 3 + i * 1.7); });
      const p = rg.attributes.position; for (let i = 0; i < RN; i++) { let y = p.getY(i) - 22 * dt; if (y < 0) y += 30; p.setY(i, y); } p.needsUpdate = true;
    }
  };
}

// ---------- the film ----------
const CINE_LEN = 34;
function cineRun(host, ac, onEnd) {
  const ctl = { stopped: false, raf: 0 }; const music = cineMusic();
  ctl.sound = (a) => { music.start(a, ctl.tl || 0); const b = host.parentElement && host.parentElement.querySelector('.cine-snd'); if (b) b.textContent = '🔊 Sound on'; };
  ctl.stop = () => { ctl.stopped = true; cancelAnimationFrame(ctl.raf); music.stop(); try { if (ctl.ren) { ctl.ren.dispose(); ctl.ren.forceContextLoss && ctl.ren.forceContextLoss(); ctl.ren.domElement.remove(); } } catch (e) { } };
  const end = () => { if (!ctl.stopped) { ctl.stop(); onEnd && onEnd(); } };
  let photo = null, caption = 'Matchday memories';
  try { caption = localStorage.getItem('gaffer.photoCap') || caption; } catch (e) { }
  idbGet('introPhoto').then(v => { photo = v; }).catch(() => { });
  loadThree().then((T3) => { if (!ctl.stopped) build(T3); }).catch(end);
  function build(T3) {
    const lo = window.innerWidth < 760;
    const u = G && G.user && T(G.user) && !T(G.user).nat ? T(G.user) : null;
    const home = u ? { body: u.c1 || '#d0101b', trim: u.c2 || '#ffffff' } : { body: '#d0101b', trim: '#ffffff' };
    // the stadium, empty of players: lit pitch, goals, a full crowd, flares and smoke
    const scene = new T3.Scene(); scene.background = new T3.Color('#04060d'); scene.fog = new T3.Fog('#04060d', 220, 520);
    const cam = new T3.PerspectiveCamera(50, window.innerWidth / window.innerHeight, .3, 1400);
    const ren = new T3.WebGLRenderer({ antialias: !lo }); ren.setPixelRatio(lo ? 1 : Math.min(1.5, window.devicePixelRatio || 1)); ren.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
    ren.domElement.className = 'cine-cv'; ren.domElement.setAttribute('aria-hidden', 'true'); host.appendChild(ren.domElement); ctl.ren = ren;
    scene.add(new T3.HemisphereLight('#a8b8ff', '#1c2a1c', .7)); const key = new T3.DirectionalLight('#fff6e0', .75); key.position.set(-30, 80, 40); scene.add(key);
    const turf = new T3.Mesh(new T3.PlaneGeometry(P3.L + 30, P3.W + 26), new T3.MeshLambertMaterial({ color: '#2b6f31' })); turf.rotation.x = -Math.PI / 2; turf.position.y = -.02; scene.add(turf);
    const pitch = new T3.Mesh(new T3.PlaneGeometry(P3.L, P3.W), new T3.MeshLambertMaterial({ map: pitchTex(T3) })); pitch.rotation.x = -Math.PI / 2; scene.add(pitch);
    buildBowl(T3, scene, { night: true, fill: .98, home, screen: 'GAFFER 26/27' });
    const postM = new T3.MeshLambertMaterial({ color: '#ffffff' }); const netM = new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .3, side: T3.DoubleSide, wireframe: true });
    for (const s of [-1, 1]) { const gx = s * P3.L / 2; for (const z of [-3.66, 3.66]) { const p = new T3.Mesh(new T3.CylinderGeometry(.08, .08, 2.44, 8), postM); p.position.set(gx, 1.22, z); scene.add(p); } const bar = new T3.Mesh(new T3.CylinderGeometry(.08, .08, 7.32, 8), postM); bar.rotation.x = Math.PI / 2; bar.position.set(gx, 2.44, 0); scene.add(bar); const net = new T3.Mesh(new T3.BoxGeometry(2, 2.44, 7.32, 4, 4, 8), netM); net.position.set(gx + s, 1.22, 0); scene.add(net); }
    const glow = (() => { const [c, g] = cvs(64, 64); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,90,60,1)'); r.addColorStop(.4, 'rgba(255,40,20,.6)'); r.addColorStop(1, 'rgba(255,20,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T3.CanvasTexture(c); })();
    const smokeT = (() => { const [c, g] = cvs(64, 64); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(220,210,210,.55)'); r.addColorStop(1, 'rgba(220,210,210,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T3.CanvasTexture(c); })();
    const flares = [], smoke = [];
    for (let k = 0; k < 7; k++) { const t = -Math.PI * .22 + (k - 3) * .045; const [x, z] = bowlPt(P3.L / 2 + 5 + 8, P3.W / 2 + 5 + 8, t); const sp = new T3.Sprite(new T3.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: T3.AdditiveBlending })); sp.position.set(x, 9, z); sp.visible = false; scene.add(sp); flares.push(sp);
      for (let m = 0; m < 3; m++) { const sm = new T3.Sprite(new T3.SpriteMaterial({ map: smokeT, transparent: true, depthWrite: false })); sm.position.set(x, 6, z); sm.visible = false; sm.userData = { x, z, d: m }; scene.add(sm); smoke.push(sm); } }
    // flags waving in the stands, in the club's colours
    const flags = []; { const fm = [new T3.MeshLambertMaterial({ color: home.body, side: T3.DoubleSide }), new T3.MeshLambertMaterial({ color: home.trim, side: T3.DoubleSide })]; for (let k = 0; k < (lo ? 10 : 22); k++) { const t = Math.PI * (.55 + k * .04); const [x, z] = bowlPt(P3.L / 2 + 10, P3.W / 2 + 10, t); const f = new T3.Mesh(new T3.PlaneGeometry(3, 2, 6, 1), fm[k % 2]); f.position.set(x, 9 + (k % 3), z); f.lookAt(0, 9, 0); scene.add(f); flags.push(f); } }
    const L = londonScene(T3, lo, home);
    const txt = host.parentElement.querySelector('.cine-txt'); const say = (h, cls) => { if (txt.dataset.h !== h) { txt.dataset.h = h; txt.className = 'cine-txt ' + (cls || ''); txt.innerHTML = h; } };
    const ph = host.parentElement.querySelector('.cine-photo');
    const fly = new T3.CatmullRomCurve3([[-260, 130, -230], [-180, 100, -150], [-105, 84, -80], [-40, 62, -34], [-4, 26, -44]].map(p => new T3.Vector3(...p)));
    const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k)); const ease = (k) => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
    const lt = (() => { let el = host.parentElement.querySelector('.cine-lt'); if (!el) { host.parentElement.insertAdjacentHTML('beforeend', '<div class="cine-lt"></div>'); el = host.parentElement.querySelector('.cine-lt'); } return (h) => { if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; el.classList.toggle('on', !!h); } }; })();
    const clubN = esc(((u && u.name) || 'GAFFER FC').toUpperCase());
    const t0 = performance.now(); let lastT = t0, shake = 0;
    const BAR = 60 / 72 * 4; const B = (n) => n * BAR; // cuts on the bar lines of the music
    const loop = () => {
      if (ctl.stopped) return; const now = performance.now(); const dt = Math.min(.08, (now - lastT) / 1000); lastT = now; const tl = UI.cineAt != null ? UI.cineAt : (now - t0) / 1000; ctl.tl = tl; // UI.cineAt: test hook to hold a moment of the film
      if (tl > CINE_LEN) return end();
      const W = host.clientWidth || window.innerWidth, H = host.clientHeight || window.innerHeight; if (ctl.w !== W || ctl.h !== H) { ctl.w = W; ctl.h = H; ren.setSize(W, H); cam.aspect = W / H; cam.updateProjectionMatrix(); }
      let cp_, look, use = scene, lower = ''; flares.forEach(f => f.visible = false); smoke.forEach(s => s.visible = false); ph.classList.remove('on'); ctl.scene = '';
      flags.forEach((f, i) => { const a = f.geometry.attributes.position; for (let j = 0; j < a.count; j++) { const x = a.getX(j); a.setZ(j, Math.sin(tl * 4 + x * 1.6 + i) * .35 * (x + 1.5) / 3); } a.needsUpdate = true; });
      if (tl < B(2)) { // the river at dusk: past the bridge towards the skyline
        use = L.scene; ctl.scene = 'river'; L.step(tl, dt); const q = tl / B(2);
        cp_ = { x: lerp(120, -10, ease(q)), y: lerp(6, 9, q), z: lerp(30, 34, q) }; look = { x: lerp(40, -80, ease(q)), y: lerp(22, 30, q), z: -80 };
        say(tl > .8 && tl < 4.6 ? '<span class="c-small">AYEP INTERACTIVE presents</span>' : tl > 4.9 ? '<span class="c-mid">This city</span>' : '', 'fade');
        lower = tl > 1.2 ? '<i style="background:#e9a06a"></i><div><b>LONDON</b><span>Matchday · dusk</span></div>' : '';
      } else if (tl < B(4)) { // the terraced street in the rain; the bus goes by
        use = L.scene; ctl.scene = 'street'; L.step(tl, dt); const q = (tl - B(2)) / (2 * BAR);
        L.bus.position.z = lerp(-120, 80, q * 1.15); L.cab.position.z = lerp(90, -60, q);
        cp_ = { x: L.SX - 6.2, y: 1.7, z: lerp(40, 18, q) }; look = { x: L.SX + 1.5, y: lerp(2.5, 4.5, q), z: lerp(-10, -40, q) };
        L.rain.position.set(cp_.x, 0, cp_.z - 10);
        say(q > .15 ? '<span class="c-mid">These streets</span>' : '', 'fade');
        lower = '<i style="background:#c8102e"></i><div><b>KICK-OFF 20:00</b><span>The walk to the ground</span></div>';
      } else if (tl < B(5)) { // over the rooftops: the train on the viaduct, the floodlights beyond
        use = L.scene; ctl.scene = 'viaduct'; L.step(tl, dt); const q = (tl - B(4)) / BAR;
        L.train.position.x = L.VX - 260 + q * 260;
        cp_ = { x: L.VX + lerp(-20, 0, q), y: lerp(4, 30, ease(q)), z: lerp(60, 40, q) }; look = { x: L.VX, y: lerp(16, 20, q), z: L.SZ };
        L.rain.position.set(cp_.x, 0, cp_.z - 10);
        say(q > .2 ? '<span class="c-mid">This club</span>' : '', 'fade');
      } else if (tl < B(6)) { // flying in over the roof into the bowl
        ctl.scene = 'flyin'; const q = (tl - B(5)) / BAR; const p = fly.getPoint(ease(q)); cp_ = p; look = { x: 0, y: 5, z: 0 };
        say(q > .55 ? '<span class="c-mid">Home</span>' : '', 'fade');
      } else if (tl < B(8)) { // the crowd sings: a slow sweep along the stands, flags, flares and smoke; the photo, if there is one
        ctl.scene = 'stands'; const q = (tl - B(6)) / (2 * BAR);
        flares.forEach((f, i) => { f.visible = true; f.scale.setScalar(4.5 + Math.sin(tl * 13 + i) * .8); }); smoke.forEach(s => { s.visible = true; const a = ((tl - B(6)) * .35 + s.userData.d) % 3; s.position.set(s.userData.x, 6 + a * 4, s.userData.z); s.scale.setScalar(3 + a * 3); s.material.opacity = Math.max(0, .6 - a * .2); });
        const a = -Math.PI * .85 + q * 1.4; cp_ = { x: Math.cos(a) * 30, y: 3 + q * 6, z: Math.sin(a) * 22 }; look = { x: Math.cos(a) * 70, y: 10, z: Math.sin(a) * 52 };
        lower = `<i style="background:${esc(home.body)}"></i><div><b>${clubN}</b><span>Home, tonight</span></div>`;
        if (photo && q > .5) { if (ph.dataset.src !== '1') { ph.querySelector('img').src = photo; ph.dataset.src = '1'; ph.querySelector('.cp-cap').textContent = caption; } ph.classList.add('on'); say(''); }
        else say(q > .12 ? '<span class="c-mid">Your club. Your story.</span>' : '', 'fade');
      } else { // the title over the stadium
        ctl.scene = 'final'; const q = (tl - B(8)) / (CINE_LEN - B(8)); flares.forEach(f => f.visible = true);
        cp_ = { x: lerp(-36, 30, q), y: lerp(34, 22, q), z: -40 }; look = { x: 0, y: 0, z: 0 }; if (tl < B(8) + .1) shake = .9;
        say('<b class="c-big">GAFFER</b><b class="c-yr">26/27</b><span class="c-small">Football management · tap to continue</span>', 'slam final');
      }
      lt(lower);
      shake *= .9; const sx = (Math.random() - .5) * shake, sy = (Math.random() - .5) * shake;
      cam.position.set(cp_.x + sx, cp_.y + sy, cp_.z); cam.lookAt(look.x, look.y, look.z);
      ren.render(use, cam); ctl.raf = requestAnimationFrame(loop);
    };
    if (ac) ctl.sound(ac);
    ctl.raf = requestAnimationFrame(loop);
  }
  return ctl;
}

// ---------- Game > Options: cinematic on/off and the intro photo ----------
const _scrGameC = scrGame;
scrGame = function () {
  const html = _scrGameC();
  const on = introPref('cine') !== 'off'; let cap = 'Matchday memories'; try { cap = localStorage.getItem('gaffer.photoCap') || cap; } catch (e) { }
  const box = `<div class="box pad" id="cinebox"><h2 class="sect" style="margin-top:0">Cinematic intro</h2>
    <label class="row" style="gap:8px;cursor:pointer"><input type="checkbox" data-cine="tg" ${on ? 'checked' : ''}> Play the 3D cinematic intro (needs an internet connection the first time)</label>
    <h3 class="h3" style="margin-top:10px">Intro photo</h3>
    <p class="dim" style="font-size:12.5px;margin:0 0 6px">Add one of your own photos to the intro as a "memories" card. It stays in this browser on this device only and is never uploaded or published.</p>
    <div class="row" style="gap:10px;align-items:center;flex-wrap:wrap"><img id="cinePrev" alt="Your intro photo" style="display:none;max-width:160px;max-height:110px;border:1px solid var(--line);border-radius:4px"><label class="btn" style="cursor:pointer">Choose photo<input type="file" id="cinePhoto" accept="image/*" style="display:none"></label><button class="btn" data-a="cinephotodel" id="cineDel" style="display:none">Remove photo</button></div>
    <label class="lb" for="cineCap" style="margin-top:8px">Caption</label><input class="f" id="cineCap" maxlength="40" value="${esc(cap)}" style="max-width:320px">
    <div style="margin-top:8px"><button class="btn" data-a="cineplay">Play the cinematic now</button></div></div>`;
  setTimeout(cinePrev, 0);
  const i = html.lastIndexOf('</div><div id="exp">');
  return i > 0 ? html.slice(0, i) + box + html.slice(i) : html + box;
};
function cinePrev() { const im = document.getElementById('cinePrev'); if (!im) return; idbGet('introPhoto').then(v => { im.style.display = v ? '' : 'none'; if (v) im.src = v; const d = document.getElementById('cineDel'); if (d) d.style.display = v ? '' : 'none'; }); }
Object.assign(ACT, {
  cinephotodel: () => { idbSet('introPhoto', null).then(() => { toast('Intro photo removed.'); cinePrev(); }); },
  cineplay: () => { introPref('cine', 'on'); runIntro({ cineOnly: true }); }
});
document.addEventListener('change', (ev) => {
  const el = ev.target; if (!el) return;
  if (el.dataset && el.dataset.cine === 'tg') { introPref('cine', el.checked ? 'on' : 'off'); toast(el.checked ? 'The cinematic intro will play when the game opens.' : 'The cinematic intro is off.'); }
  if (el.id === 'cinePhoto' && el.files && el.files[0]) shrinkPhoto(el.files[0]).then(d => idbSet('introPhoto', d)).then(() => { toast('Photo saved on this device for the intro.'); cinePrev(); }).catch(() => toast('That file could not be used as a photo.'));
  if (el.id === 'cineCap') { try { localStorage.setItem('gaffer.photoCap', el.value.trim() || 'Matchday memories'); } catch (e) { } toast('Caption saved.'); }
});
