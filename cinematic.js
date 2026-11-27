/**
 * QAANIT KHAN — RDR2 Shotgun Video Intro Controller
 * Plays rdr2-intro.mp4 on every page load with no overlay buttons,
 * cuts at 3.78s right before the Rockstar logo, triggers a fire flash + jiggle,
 * and reveals the portfolio.
 */
(function () {
  'use strict';

  const CUT_TIME_SEC = 3.78; // Cut right before Rockstar logo appears at 3.8s

  const overlay   = document.getElementById('cinematic-overlay');
  const video     = document.getElementById('cinematic-video');
  const flashEl   = document.getElementById('cinematic-flash');
  const portfolio = document.getElementById('portfolio-root');
  const replayBtn = document.getElementById('cinematic-replay');

  if (!overlay || !video || !portfolio) return;

  let finished = false;
  let rafId = null;
  let fadeTimer = null;

  function unlockAudio() {
    if (!video.muted) return;
    video.muted = false;
    video.volume = 1.0;
  }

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

  async function startVideo() {
    finished = false;
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }

    document.body.style.overflow = 'hidden';
    portfolio.style.visibility = 'hidden';
    portfolio.style.opacity = '0';
    portfolio.classList.remove('portfolio-fire-jiggle');

    overlay.classList.remove('hidden', 'hiding');
    if (flashEl) flashEl.classList.remove('flash-active');

    video.style.visibility = 'visible';
    video.style.opacity = '1';
    video.volume = 1.0;
    video.currentTime = 0;
    video.muted = false;

    try {
      await video.play();
    } catch (_) {
      // Browser autoplay policy blocked unmuted autoplay before user interaction.
      // Play muted so video never stalls, and unmute on the first click/tap/key.
      video.muted = true;
      try {
        await video.play();
      } catch (err) {
        revealPortfolio(false);
        return;
      }
    }

    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(monitorPlayback);
  }

  video.addEventListener('timeupdate', () => {
    if (!finished && video.currentTime >= CUT_TIME_SEC) {
      revealPortfolio(true);
    }
  });

  video.addEventListener('ended', () => {
    if (!finished) revealPortfolio(true);
  });

  // Unmute immediately on any user interaction if browser forced muted autoplay
  ['pointerdown', 'keydown'].forEach((evt) => {
    window.addEventListener(evt, unlockAudio, { once: true, passive: true });
  });

  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'instant' });
      startVideo();
    });
  }

  startVideo();
})();
