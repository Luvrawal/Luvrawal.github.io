(function () {
  'use strict';

  var root = document.documentElement;
  var header = document.getElementById('site-header');
  var themeToggle = document.getElementById('theme-toggle');
  var menuToggle = document.getElementById('menu-toggle');
  var siteNav = document.getElementById('site-nav');
  var copyBtn = document.getElementById('copy-email');
  var copyStatus = document.getElementById('copy-status');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-link'));
  var colorSchemeQuery = window.matchMedia('(prefers-color-scheme: dark)');
  var reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------------------
     Theme toggle (light / dark) with localStorage + system fallback
     ------------------------------------------------------------------------ */

  function getActiveTheme() {
    var explicit = root.getAttribute('data-theme');
    if (explicit === 'dark' || explicit === 'light') {
      return explicit;
    }
    return colorSchemeQuery.matches ? 'dark' : 'light';
  }

  function syncThemeButton() {
    if (!themeToggle) return;
    var isDark = getActiveTheme() === 'dark';
    themeToggle.setAttribute('aria-pressed', String(isDark));
    themeToggle.setAttribute(
      'aria-label',
      isDark ? 'Switch to light mode' : 'Switch to dark mode'
    );
  }

  function setTheme(theme) {
    root.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('theme', theme);
    } catch (e) {
      /* Ignore storage errors (private browsing, quota, etc.) */
    }
    syncThemeButton();
  }

  if (themeToggle) {
    syncThemeButton();
    themeToggle.addEventListener('click', function () {
      var next = getActiveTheme() === 'dark' ? 'light' : 'dark';
      setTheme(next);
    });
  }

  function handleSystemThemeChange() {
    if (!root.getAttribute('data-theme')) {
      syncThemeButton();
    }
  }

  if (typeof colorSchemeQuery.addEventListener === 'function') {
    colorSchemeQuery.addEventListener('change', handleSystemThemeChange);
  } else if (typeof colorSchemeQuery.addListener === 'function') {
    colorSchemeQuery.addListener(handleSystemThemeChange);
  }

  /* ------------------------------------------------------------------------
     Sticky header border on scroll
     ------------------------------------------------------------------------ */

  function updateHeaderBorder() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 8);
  }

  updateHeaderBorder();
  window.addEventListener('scroll', updateHeaderBorder, { passive: true });

  /* ------------------------------------------------------------------------
     Mobile navigation drawer
     ------------------------------------------------------------------------ */

  function setMenuOpen(open, restoreFocus) {
    if (!menuToggle || !siteNav) return;
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute(
      'aria-label',
      open ? 'Close navigation menu' : 'Open navigation menu'
    );
    siteNav.classList.toggle('is-open', open);
    if (!open && restoreFocus) {
      menuToggle.focus();
    }
  }

  if (menuToggle && siteNav) {
    menuToggle.addEventListener('click', function () {
      var isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isOpen, false);
    });

    navLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        setMenuOpen(false, false);
      });
    });

    document.addEventListener('keydown', function (event) {
      if (
        event.key === 'Escape' &&
        menuToggle.getAttribute('aria-expanded') === 'true'
      ) {
        setMenuOpen(false, true);
      }
    });

    document.addEventListener('click', function (event) {
      if (menuToggle.getAttribute('aria-expanded') !== 'true') return;
      if (!header || header.contains(event.target)) return;
      setMenuOpen(false, false);
    });

    var desktopQuery = window.matchMedia('(min-width: 768px)');
    function handleDesktopChange(e) {
      if (e.matches) {
        setMenuOpen(false, false);
      }
    }
    if (typeof desktopQuery.addEventListener === 'function') {
      desktopQuery.addEventListener('change', handleDesktopChange);
    }
  }

  /* ------------------------------------------------------------------------
     Active navigation link highlight on scroll
     ------------------------------------------------------------------------ */

  var sections = navLinks
    .map(function (link) {
      var id = link.getAttribute('href');
      return id && id.charAt(0) === '#' ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  function setActiveLink(id) {
    navLinks.forEach(function (link) {
      if (id && link.getAttribute('href') === '#' + id) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function updateActiveNav() {
    if (sections.length === 0) return;

    var scrollY = window.scrollY;
    var viewportBottom = scrollY + window.innerHeight;
    var docHeight = document.documentElement.scrollHeight;

    // Near the bottom of the page, highlight the final section (Contact)
    if (docHeight > window.innerHeight && viewportBottom >= docHeight - 24) {
      setActiveLink(sections[sections.length - 1].id);
      return;
    }

    var threshold = scrollY + 140;
    var activeId = null;

    sections.forEach(function (section) {
      if (section.offsetTop <= threshold) {
        activeId = section.id;
      }
    });

    setActiveLink(activeId);
  }

  updateActiveNav();
  window.addEventListener('scroll', updateActiveNav, { passive: true });
  window.addEventListener('resize', updateActiveNav);

  /* ------------------------------------------------------------------------
     Progressive scroll reveal (respects prefers-reduced-motion)
     ------------------------------------------------------------------------ */

  var revealItems = Array.prototype.slice.call(document.querySelectorAll('.reveal'));

  if (
    reducedMotionQuery.matches ||
    !('IntersectionObserver' in window)
  ) {
    revealItems.forEach(function (el) {
      el.classList.add('is-visible');
    });
  } else {
    var revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        rootMargin: '0px 0px -40px 0px',
        threshold: 0.05
      }
    );

    revealItems.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  /* ------------------------------------------------------------------------
     Copy email button with accessible feedback
     ------------------------------------------------------------------------ */

  var copyTimer;

  function showCopyStatus(message) {
    if (!copyStatus) return;
    copyStatus.textContent = message;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(function () {
      copyStatus.textContent = '';
    }, 2400);
  }

  function fallbackCopy(text) {
    var textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(textarea);
    return ok;
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var email = copyBtn.getAttribute('data-email');
      if (!email) return;

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(
          function () {
            showCopyStatus('Copied');
          },
          function () {
            showCopyStatus(fallbackCopy(email) ? 'Copied' : 'Copy failed');
          }
        );
      } else {
        showCopyStatus(fallbackCopy(email) ? 'Copied' : 'Copy failed');
      }
    });
  }
})();
