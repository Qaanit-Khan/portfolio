/**
 * QAANIT KHAN — RDR2 Shotgun Video Intro Controller
 * Shows a clean 1-click ENTER screen on every load so audio is 100% unlocked,
 * plays rdr2-intro.mp4 with full sound, cuts at 3.78s right before the Rockstar logo,
 * triggers a fire flash + jiggle, and reveals the portfolio.
 */
(function () {
  'use strict';

  const CUT_TIME_SEC = 3.78; // Cut right before Rockstar logo appears at 3.8s

  const overlay   = document.getElementById('cinematic-overlay');
  const video     = document.getElementById('cinematic-video');
  const gate      = document.getElementById('cinematic-gate');
  const enterBtn  = document.getElementById('cinematic-enter');
  const flashEl   = document.getElementById('cinematic-flash');
  const portfolio = document.getElementById('portfolio-root');
  const replayBtn = document.getElementById('cinematic-replay');

  if (!overlay || !video || !portfolio || !gate || !enterBtn) return;

  let started = false;
  let finished = false;
  let rafId = null;
  let fadeTimer = null;

  function fadeOutVideoAudioAndStop() {
    if (fadeTimer) clearInterval(fadeTimer);
    if (video.muted || video.paused) {
      video.pause();
      return;
    }
    let vol = video.volume;
    fadeTimer = setInterval(() => {
      vol = Math.max(0, vol - 0.12);
      video.volume = vol;
      if (vol <= 0.02) {
        clearInterval(fadeTimer);
        fadeTimer = null;
        video.pause();
        video.volume = 1.0;
      }
    }, 55);
  }

  function revealPortfolio(withFireAndJiggle) {
    if (finished) return;
    finished = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    video.style.opacity = '0';
    video.style.visibility = 'hidden';

    if (withFireAndJiggle) {
      fadeOutVideoAudioAndStop();

      if (flashEl) {
        flashEl.classList.remove('flash-active');
        void flashEl.offsetWidth;
        flashEl.classList.add('flash-active');
      }

      portfolio.style.visibility = 'visible';
      portfolio.style.opacity = '1';
      portfolio.classList.remove('portfolio-fire-jiggle');
      void portfolio.offsetWidth;
      portfolio.classList.add('portfolio-fire-jiggle');

      overlay.classList.add('hiding');
      setTimeout(() => {
        overlay.classList.add('hidden');
        document.body.style.overflow = '';
        if (flashEl) flashEl.classList.remove('flash-active');
        if (window.PortfolioBGM) window.PortfolioBGM.start();
      }, 680);
    } else {
      video.pause();
      portfolio.style.visibility = 'visible';
      portfolio.style.opacity = '1';
      overlay.classList.add('hiding');
      setTimeout(() => {
        overlay.classList.add('hidden');
        document.body.style.overflow = '';
      }, 280);
    }
  }

  function monitorPlayback() {
    if (finished) return;
    if (video.currentTime >= CUT_TIME_SEC) {
      revealPortfolio(true);
      return;
    }
    rafId = requestAnimationFrame(monitorPlayback);
  }

  function showGate() {
    started = false;
    finished = false;
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    document.body.style.overflow = 'hidden';
    portfolio.style.visibility = 'hidden';
    portfolio.style.opacity = '0';
    portfolio.classList.remove('portfolio-fire-jiggle');

    overlay.classList.remove('hidden', 'hiding');
    gate.classList.remove('gate-hidden');
    if (flashEl) flashEl.classList.remove('flash-active');

    video.pause();
    video.currentTime = 0;
    video.style.visibility = 'hidden';
    video.style.opacity = '0';
  }

  async function playVideoWithSound() {
    if (started) return;
    started = true;
    finished = false;

    gate.classList.add('gate-hidden');
    video.style.visibility = 'visible';
    video.style.opacity = '1';
    video.muted = false;
    video.volume = 1.0;
    video.currentTime = 0;

    try {
      await video.play();
    } catch (_) {
      revealPortfolio(false);
      return;
    }

    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(monitorPlayback);
  }

  enterBtn.addEventListener('click', playVideoWithSound);

  window.addEventListener('keydown', (e) => {
    if (!started && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      playVideoWithSound();
    }
  });

  video.addEventListener('timeupdate', () => {
    if (started && !finished && video.currentTime >= CUT_TIME_SEC) {
      revealPortfolio(true);
    }
  });

  video.addEventListener('ended', () => {
    if (started && !finished) revealPortfolio(true);
  });

  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
      if (window.PortfolioBGM) window.PortfolioBGM.stop();
      window.scrollTo({ top: 0, behavior: 'instant' });
      started = false;
      finished = false;
      document.body.style.overflow = 'hidden';
      portfolio.style.visibility = 'hidden';
      portfolio.style.opacity = '0';
      portfolio.classList.remove('portfolio-fire-jiggle');
      overlay.classList.remove('hidden', 'hiding');
      if (flashEl) flashEl.classList.remove('flash-active');
      playVideoWithSound();
    });
  }

  // Always show the 1-click ENTER screen when the website loads
  showGate();
})();
