/**
 * QAANIT KHAN — AAA Western Cinematic Intro
 * Full Three.js PBR shotgun scene, 7-scene timeline, Web Audio layered sound.
 * Runs only in STATE A (intro). Signals STATE B (portfolio reveal) when done.
 */
(function () {
  'use strict';

  /* ─────────────────────────────────────────────
     CONSTANTS & CONFIGURATION
  ───────────────────────────────────────────── */
  const SESSION_KEY = 'qk_cinematic_seen';
  const INTRO_DURATION_MS = 8200;   // total cinematic length

  const SCENE_TIMES = {
    darkness:      0,
    shotgunReveal: 800,
    mechanical:    2200,
    fire:          3000,
    smoke:         3250,
    branding:      4400,
    transition:    6400,
    done:          8000,
  };

  /* ─────────────────────────────────────────────
     DOM REFERENCES
  ───────────────────────────────────────────── */
  const overlay      = document.getElementById('cinematic-overlay');
  const threeCanvas  = document.getElementById('cinematic-webgl');
  const hudEl        = document.getElementById('cinematic-hud');
  const enterBtn     = document.getElementById('cinematic-enter');
  const soundBtn     = document.getElementById('cinematic-sound');
  const skipBtn      = document.getElementById('cinematic-skip');
  const replayBtn    = document.getElementById('cinematic-replay');
  const brandingEl   = document.getElementById('cinematic-branding');
  const brandTitle   = document.getElementById('brand-title');
  const brandSub     = document.getElementById('brand-sub');
  const brandRole    = document.getElementById('brand-role');
  const flashEl      = document.getElementById('cinematic-flash');
  const grainEl      = document.getElementById('cinematic-grain');
  const portfolio    = document.getElementById('portfolio-root');

  if (!overlay || !threeCanvas) return; // graceful if DOM missing

  /* ─────────────────────────────────────────────
     WEBGL CAPABILITY CHECK
  ───────────────────────────────────────────── */
  function hasWebGL() {
    try {
      const c = document.createElement('canvas');
      return !!(c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'));
    } catch (_) { return false; }
  }

  /* ─────────────────────────────────────────────
     STATE
  ───────────────────────────────────────────── */
  let soundEnabled = true;
  let introActive  = false;
  let timers       = [];
  let raf          = null;

  /* ─────────────────────────────────────────────
     WEB AUDIO ENGINE
  ───────────────────────────────────────────── */
  let audioCtx = null;
  let masterGain = null;
  let activeAudioNodes = [];

  function ensureAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!audioCtx) {
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = soundEnabled ? 0.88 : 0;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return true;
  }

  function stopAllAudio() {
    activeAudioNodes.forEach(n => { try { n.stop && n.stop(); n.disconnect && n.disconnect(); } catch (_) {} });
    activeAudioNodes = [];
    if (masterGain) { try { masterGain.disconnect(); } catch (_) {} }
    if (audioCtx)   { try { audioCtx.close(); }       catch (_) {} }
    audioCtx = null;
    masterGain = null;
  }

  function track(node) { activeAudioNodes.push(node); return node; }

  function distortionCurve(amt) {
    const n = 44100, c = new Float32Array(n), d = Math.PI / 180;
    for (let i = 0; i < n; i++) { const x = (i * 2) / n - 1; c[i] = ((3 + amt) * x * 20 * d) / (Math.PI + amt * Math.abs(x)); }
    return c;
  }

  function createReverb(ctx, len = 2.4) {
    const sr = ctx.sampleRate;
    const b = ctx.createBuffer(2, Math.floor(sr * len), sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.4);
    }
    const c = ctx.createConvolver();
    c.buffer = b;
    return c;
  }

  /* 1. Dark atmospheric wind + low tension drone */
  function playAmbience(ctx) {
    const now = ctx.currentTime;
    const dur = 9;
    // Wind (filtered noise)
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < d.length; i++) { lp = (lp + 0.025 * (Math.random() * 2 - 1)) / 1.025; d[i] = lp * 4; }
    const wind = track(ctx.createBufferSource());
    wind.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 320; bp.Q.value = 1.2;
    const lfo = track(ctx.createOscillator()); lfo.frequency.value = 0.18;
    const lfog = ctx.createGain(); lfog.gain.value = 130;
    lfo.connect(lfog).connect(bp.frequency);
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.001, now);
    wg.gain.linearRampToValueAtTime(0.28, now + 1.5);
    wg.gain.setValueAtTime(0.26, now + 7);
    wg.gain.linearRampToValueAtTime(0.001, now + dur - 0.3);
    wind.connect(bp).connect(wg).connect(masterGain);
    wind.start(now); wind.stop(now + dur);
    lfo.start(now); lfo.stop(now + dur);
    // Low Western drone
    [49, 73.4].forEach((freq, i) => {
      const osc = track(ctx.createOscillator());
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 180;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.09 : 0.055, now + 2.2);
      g.gain.linearRampToValueAtTime(0.001, now + dur - 0.5);
      osc.connect(f).connect(g).connect(masterGain);
      osc.start(now); osc.stop(now + dur);
    });
  }

  /* 2 & 3. Metallic handling + hammer cock */
  function playHandling(ctx) {
    const now = ctx.currentTime;
    // Breech thud
    const tlen = Math.floor(ctx.sampleRate * 0.08);
    const tbuf = ctx.createBuffer(1, tlen, ctx.sampleRate);
    const td = tbuf.getChannelData(0);
    for (let i = 0; i < tlen; i++) td[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.014));
    const tsrc = track(ctx.createBufferSource()); tsrc.buffer = tbuf;
    const tbp = ctx.createBiquadFilter(); tbp.type = 'bandpass'; tbp.frequency.value = 900; tbp.Q.value = 2.8;
    const tg = ctx.createGain(); tg.gain.setValueAtTime(0.6, now); tg.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    tsrc.connect(tbp).connect(tg).connect(masterGain);
    tsrc.start(now);
  }

  function playCock(ctx) {
    const now = ctx.currentTime;
    [0, 0.17].forEach((off, idx) => {
      const t = now + off;
      const len = Math.floor(ctx.sampleRate * 0.048);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.009));
      const src = track(ctx.createBufferSource()); src.buffer = buf;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = idx === 0 ? 2600 : 3800; bp.Q.value = 4.2;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.72, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.048);
      src.connect(bp).connect(g).connect(masterGain);
      src.start(t);
      const osc = track(ctx.createOscillator()); osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 0 ? 1680 : 2200, t);
      osc.frequency.exponentialRampToValueAtTime(390, t + 0.04);
      const og = ctx.createGain(); og.gain.setValueAtTime(0.28, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.042);
      osc.connect(og).connect(masterGain); osc.start(t); osc.stop(t + 0.05);
    });
  }

  /* 4. Powerful double-barrel gunshot with deep echo */
  function playGunshot(ctx) {
    const now = ctx.currentTime;
    const rev = createReverb(ctx, 2.8);
    const rvf = ctx.createBiquadFilter(); rvf.type = 'lowpass'; rvf.frequency.value = 2000;
    const rvg = ctx.createGain(); rvg.gain.value = 0.72;
    rev.connect(rvf).connect(rvg).connect(masterGain);

    const del = ctx.createDelay(); del.delayTime.value = 0.26;
    const fb  = ctx.createGain(); fb.gain.value = 0.46;
    const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 1400;
    del.connect(dlp).connect(fb).connect(del);
    dlp.connect(masterGain);

    // Sub-bass cannon
    const sub = track(ctx.createOscillator()); sub.type = 'sine';
    sub.frequency.setValueAtTime(165, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.44);
    const shaper = ctx.createWaveShaper(); shaper.curve = distortionCurve(45);
    const sg = ctx.createGain(); sg.gain.setValueAtTime(1.35, now); sg.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    sub.connect(shaper).connect(sg); sg.connect(masterGain); sg.connect(rev);
    sub.start(now); sub.stop(now + 0.5);

    // Propellant blast
    const blen = Math.floor(ctx.sampleRate * 0.72);
    const bbuf = ctx.createBuffer(1, blen, ctx.sampleRate);
    const bd = bbuf.getChannelData(0);
    for (let i = 0; i < blen; i++) bd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.13));
    const bsrc = track(ctx.createBufferSource()); bsrc.buffer = bbuf;
    const blp = ctx.createBiquadFilter(); blp.type = 'lowpass';
    blp.frequency.setValueAtTime(6200, now); blp.frequency.exponentialRampToValueAtTime(260, now + 0.56);
    const bg = ctx.createGain(); bg.gain.setValueAtTime(1.42, now); bg.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    bsrc.connect(blp).connect(bg);
    bg.connect(masterGain); bg.connect(rev); bg.connect(del);
    bsrc.start(now);
  }

  /* 6. Smoke whoosh transition */
  function playSmokeWhoosh(ctx) {
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 1.2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    const src = track(ctx.createBufferSource()); src.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.5;
    bp.frequency.setValueAtTime(140, now);
    bp.frequency.exponentialRampToValueAtTime(880, now + 0.5);
    bp.frequency.exponentialRampToValueAtTime(130, now + 1.15);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.3, now + 0.45);
    g.gain.linearRampToValueAtTime(0.001, now + 1.18);
    src.connect(bp).connect(g).connect(masterGain);
    src.start(now);
  }

  /* ─────────────────────────────────────────────
     THREE.JS 3D SHOTGUN SCENE
  ───────────────────────────────────────────── */
  let THREE_NS = null;   // namespace populated from CDN import
  let renderer, scene, camera, shotgunGroup;
  let pointLights = [];
  let smokeParticles = [], sparkParticles = [];
  let muzzleFlashMesh = null;
  let scenePhase = 'darkness'; // tracks current cinematic phase
  let clock;

  /* Noise helper for turbulence */
  function hash(n) { return (Math.sin(n) * 43758.5453) % 1; }
  function noise2(x, y) { return hash(x * 127.1 + y * 311.7); }

  async function initThreeScene() {
    if (!hasWebGL()) return false;
    // Load Three.js from CDN (import map / global)
    if (typeof THREE === 'undefined') {
      await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
        s.onload = resolve; s.onerror = reject;
        document.head.appendChild(s);
      });
    }
    THREE_NS = THREE;
    const T = THREE_NS;
    clock = new T.Clock();

    /* Renderer */
    renderer = new T.WebGLRenderer({ canvas: threeCanvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.6;
    renderer.setClearColor(0x000000, 1);

    /* Scene */
    scene = new T.Scene();
    scene.fog = new T.FogExp2(0x000000, 0.055);

    /* Camera — rear three-quarter perspective */
    camera = new T.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.01, 60);
    camera.position.set(-0.9, 0.55, 2.8);
    camera.lookAt(0, 0.05, 0);

    /* ── LIGHTING ── */
    // Ambient: near-black
    const ambient = new T.AmbientLight(0x0a0806, 0.35);
    scene.add(ambient);

    // Cinematic rim: cold blue-white from upper-left
    const rimLight = new T.DirectionalLight(0x9bb8d4, 0.65);
    rimLight.position.set(-3.5, 4, 1.5);
    rimLight.castShadow = true;
    scene.add(rimLight);

    // Warm fill: very dim amber from right
    const fillLight = new T.DirectionalLight(0x5a3010, 0.22);
    fillLight.position.set(3, 1, 2);
    scene.add(fillLight);

    // Barrel tip accent
    const barrelAccent = new T.SpotLight(0x2a4060, 0.5, 6, Math.PI / 10, 0.4, 2);
    barrelAccent.position.set(0.1, 1.2, -1.8);
    barrelAccent.target.position.set(0, 0, 0);
    scene.add(barrelAccent); scene.add(barrelAccent.target);

    // Muzzle flash point (initially invisible)
    const flashPt = new T.PointLight(0xff8822, 0, 3, 2);
    flashPt.position.set(0, 0.1, -2.0);
    scene.add(flashPt);
    pointLights.push(flashPt);

    // Stock warm accent
    const stockPt = new T.PointLight(0x6b3010, 0.18, 2, 2);
    stockPt.position.set(-0.5, -0.5, 0.8);
    scene.add(stockPt);
    pointLights.push(stockPt);

    /* ── BUILD SHOTGUN ── */
    shotgunGroup = buildShotgunMesh(T);
    scene.add(shotgunGroup);

    /* ── BACKGROUND PARTICLES (Atmospheric Dust) ── */
    buildDustParticles(T);

    window.addEventListener('resize', onResize);
    return true;
  }

  function buildShotgunMesh(T) {
    const group = new T.Group();

    /* Materials */
    const steelMat = new T.MeshStandardMaterial({
      color: 0x1c1a1e,
      roughness: 0.42,
      metalness: 0.95,
      envMapIntensity: 1.1,
    });
    const etchedSteel = new T.MeshStandardMaterial({
      color: 0x2a2830,
      roughness: 0.52,
      metalness: 0.88,
    });
    const woodMat = new T.MeshStandardMaterial({
      color: 0x3d1f0a,
      roughness: 0.82,
      metalness: 0.0,
    });
    const brassMat = new T.MeshStandardMaterial({
      color: 0xb88830,
      roughness: 0.28,
      metalness: 0.92,
      envMapIntensity: 1.4,
    });
    const redShellMat = new T.MeshStandardMaterial({
      color: 0x7c1510,
      roughness: 0.65,
      metalness: 0.08,
    });
    const primerMat = new T.MeshStandardMaterial({
      color: 0xd4a832,
      roughness: 0.22,
      metalness: 0.96,
    });
    const guardMat = new T.MeshStandardMaterial({
      color: 0x1a1819,
      roughness: 0.5,
      metalness: 0.78,
    });

    /* ─── BARRELS (Two side-by-side cylindrical barrels) ─── */
    const barrelGeo  = new T.CylinderGeometry(0.038, 0.040, 1.85, 24, 1);
    const barrelCapG = new T.CircleGeometry(0.038, 24);

    // Left barrel
    const lBarrel = new T.Mesh(barrelGeo, steelMat);
    lBarrel.position.set(-0.062, 0.0, -0.75);
    lBarrel.rotation.x = Math.PI / 2;
    lBarrel.castShadow = true;
    group.add(lBarrel);
    const lBarrelCap = new T.Mesh(barrelCapG, etchedSteel);
    lBarrelCap.position.set(-0.062, 0.0, -1.635);
    group.add(lBarrelCap);

    // Right barrel
    const rBarrel = new T.Mesh(barrelGeo, steelMat);
    rBarrel.position.set(0.062, 0.0, -0.75);
    rBarrel.rotation.x = Math.PI / 2;
    rBarrel.castShadow = true;
    group.add(rBarrel);
    const rBarrelCap = new T.Mesh(barrelCapG, etchedSteel);
    rBarrelCap.position.set(0.062, 0.0, -1.635);
    group.add(rBarrelCap);

    // Top rib (flat bar between barrels)
    const ribGeo = new T.BoxGeometry(0.015, 0.012, 1.85);
    const rib = new T.Mesh(ribGeo, etchedSteel);
    rib.position.set(0, 0.044, -0.75);
    group.add(rib);

    // Front bead sight
    const beadGeo = new T.SphereGeometry(0.009, 10, 10);
    const bead = new T.Mesh(beadGeo, brassMat);
    bead.position.set(0, 0.054, -1.63);
    group.add(bead);

    /* ─── BREECH / RECEIVER ─── */
    const receiverGeo = new T.BoxGeometry(0.19, 0.11, 0.38);
    const receiver = new T.Mesh(receiverGeo, etchedSteel);
    receiver.position.set(0, 0.0, 0.07);
    receiver.castShadow = true;
    group.add(receiver);

    // Receiver top flat
    const receiverTopGeo = new T.BoxGeometry(0.17, 0.016, 0.34);
    const receiverTop = new T.Mesh(receiverTopGeo, steelMat);
    receiverTop.position.set(0, 0.063, 0.07);
    group.add(receiverTop);

    // Extractors / shell rims
    for (let s = -1; s <= 1; s += 2) {
      const shellGeo = new T.CylinderGeometry(0.038, 0.038, 0.062, 20);
      const shell = new T.Mesh(shellGeo, redShellMat);
      shell.position.set(s * 0.062, 0.0, 0.26);
      shell.rotation.x = Math.PI / 2;
      group.add(shell);

      // Brass primer cap visible from rear
      const primerGeo = new T.CircleGeometry(0.014, 16);
      const primer = new T.Mesh(primerGeo, primerMat);
      primer.name = 'primer';
      primer.position.set(s * 0.062, 0.0, 0.292);
      group.add(primer);

      // Shell rim ring
      const rimGeo = new T.TorusGeometry(0.038, 0.004, 8, 20);
      const rim = new T.Mesh(rimGeo, brassMat);
      rim.position.set(s * 0.062, 0.0, 0.29);
      group.add(rim);
    }

    /* ─── HAMMERS ─── */
    const hammerGeo = new T.BoxGeometry(0.022, 0.065, 0.028);
    for (let s = -1; s <= 1; s += 2) {
      const hammer = new T.Mesh(hammerGeo, steelMat);
      hammer.name = s < 0 ? 'hammerL' : 'hammerR';
      hammer.position.set(s * 0.07, 0.072, 0.09);
      hammer.rotation.z = s * 0.18;  // slight outward cant
      group.add(hammer);
    }

    /* ─── TRIGGER GUARD ─── */
    const guardCurve = new T.QuadraticBezierCurve3(
      new T.Vector3(-0.055, -0.045, 0.14),
      new T.Vector3(0,      -0.095, 0.14),
      new T.Vector3(0.055, -0.045, 0.14)
    );
    const guardPts = guardCurve.getPoints(14);
    const guardGeom = new T.TubeGeometry(new T.CatmullRomCurve3(guardPts), 14, 0.007, 8);
    const guard = new T.Mesh(guardGeom, guardMat);
    group.add(guard);

    // Trigger
    const triggerGeo = new T.BoxGeometry(0.009, 0.038, 0.009);
    const trigger = new T.Mesh(triggerGeo, steelMat);
    trigger.name = 'trigger';
    trigger.position.set(0, -0.028, 0.14);
    trigger.rotation.x = -0.22;
    group.add(trigger);

    /* ─── WOODEN STOCK ─── */
    // Wrist (grip)
    const wristGeo = new T.BoxGeometry(0.11, 0.095, 0.26);
    const wrist = new T.Mesh(wristGeo, woodMat);
    wrist.position.set(0, -0.015, 0.4);
    wrist.castShadow = true;
    group.add(wrist);

    // Butt stock (larger, flares slightly)
    const buttGeo = new T.CylinderGeometry(0.07, 0.08, 0.52, 10, 1);
    const butt = new T.Mesh(buttGeo, woodMat);
    butt.position.set(0, -0.02, 0.73);
    butt.rotation.x = Math.PI / 2;
    butt.castShadow = true;
    group.add(butt);

    // Butt plate (metal toe plate)
    const buttPlateGeo = new T.BoxGeometry(0.17, 0.145, 0.014);
    const buttPlate = new T.Mesh(buttPlateGeo, etchedSteel);
    buttPlate.position.set(0, -0.02, 0.983);
    group.add(buttPlate);

    // Tang (top strap from receiver to stock)
    const tangGeo = new T.BoxGeometry(0.022, 0.012, 0.28);
    const tang = new T.Mesh(tangGeo, etchedSteel);
    tang.position.set(0, 0.044, 0.33);
    group.add(tang);

    /* ─── MUZZLE FLASH MESH (invisible by default) ─── */
    const flashGeo = new T.PlaneGeometry(0.4, 0.4);
    const flashMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide });
    muzzleFlashMesh = new T.Mesh(flashGeo, flashMat);
    muzzleFlashMesh.position.set(0, 0.0, -1.78);
    muzzleFlashMesh.rotation.x = Math.PI / 2;
    group.add(muzzleFlashMesh);

    /* Rotate group for rear three-quarter RDR2 perspective */
    group.rotation.y = -0.28;
    group.rotation.x = 0.06;
    group.position.set(0.08, -0.08, 0);

    return group;
  }

  /* ── Atmospheric dust/particle field ── */
  function buildDustParticles(T) {
    const count = 220;
    const geo = new T.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i += 3) {
      pos[i]   = (Math.random() - 0.5) * 10;
      pos[i+1] = (Math.random() - 0.5) * 6;
      pos[i+2] = (Math.random() - 0.5) * 8 - 1;
    }
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const mat = new T.PointsMaterial({ color: 0xd4b888, size: 0.012, sizeAttenuation: true, transparent: true, opacity: 0.0, depthWrite: false });
    const pts = new T.Points(geo, mat);
    pts.name = 'dustField';
    scene.add(pts);
    smokeParticles.push({ mesh: pts, type: 'dust' });
  }

  /* ── Gunshot smoke cloud particles ── */
  function spawnSmokeCloud(T) {
    if (!scene || !T) return;
    for (let i = 0; i < 28; i++) {
      const geo = new T.SphereGeometry(0.06 + Math.random() * 0.08, 6, 6);
      const mat = new T.MeshBasicMaterial({
        color: i < 8 ? 0x3a2a1e : 0x1a1218,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const mesh = new T.Mesh(geo, mat);
      const angle = (i / 28) * Math.PI * 2 + (Math.random() - 0.5) * 0.9;
      const dist  = Math.random() * 0.3 + 0.05;
      mesh.position.set(
        Math.cos(angle) * dist * 0.5,
        Math.sin(angle) * dist * 0.4 + 0.05,
        -1.75 + (Math.random() - 0.5) * 0.2
      );
      mesh.userData = {
        vx: Math.cos(angle) * (0.015 + Math.random() * 0.02),
        vy: 0.012 + Math.random() * 0.016,
        vz: -(0.025 + Math.random() * 0.02),
        grow: 0.012 + Math.random() * 0.01,
        fadeIn: true, fadeOut: false,
        maxOpacity: 0.28 + Math.random() * 0.22,
        age: 0,
        lifetime: 2.0 + Math.random() * 1.1,
      };
      shotgunGroup.add(mesh);
      smokeParticles.push({ mesh, type: 'smoke' });
    }
  }

  /* ── Hot spark particles ── */
  function spawnSparks(T) {
    if (!scene || !T) return;
    for (let i = 0; i < 55; i++) {
      const geo = new T.SphereGeometry(0.008 + Math.random() * 0.009, 4, 4);
      const mat = new T.MeshBasicMaterial({
        color: Math.random() > 0.4 ? 0xff7820 : 0xffe580,
        transparent: true, opacity: 1.0, depthWrite: false,
      });
      const mesh = new T.Mesh(geo, mat);
      mesh.position.set((Math.random()-0.5)*0.12, (Math.random()-0.5)*0.12, -1.72);
      const spd = 0.04 + Math.random() * 0.08;
      const ang = (Math.random() - 0.5) * Math.PI * 1.6;
      const vert = (Math.random() - 0.5) * Math.PI * 0.9;
      mesh.userData = {
        vx: Math.cos(ang) * spd * 0.6,
        vy: Math.sin(vert) * spd + 0.015,
        vz: -spd,
        gravity: 0.001,
        age: 0, lifetime: 0.55 + Math.random() * 0.45,
      };
      shotgunGroup.add(mesh);
      sparkParticles.push(mesh);
    }
  }

  /* ─────────────────────────────────────────────
     RENDER LOOP
  ───────────────────────────────────────────── */
  function renderLoop() {
    if (!renderer || !scene || !camera) return;
    raf = requestAnimationFrame(renderLoop);
    const delta = clock ? clock.getDelta() : 0.016;
    const elapsed = clock ? clock.getElapsedTime() : 0;

    updateScenePhase(elapsed, delta);
    renderer.render(scene, camera);
  }

  function updateScenePhase(elapsed, delta) {
    if (!shotgunGroup || !THREE_NS) return;
    const T = THREE_NS;

    /* Atmospheric dust opacity drift */
    smokeParticles.forEach(p => {
      if (p.type === 'dust') {
        const target = scenePhase === 'darkness' ? 0.0 : scenePhase === 'done' ? 0.0 : 0.6;
        p.mesh.material.opacity += (target - p.mesh.material.opacity) * 0.012;
        p.mesh.rotation.y += 0.00018;
      }
      if (p.type === 'smoke') {
        const u = p.mesh.userData;
        u.age += delta;
        const t = u.age / u.lifetime;
        p.mesh.position.x += u.vx * delta * 60;
        p.mesh.position.y += u.vy * delta * 60;
        p.mesh.position.z += u.vz * delta * 60;
        const s = 1 + u.grow * u.age * 60;
        p.mesh.scale.setScalar(s);
        if (t < 0.25) p.mesh.material.opacity = (t / 0.25) * u.maxOpacity;
        else if (t < 0.7) p.mesh.material.opacity = u.maxOpacity;
        else p.mesh.material.opacity = u.maxOpacity * (1 - (t - 0.7) / 0.3);
        if (u.age > u.lifetime) p.mesh.material.opacity = 0;
      }
    });

    /* Spark physics */
    sparkParticles.forEach(mesh => {
      const u = mesh.userData;
      u.age += delta;
      mesh.position.x += u.vx * delta * 60;
      mesh.position.y += u.vy * delta * 60;
      mesh.position.z += u.vz * delta * 60;
      u.vy -= u.gravity * delta * 60;
      u.vx *= 0.97; u.vz *= 0.97;
      const t = u.age / u.lifetime;
      mesh.material.opacity = Math.max(0, 1 - t * t);
    });

    /* Muzzle flash decay */
    if (muzzleFlashMesh && muzzleFlashMesh.material.opacity > 0) {
      muzzleFlashMesh.material.opacity -= delta * 14;
      if (muzzleFlashMesh.material.opacity < 0) muzzleFlashMesh.material.opacity = 0;
      const fl = pointLights.find(l => l.intensity > 0 && l.color.r > 0.8);
      if (fl) { fl.intensity -= delta * 22; if (fl.intensity < 0) fl.intensity = 0; }
    }

    /* Phase-based animations */
    if (scenePhase === 'darkness') {
      // Silhouette drift
      shotgunGroup.rotation.y += ((-0.28) - shotgunGroup.rotation.y) * 0.03;
      camera.position.x += ((-0.9) - camera.position.x) * 0.02;
      camera.position.z += ((2.8) - camera.position.z) * 0.02;
    }
    if (scenePhase === 'reveal') {
      // Push camera toward weapon slowly
      camera.position.z += ((1.95) - camera.position.z) * 0.015;
      camera.position.y += ((0.42) - camera.position.y) * 0.015;
      shotgunGroup.rotation.y += (-0.22 - shotgunGroup.rotation.y) * 0.018;
      // Subtle float
      shotgunGroup.position.y = -0.08 + Math.sin(elapsed * 0.7) * 0.004;
    }
    if (scenePhase === 'mechanical') {
      // Trigger & hammer nudge — small rotation on hammers
      scene.traverse(obj => {
        if (obj.name === 'hammerL') obj.rotation.x = Math.sin(elapsed * 12) * 0.04 - 0.05;
        if (obj.name === 'hammerR') obj.rotation.x = Math.sin(elapsed * 12 + 0.3) * 0.04 - 0.05;
        if (obj.name === 'trigger') obj.rotation.x = -0.22 + Math.sin(elapsed * 10) * 0.03;
      });
    }
    if (scenePhase === 'settling') {
      // Recoil settle
      shotgunGroup.position.z += (0 - shotgunGroup.position.z) * 0.08;
      shotgunGroup.rotation.x += (0.06 - shotgunGroup.rotation.x) * 0.07;
      camera.position.z += (2.2 - camera.position.z) * 0.04;
    }
  }

  /* ─────────────────────────────────────────────
     CINEMATIC TIMELINE
  ───────────────────────────────────────────── */
  function delay(ms) { return new Promise(r => { const id = setTimeout(r, ms); timers.push(id); }); }

  async function runCinematicSequence() {
    if (introActive) return;
    introActive = true;

    // Lock scroll
    document.body.style.overflow = 'hidden';

    /* Show loading screen, hide portfolio */
    overlay.style.display = 'flex';
    overlay.style.opacity = '1';
    if (portfolio) { portfolio.style.visibility = 'hidden'; portfolio.style.opacity = '0'; }

    /* Boot audio */
    ensureAudio();

    /* Init 3D scene or fallback */
    const webglOk = await initThreeScene().catch(() => false);
    if (webglOk) {
      renderLoop();
    } else {
      threeCanvas.style.display = 'none';
    }

    /* ═══ SCENE 1 ═══ Darkness (0 – 0.8s) */
    scenePhase = 'darkness';
    if (audioCtx) playAmbience(audioCtx);
    // Cinematic bars fade in
    overlay.classList.add('cin-bars-in');
    await delay(300);
    if (webglOk) {
      scene.traverse(o => { if (o.name === 'dustField') o.material.opacity = 0.0; });
    }
    await delay(500);

    /* ═══ SCENE 2 ═══ Shotgun Reveal (0.8 – 2.2s) */
    scenePhase = 'reveal';
    if (webglOk && renderer) {
      // Ramp up rim light
      const rimL = scene.children.find(c => c.isDirectionalLight && c.color.r < 0.75);
      if (rimL) {
        const target = rimL.intensity;
        rimL.intensity = 0;
        const steps = 60;
        for (let i = 0; i <= steps; i++) {
          await new Promise(r => { const id = requestAnimationFrame(r); timers.push(id); });
          rimL.intensity = (i / steps) * target;
        }
      }
    }
    if (audioCtx) playHandling(audioCtx);
    await delay(1400);

    /* ═══ SCENE 3 ═══ Mechanical Anticipation (2.2 – 3.0s) */
    scenePhase = 'mechanical';
    if (audioCtx) playCock(audioCtx);
    // Hammer cock animation via CSS on hammers
    overlay.classList.add('hammers-cocked');
    await delay(800);

    /* ═══ SCENE 4 ═══ Gunshot (3.0 – 3.25s) */
    scenePhase = 'fire';
    overlay.classList.remove('hammers-cocked');
    // Muzzle flash 2D overlay
    flashEl.style.opacity = '1';
    flashEl.classList.add('flash-active');
    // Screen shake
    overlay.classList.add('screen-shake');
    // 3D muzzle flash + recoil
    if (webglOk && shotgunGroup) {
      muzzleFlashMesh.material.opacity = 1.0;
      muzzleFlashMesh.material.color.setHex(0xffffff);
      const pt = pointLights[0];
      if (pt) { pt.intensity = 18; pt.color.setHex(0xff9933); }
      // Physical recoil
      shotgunGroup.position.z += 0.22;
      shotgunGroup.rotation.x += 0.09;
      spawnSmokeCloud(THREE_NS);
      spawnSparks(THREE_NS);
    }
    if (audioCtx) playGunshot(audioCtx);
    await delay(80);
    flashEl.classList.remove('flash-active');
    flashEl.style.opacity = '0';
    overlay.classList.remove('screen-shake');
    await delay(170);

    /* ═══ SCENE 5 ═══ Expanding Smoke (3.25 – 4.4s) */
    scenePhase = 'settling';
    await delay(1150);

    /* ═══ SCENE 6 ═══ Branding Reveal (4.4 – 6.4s) */
    scenePhase = 'branding';
    if (audioCtx) playSmokeWhoosh(audioCtx);
    overlay.classList.add('branding-visible');
    brandingEl.style.display = 'flex';
    await delay(80);
    brandingEl.style.opacity = '1';
    // Stagger title lines
    brandTitle.classList.add('line-in');
    await delay(300);
    brandSub.classList.add('line-in');
    await delay(260);
    brandRole.classList.add('line-in');
    await delay(1900);

    /* ═══ SCENE 7 ═══ Portfolio Transition (6.4 – 8.0s) */
    scenePhase = 'done';
    brandingEl.style.opacity = '0';
    overlay.style.opacity = '0';
    if (portfolio) {
      portfolio.style.visibility = 'visible';
      portfolio.style.opacity = '1';
    }
    document.body.style.overflow = '';
    sessionStorage.setItem(SESSION_KEY, '1');
    await delay(900);
    overlay.style.display = 'none';

    /* Dispose 3D resources */
    disposeThreeScene();
    introActive = false;
  }

  function disposeThreeScene() {
    if (renderer) {
      renderer.dispose();
      scene && scene.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) { if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose()); else obj.material.dispose(); }
      });
      renderer = null; scene = null; camera = null;
    }
    if (raf) { cancelAnimationFrame(raf); raf = null; }
  }

  function abortIntro() {
    // Cancel all timers & RAF
    timers.forEach(id => { clearTimeout(id); cancelAnimationFrame(id); });
    timers = [];
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    stopAllAudio();
    disposeThreeScene();
    // Reveal portfolio
    overlay.style.opacity = '0';
    overlay.style.transition = 'opacity 0.4s ease';
    setTimeout(() => { overlay.style.display = 'none'; }, 420);
    if (portfolio) { portfolio.style.visibility = 'visible'; portfolio.style.opacity = '1'; }
    document.body.style.overflow = '';
    sessionStorage.setItem(SESSION_KEY, '1');
    introActive = false;
    scenePhase = 'done';
  }

  function onResize() {
    if (!renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  /* ─────────────────────────────────────────────
     SOUND TOGGLE
  ───────────────────────────────────────────── */
  function toggleSound() {
    soundEnabled = !soundEnabled;
    if (masterGain && audioCtx) masterGain.gain.setTargetAtTime(soundEnabled ? 0.88 : 0, audioCtx.currentTime, 0.05);
    updateSoundUI();
  }

  function updateSoundUI() {
    document.querySelectorAll('.cin-sound-btn').forEach(btn => {
      const ico = btn.querySelector('i');
      const lbl = btn.querySelector('span');
      if (ico) ico.className = `fa-solid ${soundEnabled ? 'fa-volume-high' : 'fa-volume-xmark'}`;
      if (lbl) lbl.textContent = soundEnabled ? 'SOUND ON' : 'SOUND OFF';
      btn.classList.toggle('muted', !soundEnabled);
    });
  }

  /* ─────────────────────────────────────────────
     EVENT WIRING
  ───────────────────────────────────────────── */
  if (enterBtn)  enterBtn.addEventListener('click', runCinematicSequence);
  if (skipBtn)   skipBtn.addEventListener('click',  abortIntro);
  if (soundBtn)  soundBtn.addEventListener('click',  toggleSound);
  if (replayBtn) replayBtn.addEventListener('click', () => {
    sessionStorage.removeItem(SESSION_KEY);
    location.reload();
  });

  document.querySelectorAll('.cin-sound-btn').forEach(b => b.addEventListener('click', toggleSound));
  document.querySelectorAll('.cin-skip-btn').forEach(b => b.addEventListener('click', abortIntro));

  /* ─────────────────────────────────────────────
     AUTO-SKIP RETURNING VISITORS
  ───────────────────────────────────────────── */
  if (sessionStorage.getItem(SESSION_KEY) === '1') {
    // Show portfolio immediately, hide overlay
    overlay.style.display = 'none';
    if (portfolio) { portfolio.style.visibility = 'visible'; portfolio.style.opacity = '1'; }
    document.body.style.overflow = '';
  }

})();
