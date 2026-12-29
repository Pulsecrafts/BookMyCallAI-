/* BookMyCall AI — first-party visitor tracking (owner dashboard).
   Sends page/referrer/UTM + a random first-party visitor id to /api/visit.
   No third-party trackers, no raw IP stored server-side. */
(function () {
  try {
    if (location.pathname.indexOf("/admin") === 0) return;
    var KEY = "bmc_vid";
    var vid = null;
    try {
      vid = localStorage.getItem(KEY);
      if (!vid) {
        vid = (window.crypto && crypto.randomUUID)
          ? crypto.randomUUID()
          : "v" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
        localStorage.setItem(KEY, vid);
      }
    } catch (e) { /* private mode — server falls back to hashed id */ }
    var q = new URLSearchParams(location.search);
    var payload = JSON.stringify({
      page: location.pathname,
      title: document.title || "",
      referrer: document.referrer || "",
      utm_source: q.get("utm_source") || "",
      utm_medium: q.get("utm_medium") || "",
      utm_campaign: q.get("utm_campaign") || "",
      visitorId: vid || ""
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/visit", new Blob([payload], { type: "application/json" }));
    } else {
      fetch("/api/visit", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload, keepalive: true }).catch(function () {});
    }
  } catch (e) { /* tracking must never break the page */ }
})();
