/* BookMyCall AI — installable mobile app (PWA) prompt + service worker. */
(function () {
  "use strict";
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () =>
      navigator.serviceWorker.register("service-worker.js").catch(() => {}));
  }
  const standalone = window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
  const dismissed = sessionStorage.getItem("bmc_install_dismissed");

  let deferred = null;
  function showInstall(label, onClick) {
    if (document.getElementById("bmcInstall")) return;
    const bar = document.createElement("div");
    bar.id = "bmcInstall"; bar.className = "install-bar"; bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Install the BookMyCall AI app");
    bar.innerHTML = '<img src="logo.svg" alt="" width="34" height="34">' +
      '<span><strong>BookMyCall AI app</strong><small>Calls, bookings &amp; texts on your home screen</small></span>';
    const btn = document.createElement("button");
    btn.className = "btn btn-primary btn-small"; btn.textContent = label; btn.onclick = onClick;
    const x = document.createElement("button");
    x.className = "install-dismiss"; x.setAttribute("aria-label", "Dismiss install prompt");
    x.textContent = "✕";
    x.onclick = () => { sessionStorage.setItem("bmc_install_dismissed", "1"); bar.remove(); };
    bar.append(btn, x);
    document.body.appendChild(bar);
  }
  window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault(); deferred = e;
    if (!standalone && !dismissed) showInstall("Install app", async () => {
      if (!deferred) return;
      deferred.prompt();
      const choice = await deferred.userChoice.catch(() => null);
      if (window.bmcTrack) bmcTrack("pwa_install", { outcome: choice && choice.outcome });
      deferred = null;
      const bar = document.getElementById("bmcInstall"); if (bar) bar.remove();
    });
  });
  window.bmcPromptInstall = async () => {
    if (standalone) return "installed";
    if (!deferred) return "unavailable";
    deferred.prompt();
    const choice = await deferred.userChoice.catch(() => null);
    if (window.bmcTrack) bmcTrack("pwa_install", { outcome: choice && choice.outcome, source: "download_page" });
    deferred = null;
    return choice && choice.outcome === "accepted" ? "accepted" : "dismissed";
  };
  window.addEventListener("appinstalled", () => {
    if (window.bmcTrack) bmcTrack("pwa_installed");
    const bar = document.getElementById("bmcInstall"); if (bar) bar.remove();
  });
  // iOS Safari has no beforeinstallprompt — show Add to Home Screen guidance.
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (isIOS && !standalone && !dismissed) {
    window.addEventListener("load", () => setTimeout(() =>
      showInstall("How to install", () =>
        alert("In Safari: tap Share, then “Add to Home Screen”. BookMyCall AI will open like an app — no App Store needed.")), 1200));
  }
})();
