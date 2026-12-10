(() => {
  'use strict';

  const wrapper = document.querySelector('[data-community-motion]');
  const stage = wrapper?.querySelector('[data-community-stage]');
  const feature = wrapper?.querySelector('[data-community-feature]');
  const mosaic = wrapper?.querySelector('[data-community-mosaic]');
  const slot = wrapper?.querySelector('[data-community-slot]');
  const story = wrapper?.querySelector('[data-community-story]');
  const storyContent = story?.querySelector('[data-community-story-content]');

  if (!wrapper || !stage || !feature || !mosaic || !slot || !story || !storyContent) return;

  const cells = Array.from(wrapper.querySelectorAll('[data-community-cell]'));
  const header = document.querySelector('[data-site-header]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const tallViewport = window.matchMedia('(min-height: 640px)');
  const properties = [
    '--feature-left', '--feature-top', '--feature-width', '--feature-height',
    '--feature-radius', '--feature-caption-opacity', '--feature-image-scale',
    '--community-grid-scale', '--community-grid-offset', '--slot-caption-opacity',
    '--community-dim'
  ];
  let geometry = null;
  let frame = 0;
  let needsMeasurement = true;
  let lastScroll = NaN;

  const clamp = (value) => Math.min(1, Math.max(0, value));
  const ease = (value) => {
    const progress = clamp(value);
    return progress * progress * (3 - 2 * progress);
  };
  const interpolate = (start, end, progress) => start + (end - start) * progress;
  const setPixels = (property, value) => wrapper.style.setProperty(property, `${value.toFixed(3)}px`);

  const reset = () => {
    geometry = null;
    lastScroll = NaN;
    wrapper.classList.remove('is-animated');
    properties.forEach((property) => wrapper.style.removeProperty(property));
    cells.forEach((cell) => {
      cell.style.removeProperty('--cell-opacity');
      cell.style.removeProperty('--cell-y');
    });
  };

  const measure = () => {
    if (reducedMotion.matches || !tallViewport.matches) {
      reset();
      return;
    }

    try {
      wrapper.classList.add('is-animated');
      wrapper.style.setProperty('--community-grid-scale', '1');

      const stageRect = stage.getBoundingClientRect();
      const headerHeight = header?.offsetHeight || 0;
      const availableHeight = stageRect.height - headerHeight - 60;
      const distance = wrapper.offsetHeight - stage.offsetHeight;

      if (stageRect.width <= 0 || availableHeight <= 0 || distance <= 0) {
        reset();
        return;
      }

      setPixels('--community-grid-offset', headerHeight / 2);

      // Captions counter-scale for legibility, so fit again after their size changes.
      let gridScale = 1;
      for (let pass = 0; pass < 4; pass += 1) {
        const naturalHeight = mosaic.offsetHeight;
        if (naturalHeight <= 0) throw new Error('Community mosaic has no height.');
        gridScale = Math.min(1, availableHeight / naturalHeight);
        wrapper.style.setProperty('--community-grid-scale', gridScale.toFixed(6));
      }

      const slotRect = slot.getBoundingClientRect();
      if (slotRect.width <= 0 || slotRect.height <= 0) {
        reset();
        return;
      }

      const wrapperRect = wrapper.getBoundingClientRect();
      const contentRect = storyContent.getBoundingClientRect();
      const inkTop = contentRect.top - wrapperRect.top;
      const inkBottom = contentRect.bottom - wrapperRect.top;
      const shrinkStart = Math.max(stageRect.height * 0.6, inkBottom - stageRect.height * 0.3);

      // Keep the stage pinned until every gallery cell has finished entering.
      if (distance + 1 < shrinkStart + stageRect.height * 1.5) {
        reset();
        return;
      }

      const slotRadius = parseFloat(window.getComputedStyle(slot).borderTopLeftRadius) || 0;
      geometry = {
        width: stageRect.width,
        height: stageRect.height,
        headerHeight,
        inkTop,
        inkBottom,
        shrinkStart,
        dimClearStart: Math.max(shrinkStart, inkBottom - headerHeight),
        target: {
          left: slotRect.left - stageRect.left,
          top: slotRect.top - stageRect.top,
          width: slotRect.width,
          height: slotRect.height,
          radius: slotRadius * gridScale
        }
      };
      lastScroll = NaN;
    } catch {
      reset();
    }
  };

  const render = () => {
    if (!geometry) return;

    const scroll = -wrapper.getBoundingClientRect().top;
    if (scroll === lastScroll) return;
    lastScroll = scroll;

    const height = geometry.height;
    const expansion = ease(scroll / (height * 0.35));
    const contraction = ease((scroll - geometry.shrinkStart) / (height * 0.8));
    const full = { left: 0, top: 0, width: geometry.width, height: geometry.height, radius: 0 };
    const inset = {
      left: geometry.width * 0.07,
      top: geometry.height * 0.12,
      width: geometry.width * 0.86,
      height: geometry.height * 0.76,
      radius: 22
    };

    ['left', 'top', 'width', 'height', 'radius'].forEach((property) => {
      const expanded = interpolate(inset[property], full[property], expansion);
      setPixels(`--feature-${property}`, interpolate(expanded, geometry.target[property], contraction));
    });
    wrapper.style.setProperty('--feature-image-scale', interpolate(1.12, 1, expansion).toFixed(4));
    wrapper.style.setProperty('--feature-caption-opacity', (1 - ease((scroll - height * 0.05) / (height * 0.25))).toFixed(4));
    wrapper.style.setProperty('--slot-caption-opacity', ease((scroll - geometry.shrinkStart - height * 0.65) / (height * 0.25)).toFixed(4));

    const dimIn = ease((scroll - (geometry.inkTop - height - height * 0.3)) / (height * 0.3));
    const dimOut = 1 - ease((scroll - geometry.dimClearStart) / (height * 0.45));
    wrapper.style.setProperty('--community-dim', (0.74 * dimIn * dimOut).toFixed(4));

    const galleryProgress = (scroll - geometry.shrinkStart) / (height * 1.6);
    cells.forEach((cell, index) => {
      const stagger = cells.length > 1 ? index / (cells.length - 1) * 0.42 : 0;
      const entrance = ease((galleryProgress - (0.25 + stagger)) / 0.3);
      cell.style.setProperty('--cell-opacity', entrance.toFixed(4));
      cell.style.setProperty('--cell-y', `${(72 * (1 - entrance)).toFixed(3)}px`);
    });
  };

  const update = () => {
    frame = 0;
    if (needsMeasurement) {
      needsMeasurement = false;
      measure();
    }
    try {
      render();
    } catch {
      // Preserve the complete static gallery if a decorative effect cannot run.
      reset();
    }
  };

  const schedule = () => {
    if (!frame) frame = window.requestAnimationFrame(update);
  };

  const requestMeasurement = () => {
    needsMeasurement = true;
    schedule();
  };

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', requestMeasurement, { passive: true });
  reducedMotion.addEventListener('change', requestMeasurement);
  tallViewport.addEventListener('change', requestMeasurement);
  wrapper.querySelectorAll('img').forEach((image) => {
    image.addEventListener('load', requestMeasurement);
    image.addEventListener('error', requestMeasurement);
  });
  if (document.fonts?.ready) document.fonts.ready.then(requestMeasurement).catch(() => {});

  update();
})();
