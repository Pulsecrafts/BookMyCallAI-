/* GA4 + Microsoft Clarity, env-ready: IDs come from /api/config
   (GA4_MEASUREMENT_ID, CLARITY_PROJECT_ID in Vercel env).
   Loads nothing until IDs are set AND visitor consents (localStorage bmc-consent=granted).
   First-party behaviour tracking (track.js) is separate and always on. */
(function () {
  if (localStorage.getItem("bmc-consent") !== "granted") return;
  fetch("/api/config").then(function (r) { return r.json(); }).then(function (cfg) {
    if (cfg.ga4) {
      var s = document.createElement("script");
      s.async = true;
      s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(cfg.ga4);
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { dataLayer.push(arguments); };
      gtag("js", new Date());
      gtag("config", cfg.ga4, { anonymize_ip: true });
    }
    if (cfg.clarity) {
      (function (c, l, a, r, i) {
        c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
        var t = l.createElement(r); t.async = 1;
        t.src = "https://www.clarity.ms/tag/" + i;
        l.head.appendChild(t);
      })(window, document, "clarity", "script", cfg.clarity);
    }
  }).catch(function () {});
})();
