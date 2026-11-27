/* ============================================================
   RDR2 PORTFOLIO — MAIN SCRIPT
   Qaanit Khan — AI & Data Science Engineer
   ============================================================ */

/* ---- EMBER PARTICLE SYSTEM ---- */
const canvas = document.getElementById('ember-canvas');
const ctx = canvas.getContext('2d');
function resizeCanvas(){ canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

const embers = [];
const EMBER_COUNT = 55;

function createEmber() {
  return {
    x: Math.random() * canvas.width,
    y: canvas.height + 20,
    vx: (Math.random() - 0.5) * 0.8,
    vy: -(Math.random() * 1.2 + 0.5),
    size: Math.random() * 3 + 1,
    life: 1,
    decay: Math.random() * 0.003 + 0.002,
    color: Math.random() > 0.5 ? '#C9A84C' : '#C0392B'
  };
}

for (let i = 0; i < EMBER_COUNT; i++) {
  const e = createEmber();
  e.y = Math.random() * canvas.height;
  e.life = Math.random();
  embers.push(e);
}

function animateEmbers() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  embers.forEach((e, i) => {
    e.x += e.vx + Math.sin(Date.now() * 0.001 + i) * 0.3;
    e.y += e.vy;
    e.life -= e.decay;
    if (e.life <= 0 || e.y < -20) { embers[i] = createEmber(); return; }
    ctx.save();
    ctx.globalAlpha = e.life * 0.7;
    ctx.fillStyle = e.color;
    ctx.shadowColor = e.color;
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  requestAnimationFrame(animateEmbers);
}
animateEmbers();

/* ---- RDR2 6-SCENE CINEMATIC INTRO & ORIGINAL WEB AUDIO ENGINE ---- */
(function initCinematicIntro() {
  const lsScreen    = document.getElementById('loading-screen');
  const introGate   = document.getElementById('intro-gate');
  const introHud    = document.getElementById('intro-hud');
  const lsEnter     = document.getElementById('ls-enter');
  const gateSound   = document.getElementById('gate-sound-btn');
  const gateSkip    = document.getElementById('gate-skip-btn');
  const hudSound    = document.getElementById('intro-sound-btn');
  const hudSkip     = document.getElementById('intro-skip-btn');
  const sgCinema    = document.getElementById('shotgun-cinema');
  const sgStage     = document.getElementById('shotgun-stage');
  const lsFlash     = document.getElementById('ls-flash');
  const lsRedSplash = document.getElementById('ls-red-splash');
  const introCanvas = document.getElementById('intro-canvas');
  const replayBtn   = document.getElementById('replay-intro-btn');
  const ictx        = introCanvas ? introCanvas.getContext('2d') : null;

  if (!lsScreen) return;

  const SESSION_KEY = 'qk_rdr_intro_seen';
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let soundEnabled = true;
  let audioCtx = null;
  let masterGain = null;
  let activeNodes = [];
  let timers = [];
  let animRaf = null;
  let introPlaying = false;

  // Canvas particle state
  let dustMotes = [];
  let smokeClouds = [];
  let blastSparks = [];
  let smokeMode = 'dust'; // 'dust' | 'red-smoke' | 'dissolve'

  function resizeIntroCanvas() {
    if (!introCanvas) return;
    introCanvas.width = window.innerWidth;
    introCanvas.height = window.innerHeight;
  }
  resizeIntroCanvas();
  window.addEventListener('resize', resizeIntroCanvas);

  function seedIntroParticles() {
    dustMotes = Array.from({ length: 45 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * 0.35 + 0.15,
      vy: (Math.random() - 0.5) * 0.25,
      r: Math.random() * 1.8 + 0.5,
      a: Math.random() * 0.35 + 0.1
    }));
    smokeClouds = [];
    blastSparks = [];
    smokeMode = 'dust';
  }

  function spawnBlastAndRedSmoke() {
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.46;
    for (let i = 0; i < 65; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = Math.random() * 9 + 2.5;
      blastSparks.push({
        x: cx, y: cy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 1.5,
        r: Math.random() * 2.8 + 1,
        life: 1,
        decay: Math.random() * 0.02 + 0.014,
        color: Math.random() > 0.35 ? '#ff7b29' : '#ffd27d'
      });
    }
    for (let i = 0; i < 28; i++) {
      smokeClouds.push({
        x: cx + (Math.random() - 0.5) * window.innerWidth * 0.7,
        y: cy + (Math.random() - 0.5) * window.innerHeight * 0.5,
        vx: (Math.random() - 0.5) * 0.9,
        vy: -(Math.random() * 0.55 + 0.15),
        r: Math.random() * 140 + 90,
        alpha: Math.random() * 0.24 + 0.12,
        red: Math.random() > 0.2
      });
    }
    smokeMode = 'red-smoke';
  }

  function renderIntroCanvas() {
    if (!ictx || !introCanvas) return;
    ictx.clearRect(0, 0, introCanvas.width, introCanvas.height);

    // Subtle atmospheric dust
    dustMotes.forEach(d => {
      d.x += d.vx; d.y += d.vy;
      if (d.x > introCanvas.width) d.x = 0;
      if (d.x < 0) d.x = introCanvas.width;
      if (d.y > introCanvas.height) d.y = 0;
      if (d.y < 0) d.y = introCanvas.height;
      ictx.fillStyle = `rgba(218, 195, 155, ${d.a})`;
      ictx.beginPath();
      ictx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ictx.fill();
    });

    // Volumetric red & dark smoke clouds
    smokeClouds.forEach(s => {
      s.x += s.vx;
      s.y += s.vy;
      s.r += 0.35;
      if (smokeMode === 'dissolve') s.alpha *= 0.965;
      if (s.alpha < 0.004) return;
      const g = ictx.createRadialGradient(s.x, s.y, s.r * 0.1, s.x, s.y, s.r);
      if (s.red) {
        g.addColorStop(0, `rgba(165, 22, 18, ${s.alpha})`);
        g.addColorStop(0.55, `rgba(90, 8, 8, ${s.alpha * 0.55})`);
        g.addColorStop(1, 'rgba(10, 2, 2, 0)');
      } else {
        g.addColorStop(0, `rgba(38, 18, 18, ${s.alpha})`);
        g.addColorStop(1, 'rgba(5, 2, 2, 0)');
      }
      ictx.fillStyle = g;
      ictx.beginPath();
      ictx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ictx.fill();
    });

    // Hot gunshot sparks
    for (let i = blastSparks.length - 1; i >= 0; i--) {
      const p = blastSparks[i];
      p.x += p.vx; p.y += p.vy;
      p.vx *= 0.96; p.vy = p.vy * 0.96 + 0.06;
      p.life -= p.decay;
      if (p.life <= 0) { blastSparks.splice(i, 1); continue; }
      ictx.save();
      ictx.globalAlpha = p.life;
      ictx.fillStyle = p.color;
      ictx.shadowColor = p.color;
      ictx.shadowBlur = 8;
      ictx.beginPath();
      ictx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ictx.fill();
      ictx.restore();
    }

    if (introPlaying) animRaf = requestAnimationFrame(renderIntroCanvas);
  }

  function updateSoundUI() {
    const label = soundEnabled ? 'SOUND ON' : 'SOUND OFF';
    const icon = soundEnabled ? 'fa-volume-high' : 'fa-volume-xmark';
    [gateSound, hudSound].forEach(btn => {
      if (!btn) return;
      btn.classList.toggle('muted', !soundEnabled);
      const sp = btn.querySelector('span');
      const ic = btn.querySelector('i');
      if (sp) sp.textContent = label;
      if (ic) ic.className = 'fa-solid ' + icon;
    });
    if (masterGain && audioCtx) {
      masterGain.gain.setTargetAtTime(soundEnabled ? 0.9 : 0.0, audioCtx.currentTime, 0.04);
    }
  }

  function toggleSound() {
    soundEnabled = !soundEnabled;
    updateSoundUI();
  }

  if (gateSound) gateSound.addEventListener('click', toggleSound);
  if (hudSound)  hudSound.addEventListener('click', toggleSound);

  /* ---- ORIGINAL WEB AUDIO SOUND DESIGN ---- */
  function ensureAudio() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx) {
      audioCtx = new AudioCtx();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = soundEnabled ? 0.9 : 0.0;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function createDistortionCurve(amount) {
    const n = 44100, curve = new Float32Array(n), deg = Math.PI / 180;
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  function stopAllIntroAudio() {
    timers.forEach(id => clearTimeout(id));
    timers = [];
    activeNodes.forEach(n => {
      try { if (n.stop) n.stop(); } catch (_) {}
      try { if (n.disconnect) n.disconnect(); } catch (_) {}
    });
    activeNodes = [];
  }

  // 1. Atmospheric Wind + 7. Subtle Dark Western Drone
  function startWindAndAmbience(ctx) {
    const now = ctx.currentTime;
    const len = ctx.sampleRate * 9;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      d[i] = last * 3.2;
    }
    const wind = ctx.createBufferSource();
    wind.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 340;
    bp.Q.value = 1.4;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.22;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain).connect(bp.frequency);

    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.001, now);
    wGain.gain.linearRampToValueAtTime(0.26, now + 1.4);
    wGain.gain.setValueAtTime(0.24, now + 6.8);
    wGain.gain.linearRampToValueAtTime(0.001, now + 8.8);

    wind.connect(bp).connect(wGain).connect(masterGain);
    wind.start(now);
    lfo.start(now);
    wind.stop(now + 9);
    lfo.stop(now + 9);
    activeNodes.push(wind, lfo);

    // Subtle low Western tension drone
    [55, 82.41].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 190;
      const dg = ctx.createGain();
      dg.gain.setValueAtTime(0.001, now);
      dg.gain.linearRampToValueAtTime(idx === 0 ? 0.11 : 0.07, now + 2.0);
      dg.gain.linearRampToValueAtTime(0.001, now + 8.6);
      osc.connect(lp).connect(dg).connect(masterGain);
      osc.start(now);
      osc.stop(now + 8.8);
      activeNodes.push(osc);
    });
  }

  // 2. Metallic Shotgun Handling / Breech Lock
  function playHandlingSound(ctx) {
    const now = ctx.currentTime;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.08), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.015));
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1450;
    bp.Q.value = 3.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.55, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    src.connect(bp).connect(g).connect(masterGain);
    src.start(now);
    activeNodes.push(src);
  }

  // 3. Mechanical Hammer Cocking / Loading (Dual Click-Clack)
  function playCockSound(ctx) {
    const now = ctx.currentTime;
    [0, 0.16].forEach((offset, idx) => {
      const t = now + offset;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.045), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.008));
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = idx === 0 ? 2500 : 3700;
      bp.Q.value = 4.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.65, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      noise.connect(bp).connect(g).connect(masterGain);
      noise.start(t);

      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 0 ? 1550 : 2050, t);
      osc.frequency.exponentialRampToValueAtTime(440, t + 0.038);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.26, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      osc.connect(og).connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.045);
      activeNodes.push(noise, osc);
    });
  }

  // 4 & 5. Powerful Double-Barrel Gunshot + Deep Cinematic Echo & Reverb
  function playShotgunBlastWithEcho(ctx) {
    const now = ctx.currentTime;
    const revLen = Math.floor(ctx.sampleRate * 2.5);
    const revBuf = ctx.createBuffer(2, revLen, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = revBuf.getChannelData(ch);
      for (let i = 0; i < revLen; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / revLen, 2.3);
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = revBuf;
    const revFilter = ctx.createBiquadFilter();
    revFilter.type = 'lowpass';
    revFilter.frequency.value = 2100;
    const revGain = ctx.createGain();
    revGain.gain.value = 0.68;
    convolver.connect(revFilter).connect(revGain).connect(masterGain);

    const delay = ctx.createDelay();
    delay.delayTime.value = 0.23;
    const fb = ctx.createGain();
    fb.gain.value = 0.45;
    const delayLP = ctx.createBiquadFilter();
    delayLP.type = 'lowpass';
    delayLP.frequency.value = 1500;
    delay.connect(delayLP).connect(fb).connect(delay);
    delayLP.connect(masterGain);

    // Sub-bass cannon punch
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(155, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.42);
    const shaper = ctx.createWaveShaper();
    shaper.curve = createDistortionCurve(40);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(1.25, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    sub.connect(shaper).connect(subGain);
    subGain.connect(masterGain);
    subGain.connect(convolver);
    sub.start(now);
    sub.stop(now + 0.48);

    // Main double-barrel propellant blast
    const blastLen = Math.floor(ctx.sampleRate * 0.65);
    const blastBuf = ctx.createBuffer(1, blastLen, ctx.sampleRate);
    const bData = blastBuf.getChannelData(0);
    for (let i = 0; i < blastLen; i++) bData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.12));
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = blastBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(5800, now);
    lp.frequency.exponentialRampToValueAtTime(280, now + 0.52);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(1.3, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    noiseSrc.connect(lp).connect(nGain);
    nGain.connect(masterGain);
    nGain.connect(convolver);
    nGain.connect(delay);
    noiseSrc.start(now);
    activeNodes.push(sub, noiseSrc);
  }

  // 6. Smoke Transition Whoosh
  function playSmokeWhoosh(ctx) {
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 1.1);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(160, now);
    bp.frequency.exponentialRampToValueAtTime(920, now + 0.45);
    bp.frequency.exponentialRampToValueAtTime(140, now + 1.05);
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.4);
    g.gain.linearRampToValueAtTime(0.001, now + 1.08);
    src.connect(bp).connect(g).connect(masterGain);
    src.start(now);
    activeNodes.push(src);
  }

  function finishIntro() {
    introPlaying = false;
    if (animRaf) cancelAnimationFrame(animRaf);
    stopAllIntroAudio();
    sessionStorage.setItem(SESSION_KEY, '1');
    lsScreen.classList.add('bars-open', 'fade-out');
    if (introHud) introHud.classList.remove('visible');
    setTimeout(() => {
      lsScreen.style.display = 'none';
    }, 900);
  }

  function resetIntroDOM() {
    lsScreen.style.display = 'flex';
    lsScreen.classList.remove('fade-out', 'bars-open', 'rdr-shake');
    introGate.classList.add('hidden');
    if (introHud) introHud.classList.add('visible');
    sgCinema.classList.remove('reveal', 'fade-away');
    sgStage.classList.remove('breech-snap', 'cocked', 'recoil');
    lsFlash.classList.remove('fire');
    lsRedSplash.classList.remove('active', 'dissolve');
  }

  function startCinematicSequence() {
    if (introPlaying) return;
    if (prefersReduced) {
      finishIntro();
      return;
    }

    introPlaying = true;
    resetIntroDOM();
    seedIntroParticles();
    renderIntroCanvas();

    const ctx = ensureAudio();
    if (ctx) startWindAndAmbience(ctx);

    // Scene 1 (0.0s - 1.4s): Darkness & Wind Ambience
    // Scene 2 (1.4s - 3.4s): Vintage Double-Barreled Shotgun Reveal
    timers.push(setTimeout(() => {
      sgCinema.classList.add('reveal');
    }, 1400));

    // Scene 3 (3.4s - 5.0s): Mechanical Breech Snap + Hammer Cocking
    timers.push(setTimeout(() => {
      sgStage.classList.add('breech-snap');
      if (ctx) playHandlingSound(ctx);
    }, 3400));

    timers.push(setTimeout(() => {
      sgStage.classList.add('cocked');
      if (ctx) playCockSound(ctx);
    }, 4100));

    // Scene 4 (5.0s): Gunshot + Muzzle Flash + Screen Shake + Sparks
    timers.push(setTimeout(() => {
      sgStage.classList.remove('cocked');
      sgStage.classList.add('recoil');
      lsScreen.classList.add('rdr-shake');
      lsFlash.classList.add('fire');
      spawnBlastAndRedSmoke();
      if (ctx) playShotgunBlastWithEcho(ctx);
    }, 5000));

    // Scene 5 (5.45s - 7.5s): Crimson Red Smoke & Branding Reveal
    timers.push(setTimeout(() => {
      sgCinema.classList.add('fade-away');
      lsRedSplash.classList.add('active');
    }, 5450));

    // Scene 6 (7.5s - 8.6s): Smoke Whoosh + Dissolve into Homepage
    timers.push(setTimeout(() => {
      smokeMode = 'dissolve';
      lsRedSplash.classList.add('dissolve');
      if (ctx) playSmokeWhoosh(ctx);
    }, 7500));

    timers.push(setTimeout(() => {
      finishIntro();
    }, 8450));
  }

  // Check session storage: play once per browsing session unless explicitly replayed
  if (sessionStorage.getItem(SESSION_KEY) === '1') {
    lsScreen.style.display = 'none';
  }

  if (lsEnter)  lsEnter.addEventListener('click', startCinematicSequence);
  if (gateSkip) gateSkip.addEventListener('click', finishIntro);
  if (hudSkip)  hudSkip.addEventListener('click', finishIntro);

  if (replayBtn) {
    replayBtn.addEventListener('click', (e) => {
      e.preventDefault();
      startCinematicSequence();
    });
  }
})();

/* ---- CUSTOM CURSOR ---- */
const dot  = document.getElementById('cur-dot');
const ring = document.getElementById('cur-ring');
let mx = 0, my = 0, rx = 0, ry = 0;

document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });

function animCursor() {
  dot.style.left = mx + 'px';  dot.style.top = my + 'px';
  rx += (mx - rx) * 0.1;  ry += (my - ry) * 0.1;
  ring.style.left = rx + 'px';  ring.style.top = ry + 'px';
  requestAnimationFrame(animCursor);
}
animCursor();

document.querySelectorAll('a,button,.mission-card,.trait-card,.cert-card,.intern-card,.award-card').forEach(el => {
  el.addEventListener('mouseenter', () => ring.classList.add('hover'));
  el.addEventListener('mouseleave', () => ring.classList.remove('hover'));
});

/* ---- TYPING ANIMATION ---- */
const phrases = [
  'AI Voice Systems Engineer 🎙️',
  'Arbsoftech AI Voice Intern 🤖',
  'Java & Python Developer ☕🐍',
  'Zabira Academy AI Builder 🚀',
  '1st Prize FYP Winner 🏆',
  'FastAPI & Firebase Architect 🔥',
  'Vibe Coder & Problem Solver ⚡'
];
const typEl = document.getElementById('typing-text');
let pi = 0, ci = 0, del = false, speed = 85;
function type() {
  const p = phrases[pi];
  if (del) { typEl.textContent = p.substring(0, --ci); speed = 40; }
  else { typEl.textContent = p.substring(0, ++ci); speed = 85; }
  if (!del && ci === p.length) { del = true; speed = 2200; }
  else if (del && ci === 0) { del = false; pi = (pi + 1) % phrases.length; speed = 400; }
  setTimeout(type, speed);
}
type();

/* ---- SCROLL REVEAL ---- */
const revEls = document.querySelectorAll('.reveal,.reveal-l,.reveal-r');
const revObs = new IntersectionObserver((entries) => {
  entries.forEach((e, i) => {
    if (e.isIntersecting) {
      setTimeout(() => e.target.classList.add('in'), i * 80);
      revObs.unobserve(e.target);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
revEls.forEach(el => revObs.observe(el));

/* ---- SKILL BARS ---- */
const fills = document.querySelectorAll('.skill-fill');
const barObs = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) { e.target.style.width = e.target.dataset.width + '%'; barObs.unobserve(e.target); }
  });
}, { threshold: 0.5 });
fills.forEach(f => barObs.observe(f));

/* ---- COUNTERS ---- */
const counters = document.querySelectorAll('.counter');
const ctrObs = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      const target = parseInt(e.target.dataset.target);
      let cur = 0;
      const step = target / (1200 / 16);
      const tick = () => {
        cur = Math.min(cur + step, target);
        e.target.textContent = Math.ceil(cur);
        if (cur < target) requestAnimationFrame(tick);
      };
      tick();
      ctrObs.unobserve(e.target);
    }
  });
}, { threshold: 0.5 });
counters.forEach(c => ctrObs.observe(c));

/* ---- ACTIVE NAV ---- */
const sections = document.querySelectorAll('section[id]');
const navItems = document.querySelectorAll('.nav-item');
window.addEventListener('scroll', () => {
  let cur = '';
  sections.forEach(s => { if (window.scrollY >= s.offsetTop - 130) cur = s.id; });
  navItems.forEach(n => {
    n.classList.remove('active');
    if (n.getAttribute('href') === '#' + cur) n.classList.add('active');
  });
  document.getElementById('back-top').classList.toggle('vis', window.scrollY > 500);
});

/* ---- MOBILE NAV ---- */
document.getElementById('nav-toggle').addEventListener('click', () => {
  document.getElementById('nav-menu').classList.toggle('open');
});
navItems.forEach(n => n.addEventListener('click', () => {
  document.getElementById('nav-menu').classList.remove('open');
}));

/* ---- SMOOTH SCROLL ---- */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    e.preventDefault();
    const t = document.querySelector(a.getAttribute('href'));
    if (t) window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 75, behavior: 'smooth' });
  });
});

/* ---- BACK TO TOP ---- */
document.getElementById('back-top').addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

/* ---- CONTACT FORM ---- */
document.getElementById('contact-form').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target;
  const btn  = form.querySelector('#submit-btn');
  const orig = btn.innerHTML;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> SENDING...';
  btn.disabled = true;

  const formData = new FormData(form);
  formData.append("access_key", "9936a923-6502-4499-9728-264ea5054e9e");

  try {
    const response = await fetch("https://api.web3forms.com/submit", { method: "POST", body: formData });
    const data = await response.json();
    if (response.ok) {
      btn.innerHTML = '<i class="fa-solid fa-check"></i> TELEGRAPH SENT';
      btn.style.background = 'linear-gradient(135deg,#3a8a3a,#28c840)';
      form.reset();
    } else {
      btn.innerHTML = '<i class="fa-solid fa-xmark"></i> ERROR — ' + data.message;
      btn.style.background = 'linear-gradient(135deg,#8a1a1a,#c01010)';
    }
  } catch (err) {
    btn.innerHTML = '<i class="fa-solid fa-xmark"></i> TRANSMISSION FAILED';
    btn.style.background = 'linear-gradient(135deg,#8a1a1a,#c01010)';
  } finally {
    setTimeout(() => { btn.innerHTML = orig; btn.style.background = ''; btn.disabled = false; }, 3000);
  }
});

/* ---- GUNSHOT FLASH ON NAME HOVER ---- */
const heroName = document.querySelector('.hero-name');
if (heroName) {
  heroName.addEventListener('mouseenter', () => {
    const flash = document.createElement('div');
    flash.style.cssText = 'position:fixed;inset:0;background:#ff4500;z-index:9000;opacity:0;pointer-events:none;';
    document.body.appendChild(flash);
    flash.style.transition = 'opacity 0.04s';
    requestAnimationFrame(() => {
      flash.style.opacity = '0.12';
      setTimeout(() => { flash.style.opacity = '0'; setTimeout(() => flash.remove(), 100); }, 60);
    });
  });
}

/* ---- PARALLAX BG ON SCROLL ---- */
window.addEventListener('scroll', () => {
  const scrollY = window.scrollY;
  const bgSmoke = document.getElementById('bg-smoke');
  if (bgSmoke) bgSmoke.style.transform = 'translateY(' + (scrollY * 0.3) + 'px)';
});
