/* ==========================================================================
   TrustCom Media — site interactions
   - Hub SVG builder (hero graphic)
   - Mobile nav toggle
   - Lead form handling
   - Lenis smooth scroll + GSAP ScrollTrigger (reveal + parallax)
   - Graceful fallback to IntersectionObserver if GSAP/Lenis unavailable
   ========================================================================== */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Hero hub graphic (only present on the home page) ---------------- */
  (function buildHub() {
    var L = document.getElementById('links');
    var N = document.getElementById('nodes');
    if (!L || !N) return;
    var s = [
      { t: 'Website', a: -90 }, { t: 'Fanpage', a: -38 }, { t: 'Quảng cáo', a: 14 },
      { t: 'Video', a: 66 }, { t: 'Sàn TMĐT', a: 130 }, { t: 'Content', a: 180 },
      { t: 'AI Agent', a: 226 }
    ];
    var cx = 280, cy = 235, R = 175, NS = 'http://www.w3.org/2000/svg';
    s.forEach(function (x, i) {
      var rad = x.a * Math.PI / 180,
        px = cx + R * Math.cos(rad),
        py = cy + R * Math.sin(rad) * 0.86;
      var ln = document.createElementNS(NS, 'path');
      ln.setAttribute('d', 'M' + cx + ',' + cy + ' L' + px + ',' + py);
      ln.setAttribute('class', 'link' + (i % 2 ? '' : ' on'));
      L.appendChild(ln);
      var g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'node');
      var c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', px); c.setAttribute('cy', py); c.setAttribute('r', 34);
      var t = document.createElementNS(NS, 'text');
      t.setAttribute('x', px); t.setAttribute('y', py + 4);
      t.setAttribute('text-anchor', 'middle'); t.textContent = x.t;
      g.appendChild(c); g.appendChild(t); N.appendChild(g);
    });
  })();

  /* ---- Mobile navigation ------------------------------------------------ */
  (function nav() {
    var tg = document.getElementById('navToggle');
    var lk = document.getElementById('navlinks');
    if (!tg || !lk) return;
    tg.addEventListener('click', function () { lk.classList.toggle('open'); });
    lk.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { lk.classList.remove('open'); });
    });
  })();

  /* ---- Lead form -------------------------------------------------------- */
  (function leadForm() {
    var form = document.getElementById('leadForm');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = document.getElementById('formMsg');
      if (msg) msg.style.display = 'block';
      var btn = this.querySelector('button');
      if (btn) btn.textContent = 'Đã gửi ✓';
    });
  })();

  /* ---- Reveal fallback (no GSAP) --------------------------------------- */
  function revealFallback() {
    var els = document.querySelectorAll('.rv');
    if (!els.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---- Smooth scroll + parallax (Lenis + GSAP) ------------------------- */
  function initMotion() {
    var hasGSAP = window.gsap && window.ScrollTrigger;

    // If reduced motion, just reveal everything and skip smooth-scroll.
    if (reduceMotion) { revealFallback(); return; }

    if (!hasGSAP) { revealFallback(); return; }

    gsap.registerPlugin(ScrollTrigger);

    // Lenis smooth scrolling, wired into GSAP's ticker + ScrollTrigger.
    var lenis = null;
    if (window.Lenis) {
      lenis = new Lenis({
        duration: 1.1,
        easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
        smoothWheel: true
      });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);

      // Let same-page anchor links use Lenis for a smooth glide.
      document.querySelectorAll('a[href^="#"]').forEach(function (a) {
        a.addEventListener('click', function (e) {
          var id = a.getAttribute('href');
          if (id.length < 2) return;
          var target = document.querySelector(id);
          if (!target) return;
          e.preventDefault();
          lenis.scrollTo(target, { offset: -70 });
        });
      });
    }

    // Reveal-on-scroll — GSAP drives the .rv elements.
    gsap.utils.toArray('.rv').forEach(function (el) {
      gsap.fromTo(el,
        { opacity: 0, y: 26 },
        {
          opacity: 1, y: 0, duration: 0.8, ease: 'power2.out',
          onComplete: function () { el.classList.add('in'); },
          scrollTrigger: { trigger: el, start: 'top 88%', once: true }
        });
    });

    // Parallax: hero hub graphic drifts as you scroll.
    var hub = document.querySelector('.hub');
    if (hub) {
      gsap.to(hub, {
        yPercent: 14, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }

    // Parallax: hero copy lifts gently.
    var heroCopy = document.querySelector('.hero-in > .rv:first-child');
    if (heroCopy) {
      gsap.to(heroCopy, {
        yPercent: -8, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }

    // Generic parallax for any element flagged with [data-parallax].
    gsap.utils.toArray('[data-parallax]').forEach(function (el) {
      var amount = parseFloat(el.getAttribute('data-parallax')) || 10;
      gsap.to(el, {
        yPercent: amount, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    ScrollTrigger.refresh();
  }

  // GSAP/Lenis load with `defer`, so they are ready by DOMContentLoaded.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMotion);
  } else {
    initMotion();
  }
})();
