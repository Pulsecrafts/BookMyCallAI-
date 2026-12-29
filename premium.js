/* BookMyCall AI — premium micro-interactions. Progressive enhancement only:
   no content depends on this file; respects prefers-reduced-motion. */
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Header shadow on scroll */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* Reveal on scroll: tag major blocks, then observe */
  var targets = document.querySelectorAll(
    ".section > h2, .section > .section-sub, .step, .value-grid article, .phone, .demo-side, " +
    ".stat, .table-wrap, .booking-card, .price-card, .compare-wrap, .integrations-grid article, " +
    ".lead-wrap > *, .faq-list details, .card, .auth-wrap .card"
  );
  targets.forEach(function (el, i) {
    el.classList.add("reveal");
    if (el.closest(".steps,.value-grid,.stat-grid,.integrations-grid,.booking-grid,.pricing-grid,.panel-grid")) {
      el.dataset.delay = String(i % 4 === 3 ? 3 : i % 4);
    }
  });
  if (reduce || !("IntersectionObserver" in window)) {
    targets.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* Animated counters for dashboard stats (only plain numbers) */
  if (!reduce && "IntersectionObserver" in window) {
    var counters = document.querySelectorAll(".stat strong");
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        var end = parseInt(e.target.textContent, 10);
        if (!isFinite(end) || String(end) !== e.target.textContent.trim() || end < 2) return;
        var start = null;
        var tick = function (t) {
          if (!start) start = t;
          var p = Math.min((t - start) / 900, 1);
          e.target.textContent = String(Math.round(end * (1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* Subtle hero-card tilt following pointer (desktop, motion-safe) */
  var card = document.querySelector(".hero-card");
  if (card && !reduce && window.matchMedia("(pointer:fine)").matches) {
    var wrap = card.parentElement;
    wrap.addEventListener("pointermove", function (e) {
      var r = wrap.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      card.style.animation = "none";
      card.style.transform = "translateY(-6px) rotateX(" + (-y * 5).toFixed(2) + "deg) rotateY(" + (x * 7).toFixed(2) + "deg)";
    });
    wrap.addEventListener("pointerleave", function () {
      card.style.transform = "";
      card.style.animation = "";
    });
  }
})();

/* ROI calculator */
(function(){var c=document.getElementById('roiCalls'),j=document.getElementById('roiJob'),r=document.getElementById('roiRate');if(!c)return;function fmt(n){return '$'+Math.round(n).toLocaleString('en-US')}function upd(){document.getElementById('roiCallsOut').textContent=c.value;document.getElementById('roiJobOut').textContent=fmt(+j.value);document.getElementById('roiRateOut').textContent=r.value+'%';var v=c.value*j.value*r.value/100;document.getElementById('roiResult').textContent=fmt(v);document.getElementById('roiCompare').textContent=v>=149?'Plans start at $9/mo, no setup fee — recovering even a fraction covers Core ($149/mo) many times over.':'Plans start at $9/mo, no setup fee — one recovered job can cover it.'}[c,j,r].forEach(function(el){el.addEventListener('input',upd)});upd();})();
