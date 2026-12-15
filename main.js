/* ==========================================================================
   main.js · theme toggle, loading screen, typing role line, live clock,
   active-section highlighting, mobile menu and the CV button check.
   Every feature checks that its elements exist, so a missing piece of
   markup never throws. Section-specific code lives in sections.js.
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var reduceMotion = false;
  try {
    reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) { /* very old browser: keep animations */ }

  function $(selector) { return document.querySelector(selector); }
  function $$(selector) { return Array.prototype.slice.call(document.querySelectorAll(selector)); }

  /* ---------- Theme toggle (saved in localStorage as jm-theme) ---------- */
  var THEME_KEY = 'jm-theme';
  var themeBtn = $('#theme-toggle');

  function applyTheme(theme) {
    var dark = theme === 'dark';
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
      themeBtn.setAttribute('title', dark ? 'Switch to light theme' : 'Switch to dark theme');
    }
  }

  var savedTheme = null;
  try { savedTheme = localStorage.getItem(THEME_KEY); } catch (e) { /* storage blocked */ }
  applyTheme(savedTheme === 'dark' ? 'dark' : 'light');

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* storage blocked */ }
    });
  }

  /* ---------- Loading screen ----------
     The head script adds .is-loading once per session (sessionStorage
     key jm-loaded) unless reduced motion is on. Here we run the counter,
     fade the overlay out and then call done(). */
  function runLoader(done) {
    var loader = $('#loader');
    if (!loader || !root.classList.contains('is-loading')) { done(); return; }
    if (reduceMotion) { root.classList.remove('is-loading'); done(); return; }

    var pctEl = $('#loader-pct');
    var fillEl = $('#loader-fill');
    var DURATION = 900;
    var start = null;
    var finished = false;

    function render(progress) {
      if (pctEl) pctEl.textContent = String(Math.round(progress * 100));
      if (fillEl) fillEl.style.transform = 'scaleX(' + progress.toFixed(3) + ')';
    }

    function finish() {
      if (finished) return;
      finished = true;
      render(1);
      try { sessionStorage.setItem('jm-loaded', '1'); } catch (e) { /* storage blocked */ }
      root.classList.add('is-loaded'); // CSS fades the overlay out
      setTimeout(function () {
        root.classList.remove('is-loading');
        root.classList.remove('is-loaded');
        done();
      }, 420);
    }

    function frame(now) {
      if (finished) return;
      if (start === null) start = now;
      var t = Math.min(1, (now - start) / DURATION);
      render(1 - Math.pow(1 - t, 3)); // ease-out
      if (t < 1) window.requestAnimationFrame(frame);
      else setTimeout(finish, 120);
    }

    window.requestAnimationFrame(frame);
    setTimeout(finish, DURATION + 1200); // safety net if animation frames are throttled
  }

  /* ---------- Typing role line ----------
     The full text is already in the HTML (and in an sr-only copy for
     screen readers); we clear it and type it back in. */
  var roleEl = $('#role');
  var roleText = roleEl ? roleEl.textContent.replace(/\s+/g, ' ').trim() : '';
  var canType = !!roleEl && !reduceMotion && roleText.length > 0;
  if (canType) roleEl.textContent = '';

  function typeRole() {
    if (!canType) return;
    var chars = Array.from ? Array.from(roleText) : roleText.split('');
    var i = 0;
    (function step() {
      roleEl.textContent += chars[i];
      i += 1;
      if (i < chars.length) {
        setTimeout(step, chars[i - 1] === ' ' ? 80 : 35 + Math.random() * 45);
      }
    })();
  }

  runLoader(function () { setTimeout(typeRole, 250); });

  /* ---------- Live clock (Europe/London, HH:MM:SS) ---------- */
  var clockEl = $('#clock');
  if (clockEl && window.Intl && Intl.DateTimeFormat) {
    var clockFormat = null;
    try {
      clockFormat = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/London',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23'
      });
    } catch (e) { clockFormat = null; }

    if (clockFormat) {
      var tick = function () { clockEl.textContent = clockFormat.format(new Date()); };
      tick();
      setInterval(tick, 1000);
    }
  }

  /* ---------- Active section highlighting (header, side nav, mobile menu) ---------- */
  var navLinks = $$('[data-nav]');

  function setActive(id) {
    navLinks.forEach(function (link) {
      var on = link.getAttribute('data-nav') === id;
      link.classList.toggle('active', on);
      if (on) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  if (navLinks.length) {
    setActive('home');

    if ('IntersectionObserver' in window) {
      var ids = [];
      navLinks.forEach(function (link) {
        var id = link.getAttribute('data-nav');
        if (id && ids.indexOf(id) === -1) ids.push(id);
      });

      // A thin band across the middle of the viewport: whichever section
      // crosses it is the one being read.
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

      ids.forEach(function (id) {
        var section = document.getElementById(id);
        if (section) observer.observe(section);
      });
    }
  }

  /* ---------- Mobile menu ---------- */
  var menuBtn = $('#menu-btn');
  var menu = $('#mobile-menu');

  function setMenu(open, returnFocus) {
    if (!menuBtn || !menu) return;
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (!open && returnFocus) menuBtn.focus();
  }

  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function () {
      setMenu(menu.hidden);
    });

    // Close after choosing a link
    menu.addEventListener('click', function (event) {
      if (event.target.closest && event.target.closest('a')) setMenu(false);
    });

    // Close on Escape and hand focus back to the button
    document.addEventListener('keydown', function (event) {
      if ((event.key === 'Escape' || event.key === 'Esc') && !menu.hidden) setMenu(false, true);
    });

    // Close when clicking anywhere outside the header
    document.addEventListener('click', function (event) {
      if (menu.hidden || !event.target.closest) return;
      if (!event.target.closest('.site-header')) setMenu(false);
    });

    // Close if the window grows past the mobile breakpoint
    window.addEventListener('resize', function () {
      if (!menu.hidden && window.innerWidth >= 900) setMenu(false);
    });
  }

  /* ---------- CV button: hide it until the PDF actually exists ---------- */
  var cvBtn = $('#cv-btn');
  if (cvBtn) {
    var hideCv = function () { cvBtn.hidden = true; };
    try {
      if (!window.fetch) {
        hideCv();
      } else {
        fetch(cvBtn.getAttribute('href'), { method: 'HEAD', cache: 'no-store' })
          .then(function (response) { if (!response.ok) hideCv(); })
          .catch(hideCv);
      }
    } catch (e) {
      hideCv();
    }
  }
})();
