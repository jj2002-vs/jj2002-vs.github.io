/* ==========================================================================
   viewer.js: the "torch" viewer for the Dead Zone stills
   - Hovering a still dims it and turns the pointer into a small torch.
   - Selecting a still opens it large in a dark room: a torch flickers on
     where you clicked, then its beam sweeps out until the whole shot is lit.
   - Torch mode (T) turns the lights back off so you can look around with
     the pointer, or by dragging on a touch screen.
   - Arrow keys or a swipe move between stills; Esc or a click outside closes.
   - Only galleries marked data-torch get the torch; others simply fade in.
   Without JavaScript the links simply open the full-size images.
   ========================================================================== */
(function () {
  'use strict';

  var allLinks = Array.prototype.slice.call(document.querySelectorAll('a[data-still]'));
  if (!allLinks.length) return;
  var links = allLinks;     // the stills in the gallery that is open
  var torchGallery = true;  // whether that gallery uses the torch

  var reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  var FLICKER_MS = 260;
  var SWEEP_MS = 820;

  /* ---------- Hover torch on the thumbnails ---------- */
  allLinks.forEach(function (link) {
    link.addEventListener('pointermove', function (event) {
      var box = link.getBoundingClientRect();
      link.style.setProperty('--mx', (event.clientX - box.left) + 'px');
      link.style.setProperty('--my', (event.clientY - box.top) + 'px');
    });
  });

  /* ---------- Build the viewer once ---------- */
  var viewer = document.createElement('div');
  viewer.className = 'torch';
  viewer.hidden = true;
  viewer.setAttribute('role', 'dialog');
  viewer.setAttribute('aria-modal', 'true');
  viewer.setAttribute('aria-labelledby', 'torch-cap');
  viewer.innerHTML =
    '<button type="button" class="torch-btn torch-close" data-act="close">close<kbd>esc</kbd></button>' +
    '<figure class="torch-fig">' +
      '<div class="torch-frame">' +
        '<img class="torch-img" alt="" decoding="async">' +
        '<div class="torch-dark" aria-hidden="true"></div>' +
      '</div>' +
      '<figcaption class="torch-bar">' +
        '<span class="torch-count" aria-hidden="true"></span>' +
        '<span class="torch-cap" id="torch-cap" aria-live="polite"></span>' +
        '<span class="torch-hint" aria-hidden="true"></span>' +
      '</figcaption>' +
    '</figure>' +
    '<div class="torch-controls">' +
      '<button type="button" class="torch-btn" data-act="prev"><span aria-hidden="true">&larr; </span>prev</button>' +
      '<button type="button" class="torch-btn" data-act="torch" aria-pressed="false">torch mode<kbd>t</kbd></button>' +
      '<button type="button" class="torch-btn" data-act="next">next<span aria-hidden="true"> &rarr;</span></button>' +
    '</div>';
  document.body.appendChild(viewer);

  var frame = viewer.querySelector('.torch-frame');
  var img = viewer.querySelector('.torch-img');
  var dark = viewer.querySelector('.torch-dark');
  var cap = viewer.querySelector('.torch-cap');
  var count = viewer.querySelector('.torch-count');
  var hint = viewer.querySelector('.torch-hint');
  var torchBtn = viewer.querySelector('[data-act="torch"]');
  var closeBtn = viewer.querySelector('[data-act="close"]');

  var index = 0;
  var opener = null;
  var frameId = 0;
  var showToken = 0;
  var torchOn = false;
  var beam = { x: 0.5, y: 0.5, r: 0 };
  var swipeX = null;

  hint.textContent = window.matchMedia && window.matchMedia('(hover: none)').matches ?
    'drag to look around' : 'move the pointer to look around';

  function clamp01(value) { return Math.min(1, Math.max(0, value)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function easeInOut(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }

  // Position the beam: x and y are 0..1 across the image, r is in pixels.
  function setBeam(x, y, r, visible) {
    beam.x = x; beam.y = y; beam.r = r;
    dark.style.setProperty('--x', (x * 100).toFixed(2) + '%');
    dark.style.setProperty('--y', (y * 100).toFixed(2) + '%');
    dark.style.setProperty('--r', Math.max(0, r).toFixed(1) + 'px');
    dark.style.opacity = visible ? '1' : '0';
  }

  function size() { return { w: frame.clientWidth, h: frame.clientHeight }; }
  function torchRadius() { var s = size(); return Math.max(56, Math.min(s.w, s.h) * 0.24); }
  function fullRadius() { var s = size(); return Math.sqrt(s.w * s.w + s.h * s.h) / 2 * 1.04; }

  function stop() { if (frameId) cancelAnimationFrame(frameId); frameId = 0; }

  // Torch flickers on at `from`, then sweeps to the centre until the shot is fully lit.
  function reveal(from) {
    stop();
    if (reduceMotion) { setBeam(0.5, 0.5, 0, false); return; }
    var start = performance.now();
    var small = torchRadius() * 0.6;
    var full = fullRadius();
    function tick(now) {
      var t = now - start;
      if (t < FLICKER_MS) {
        // on, off, on, flutter, on: a torch with a loose battery
        var f = t < 70 ? 0.6 : t < 120 ? 0 : t < 170 ? 0.85 : t < 200 ? 0.25 : 1;
        setBeam(from.x, from.y, small * f, true);
      } else {
        var p = Math.min(1, (t - FLICKER_MS) / SWEEP_MS);
        var e = easeInOut(p);
        setBeam(from.x + (0.5 - from.x) * e, from.y + (0.5 - from.y) * e, small + (full - small) * e, true);
        if (p >= 1) { setBeam(0.5, 0.5, full, false); frameId = 0; return; }
      }
      frameId = requestAnimationFrame(tick);
    }
    frameId = requestAnimationFrame(tick);
  }

  // Lights out: the beam shrinks down to a torch you can move around.
  function dim() {
    stop();
    var target = torchRadius();
    if (reduceMotion) { setBeam(beam.x, beam.y, target, true); return; }
    var startR = dark.style.opacity === '0' ? fullRadius() : beam.r;
    var sx = dark.style.opacity === '0' ? 0.5 : beam.x;
    var sy = dark.style.opacity === '0' ? 0.5 : beam.y;
    var start = performance.now();
    function tick(now) {
      var p = Math.min(1, (now - start) / 420);
      var e = easeInOut(p);
      setBeam(sx, sy, startR + (target - startR) * e, true);
      if (p < 1) frameId = requestAnimationFrame(tick); else frameId = 0;
    }
    frameId = requestAnimationFrame(tick);
  }

  function setTorch(on) {
    torchOn = on;
    viewer.classList.toggle('is-torch', on);
    torchBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  function toggleTorch() {
    if (!torchGallery) return;
    setTorch(!torchOn);
    if (torchOn) dim(); else reveal({ x: beam.x, y: beam.y });
  }

  function show(i, from) {
    index = (i + links.length) % links.length;
    var link = links[index];
    var token = ++showToken;
    stop();
    setTorch(false);
    setBeam(from.x, from.y, 0, true); // the room starts dark
    count.textContent = pad(index + 1) + ' / ' + pad(links.length);
    cap.textContent = link.getAttribute('data-caption') || '';
    var thumb = link.querySelector('img');
    img.alt = thumb ? thumb.alt : '';

    var go = function () {
      if (token !== showToken) return;
      img.classList.remove('is-loading');
      if (torchGallery) reveal(from); else setBeam(0.5, 0.5, 0, false);
    };
    if (!torchGallery) img.classList.add('is-loading');
    var src = link.getAttribute('href');
    if (img.getAttribute('src') === src && img.complete) { go(); return; }
    img.onload = go;
    img.onerror = function () { // fall back to the thumbnail if the big one is missing
      if (thumb && img.getAttribute('src') !== thumb.getAttribute('src')) img.src = thumb.getAttribute('src');
      else go();
    };
    img.src = src;
  }

  function step(direction) {
    // the beam comes in from the side you are moving towards
    show(index + direction, { x: direction > 0 ? 0.92 : 0.08, y: 0.5 });
  }

  function open(link, event) {
    var gallery = link.closest('.s-stills') || document;
    links = Array.prototype.slice.call(gallery.querySelectorAll('a[data-still]'));
    torchGallery = gallery !== document && gallery.hasAttribute('data-torch');
    viewer.classList.toggle('is-plain', !torchGallery);
    var i = links.indexOf(link);
    opener = link;
    var from = { x: 0.5, y: 0.5 };
    if (event && event.detail && event.clientX != null) { // mouse or touch: start where they clicked
      var box = opener.getBoundingClientRect();
      from = { x: clamp01((event.clientX - box.left) / box.width), y: clamp01((event.clientY - box.top) / box.height) };
    }
    viewer.hidden = false;
    root.classList.add('torch-open');
    requestAnimationFrame(function () { viewer.classList.add('is-open'); });
    document.addEventListener('keydown', onKey);
    show(i, from);
    closeBtn.focus();
  }

  function close() {
    stop();
    showToken++;
    setTorch(false);
    viewer.classList.remove('is-open');
    root.classList.remove('torch-open');
    document.removeEventListener('keydown', onKey);
    setTimeout(function () {
      if (!viewer.classList.contains('is-open')) viewer.hidden = true;
    }, reduceMotion ? 0 : 180);
    if (opener) opener.focus();
  }

  function onKey(event) {
    var key = event.key;
    if (key === 'Escape') { event.preventDefault(); close(); }
    else if (key === 'ArrowRight') { event.preventDefault(); step(1); }
    else if (key === 'ArrowLeft') { event.preventDefault(); step(-1); }
    else if ((key === 't' || key === 'T') && !event.ctrlKey && !event.metaKey && !event.altKey) { toggleTorch(); }
    else if (key === 'Tab') { // keep focus inside the viewer
      var items = Array.prototype.slice.call(viewer.querySelectorAll('button'));
      var first = items[0];
      var last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  }

  /* ---------- Wiring ---------- */
  allLinks.forEach(function (link) {
    link.addEventListener('click', function (event) {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return; // let new-tab clicks through
      event.preventDefault();
      open(link, event);
    });
  });

  viewer.addEventListener('click', function (event) {
    var button = event.target.closest('[data-act]');
    if (button) {
      var act = button.getAttribute('data-act');
      if (act === 'close') close();
      else if (act === 'prev') step(-1);
      else if (act === 'next') step(1);
      else if (act === 'torch') toggleTorch();
      return;
    }
    if (!event.target.closest('.torch-frame, .torch-bar, .torch-controls')) close();
  });

  function aim(event) {
    if (!torchOn) return;
    var box = frame.getBoundingClientRect();
    stop();
    setBeam(clamp01((event.clientX - box.left) / box.width), clamp01((event.clientY - box.top) / box.height), torchRadius(), true);
  }

  frame.addEventListener('pointerdown', function (event) {
    swipeX = torchOn ? null : event.clientX;
    aim(event);
  });
  frame.addEventListener('pointermove', aim);
  frame.addEventListener('pointerup', function (event) {
    if (swipeX === null) return;
    var dx = event.clientX - swipeX;
    swipeX = null;
    if (event.pointerType !== 'mouse' && Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  });
  frame.addEventListener('pointercancel', function () { swipeX = null; });

  window.addEventListener('resize', function () {
    if (viewer.hidden) return;
    if (torchOn) setBeam(beam.x, beam.y, torchRadius(), true);
  });
})();
