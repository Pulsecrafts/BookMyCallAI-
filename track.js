/* BookMyCall AI — first-party behaviour tracking (owner dashboard).
   Pageviews, session journey, CTA/demo/pricing/signup/checkout events,
   scroll depth, time on page. NEVER form values, passwords or payment
   details. No third-party trackers, no raw IP stored server-side. */
(function () {
  try {
    if (location.pathname.indexOf("/admin") === 0) return;
    var started = Date.now();
    function rid(p) {
      return (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
        : p + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    }
    var vid = "", sid = "";
    try {
      vid = localStorage.getItem("bmc_vid") || "";
      if (!vid) { vid = rid("v"); localStorage.setItem("bmc_vid", vid); }
    } catch (e) {}
    try {
      var last = Number(sessionStorage.getItem("bmc_sess_at") || 0);
      sid = sessionStorage.getItem("bmc_sid") || "";
      if (!sid || Date.now() - last > 30 * 60 * 1000) {
        sid = rid("s"); sessionStorage.setItem("bmc_sid", sid);
      }
      sessionStorage.setItem("bmc_sess_at", String(Date.now()));
    } catch (e) { sid = rid("s"); }
    var q = new URLSearchParams(location.search);
    var base = {
      page: location.pathname, title: document.title || "",
      referrer: document.referrer || "",
      utm_source: q.get("utm_source") || "", utm_medium: q.get("utm_medium") || "",
      utm_campaign: q.get("utm_campaign") || "", visitorId: vid, sessionId: sid
    };
    function send(event, props) {
      try {
        try { sessionStorage.setItem("bmc_sess_at", String(Date.now())); } catch (e) {}
        var payload = JSON.stringify(Object.assign({}, base, { event: event }, props || {}));
        if (navigator.sendBeacon) navigator.sendBeacon("/api/visit", new Blob([payload], { type: "application/json" }));
        else fetch("/api/visit", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload, keepalive: true }).catch(function () {});
      } catch (e) {}
    }
    window.bmcSend = send;
    /* Forward in-app bmcTrack events (checkout_started, signup, login,
       onboarding_complete, trial_started…) — whitelisted props only. */
    var prevTrack = window.bmcTrack;
    window.bmcTrack = function (event, props) {
      try { if (prevTrack) prevTrack(event, props); } catch (e) {}
      var safe = {};
      ["plan", "billing", "period", "outcome", "verified"].forEach(function (k) {
        if (props && props[k] !== undefined) safe[k] = String(props[k]).slice(0, 60);
      });
      var name = String(event || "").slice(0, 60);
      if (name === "signup") name = "signup_form_submitted";
      if (name) send(name, safe);
    };
    send("pageview");
    if (/signup(\.html)?$/.test(location.pathname)) send("signup_started");
    if (/success(\.html)?$/.test(location.pathname)) send("checkout_success_page");
    var maxScroll = 0;
    function onScroll() {
      var h = document.documentElement;
      var pct = Math.min(100, Math.round((window.scrollY / Math.max(h.scrollHeight - h.clientHeight, 1)) * 100));
      if (pct > maxScroll) maxScroll = pct;
    }
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
    var exitSent = false;
    function exit() {
      if (exitSent) return; exitSent = true;
      send("page_exit", { durationSec: Math.round((Date.now() - started) / 1000), scrollDepth: maxScroll });
    }
    window.addEventListener("pagehide", exit);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") exit();
    });
    if ("IntersectionObserver" in window) {
      [["pricing", "pricing_viewed"], ["demo", "demo_viewed"], ["compare", "compare_viewed"]].forEach(function (pair) {
        var el = document.getElementById(pair[0]); if (!el) return;
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) { if (en.isIntersecting) { send(pair[1]); io.disconnect(); } });
        }, { threshold: 0.25 });
        io.observe(el);
      });
    }
    function labelOf(el) {
      return (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 90);
    }
    document.addEventListener("click", function (e) {
      try {
        var chip = e.target.closest(".chip");
        if (chip) { send("demo_interaction", { label: labelOf(chip) }); return; }
        var trade = e.target.closest(".trade-btn");
        if (trade) { send("demo_trade_toggle", { label: trade.dataset.trade || labelOf(trade) }); return; }
        var el = e.target.closest("a,button,[data-plan],[data-billing]");
        if (!el) return;
        if (el.dataset && el.dataset.billing) { send("pricing_billing_toggle", { label: el.dataset.billing }); return; }
        if (el.dataset && el.dataset.plan) send("plan_selected", { plan: el.dataset.plan, label: labelOf(el) });
        var href = el.getAttribute && el.getAttribute("href"), dest = "";
        if (href) {
          try {
            var u = new URL(href, location.origin);
            dest = u.origin === location.origin
              ? u.pathname + (u.searchParams.get("plan") ? "?plan=" + u.searchParams.get("plan") : "") + u.hash
              : u.hostname;
          } catch (err) { dest = href.slice(0, 90); }
        }
        send("cta_click", { label: labelOf(el), dest: dest.slice(0, 120) });
      } catch (err) {}
    }, true);
    document.addEventListener("change", function (e) {
      try {
        var t = e.target;
        if (t.name === "plan" && t.type === "radio") send("plan_selected", { plan: t.value });
        if (t.id === "billingSel") send("billing_selected", { billing: t.value });
      } catch (err) {}
    }, true);
    document.addEventListener("submit", function (e) {
      try {
        var f = e.target, id = f.id || "";
        if (id === "leadForm") send("lead_form_submitted");
        else if (id === "chatForm") send("demo_message_sent");
        else if (id === "f" && /signup/.test(location.pathname)) {
          var plan = f.querySelector("[name=plan]:checked");
          var billing = f.querySelector("[name=billing]");
          send("signup_form_submitted", { plan: plan ? plan.value : "", billing: billing ? billing.value : "" });
        } else if (id) send("form_submitted", { label: id.slice(0, 60) });
      } catch (err) {}
    }, true);
  } catch (e) { /* tracking must never break the page */ }
})();
