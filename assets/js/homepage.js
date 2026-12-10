(() => {
  'use strict';

  document.querySelectorAll('[data-current-year]').forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });

  const header = document.querySelector('[data-site-header]');
  const toggle = document.querySelector('[data-menu-toggle]');
  const navigation = document.getElementById('primary-navigation');

  if (header && toggle && navigation) {
    const desktop = window.matchMedia('(min-width: 960px)');

    const setMenuOpen = (open) => {
      const isOpen = open && !desktop.matches;
      header.dataset.menuOpen = String(isOpen);
      toggle.setAttribute('aria-expanded', String(isOpen));
    };

    toggle.addEventListener('click', () => {
      setMenuOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });

    navigation.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('a')) {
        setMenuOpen(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && header.dataset.menuOpen === 'true') {
        setMenuOpen(false);
        toggle.focus();
      }
    });

    desktop.addEventListener('change', (event) => {
      if (event.matches) setMenuOpen(false);
    });
    setMenuOpen(false);

    // Collapse the mobile navigation only after its controls are ready.
    document.documentElement.classList.add('has-js');
  }

  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const heroViewport = window.matchMedia('(min-height: 640px)');
  const hero = document.querySelector('[data-hero]');
  const stage = document.querySelector('[data-hero-stage]');
  const lockup = document.querySelector('[data-hero-lockup]');
  const tracePaths = lockup?.querySelectorAll('[data-hero-trace]') || [];
  const cutout = document.querySelector('[data-hero-cutout]');
  const maskTransform = document.querySelector('[data-hero-mask-transform]');
  const maskLogo = document.querySelector('[data-hero-mask-logo]');
  const heroCopy = document.querySelector('.hero-copy');
  const rail = document.querySelector('[data-shows-rail]');
  const previous = document.querySelector('[data-shows-previous]');
  const next = document.querySelector('[data-shows-next]');
  const hasRail = Boolean(rail && previous && next);
  const heroProperties = [
    '--hero-scale', '--hero-lift', '--hero-mark-opacity',
    '--hero-copy-opacity', '--hero-copy-offset', '--hero-mask-opacity',
    '--hero-blackout', '--hero-hint-opacity', '--hero-name-progress',
    '--hero-name-fill', '--hero-symbol-shift'
  ];
  const heroAttributes = [
    [cutout, 'viewBox'], [maskLogo, 'x'], [maskLogo, 'y'],
    [maskLogo, 'width'], [maskLogo, 'height'], [maskTransform, 'transform']
  ].filter(([element]) => element).map(([element, attribute]) => ({
    element, attribute, original: element.getAttribute(attribute)
  }));
  let heroEnabled = false;
  let heroGeometry = null;
  let heroNeedsMeasurement = false;
  let heroNeedsTarget = false;
  let heroTargetProgress = 0;
  let heroRenderedProgress = 0;
  let heroFrameTime = null;
  let lastHeroProgress = NaN;
  const failedHeroAssets = new Set();
  let framePending = false;
  const heroResponse = 110;
  const heroSettleThreshold = 0.0001;
  const heroTravel = 400; // Scroll travel in svh; the enhanced hero is 500svh tall.

  const clamp = (value) => Math.min(1, Math.max(0, value));
  const smooth = (value) => {
    const progress = clamp(value);
    return progress * progress * (3 - 2 * progress);
  };
  const smoother = (value) => {
    const progress = clamp(value);
    return progress * progress * progress * (progress * (progress * 6 - 15) + 10);
  };

  const setHeroCovered = (covered) => {
    if (hero && hero.dataset.heroCovered !== String(covered)) {
      hero.dataset.heroCovered = String(covered);
    }
  };

  const resetHero = () => {
    heroEnabled = false;
    heroGeometry = null;
    heroNeedsTarget = false;
    heroTargetProgress = 0;
    heroRenderedProgress = 0;
    heroFrameTime = null;
    lastHeroProgress = NaN;
    root.classList.remove('has-hero-motion');
    if (hero) heroProperties.forEach((property) => hero.style.removeProperty(property));
    heroAttributes.forEach(({ element, attribute, original }) => {
      if (original === null) element.removeAttribute(attribute);
      else element.setAttribute(attribute, original);
    });
    setHeroCovered(false);
  };

  const setHeroProgress = (progress) => {
    const travel = progress * heroTravel;
    const phase = (start, end, easing = smooth) => easing((travel - start) / (end - start));
    // Preserve the opening's physical scroll distance while giving later phases more room.
    const introProgress = travel / 240;
    // Ease both ends of the zoom; logarithmic scale keeps its perceived speed even.
    const reveal = smooth((introProgress - 0.04) / 0.4);
    const revealScale = Math.exp(Math.log(4.8) * (1 - reveal));
    // Hold the fully resolved logo before it moves into the page content.
    const exit = phase(362, 400);
    const scale = revealScale + (heroGeometry.endScale - revealScale) * exit;
    const lift = heroGeometry.endLift * exit;
    const blackout = smooth((introProgress - 0.24) / 0.22);
    const copyProgress = phase(371.2, 400);

    hero.style.setProperty('--hero-scale', scale.toFixed(4));
    hero.style.setProperty('--hero-lift', `${lift.toFixed(3)}px`);
    hero.style.setProperty('--hero-mark-opacity', blackout.toFixed(4));
    hero.style.setProperty('--hero-copy-opacity', copyProgress.toFixed(4));
    hero.style.setProperty('--hero-copy-offset', `${(30 * (1 - copyProgress)).toFixed(3)}px`);
    hero.style.setProperty('--hero-mask-opacity', smooth((introProgress - 0.02) / 0.24).toFixed(4));
    hero.style.setProperty('--hero-blackout', blackout.toFixed(4));
    hero.style.setProperty('--hero-hint-opacity', (1 - smooth((introProgress - 0.02) / 0.12)).toFixed(4));
    // Keep the shared timeline even; CSS softens each letter's own stroke ends.
    hero.style.setProperty('--hero-name-progress', phase(186, 282, clamp).toFixed(4));
    hero.style.setProperty('--hero-name-fill', phase(294, 326, smoother).toFixed(4));
    const symbolShift = heroGeometry.symbolShift * (1 - phase(120, 180, smoother));
    hero.style.setProperty('--hero-symbol-shift', `${symbolShift.toFixed(4)}%`);
    maskTransform.setAttribute('transform',
      `translate(${heroGeometry.width / 2} ${heroGeometry.height * 0.46 + lift}) ` +
      `scale(${scale}) translate(${-heroGeometry.logoWidth / 2} ${-heroGeometry.logoHeight / 2})`);
    setHeroCovered(blackout >= 0.999);
  };

  const readHeroTarget = (snap = false) => {
    heroTargetProgress = clamp(-hero.getBoundingClientRect().top / heroGeometry.distance);
    if (snap || heroTargetProgress === 0 || heroTargetProgress === 1) {
      heroRenderedProgress = heroTargetProgress;
      heroFrameTime = null;
    }
  };

  const updateHero = (timestamp) => {
    if (!heroEnabled) return false;
    try {
      if (heroNeedsTarget) {
        heroNeedsTarget = false;
        readHeroTarget();
      }
      if (document.hidden) {
        heroFrameTime = null;
        return false;
      }

      const remaining = heroTargetProgress - heroRenderedProgress;
      if (Math.abs(remaining) <= heroSettleThreshold) {
        heroRenderedProgress = heroTargetProgress;
        heroFrameTime = null;
      } else {
        const now = Number.isFinite(timestamp) ? timestamp : window.performance.now();
        const elapsed = Math.max(0, now - (heroFrameTime ?? now));
        // All logo layers follow one damped value, independent of display refresh rate.
        heroRenderedProgress += remaining * (1 - Math.exp(-elapsed / heroResponse));
        heroFrameTime = now;
        if (Math.abs(heroTargetProgress - heroRenderedProgress) <= heroSettleThreshold) {
          heroRenderedProgress = heroTargetProgress;
          heroFrameTime = null;
        }
      }

      if (heroRenderedProgress !== lastHeroProgress) {
        setHeroProgress(heroRenderedProgress);
        lastHeroProgress = heroRenderedProgress;
      }
      return heroFrameTime !== null;
    } catch {
      // A decorative enhancement must never block the page or its navigation.
      resetHero();
      return false;
    }
  };

  const configureHero = () => {
    resetHero();
    if (!hero || !stage || !lockup || !tracePaths.length || !cutout || !maskTransform || !maskLogo || !heroCopy || failedHeroAssets.size ||
        reducedMotion.matches || !heroViewport.matches) return;
    try {
      root.classList.add('has-hero-motion');
      const stageRect = stage.getBoundingClientRect();
      heroGeometry = {
        width: stageRect.width,
        height: stageRect.height,
        logoWidth: lockup.offsetWidth,
        logoHeight: lockup.offsetHeight,
        distance: hero.offsetHeight - stage.offsetHeight
      };
      if (Object.values(heroGeometry).some((value) => !Number.isFinite(value) || value <= 0)) {
        resetHero();
        return;
      }

      const safeTop = (header?.offsetHeight || 0) + 16;
      const safeBottom = heroCopy.offsetTop - 24;
      const availableHeight = safeBottom - safeTop;
      if (!Number.isFinite(availableHeight) || availableHeight <= 0 ||
          !Number.isFinite(heroCopy.offsetHeight) || heroCopy.offsetHeight <= 0) {
        resetHero();
        return;
      }

      const endScale = Math.min(0.56, availableHeight / heroGeometry.logoHeight);
      const halfLogoHeight = heroGeometry.logoHeight * endScale / 2;
      const endCenter = Math.max(safeTop + halfLogoHeight,
        Math.min(heroGeometry.height * 0.22, safeBottom - halfLogoHeight));
      const endLift = endCenter - heroGeometry.height * 0.46;
      if (!Number.isFinite(endScale) || endScale <= 0 || !Number.isFinite(endLift) || endLift > 0) {
        resetHero();
        return;
      }
      heroGeometry.endScale = endScale;
      heroGeometry.endLift = endLift;
      const symbolShift = parseFloat(hero.dataset.heroSymbolShift);
      heroGeometry.symbolShift = Number.isFinite(symbolShift) ? Math.max(0, Math.min(50, symbolShift)) : 0;

      cutout.setAttribute('viewBox', `0 0 ${heroGeometry.width} ${heroGeometry.height}`);
      maskLogo.setAttribute('x', '0');
      maskLogo.setAttribute('y', '0');
      maskLogo.setAttribute('width', String(heroGeometry.logoWidth));
      maskLogo.setAttribute('height', String(heroGeometry.logoHeight));
      heroEnabled = true;
      readHeroTarget(true);
      updateHero();
    } catch {
      resetHero();
    }
  };

  const updateRail = () => {
    if (!hasRail) return;
    const maximum = Math.max(0, rail.scrollWidth - rail.clientWidth);
    previous.disabled = rail.scrollLeft <= 1;
    next.disabled = rail.scrollLeft >= maximum - 1;
  };

  const updatePage = (timestamp) => {
    framePending = false;
    if (heroNeedsMeasurement) {
      heroNeedsMeasurement = false;
      configureHero();
    }
    if (header) header.dataset.scrolled = String(window.scrollY > 24);
    const heroIsMoving = updateHero(timestamp);
    updateRail();
    if (heroIsMoving) scheduleUpdate();
  };

  const scheduleUpdate = () => {
    if (framePending) return;
    framePending = true;
    window.requestAnimationFrame(updatePage);
  };

  const requestHeroMeasurement = () => {
    heroNeedsMeasurement = true;
    scheduleUpdate();
  };

  const requestHeroTarget = () => {
    heroNeedsTarget = true;
    if (heroEnabled && heroFrameTime === null) heroFrameTime = window.performance.now();
    scheduleUpdate();
  };

  if (hasRail) {
    const moveRail = (direction) => {
      rail.scrollBy({
        left: direction * rail.clientWidth * 0.75,
        behavior: reducedMotion.matches ? 'auto' : 'smooth'
      });
    };
    previous.addEventListener('click', () => moveRail(-1));
    next.addEventListener('click', () => moveRail(1));
    rail.addEventListener('scroll', scheduleUpdate, { passive: true });
    root.classList.add('has-shows-rail');
  }

  window.addEventListener('scroll', requestHeroTarget, { passive: true });
  window.addEventListener('resize', requestHeroMeasurement, { passive: true });
  window.addEventListener('pageshow', requestHeroMeasurement);
  document.addEventListener('visibilitychange', requestHeroMeasurement);
  reducedMotion.addEventListener('change', requestHeroMeasurement);
  heroViewport.addEventListener('change', requestHeroMeasurement);
  const heroAssets = [...(lockup?.querySelectorAll('img') || []), maskLogo].filter(Boolean);
  heroAssets.forEach((image) => {
    image.addEventListener('load', () => {
      failedHeroAssets.delete(image);
      requestHeroMeasurement();
    });
    image.addEventListener('error', () => {
      failedHeroAssets.add(image);
      requestHeroMeasurement();
    });
  });
  if (document.fonts?.ready) document.fonts.ready.then(requestHeroMeasurement).catch(() => {});

  configureHero();
  updatePage();
})();
