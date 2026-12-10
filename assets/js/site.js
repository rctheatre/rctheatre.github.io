(() => {
  'use strict';

  document.querySelectorAll('[data-current-year]').forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });

  document.querySelectorAll('[data-video-url]').forEach((button) => {
    button.addEventListener('click', () => {
      const iframe = document.createElement('iframe');
      iframe.src = button.dataset.videoUrl;
      iframe.title = 'Dance Step Tutorial';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.allowFullscreen = true;
      button.replaceWith(iframe);
      iframe.focus({ preventScroll: true });
    });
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
      if (event.target instanceof Element && event.target.closest('a')) setMenuOpen(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && header.dataset.menuOpen === 'true') {
        setMenuOpen(false);
        toggle.focus();
      }
    });
    desktop.addEventListener('change', () => {
      if (desktop.matches) setMenuOpen(false);
    });
    setMenuOpen(false);
    document.documentElement.classList.add('has-js');
  }

  if (header) {
    let frame = 0;
    const updateHeader = () => {
      frame = 0;
      header.dataset.scrolled = String(window.scrollY > 24);
    };
    window.addEventListener('scroll', () => {
      if (!frame) frame = window.requestAnimationFrame(updateHeader);
    }, { passive: true });
    updateHeader();
  }
})();
