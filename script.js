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

const interactiveSelector = 'a,button,.nav-item,.mission-card,.trait-card,.cert-card,.intern-card,.award-card,.social-btn';

/* ---- GAME UI SOUND ENGINE (Web Audio API) ---- */
let uiAudioCtx = null;
function getUiAudio() {
  if (!uiAudioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) uiAudioCtx = new AC();
  }
  if (uiAudioCtx && uiAudioCtx.state === 'suspended') {
    uiAudioCtx.resume().catch(() => {});
  }
  return uiAudioCtx;
}

let lastHoverAt = 0;
function playGameHoverTick() {
  const nowMs = performance.now();
  if (nowMs - lastHoverAt < 55) return;
  lastHoverAt = nowMs;
  const ctx = getUiAudio();
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(980, t);
  osc.frequency.exponentialRampToValueAtTime(520, t + 0.032);
  gain.gain.setValueAtTime(0.045, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.04);
}

function playGameClickSound() {
  const ctx = getUiAudio();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  const t = ctx.currentTime;

  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = 'square';
  osc1.frequency.setValueAtTime(1350, t);
  osc1.frequency.exponentialRampToValueAtTime(360, t + 0.045);
  gain1.gain.setValueAtTime(0.06, t);
  gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
  osc1.connect(gain1);
  gain1.connect(ctx.destination);
  osc1.start(t);
  osc1.stop(t + 0.055);

  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(175, t);
  osc2.frequency.exponentialRampToValueAtTime(58, t + 0.07);
  gain2.gain.setValueAtTime(0.11, t);
  gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
  osc2.connect(gain2);
  gain2.connect(ctx.destination);
  osc2.start(t);
  osc2.stop(t + 0.08);
}

document.querySelectorAll(interactiveSelector).forEach(el => {
  el.addEventListener('mouseenter', () => {
    ring.classList.add('hover');
    playGameHoverTick();
  });
  el.addEventListener('mouseleave', () => ring.classList.remove('hover'));
  el.addEventListener('click', () => playGameClickSound());
});

document.addEventListener('mousedown', () => {
  dot.classList.add('fire');
  ring.classList.add('fire');
});
document.addEventListener('mouseup', () => {
  dot.classList.remove('fire');
  ring.classList.remove('fire');
});

/* ---- TYPING ANIMATION ---- */
const phrases = [
  'AI Voice Systems Engineer 🎙️',
  'Arbsoftech AI Voice Agent Intern 🤖',
  'Java & Python Developer ☕🐍',
  'Zabira Academy AI App Developer 🚀',
  '1st Prize FYP Winner 🏆',
  'LLMs, NLP & Cloud Builder 🔥'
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

/* ---- PORTFOLIO BACKGROUND MUSIC CONTROLLER (low volume after intro jiggle) ---- */
(function initPortfolioBGM() {
  const audio = document.getElementById('bg-music');
  const btn   = document.getElementById('bgm-toggle');
  if (!audio) return;

  const TARGET_VOL = 0.16; // low ambient volume
  let userMuted = false;
  let fadeTimer = null;

  function updateBtn(playing) {
    if (!btn) return;
    const icon  = btn.querySelector('i');
    const label = btn.querySelector('span');
    if (userMuted || !playing) {
      btn.classList.add('is-muted');
      if (icon) icon.className = 'fa-solid fa-volume-xmark';
      if (label) label.textContent = 'BGM OFF';
    } else {
      btn.classList.remove('is-muted');
      if (icon) icon.className = 'fa-solid fa-volume-low';
      if (label) label.textContent = 'BGM ON';
    }
  }

  function fadeIn() {
    if (fadeTimer) clearInterval(fadeTimer);
    audio.volume = 0;
    fadeTimer = setInterval(() => {
      if (audio.paused || userMuted) {
        clearInterval(fadeTimer);
        fadeTimer = null;
        return;
      }
      const next = Math.min(TARGET_VOL, audio.volume + 0.02);
      audio.volume = next;
      if (next >= TARGET_VOL) {
        clearInterval(fadeTimer);
        fadeTimer = null;
      }
    }, 80);
  }

  function start() {
    if (userMuted) {
      updateBtn(false);
      return;
    }
    audio.volume = 0;
    audio.play().then(() => {
      updateBtn(true);
      fadeIn();
    }).catch(() => {
      updateBtn(false);
    });
  }

  function stop() {
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
    audio.pause();
    audio.currentTime = 0;
    updateBtn(false);
  }

  function toggle() {
    if (userMuted || audio.paused) {
      userMuted = false;
      audio.volume = TARGET_VOL;
      audio.play().then(() => updateBtn(true)).catch(() => updateBtn(false));
    } else {
      userMuted = true;
      if (fadeTimer) {
        clearInterval(fadeTimer);
        fadeTimer = null;
      }
      audio.pause();
      updateBtn(false);
    }
  }

  if (btn) {
    btn.addEventListener('click', toggle);
    btn.addEventListener('mouseenter', () => {
      if (typeof ring !== 'undefined') ring.classList.add('hover');
      if (typeof playGameHoverTick === 'function') playGameHoverTick();
    });
    btn.addEventListener('mouseleave', () => {
      if (typeof ring !== 'undefined') ring.classList.remove('hover');
    });
  }

  updateBtn(false);
  window.PortfolioBGM = { start, stop, toggle };
})();
