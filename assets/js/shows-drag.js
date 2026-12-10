(() => {
  'use strict';

  const rail = document.querySelector('[data-shows-rail]');
  if (!rail) return;

  let gesture = null;
  let suppressClick = false;

  const clampScroll = (value) => Math.max(0, Math.min(value, Math.max(0, rail.scrollWidth - rail.clientWidth)));

  const finish = () => {
    if (!gesture) return;
    const completed = gesture;
    if (completed.dragging) suppressClick = true;

    gesture = null;
    rail.classList.remove('is-dragging');
    try {
      if (rail.hasPointerCapture(completed.pointerId)) rail.releasePointerCapture(completed.pointerId);
    } catch {
      // Window listeners also handle release when pointer capture is unavailable.
    }

  };

  const start = (event) => {
    // A fresh gesture must retain its normal click, even after a canceled drag.
    suppressClick = false;
    finish();
    suppressClick = false;
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.isPrimary === false ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

    gesture = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      scroll: rail.scrollLeft,
      dragging: false
    };
  };

  const move = (event) => {
    if (!gesture || event.pointerId !== gesture.pointerId) return;
    if (typeof event.buttons === 'number' && (event.buttons & 1) === 0) {
      finish();
      return;
    }

    const deltaX = event.clientX - gesture.x;
    const deltaY = event.clientY - gesture.y;
    if (!gesture.dragging) {
      if (Math.abs(deltaX) < 6 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
      gesture.dragging = true;
      rail.classList.add('is-dragging');
      try {
        rail.setPointerCapture(gesture.pointerId);
      } catch {
        // Continue tracking on window when capture cannot be established.
      }
    }

    if (event.cancelable) event.preventDefault();
    rail.scrollLeft = clampScroll(gesture.scroll - deltaX);
  };

  const end = (event) => {
    if (gesture && event.pointerId === gesture.pointerId) finish();
  };

  rail.addEventListener('pointerdown', start);
  window.addEventListener('pointermove', move, { passive: false });
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  window.addEventListener('blur', finish);
  rail.addEventListener('lostpointercapture', end);
  rail.addEventListener('dragstart', (event) => event.preventDefault());
  rail.addEventListener('click', (event) => {
    if (!suppressClick || event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  rail.querySelectorAll('img, a').forEach((element) => {
    element.draggable = false;
  });
  rail.classList.add('is-draggable');
})();
