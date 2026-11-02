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

/* ---- LOADING SCREEN ---- */
const lsLines = [
  { key: 'SYSTEM',    val: 'INITIALIZING...', delay: 300 },
  { key: 'PLAYER',    val: 'QAANIT KHAN', delay: 700 },
  { key: 'CLASS',     val: 'AI & DATA SCIENCE (B.TECH)', delay: 1100 },
  { key: 'SPECIALTY', val: 'AUTONOMOUS VOICE AGENTS & FULL STACK', delay: 1500 },
  { key: 'HONORS',    val: 'FYP 1ST PRIZE & MDM AWARD WINNER', delay: 1900 },
  { key: 'STATUS',    val: 'OPEN TO HIRE // 100+ DAILY CALLS', delay: 2300 },
];

const lsLinesEl = document.getElementById('ls-lines');
const lsBarEl   = document.getElementById('ls-bar');
const lsPctEl   = document.getElementById('ls-pct');
const lsEnter   = document.getElementById('ls-enter');
const lsScreen  = document.getElementById('loading-screen');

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
  pct = Math.min(pct + Math.random() * 3.5 + 0.5, 100);
  lsBarEl.style.width = pct + '%';
  lsPctEl.textContent = Math.floor(pct) + '%';
  if (pct >= 100) {
    clearInterval(barTick);
    lsPctEl.textContent = '100%';
    setTimeout(() => { lsEnter.style.display = 'block'; }, 400);
  }
}, 55);

lsEnter.addEventListener('click', () => {
  const flash = document.createElement('div');
  flash.style.cssText = 'position:fixed;inset:0;background:#fff;z-index:99999;opacity:0;pointer-events:none;transition:opacity 0.06s ease';
  document.body.appendChild(flash);
  requestAnimationFrame(() => {
    flash.style.opacity = '0.7';
    setTimeout(() => {
      flash.style.opacity = '0';
      setTimeout(() => {
        lsScreen.style.transition = 'opacity 0.7s ease';
        lsScreen.style.opacity = '0';
        setTimeout(() => { lsScreen.style.display = 'none'; flash.remove(); }, 700);
      }, 80);
    }, 80);
  });
});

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
  'AI Voice Systems Architect 🎙️',
  'Autonomous Calling Agent Builder 🤖',
  'Java & Python Engineer ☕🐍',
  'FastAPI & Firebase Developer 🔥',
  'FYP 1st Prize Winner (2026) 🏆',
  'Freelance AI App Developer 🚀',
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
