/**
 * QAANIT KHAN — RDR2 Shotgun Video Intro Controller
 * Plays rdr2-intro.mp4 on every page load, cuts at 3.8s right before
 * the Rockstar logo, triggers a fire flash + jiggle, and reveals the portfolio.
 */
(function () {
  'use strict';

  const CUT_TIME_SEC = 3.78; // Cut right before Rockstar logo appears at 3.8s

  const overlay   = document.getElementById('cinematic-overlay');
  const video     = document.getElementById('cinematic-video');
  const flashEl   = document.getElementById('cinematic-flash');
  const portfolio = document.getElementById('portfolio-root');
  const soundBtns = document.querySelectorAll('.cin-sound-btn');
  const skipBtns  = document.querySelectorAll('.cin-skip-btn');
  const replayBtn = document.getElementById('cinematic-replay');

  if (!overlay || !video || !portfolio) return;

  let finished = false;
  let rafId = null;
  let fadeTimer = null;

  function setSoundUI(isMuted, needsInteraction) {
    soundBtns.forEach((btn) => {
      const icon = btn.querySelector('i');
      const label = btn.querySelector('span');
      if (isMuted) {
        if (icon) icon.className = 'fa-solid fa-volume-xmark';
        if (label) label.textContent = needsInteraction ? 'TAP FOR SOUND' : 'SOUND OFF';
      } else {
        if (icon) icon.className = 'fa-solid fa-volume-high';
        if (label) label.textContent = 'SOUND ON';
      }
    });
  }

  function unlockAudio() {
    if (!video.muted) return;
    video.muted = false;
    video.volume = 1.0;
    setSoundUI(false, false);
  }

  function fadeOutVideoAudioAndStop() {
    if (fadeTimer) clearInterval(fadeTimer);
    if (video.muted || video.paused) {
      video.pause();
      return;
    }
    // Let the gunshot boom/echo tail ring out for ~650ms while fading volume down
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

    // Immediately hide video so Rockstar logo frame is never visible
    video.style.opacity = '0';
    video.style.visibility = 'hidden';

    if (withFireAndJiggle) {
      fadeOutVideoAudioAndStop();

      // Fire / muzzle flash burst
      if (flashEl) {
        flashEl.classList.remove('flash-active');
        void flashEl.offsetWidth; // force reflow for replay
        flashEl.classList.add('flash-active');
      }

      // Reveal portfolio with a punchy little jiggle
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
      // Instant skip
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

  async function startVideo(preferUnmuted) {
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
    video.muted = !preferUnmuted;

    try {
      await video.play();
      setSoundUI(video.muted, false);
    } catch (_) {
      // Browser blocked unmuted autoplay: start muted immediately so video always plays on load
      video.muted = true;
      setSoundUI(true, true);
      try {
        await video.play();
      } catch (err) {
        // If even muted playback fails, reveal portfolio gracefully
        revealPortfolio(false);
        return;
      }
    }

    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(monitorPlayback);
  }

  // Fallback timeupdate check in case rAF is throttled
  video.addEventListener('timeupdate', () => {
    if (!finished && video.currentTime >= CUT_TIME_SEC) {
      revealPortfolio(true);
    }
  });

  video.addEventListener('ended', () => {
    if (!finished) revealPortfolio(true);
  });

  // Clicking anywhere on overlay unmutes if browser forced muted autoplay
  overlay.addEventListener('click', (e) => {
    if (e.target.closest('.cin-skip-btn') || e.target.closest('.cin-sound-btn')) return;
    if (video.muted) unlockAudio();
  });

  // Sound toggle button
  soundBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      video.muted = !video.muted;
      if (!video.muted) video.volume = 1.0;
      setSoundUI(video.muted, false);
    });
  });

  // Skip intro button
  skipBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      revealPortfolio(false);
    });
  });

  // Replay button inside portfolio hero
  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'instant' });
      startVideo(true); // user clicked, so unmuted works directly
    });
  }

  // Always start the video every time the website loads
  startVideo(true);
})();
