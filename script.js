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

/* ---- RDR2 WEB AUDIO SHOTGUN SOUND ENGINE ---- */
function createDistortionCurve(amount) {
  const n = 44100, curve = new Float32Array(n), deg = Math.PI / 180;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

function playCockSound(ctx) {
  const now = ctx.currentTime;
  [0, 0.14].forEach((offset, idx) => {
    const t = now + offset;
    // Metallic click noise
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.04, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.008));
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = idx === 0 ? 2400 : 3600;
    bp.Q.value = 4.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.55, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    noise.connect(bp).connect(g).connect(ctx.destination);
    noise.start(t);

    // Metallic hammer ping
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(idx === 0 ? 1400 : 1900, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.035);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.22, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.038);
    osc.connect(og).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.04);
  });
}

function playShotgunBlastWithEcho(ctx) {
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(ctx.destination);

  // Canyon Echo Reverb (Convolver + Feedback Delay)
  const revLen = Math.floor(ctx.sampleRate * 1.9);
  const revBuf = ctx.createBuffer(2, revLen, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = revBuf.getChannelData(ch);
    for (let i = 0; i < revLen; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / revLen, 2.6);
    }
  }
  const convolver = ctx.createConvolver();
  convolver.buffer = revBuf;
  const revFilter = ctx.createBiquadFilter();
  revFilter.type = 'lowpass';
  revFilter.frequency.value = 2200;
  const revGain = ctx.createGain();
  revGain.gain.value = 0.62;
  convolver.connect(revFilter).connect(revGain).connect(master);

  // Crisp Slapback Echo Delay
  const delay = ctx.createDelay();
  delay.delayTime.value = 0.21;
  const fb = ctx.createGain();
  fb.gain.value = 0.42;
  const delayLP = ctx.createBiquadFilter();
  delayLP.type = 'lowpass';
  delayLP.frequency.value = 1600;
  delay.connect(delayLP).connect(fb).connect(delay);
  delayLP.connect(master);

  // 1. Sub-bass heavy punch
  const sub = ctx.createOscillator();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(150, now);
  sub.frequency.exponentialRampToValueAtTime(28, now + 0.36);
  const shaper = ctx.createWaveShaper();
  shaper.curve = createDistortionCurve(35);
  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(1.1, now);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
  sub.connect(shaper).connect(subGain);
  subGain.connect(master);
  subGain.connect(convolver);
  sub.start(now);
  sub.stop(now + 0.45);

  // 2. Main shotgun blast noise burst
  const blastLen = Math.floor(ctx.sampleRate * 0.55);
  const blastBuf = ctx.createBuffer(1, blastLen, ctx.sampleRate);
  const bData = blastBuf.getChannelData(0);
  for (let i = 0; i < blastLen; i++) {
    bData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.11));
  }
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = blastBuf;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(5200, now);
  lp.frequency.exponentialRampToValueAtTime(320, now + 0.45);
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(1.2, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
  noiseSrc.connect(lp).connect(nGain);
  nGain.connect(master);
  nGain.connect(convolver);
  nGain.connect(delay);
  noiseSrc.start(now);
}

/* ---- LOADING SCREEN & RDR2 SHOTGUN SEQUENCE ---- */
const lsLines = [
  { key: 'SYSTEM',    val: 'INITIALIZING...', delay: 250 },
  { key: 'PLAYER',    val: 'QAANIT KHAN', delay: 550 },
  { key: 'CLASS',     val: 'AI & DATA SCIENCE (B.TECH)', delay: 850 },
  { key: 'ROLE',      val: 'AI VOICE & FULL-STACK ENGINEER', delay: 1150 },
  { key: 'HONORS',    val: '1ST PRIZE FYP · MDM AWARD · ZENTRIX TOP 5', delay: 1450 },
  { key: 'ARMORY',    val: 'DOUBLE-BARRELED SHOTGUN READY', delay: 1750 },
];

const lsLinesEl   = document.getElementById('ls-lines');
const lsBarEl     = document.getElementById('ls-bar');
const lsPctEl     = document.getElementById('ls-pct');
const lsEnter     = document.getElementById('ls-enter');
const lsScreen    = document.getElementById('loading-screen');
const lsInner     = document.querySelector('.ls-inner');
const sgStage     = document.getElementById('shotgun-stage');
const lsFlash     = document.getElementById('ls-flash');
const lsSmoke     = document.getElementById('ls-smoke-ring');
const lsRedSplash = document.getElementById('ls-red-splash');

lsLines.forEach(item => {
  setTimeout(() => {
    const div = document.createElement('div');
    div.className = 'ls-line';
    div.innerHTML = '> <span class="ls-key">' + item.key + '</span> :: ' + item.val;
    div.style.animationDelay = '0s';
    lsLinesEl.appendChild(div);
  }, item.delay);
});

let pct = 0;
const barTick = setInterval(() => {
  pct = Math.min(pct + Math.random() * 4.5 + 1.2, 100);
  lsBarEl.style.width = pct + '%';
  lsPctEl.textContent = Math.floor(pct) + '%';
  if (pct >= 100) {
    clearInterval(barTick);
    lsPctEl.textContent = '100%';
    setTimeout(() => { lsEnter.style.display = 'block'; }, 280);
  }
}, 45);

let introRunning = false;
function runRDR2ShotgunIntro() {
  if (introRunning) return;
  introRunning = true;

  // Reset classes for replay support
  lsScreen.style.display = 'flex';
  lsScreen.style.opacity = '1';
  lsScreen.style.transition = '';
  lsScreen.classList.remove('rdr-shake');
  lsInner.classList.remove('hidden');
  sgStage.classList.remove('cocked', 'recoil');
  lsFlash.classList.remove('fire');
  lsSmoke.classList.remove('fire');
  lsRedSplash.classList.remove('active');

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const ctx = AudioCtx ? new AudioCtx() : null;
  if (ctx && ctx.state === 'suspended') ctx.resume();

  // Phase 1: Ready & cock twin hammers (0ms)
  sgStage.classList.add('cocked');
  if (ctx) playCockSound(ctx);

  // Phase 2: Fire heavy double-barreled shotgun + echo + blood-red RDR2 title splash (380ms)
  setTimeout(() => {
    sgStage.classList.remove('cocked');
    sgStage.classList.add('recoil');
    lsScreen.classList.add('rdr-shake');
    lsFlash.classList.add('fire');
    lsSmoke.classList.add('fire');
    lsInner.classList.add('hidden');
    lsRedSplash.classList.add('active');
    if (ctx) playShotgunBlastWithEcho(ctx);

    // Phase 3: Fade out into portfolio (2150ms)
    setTimeout(() => {
      lsScreen.style.transition = 'opacity 0.7s ease';
      lsScreen.style.opacity = '0';
      setTimeout(() => {
        lsScreen.style.display = 'none';
        introRunning = false;
      }, 700);
    }, 1750);
  }, 380);
}

lsEnter.addEventListener('click', runRDR2ShotgunIntro);

const replayBtn = document.getElementById('replay-intro-btn');
if (replayBtn) {
  replayBtn.addEventListener('click', (e) => {
    e.preventDefault();
    runRDR2ShotgunIntro();
  });
}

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
