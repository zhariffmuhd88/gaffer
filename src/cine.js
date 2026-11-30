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
// Piano arpeggios on their own (river, street), then strings, a simple piano melody and a heartbeat drum (the walk),
// a drum roll into the tunnel, then a choir pad, a singing crowd and stomp-claps, and a final held chord under the title. Written for GAFFER (no existing song used).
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
    // bars 0-3: piano alone (river, street); 4-5: strings, bass, melody, heartbeat (the walk); 6: building, a drum roll
    // into the tunnel; 7: the crowd sings, choir, stomp-claps (out of the tunnel); 8-9: the held chord under the title
    let n = Math.ceil(from / E8); for (; n * E8 < to; n++) {
      const tl = n * E8, at = S.t0 + tl; if (at < S.ac.currentTime - .02) continue; const bar = Math.floor(tl / BAR + 1e-6), e = n % 8; if (bar > 9) continue; const ch = CH[bar];
      if (bar < 8) { const arp = [ch[1], ch[2], ch[3], ch[1] + 12, ch[3], ch[2], ch[3], ch[1] + 12]; piano(at, arp[e], bar < 4 ? .17 : .11, 1.7); }
      if (e === 0) {
        if (bar >= 4) bass(at, ch[0], BAR * .95);
        if (bar >= 4 && bar < 8) pad(at, ch.slice(1), BAR, bar < 6 ? .035 : .05, false);
        if (bar === 7) { pad(at, ch.slice(1), BAR, .05, true); crowd(at, BAR + 1.2, .2); }
        if (bar === 8) { boom(at); pad(at, [55, 59, 62, 67], BAR * 2, .06, false); pad(at, [55, 59, 62], BAR * 2, .05, true); crowd(at, BAR * 2, .22); piano(at, 43, .3, 5); piano(at, 55, .2, 5); piano(at, 79, .14, 5); }
      }
      if (bar >= 4 && bar < 8 && e % 2 === 0) { const m = MEL[bar - 4][e / 2]; if (m) piano(at + .01, m, .2, 1.8); }
      if (bar >= 4 && bar < 6 && (e === 0 || e === 4)) drum(at, .3);
      if (bar === 6 && e % 2 === 0) drum(at, .4);
      if (bar === 7 && e % 2 === 0) drum(at, .52);
      if (bar === 7 && (e === 2 || e === 6)) clap(at);
    }
    const rl = 6 * BAR + BAR / 2; if (rl >= from && rl < to) roll(S.t0 + rl, BAR / 2 - .05);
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
  const bricks = ['#7a3b2c', '#8a4a34', '#6e3a30', '#9a5a3c', '#5e4a44'], doors = ['#a3121f', '#1d3b6e', '#b3141f', '#222', '#8e0f1a', '#1f5a3a', '#c8102e'];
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
  // silhouettes: kids in the street, fans on the walk to the ground (no faces, no kits)
  const silM = M({ color: '#0b0a10' }), redM = M({ color: '#c8102e', emissive: '#3a0008' }), whiteM = M({ color: '#f2f2f2', emissive: '#222' });
  const sil = (sc, scarf) => { const g = new T3.Group(); const body = new T3.Mesh(new T3.BoxGeometry(.5, .7, .28), silM); body.position.y = 1.15; g.add(body); const head = new T3.Mesh(new T3.SphereGeometry(.14, 10, 8), silM); head.position.y = 1.65; g.add(head);
    const legs = [], arms = []; for (const x of [-.13, .13]) { const pv = new T3.Group(); pv.position.set(x, .8, 0); const l = new T3.Mesh(new T3.BoxGeometry(.16, .8, .18), silM); l.position.y = -.4; pv.add(l); g.add(pv); legs.push(pv); }
    for (const x of [-.32, .32]) { const pv = new T3.Group(); pv.position.set(x, 1.45, 0); const a = new T3.Mesh(new T3.BoxGeometry(.12, .6, .14), silM); a.position.y = -.3; pv.add(a); g.add(pv); arms.push(pv); }
    if (scarf) { const sm = scarf === 2 ? whiteM : redM; const s1 = new T3.Mesh(new T3.BoxGeometry(.54, .1, .32), sm); s1.position.y = 1.48; g.add(s1); const s2 = new T3.Mesh(new T3.BoxGeometry(.1, .38, .05), scarf === 2 ? redM : whiteM); s2.position.set(.12, 1.3, .16); g.add(s2); }
    g.scale.setScalar(sc); g.userData = { legs, arms, ph: Math.random() * 6 }; scene.add(g); return g; };
  const walk = (g, sp, t, amp) => { const a = Math.sin(t * sp + g.userData.ph) * (amp || .6); g.userData.legs[0].rotation.x = a; g.userData.legs[1].rotation.x = -a; g.userData.arms[0].rotation.x = -a * .7; g.userData.arms[1].rotation.x = a * .7; };
  // red-and-white: scarves tied to the lamp posts, flags in the windows
  const scarfT = (() => { const [c, g] = cvs(8, 64); for (let y = 0; y < 64; y += 8) { g.fillStyle = (y / 8) % 2 ? '#f4f4f4' : '#c8102e'; g.fillRect(0, y, 8, 8); } return new T3.CanvasTexture(c); })();
  const flagT = (() => { const [c, g] = cvs(48, 32); g.fillStyle = '#c8102e'; g.fillRect(0, 0, 48, 32); g.fillStyle = '#f4f4f4'; g.fillRect(0, 12, 48, 8); g.fillRect(20, 0, 8, 32); return new T3.CanvasTexture(c); })();
  for (let z = -100; z <= 110; z += 18) for (const s of [-1, 1]) { const zz = z + (s > 0 ? 9 : 0); const sc = new T3.Mesh(new T3.PlaneGeometry(.32, 1.7), new T3.MeshLambertMaterial({ map: scarfT, side: T3.DoubleSide, emissive: '#2a0a0a' })); sc.position.set(SX + s * 6.35, 4.3, zz); sc.rotation.y = Math.PI / 2; sc.rotation.z = s * .08; scene.add(sc); }
  for (const s of [-1, 1]) for (let i = 0; i < nH; i += 3) { const f = new T3.Mesh(new T3.PlaneGeometry(1.5, 1), new T3.MeshLambertMaterial({ map: flagT, side: T3.DoubleSide, emissive: '#331010' })); f.position.set(SX + s * 9.92, 7.4, -110 + i * 10 + (s > 0 ? 2 : -2)); f.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(f); }
  // kids kicking a ball under a lamp
  const kids = [[-2.2, 7], [1.4, 3.2], [-.4, -.6]].map(([dx, z]) => { const k = sil(.72, 0); k.position.set(SX + dx, 0, z); return k; });
  const poolT = (() => { const [c, g] = cvs(64, 64); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,214,150,.9)'); r.addColorStop(1, 'rgba(255,200,130,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T3.CanvasTexture(c); })();
  const pool = (x, z, r) => { const m = new T3.Mesh(new T3.PlaneGeometry(r, r), new T3.MeshBasicMaterial({ map: poolT, transparent: true, depthWrite: false, blending: T3.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.position.set(x, .06, z); scene.add(m); return m; };
  pool(SX - .4, 3.5, 13); { const pl = new T3.PointLight('#ffcf8a', 1.6, 22); pl.position.set(SX - 2, 5.5, 4); scene.add(pl); }
  const ballM = new T3.Mesh(new T3.SphereGeometry(.16, 12, 10), M({ color: '#e8e8e8', emissive: '#333' })); ballM.position.set(SX, .16, 4); scene.add(ballM);
  // 3) the walk to the ground (x = 2000): a road between terraces, a pub on the corner, an old field cannon, fans
  //    walking under a railway viaduct towards the floodlights glowing in the club's colours
  const VX = 2000; const gnd = new T3.Mesh(new T3.PlaneGeometry(600, 600), M({ color: '#16141c' })); gnd.rotation.x = -Math.PI / 2; gnd.position.set(VX, -.02, -80); scene.add(gnd);
  const road2 = new T3.Mesh(new T3.PlaneGeometry(12, 420), new T3.MeshPhongMaterial({ color: '#14151b', shininess: 110, specular: '#8a6a5a' })); road2.rotation.x = -Math.PI / 2; road2.position.set(VX, .02, -80); scene.add(road2);
  for (const s of [-1, 1]) for (let i = 0; i < (lo ? 10 : 14); i++) { const z = 70 - i * 10; if (s > 0 && (z === 20 || z === 10)) continue; const tex = facade(bricks[(i * 2 + (s > 0 ? 1 : 3)) % bricks.length], doors[(i * 3 + (s > 0 ? 1 : 0)) % doors.length]); const fm = M({ color: '#ffffff', map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .32 });
    const h = new T3.Mesh(new T3.BoxGeometry(10, 10, 9.6), [M({ color: '#4a3030' }), M({ color: '#4a3030' }), roofM, roofM, fm, fm]); h.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; h.position.set(VX + s * 15, 5, z); scene.add(h);
    const rf = new T3.Mesh(roofG(9.6, false), roofM); rf.position.set(VX + s * 15, 11.6, z); scene.add(rf); }
  for (let z = 60; z >= -60; z -= 20) for (const s of [-1, 1]) { box(.25, 6, .25, M({ color: '#1a1a1a' }), VX + s * 6.6, 3, z); glow(VX + s * 6.6, 6.2, z, 4); const sc = new T3.Mesh(new T3.PlaneGeometry(.32, 1.7), new T3.MeshLambertMaterial({ map: scarfT, side: T3.DoubleSide, emissive: '#2a0a0a' })); sc.position.set(VX + s * 6.35, 4.3, z); sc.rotation.y = Math.PI / 2; scene.add(sc); }
  // the pub
  { const pubT = (() => { const [c, g] = cvs(140, 120); g.fillStyle = '#6e3a2c'; g.fillRect(0, 0, 140, 120); for (const x of [14, 60, 106]) { g.fillStyle = '#eee'; g.fillRect(x - 1, 14, 22, 26); g.fillStyle = '#ffcf7a'; g.fillRect(x, 15, 20, 24); }
      g.fillStyle = '#123a26'; g.fillRect(0, 56, 140, 64); g.fillStyle = '#c8a24a'; g.fillRect(0, 56, 140, 6); for (const x of [8, 52, 96]) { g.fillStyle = '#ffd890'; g.fillRect(x, 68, 36, 40); g.fillStyle = 'rgba(10,8,12,.85)'; for (let k = 0; k < 4; k++) { const cx = x + 5 + k * 8 + Math.random() * 3; g.beginPath(); g.arc(cx, 84, 3.2, 0, 7); g.fill(); g.fillRect(cx - 3.5, 87, 7, 21); } } return new T3.CanvasTexture(c); })();
    const pm = M({ color: '#ffffff', map: pubT, emissive: '#ffffff', emissiveMap: pubT, emissiveIntensity: .5 }); const pub = new T3.Mesh(new T3.BoxGeometry(12, 12, 18), [M({ color: '#4a3030' }), pm, roofM, roofM, M({ color: '#4a3030' }), M({ color: '#4a3030' })]); pub.position.set(VX + 15, 6, 15); scene.add(pub);
    const sign = box(.2, 1.6, 1.2, M({ color: '#2a1a10', emissive: '#3a2a10' }), VX + 8.6, 6.4, 22); box(1.4, .12, .12, M({ color: '#111' }), VX + 9.2, 7.3, 22); glow(VX + 8.4, 7.6, 22, 3); glow(VX + 9, 2.6, 15, 9, '#ffcf8a'); }
  // an old field cannon on a plinth (a generic object, not an emblem)
  { const cx = VX - 8.6, cz = 12; box(1.6, .9, 2.6, M({ color: '#5a5650' }), cx, .45, cz); const iron = new T3.MeshPhongMaterial({ color: '#1c1c1e', shininess: 60 }); const br = new T3.Mesh(new T3.CylinderGeometry(.24, .34, 2.6, 14), iron); br.rotation.x = Math.PI / 2 - .16; br.position.set(cx, 1.45, cz + .3); scene.add(br);
    for (const dx of [-.55, .55]) { const w = new T3.Mesh(new T3.CylinderGeometry(.55, .55, .14, 16), M({ color: '#3a2a1a' })); w.rotation.z = Math.PI / 2; w.position.set(cx + dx, 1.05, cz - .3); scene.add(w); } glow(cx, 3.2, cz, 5, '#ffcf8a'); }
  // the viaduct across the road, a red train passing over
  const brick = M({ color: '#5b3328' }); for (let x = -138; x <= 138; x += 12) box(3, 14, 6, brick, VX + x, 7, -90); box(300, 3, 7, brick, VX, 15.5, -90);
  const train = new T3.Group(); for (let k = 0; k < 5; k++) { const car = new T3.Mesh(new T3.BoxGeometry(19, 3.6, 3), M({ color: '#b3121d', emissive: '#200005' })); car.position.set(k * 20, 0, 0); train.add(car); const w = new T3.Mesh(new T3.PlaneGeometry(17, .9), new T3.MeshBasicMaterial({ color: '#fff2c0' })); w.position.set(k * 20, .4, 1.51); train.add(w); } train.position.set(VX - 260, 19, -90); scene.add(train);
  // fans walking to the ground, scarves on
  for (let z = 60; z >= -60; z -= 20) for (const s of [-1, 1]) pool(VX + s * 5, z, 12);
  glow(VX, 7, -86, 70, '#ffd9a0').material.opacity = .75; pool(VX, -70, 40); { const pl = new T3.PointLight('#ffd9a0', 2.2, 90); pl.position.set(VX, 10, -60); scene.add(pl); }
  const fans = []; for (let i = 0; i < (lo ? 18 : 40); i++) { const f = sil(.95 + Math.random() * .12, 1 + (i % 3 === 0 ? 1 : 0)); const lane = (Math.random() - .5) * 15; f.position.set(VX + lane, 0, 52 - Math.random() * 100); f.rotation.y = Math.PI; f.userData.sp = 1.2 + Math.random() * .5; fans.push(f); }
  // the stadium glow beyond the viaduct
  const SZ = -250; const ring = new T3.Mesh(new T3.CylinderGeometry(70, 76, 30, 40, 1, true), new T3.MeshLambertMaterial({ color: '#2a2a36', emissive: home.body, emissiveIntensity: .25, side: T3.DoubleSide })); ring.scale.set(1, 1, .7); ring.position.set(VX, 15, SZ); scene.add(ring);
  const halo = glow(VX, 30, SZ, 260, '#fff3d8'); halo.material.opacity = .5;
  for (const [dx, dz] of [[-60, -40], [60, -40], [-60, 40], [60, 40]]) { box(1.5, 52, 1.5, M({ color: '#333' }), VX + dx, 26, SZ + dz * .7); glow(VX + dx, 54, SZ + dz * .7, 26, '#fffbe8'); }
  // 4) the old ground's front (x = 3000): a cream art-deco facade with a clock, turnstiles, bunting, then the tunnel
  const DX = 3000; const g4 = new T3.Mesh(new T3.PlaneGeometry(300, 200), M({ color: '#17151c' })); g4.rotation.x = -Math.PI / 2; g4.position.set(DX, -.02, 20); scene.add(g4);
  const road4 = new T3.Mesh(new T3.PlaneGeometry(200, 24), new T3.MeshPhongMaterial({ color: '#14151b', shininess: 110, specular: '#8a6a5a' })); road4.rotation.x = -Math.PI / 2; road4.position.set(DX, .02, 30); scene.add(road4);
  const cream = M({ color: '#e6dcc2', emissive: '#2a2418' }), cream2 = M({ color: '#cfc2a0', emissive: '#221d12' });
  box(110, 20, 3, cream, DX, 10, -10); for (let x = -54; x <= 54; x += 9) box(1.6, 20.6, 1.2, cream2, DX + x, 10.3, -8.3); box(112, 1.2, 1.4, cream2, DX, 16.6, -8.2); box(112, 1, 1.4, cream2, DX, 6.4, -8.2);
  box(30, 3, 3.2, cream, DX, 21.5, -10); box(16, 3, 3.4, cream, DX, 24.5, -10);
  { const roof = new T3.Mesh(new T3.BoxGeometry(130, 2, 40), M({ color: '#202330' })); roof.position.set(DX, 31, -40); roof.rotation.x = .12; scene.add(roof); for (const x of [-50, 50]) glow(DX + x, 40, -50, 34, '#fffbe8'); glow(DX, 34, -60, 150, '#fff3d8').material.opacity = .4; }
  // the clock: just before eight
  { const face = new T3.Mesh(new T3.CircleGeometry(2.4, 40), new T3.MeshBasicMaterial({ color: '#f4eedc' })); face.position.set(DX, 24.5, -8.25); scene.add(face); const rim = new T3.Mesh(new T3.RingGeometry(2.4, 2.75, 40), M({ color: '#1c1c1c' })); rim.position.set(DX, 24.5, -8.2); scene.add(rim);
    const hand = (len, w, ang) => { const h = new T3.Mesh(new T3.PlaneGeometry(w, len), new T3.MeshBasicMaterial({ color: '#111' })); h.geometry.translate(0, len / 2, 0); h.position.set(DX, 24.5, -8.15); h.rotation.z = -ang; scene.add(h); };
    hand(1.4, .16, (7 + 58 / 60) / 12 * Math.PI * 2); hand(2.0, .1, 58 / 60 * Math.PI * 2); for (let k = 0; k < 12; k++) { const t = k / 12 * Math.PI * 2; box(.12, .4, .05, M({ color: '#111' }), DX + Math.sin(t) * 2.05, 24.5 + Math.cos(t) * 2.05, -8.17).rotation.z = -t; } glow(DX, 24.5, -7, 9, '#fff1c8'); }
  // entrance and turnstiles
  box(7, 5.5, .4, new T3.MeshBasicMaterial({ color: '#05060a' }), DX, 2.75, -8.25);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const x = DX + s * (7 + k * 3.4); box(2.4, 3, .6, M({ color: '#2a2a30' }), x, 1.5, -8); const lit = new T3.Mesh(new T3.PlaneGeometry(1.4, .9), new T3.MeshBasicMaterial({ color: '#ffd27a' })); lit.position.set(x, 1.9, -7.68); scene.add(lit); box(.18, 3.2, .18, k % 2 ? whiteM : redM, x + 1.4, 1.6, -7.6); }
  for (let x = -52; x <= 52; x += 1.6) { const tr = new T3.Mesh(new T3.ConeGeometry(.45, .9, 3), (Math.round((x + 52) / 1.6) % 2) ? whiteM : redM); tr.rotation.x = Math.PI; tr.position.set(DX + x, 12.6 + Math.abs(Math.sin(x / 9 * Math.PI)) * -.7, -7.5); scene.add(tr); }
  for (let x = -48; x <= 48; x += 16) glow(DX + x, 5, -6.5, 5);
  // the tunnel: concrete, strip lights, the pitch light at the end
  { const tw = new T3.Mesh(new T3.BoxGeometry(4.4, 3.4, 44), new T3.MeshLambertMaterial({ color: '#2a2e36', side: T3.BackSide })); tw.position.set(DX, 1.7, -31); scene.add(tw);
    for (let z = -12; z >= -50; z -= 4.5) { const l = new T3.Mesh(new T3.BoxGeometry(1.6, .08, .3), new T3.MeshBasicMaterial({ color: '#f6f2e4' })); l.position.set(DX, 3.32, z); scene.add(l); }
    const end = new T3.Mesh(new T3.PlaneGeometry(4.4, 3.4), new T3.MeshBasicMaterial({ color: '#f7f6ee' })); end.position.set(DX, 1.7, -52.9); scene.add(end); glow(DX, 1.8, -52, 12, '#ffffff'); }
  return {
    scene, bus, cab, train, rain, streaks, kids, ball: ballM, fans, SX, VX, SZ, DX,
    step(tl, dt) {
      streaks.forEach((s, i) => { s.material.opacity = .32 + .25 * Math.sin(tl * 3 + i * 1.7); });
      const p = rg.attributes.position; for (let i = 0; i < RN; i++) { let y = p.getY(i) - 22 * dt; if (y < 0) y += 30; p.setY(i, y); } p.needsUpdate = true;
    },
    kidsAt(q, tl) {   // two kids pass the ball, the third chases; the ball finally rolls into the gutter
      const A = kids[0].position, Bp = kids[1].position, C = kids[2].position; kids.forEach((k, i) => walk(k, 9, tl + i, .45));
      if (q < .8) { const r = (Math.sin(q * 9 - Math.PI / 2) + 1) / 2; this.ball.position.set(lerpS(A.x, Bp.x, r), .16 + Math.abs(Math.sin(q * 9)) * .5, lerpS(A.z, Bp.z, r)); C.x += (this.ball.position.x - C.x) * .04; }
      else { const r = (q - .8) / .2; this.ball.position.set(lerpS(Bp.x, SX + 5.6, r), .16, lerpS(Bp.z, Bp.z - 6, r)); this.ball.rotation.x -= .2; }
      kids[0].lookAt(this.ball.position.x, 0, this.ball.position.z); kids[1].lookAt(this.ball.position.x, 0, this.ball.position.z);
    },
    fansAt(tl, dt) { for (const f of fans) { f.position.z -= f.userData.sp * dt; if (f.position.z < -75) f.position.z += 120; walk(f, 6.5, tl); } }
  };
}
const lerpS = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));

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
    // film grade: a warm, slightly faded night look, a vignette and fine grain over everything
    const par = host.parentElement; if (!par.querySelector('.cine-grade')) { const gEl = document.createElement('div'); gEl.className = 'cine-grade' + (lo ? ' lo' : ''); const [gc, gg] = cvs(96, 96); const id = gg.createImageData(96, 96); for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } gg.putImageData(id, 0, 0); gEl.innerHTML = `<i style="background-image:url(${gc.toDataURL()})"></i>`; host.insertAdjacentElement('afterend', gEl); }
    // the stadium at night, empty of players: mist, floodlight beams through it, a dark wet pitch, the crowd in shadow
    const scene = new T3.Scene(); scene.background = new T3.Color('#05070c'); scene.fog = new T3.Fog('#0b0e16', 40, 330);
    const cam = new T3.PerspectiveCamera(50, window.innerWidth / window.innerHeight, .3, 1400);
    const ren = new T3.WebGLRenderer({ antialias: !lo }); ren.setPixelRatio(lo ? 1 : Math.min(1.5, window.devicePixelRatio || 1)); ren.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
    ren.domElement.className = 'cine-cv' + (lo ? '' : ' graded'); ren.domElement.setAttribute('aria-hidden', 'true'); host.appendChild(ren.domElement); ctl.ren = ren;
    scene.add(new T3.HemisphereLight('#7d88b8', '#0c120c', .5)); const key = new T3.DirectionalLight('#fff2d6', .55); key.position.set(-30, 80, 40); scene.add(key);
    const turf = new T3.Mesh(new T3.PlaneGeometry(P3.L + 30, P3.W + 26), new T3.MeshLambertMaterial({ color: '#173d1c' })); turf.rotation.x = -Math.PI / 2; turf.position.y = -.02; scene.add(turf);
    const pitch = new T3.Mesh(new T3.PlaneGeometry(P3.L, P3.W), new T3.MeshPhongMaterial({ map: pitchTex(T3), color: '#7f9a82', shininess: 30, specular: '#38433a' })); pitch.rotation.x = -Math.PI / 2; scene.add(pitch);
    buildBowl(T3, scene, { night: true, fill: .98, home, screen: 'GAFFER 26/27' });
    const postM = new T3.MeshLambertMaterial({ color: '#d8d8d8' }); const netM = new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .18, side: T3.DoubleSide, wireframe: true });
    for (const s of [-1, 1]) { const gx = s * P3.L / 2; for (const z of [-3.66, 3.66]) { const p = new T3.Mesh(new T3.CylinderGeometry(.08, .08, 2.44, 8), postM); p.position.set(gx, 1.22, z); scene.add(p); } const bar = new T3.Mesh(new T3.CylinderGeometry(.08, .08, 7.32, 8), postM); bar.rotation.x = Math.PI / 2; bar.position.set(gx, 2.44, 0); scene.add(bar); const net = new T3.Mesh(new T3.BoxGeometry(2, 2.44, 7.32, 4, 4, 8), netM); net.position.set(gx + s, 1.22, 0); scene.add(net); }
    const cvsGlow = (stops) => { const [c, g] = cvs(64, 64); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([o, col]) => r.addColorStop(o, col)); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T3.CanvasTexture(c); };
    const flareT = cvsGlow([[0, 'rgba(255,90,60,1)'], [.4, 'rgba(255,40,20,.6)'], [1, 'rgba(255,20,0,0)']]), smokeT = cvsGlow([[0, 'rgba(220,210,210,.55)'], [1, 'rgba(220,210,210,0)']]), lampT = cvsGlow([[0, 'rgba(255,250,225,1)'], [.3, 'rgba(255,245,215,.5)'], [1, 'rgba(255,240,200,0)']]);
    // floodlight beams cutting through the mist, and the lamps themselves
    const beams = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const lp = new T3.Vector3(sx * (P3.L / 2 + 26), 46, sz * (P3.W / 2 + 26)); const g = new T3.ConeGeometry(30, 70, 28, 1, true); g.translate(0, -35, 0); g.rotateX(-Math.PI / 2);
      const m = new T3.Mesh(g, new T3.MeshBasicMaterial({ color: '#fff4d8', transparent: true, opacity: .055, depthWrite: false, blending: T3.AdditiveBlending, side: T3.DoubleSide })); m.position.copy(lp); m.lookAt(sx * 10, 0, sz * 6); scene.add(m); beams.push(m);
      const s = new T3.Sprite(new T3.SpriteMaterial({ map: lampT, transparent: true, depthWrite: false, blending: T3.AdditiveBlending })); s.position.copy(lp); s.scale.setScalar(30); scene.add(s); }
    // low mist drifting over the pitch
    const mist = []; for (let k = 0; k < (lo ? 8 : 16); k++) { const s = new T3.Sprite(new T3.SpriteMaterial({ map: smokeT, transparent: true, depthWrite: false, opacity: .22, color: '#c9d2e6' })); s.position.set(-50 + Math.random() * 100, 2 + Math.random() * 4, -30 + Math.random() * 60); s.scale.setScalar(26 + Math.random() * 18); s.userData.v = .6 + Math.random() * .8; scene.add(s); mist.push(s); }
    const flares = [], smoke = [];
    for (let k = 0; k < 7; k++) { const t = -Math.PI * .22 + (k - 3) * .045; const [x, z] = bowlPt(P3.L / 2 + 5 + 8, P3.W / 2 + 5 + 8, t); const sp = new T3.Sprite(new T3.SpriteMaterial({ map: flareT, transparent: true, depthWrite: false, blending: T3.AdditiveBlending })); sp.position.set(x, 9, z); sp.visible = false; scene.add(sp); flares.push(sp);
      for (let m = 0; m < 3; m++) { const sm = new T3.Sprite(new T3.SpriteMaterial({ map: smokeT, transparent: true, depthWrite: false })); sm.position.set(x, 6, z); sm.visible = false; sm.userData = { x, z, d: m }; scene.add(sm); smoke.push(sm); } }
    const flags = []; { const fm = [new T3.MeshLambertMaterial({ color: home.body, side: T3.DoubleSide }), new T3.MeshLambertMaterial({ color: home.trim, side: T3.DoubleSide })]; for (let k = 0; k < (lo ? 10 : 22); k++) { const t = Math.PI * (.55 + k * .04); const [x, z] = bowlPt(P3.L / 2 + 10, P3.W / 2 + 10, t); const f = new T3.Mesh(new T3.PlaneGeometry(3, 2, 6, 1), fm[k % 2]); f.position.set(x, 9 + (k % 3), z); f.lookAt(0, 9, 0); scene.add(f); flags.push(f); } }
    const L = londonScene(T3, lo, home);
    const txt = par.querySelector('.cine-txt'); const say = (h, cls) => { if (txt.dataset.h !== h) { txt.dataset.h = h; txt.className = 'cine-txt ' + (cls || ''); txt.innerHTML = h; } };
    const ph = par.querySelector('.cine-photo');
    const lerp = lerpS; const ease = (k) => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
    const lt = (() => { let el = par.querySelector('.cine-lt'); if (!el) { par.insertAdjacentHTML('beforeend', '<div class="cine-lt"></div>'); el = par.querySelector('.cine-lt'); } return (h) => { if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; el.classList.toggle('on', !!h); } }; })();
    const clubN = esc(((u && u.name) || 'GAFFER FC').toUpperCase());
    const t0 = performance.now(); let lastT = t0, shake = 0;
    const BAR = 60 / 72 * 4; const B = (n) => n * BAR; // cuts on the bar lines of the music
    const tunZ = -(P3.W / 2 + 8);
    const loop = () => {
      if (ctl.stopped) return; const now = performance.now(); const dt = Math.min(.08, (now - lastT) / 1000); lastT = now; const tl = UI.cineAt != null ? UI.cineAt : (now - t0) / 1000; ctl.tl = tl; // UI.cineAt: test hook to hold a moment of the film
      if (tl > CINE_LEN) return end();
      const W = host.clientWidth || window.innerWidth, H = host.clientHeight || window.innerHeight; if (ctl.w !== W || ctl.h !== H) { ctl.w = W; ctl.h = H; ren.setSize(W, H); cam.aspect = W / H; cam.updateProjectionMatrix(); }
      let cp_, look, use = scene, lower = ''; flares.forEach(f => f.visible = false); smoke.forEach(s => s.visible = false); ph.classList.remove('on'); ctl.scene = '';
      flags.forEach((f, i) => { const a = f.geometry.attributes.position; for (let j = 0; j < a.count; j++) { const x = a.getX(j); a.setZ(j, Math.sin(tl * 4 + x * 1.6 + i) * .35 * (x + 1.5) / 3); } a.needsUpdate = true; });
      mist.forEach(m => { m.position.x += m.userData.v * dt; if (m.position.x > 60) m.position.x = -60; });
      beams.forEach((b, i) => { b.material.opacity = .07 + .015 * Math.sin(tl * 1.3 + i); });
      if (tl < B(2)) { // the river at dusk
        use = L.scene; ctl.scene = 'river'; L.step(tl, dt); const q = tl / B(2);
        cp_ = { x: lerp(120, -10, ease(q)), y: lerp(6, 9, q), z: lerp(30, 34, q) }; look = { x: lerp(40, -80, ease(q)), y: lerp(22, 30, q), z: -80 };
        say(tl > .8 && tl < 4.6 ? '<span class="c-small">AYEP INTERACTIVE presents</span>' : tl > 4.9 ? '<span class="c-mid">This city</span>' : '', 'fade');
        lower = tl > 1.2 ? '<i style="background:#e9a06a"></i><div><b>LONDON</b><span>Matchday · dusk</span></div>' : '';
      } else if (tl < B(4)) { // the terraced street in the rain: scarves on the lamp posts, kids with a ball, the bus going by
        use = L.scene; ctl.scene = 'street'; L.step(tl, dt); const q = (tl - B(2)) / (2 * BAR);
        L.bus.position.z = lerp(-120, 80, q * 1.15); L.cab.position.z = lerp(90, -60, q); L.kidsAt(q, tl);
        cp_ = { x: L.SX - 4.6, y: 1.7, z: lerp(40, 16, q) }; look = { x: L.SX + .5, y: lerp(2.2, 3.6, q), z: lerp(-6, -36, q) };
        L.rain.position.set(cp_.x, 0, cp_.z - 10);
        say(q > .15 ? '<span class="c-mid">These streets</span>' : '', 'fade');
        lower = '<i style="background:#c8102e"></i><div><b>KICK-OFF 20:00</b><span>The walk to the ground</span></div>';
      } else if (tl < B(6)) { // the walk to the ground: the pub, the cannon, fans in scarves, the train on the viaduct, the floodlights
        use = L.scene; ctl.scene = 'walk'; L.step(tl, dt); L.fansAt(tl, dt); const q = (tl - B(4)) / (2 * BAR);
        L.train.position.x = L.VX - 280 + q * 300;
        cp_ = { x: L.VX + lerp(-3.5, -1, q), y: lerp(1.9, 4.5, ease(q)), z: lerp(62, 30, q) }; look = { x: L.VX + lerp(4, 0, q), y: lerp(3, 14, ease(q)), z: lerp(0, L.SZ, ease(q)) };
        L.rain.position.set(cp_.x, 0, cp_.z - 10);
        say(q > .35 ? '<span class="c-mid">This club</span>' : '', 'fade');
        lower = q < .5 ? '<i style="background:#c8102e"></i><div><b>MATCHDAY</b><span>Same pub. Same walk.</span></div>' : '';
      } else if (tl < B(7)) { // the old front: the clock, the turnstiles, then down the tunnel towards the light
        use = L.scene; ctl.scene = 'tunnel'; L.step(tl, dt); const q = (tl - B(6)) / BAR;
        if (q < .55) { const r = q / .55; cp_ = { x: L.DX + lerp(-3, 0, r), y: lerp(2.2, 1.8, r), z: lerp(34, 4, ease(r)) }; look = { x: L.DX, y: lerp(18, 4, ease(r)), z: -10 }; }
        else { const r = (q - .55) / .45; cp_ = { x: L.DX, y: 1.75, z: lerp(4, -46, ease(r)) }; look = { x: L.DX, y: 1.7, z: -60 }; }
        L.rain.position.set(cp_.x, 0, cp_.z - 10); say('', 'fade');
      } else if (tl < B(8)) { // out of the tunnel into the misty, floodlit stadium; the crowd starts to sing; the photo, if there is one
        ctl.scene = 'stands'; const q = (tl - B(7)) / BAR;
        flares.forEach((f, i) => { f.visible = true; f.scale.setScalar(4.5 + Math.sin(tl * 13 + i) * .8); }); smoke.forEach(s => { s.visible = true; const a = ((tl - B(7)) * .35 + s.userData.d) % 3; s.position.set(s.userData.x, 6 + a * 4, s.userData.z); s.scale.setScalar(3 + a * 3); s.material.opacity = Math.max(0, .6 - a * .2); });
        cp_ = { x: lerp(0, 6, q), y: lerp(1.7, 4.5, ease(q)), z: lerp(tunZ, tunZ + 14, ease(q)) }; look = { x: lerp(0, 20, q), y: lerp(4, 9, q), z: lerp(10, 34, q) };
        lower = `<i style="background:${esc(home.body)}"></i><div><b>${clubN}</b><span>Home, tonight</span></div>`;
        if (photo && q > .45) { if (ph.dataset.src !== '1') { ph.querySelector('img').src = photo; ph.dataset.src = '1'; ph.querySelector('.cp-cap').textContent = caption; } ph.classList.add('on'); say(''); }
        else say(q > .2 ? '<span class="c-mid">Home</span>' : '', 'fade');
      } else { // the title over the stadium, in the beams
        ctl.scene = 'final'; const q = (tl - B(8)) / (CINE_LEN - B(8)); flares.forEach(f => f.visible = true);
        cp_ = { x: lerp(-58, -20, q), y: lerp(20, 15, q), z: lerp(-52, -44, q) }; look = { x: 0, y: 2, z: 0 }; if (tl < B(8) + .1) shake = .9;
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
