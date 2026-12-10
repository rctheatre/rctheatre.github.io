(() => {
  'use strict';

  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const hero = document.querySelector('[data-hero]');
  const video = hero?.querySelector('[data-hero-video]');
  const media = video?.closest('.hero-media');
  const toggle = document.querySelector('[data-hero-video-toggle]');
  if (!hero || !video || !media || typeof video.play !== 'function' || typeof video.pause !== 'function') return;

  const hasSource = Boolean(video.getAttribute('src')?.trim()) ||
    Array.from(video.querySelectorAll('source[src]')).some((source) => source.getAttribute('src')?.trim());

  // Leave the still image untouched, and make no media requests, until a source is supplied.
  if (!hasSource) return;

  const motion = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  let visible = false;
  let userPaused = false;
  let usable = false;
  let failed = false;
  let blocked = false;
  let pending = false;
  let attempt = 0;
  let frame = 0;
  let hasVisibilityObserver = false;
  let hasCoverObserver = false;

  video.muted = true;
  video.defaultMuted = true;
  const playlist = (video.dataset.playlist || '').split('|').filter(Boolean);
  // Shuffle once per page load so any clip can play first, then play each in turn.
  for (let i = playlist.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [playlist[i], playlist[j]] = [playlist[j], playlist[i]];
  }
  let clipIndex = 0;
  if (playlist.length) video.src = playlist[0];
  video.loop = playlist.length < 2;
  video.playsInline = true;
  video.hidden = false;

  const wantsPlayback = () => visible && !document.hidden &&
    document.visibilityState !== 'hidden' && !motion?.matches &&
    hero.dataset.heroCovered !== 'true' && !userPaused && !failed;

  const updateToggle = () => {
    if (!toggle) return;
    const label = video.paused ? 'Play video' : 'Pause video';
    toggle.textContent = label;
    toggle.setAttribute('aria-label', label);
    toggle.hidden = !usable || failed || Boolean(motion?.matches);
  };

  const pause = () => {
    attempt += 1;
    pending = false;
    video.pause();
    updateToggle();
  };

  const sync = () => {
    if (!wantsPlayback()) {
      pause();
      if (motion?.matches || failed) media.classList.remove('has-video');
      return;
    }
    if (blocked || pending || !video.paused) return;

    pending = true;
    const currentAttempt = ++attempt;
    try {
      Promise.resolve(video.play()).then(() => {
        if (currentAttempt !== attempt) return;
        pending = false;
        if (!wantsPlayback()) pause();
      }).catch(() => {
        if (currentAttempt !== attempt) return;
        pending = false;
        blocked = true;
        media.classList.remove('has-video');
        pause();
      });
    } catch {
      pending = false;
      blocked = true;
      media.classList.remove('has-video');
      pause();
    }
  };

  video.addEventListener('playing', () => {
    if (!wantsPlayback()) {
      pause();
      return;
    }
    usable = true;
    blocked = false;
    media.classList.add('has-video');
    updateToggle();
  });
  video.addEventListener('canplay', () => {
    usable = true;
    updateToggle();
  });
  video.addEventListener('pause', updateToggle);
  video.addEventListener('ended', () => {
    if (playlist.length < 2) return;
    clipIndex = (clipIndex + 1) % playlist.length;
    video.src = playlist[clipIndex];
    video.load();
    sync();
  });
  video.addEventListener('error', () => {
    failed = true;
    usable = false;
    media.classList.remove('has-video');
    pause();
  });

  toggle?.addEventListener('click', () => {
    userPaused = !video.paused;
    blocked = false;
    sync();
  });

  const measureVisibility = () => {
    const rect = hero.getBoundingClientRect();
    visible = rect.bottom > 0 && rect.right > 0 &&
      rect.top < window.innerHeight && rect.left < window.innerWidth;
  };

  if (typeof window.IntersectionObserver === 'function') {
    try {
      const observer = new window.IntersectionObserver((entries) => {
        const entry = entries.find((item) => item.target === hero);
        if (!entry) return;
        visible = entry.isIntersecting;
        sync();
      });
      observer.observe(hero);
      hasVisibilityObserver = true;
    } catch { /* Use viewport measurements when observation is unavailable. */ }
  }

  if (typeof window.MutationObserver === 'function') {
    try {
      const observer = new window.MutationObserver(sync);
      observer.observe(hero, { attributes: true, attributeFilter: ['data-hero-covered'] });
      hasCoverObserver = true;
    } catch { /* Recheck coverage after scrolling instead. */ }
  }

  const refresh = () => {
    measureVisibility();
    sync();
  };
  const scheduleRefresh = () => {
    if (frame) return;
    const schedule = window.requestAnimationFrame || ((callback) => window.setTimeout(callback, 0));
    frame = schedule.call(window, () => {
      frame = 0;
      refresh();
    });
  };

  if (!hasVisibilityObserver || !hasCoverObserver) {
    window.addEventListener('scroll', scheduleRefresh, { passive: true });
    window.addEventListener('resize', scheduleRefresh, { passive: true });
  }
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', refresh);
  if (typeof motion?.addEventListener === 'function') motion.addEventListener('change', refresh);
  else if (typeof motion?.addListener === 'function') motion.addListener(refresh);

  updateToggle();
  refresh();
})();
