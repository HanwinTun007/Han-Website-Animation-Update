(function () {
  'use strict';

  /* ---------- helpers ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function reduceMotion() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function finePointer() { return !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches); }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

  /* ---------- theme toggle ---------- */
  function initTheme() {
    var root = document.documentElement;
    var button = $('#theme');
    if (!button) return;
    var icon = $('#themeIcon');
    var label = $('#themeLabel');
    var meta = $('meta[name="theme-color"]');

    function currentTheme() {
      var saved = root.getAttribute('data-theme');
      if (saved) return saved;
      return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }

    function paint() {
      var dark = currentTheme() === 'dark';
      if (icon) icon.textContent = dark ? '☀' : '☾';
      if (label) label.textContent = dark ? 'Light mode' : 'Dark mode';
      button.setAttribute('aria-label', 'Switch to ' + (dark ? 'light' : 'dark') + ' mode');
      if (meta) meta.setAttribute('content', dark ? '#0D0D0D' : '#FFFFFF');
    }

    function apply(theme) {
      root.setAttribute('data-theme', theme);
      paint();
    }

    try {
      var stored = localStorage.getItem('theme');
      if (stored === 'light' || stored === 'dark') root.setAttribute('data-theme', stored);
    } catch (e) {}

    button.addEventListener('click', function (event) {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', next); } catch (e) {}

      button.classList.remove('is-spinning');
      void button.offsetWidth;
      button.classList.add('is-spinning');

      if (document.startViewTransition && !reduceMotion()) {
        var rect = button.getBoundingClientRect();
        var x = event.detail ? event.clientX : rect.left + rect.width / 2;
        var y = event.detail ? event.clientY : rect.top + rect.height / 2;
        root.style.setProperty('--vt-x', x + 'px');
        root.style.setProperty('--vt-y', y + 'px');
        document.startViewTransition(function () { apply(next); });
      } else {
        apply(next);
      }
    });

    button.addEventListener('animationend', function () { button.classList.remove('is-spinning'); });
    paint();
  }

  /* ---------- loading screen ---------- */
  function initLoader(onDone) {
    var loader = $('#loader');
    var bar = $('#loaderBar');
    var pct = $('#loaderPct');
    var root = document.documentElement;
    var finished = false;

    function finish(instant) {
      if (finished) return;
      finished = true;
      if (bar) bar.style.transform = 'scaleX(1)';
      if (pct) pct.textContent = '100';
      root.classList.add('is-loaded');
      onDone();
      if (!loader) return;
      if (instant) {
        if (loader.parentNode) loader.parentNode.removeChild(loader);
      } else {
        setTimeout(function () { if (loader.parentNode) loader.parentNode.removeChild(loader); }, 650);
      }
    }

    if (!loader || reduceMotion()) { finish(true); return; }

    var MIN = 600;
    var MAX = 1400;
    var start = performance.now();
    var shown = 0;
    var loaded = document.readyState === 'complete';
    window.addEventListener('load', function () { loaded = true; }, { once: true });

    function render(v) {
      if (bar) bar.style.transform = 'scaleX(' + (v / 100).toFixed(4) + ')';
      if (pct) pct.textContent = String(Math.round(v));
    }

    function frame(now) {
      if (finished) return;
      var t = now - start;
      var cap = loaded ? 100 : Math.min(90, (t / 700) * 90);
      shown += (cap - shown) * 0.16;
      if (loaded && t >= MIN && shown > 98.5) { finish(false); return; }
      if (t > MAX) { finish(false); return; }
      render(Math.min(shown, 99));
      window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }

  /* ---------- scroll reveal ---------- */
  function initReveal() {
    var items = $$('[data-reveal]');
    if (!items.length) return;

    $$('[data-reveal-stagger]').forEach(function (group) {
      $$('[data-reveal]', group).forEach(function (el, i) {
        el.setAttribute('data-reveal-delay', String(Math.min(i * 80, 640)));
      });
    });

    if (reduceMotion() || !('IntersectionObserver' in window) || typeof Element.prototype.animate !== 'function') return;

    var variants = {
      up: ['translateY(28px)', 'translateY(0)'],
      left: ['translateX(-28px)', 'translateX(0)'],
      right: ['translateX(32px)', 'translateX(0)'],
      zoom: ['translateY(14px) scale(.96)', 'translateY(0) scale(1)'],
      fade: ['none', 'none']
    };

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        io.unobserve(el);
        var pair = variants[el.getAttribute('data-reveal')] || variants.up;
        var delay = parseInt(el.getAttribute('data-reveal-delay'), 10) || 0;
        var from = { opacity: 0 };
        var to = { opacity: 1 };
        if (pair[0] !== 'none') { from.transform = pair[0]; to.transform = pair[1]; }
        el.animate([from, to], { duration: 700, delay: delay, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -5% 0px' });

    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- HUD number count-up ---------- */
  function initCounters() {
    var els = $$('[data-count]');
    if (!els.length || reduceMotion() || !('IntersectionObserver' in window)) return;
    function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        io.unobserve(el);
        var target = parseInt(el.getAttribute('data-count'), 10) || 0;
        var start = performance.now() + 550;
        var duration = 900;
        el.textContent = '0';
        function step(now) {
          var t = clamp((now - start) / duration, 0, 1);
          el.textContent = String(Math.round(easeOut(t) * target));
          if (t < 1) window.requestAnimationFrame(step);
        }
        window.requestAnimationFrame(step);
      });
    }, { threshold: 0.5 });

    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- typing effect for the role line ---------- */
  function typeRole(el, onDone) {
    var text = el.getAttribute('data-text') || el.textContent;
    var i = 0;
    el.textContent = '';
    function tick() {
      i += 1;
      el.textContent = text.slice(0, i);
      if (i < text.length) setTimeout(tick, 42);
      else if (onDone) onDone();
    }
    setTimeout(tick, 260);
  }

  /* ---------- scroll UI: progress bar, header state, back-to-top, scroll spy ---------- */
  function initScrollUI() {
    var progress = $('#scrollProgress');
    var header = $('header');
    var toTop = $('#toTop');
    var navLinks = $$('nav ul a[href^="#"]');
    var sections = navLinks.map(function (a) { return $(a.getAttribute('href')); }).filter(Boolean);
    var ticking = false;

    function update() {
      ticking = false;
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      var docH = document.documentElement.scrollHeight - window.innerHeight;
      if (progress) progress.style.transform = 'scaleX(' + (docH > 0 ? clamp(y / docH, 0, 1) : 0).toFixed(4) + ')';
      if (header) header.classList.toggle('is-scrolled', y > 8);
      if (toTop) toTop.classList.toggle('is-visible', y > 520);

      var probe = y + 140;
      var current = '';
      sections.forEach(function (sec) { if (sec.offsetTop <= probe) current = '#' + sec.id; });
      navLinks.forEach(function (a) {
        var on = a.getAttribute('href') === current;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }

    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });

    if (toTop) {
      toTop.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });
      });
    }
    update();
  }

  /* ---------- pointer effects (fine pointers, motion allowed) ---------- */
  function isMouse(e) { return !e.pointerType || e.pointerType === 'mouse'; }

  function initCursor() {
    var root = document.documentElement;
    var dot = document.createElement('div');
    var ring = document.createElement('div');
    dot.className = 'cursor-dot';
    ring.className = 'cursor-ring';
    dot.setAttribute('aria-hidden', 'true');
    ring.setAttribute('aria-hidden', 'true');
    document.body.appendChild(dot);
    document.body.appendChild(ring);

    var hoverSel = 'a, button, [role="button"], input, textarea, select, summary, label';
    var x = 0, y = 0, rx = 0, ry = 0;
    var rafId = null, last = 0, visible = false;

    function place(el, px, py) {
      el.style.transform = 'translate3d(' + px.toFixed(2) + 'px,' + py.toFixed(2) + 'px,0) translate(-50%,-50%)';
    }

    function setHover(target) {
      var on = !!(target && target.closest && target.closest(hoverSel));
      ring.classList.toggle('is-hover', on);
    }

    function show(px, py, target) {
      x = px; y = py;
      if (!visible) {
        visible = true;
        rx = x; ry = y;
        last = 0;
        place(dot, x, y);
        place(ring, rx, ry);
        // Only hide the native cursor once the custom one is actually on screen
        root.classList.add('has-cursor', 'cursor-visible');
      }
      setHover(target);
    }

    function hide() {
      if (!visible) return;
      visible = false;
      root.classList.remove('has-cursor', 'cursor-visible');
      ring.classList.remove('is-hover', 'is-down');
      if (rafId !== null) { window.cancelAnimationFrame(rafId); rafId = null; }
      last = 0;
    }

    function frame(now) {
      rafId = null;
      // Time-based easing so the ring feels the same at 60 Hz, 120 Hz or 144 Hz
      var dt = last ? Math.min(50, now - last) : 16.7;
      last = now;
      var k = 1 - Math.exp(-dt / 60);
      rx += (x - rx) * k;
      ry += (y - ry) * k;
      if (Math.abs(x - rx) < 0.05) rx = x;
      if (Math.abs(y - ry) < 0.05) ry = y;
      place(ring, rx, ry);
      if (rx !== x || ry !== y) rafId = window.requestAnimationFrame(frame);
      else last = 0;
    }
    function schedule() { if (rafId === null) rafId = window.requestAnimationFrame(frame); }

    window.addEventListener('pointermove', function (e) {
      if (!isMouse(e)) return;
      show(e.clientX, e.clientY, e.target);
      place(dot, x, y); // dot follows with zero latency; only the ring eases behind
      schedule();
    }, { passive: true });

    root.addEventListener('pointerenter', function (e) {
      if (!isMouse(e)) return;
      show(e.clientX, e.clientY, e.target);
      place(dot, x, y);
      place(ring, x, y);
    });
    root.addEventListener('pointerleave', hide);
    window.addEventListener('blur', hide);
    window.addEventListener('pointercancel', hide);
    document.addEventListener('visibilitychange', function () { if (document.hidden) hide(); });

    window.addEventListener('pointerdown', function (e) {
      if (!visible || !isMouse(e)) return;
      ring.classList.add('is-down');
      setHover(e.target);
    });
    window.addEventListener('pointerup', function (e) {
      if (!isMouse(e)) return;
      ring.classList.remove('is-down');
      if (visible) setHover(e.target);
    });

    // Keep the hover state in sync when content scrolls under a still pointer
    window.addEventListener('scroll', function () {
      if (!visible || !document.elementFromPoint) return;
      var el = document.elementFromPoint(x, y);
      if (el) setHover(el);
    }, { passive: true });
  }

  function initSpotlight() {
    $$('.panel, .hud div').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        if (!isMouse(e)) return;
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      }, { passive: true });
    });
  }

  function initTilt() {
    var media = $('.heroMedia');
    var img = media ? $('.photo', media) : null;
    if (!media || !img) return;
    var rafId = null, cx = 0, cy = 0, MAX = 5, active = false;

    function apply() {
      rafId = null;
      img.style.transform = 'rotateX(' + cx.toFixed(2) + 'deg) rotateY(' + cy.toFixed(2) + 'deg) scale(1.012)';
    }
    function start() {
      if (active) return;
      active = true;
      media.classList.add('is-tilting');
    }
    function reset() {
      if (rafId !== null) { window.cancelAnimationFrame(rafId); rafId = null; }
      if (!active) return;
      active = false;
      media.classList.remove('is-tilting');
      img.style.transform = '';
    }

    media.addEventListener('pointerenter', function (e) {
      if (isMouse(e)) start();
    });
    media.addEventListener('pointermove', function (e) {
      if (!isMouse(e)) return;
      start(); // also covers the pointer already resting on the photo when the page loads
      var r = media.getBoundingClientRect();
      var px = clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5);
      var py = clamp((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5);
      cx = -py * MAX;
      cy = px * MAX * 1.4;
      if (rafId === null) rafId = window.requestAnimationFrame(apply);
    }, { passive: true });
    media.addEventListener('pointerleave', reset);
    media.addEventListener('pointercancel', reset);
    window.addEventListener('blur', reset);
    window.addEventListener('scroll', reset, { passive: true });
    window.addEventListener('resize', reset, { passive: true });
  }

  function initMagnetic() {
    $$('.btn').forEach(function (btn) {
      function reset() {
        btn.style.setProperty('--mag-x', '0px');
        btn.style.setProperty('--mag-y', '0px');
      }
      btn.addEventListener('pointermove', function (e) {
        if (!isMouse(e)) return;
        // Measure the layout position (offsetLeft/Top ignore the button's own
        // translate), so the magnet never chases its own movement.
        var parent = btn.offsetParent || document.body;
        var pr = parent.getBoundingClientRect();
        var cx = pr.left + btn.offsetLeft + btn.offsetWidth / 2;
        var cy = pr.top + btn.offsetTop + btn.offsetHeight / 2;
        var x = clamp((e.clientX - cx) * 0.22, -8, 8);
        var y = clamp((e.clientY - cy) * 0.3, -6, 6);
        btn.style.setProperty('--mag-x', x.toFixed(1) + 'px');
        btn.style.setProperty('--mag-y', y.toFixed(1) + 'px');
      }, { passive: true });
      btn.addEventListener('pointerleave', reset);
      btn.addEventListener('pointercancel', reset);
      window.addEventListener('blur', reset);
      window.addEventListener('scroll', reset, { passive: true });
    });
  }

  function initPointerEffects() {
    if (!finePointer() || reduceMotion()) return;
    initCursor();
    initSpotlight();
    initTilt();
    initMagnetic();
  }

  /* ---------- init ---------- */
  function init() {
    initTheme();
    initScrollUI();
    initPointerEffects();

    var roleEl = $('#roleText');
    var animateRole = !!roleEl && !reduceMotion();
    if (animateRole) roleEl.textContent = '';

    initLoader(function () {
      initReveal();
      initCounters();
      if (animateRole) typeRole(roleEl);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
