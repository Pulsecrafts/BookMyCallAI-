/* BookMyCall AI — calendar connect card + demo booking (customer UI).
   Google OAuth activates once the owner adds Google credentials in Vercel;
   until then the card shows setup-needed honestly and the Cal.com/Calendly
   link + pending-booking capture work today. */
(function () {
  "use strict";
  function workspaceId() {
    try {
      var s = window.BMC && BMC.state && BMC.state();
      if (s) {
        s.calendar = s.calendar || {};
        if (!s.calendar.workspaceId) {
          s.calendar.workspaceId = (window.crypto && crypto.randomUUID)
            ? crypto.randomUUID()
            : "ws" + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
          BMC.saveState(s);
        }
        return s.calendar.workspaceId;
      }
    } catch (e) {}
    return "demo";
  }
  var esc = function (v) {
    return String(v ?? "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  async function renderCard(el) {
    if (!el) return;
    var ws = workspaceId();
    var page = location.pathname.split("/").pop() || "agent.html";
    var params = new URLSearchParams(location.search);
    var flash = params.get("calendar");
    var flashMsg = {
      "connected": "✅ Google Calendar connected — Mia can now book directly into it.",
      "setup-needed": "Google Calendar connection is being enabled by our team. Add a Cal.com/Calendly link below meanwhile — bookings are captured safely as pending.",
      "cancelled": "Google connection was cancelled. You can retry anytime.",
      "error": "Google connection hit an error. Please retry, or use a booking link below."
    }[flash] || "";
    el.innerHTML = "<h2>📅 Calendar &amp; booking</h2><p class=\"fineprint\">Loading calendar status…</p>";
    var st = { googleConfigured: false, googleConnected: false, bookingLink: null };
    try {
      var r = await fetch("/api/calendar/status?workspace=" + encodeURIComponent(ws));
      if (r.ok) st = await r.json();
    } catch (e) {}
    var s = null;
    try { s = window.BMC && BMC.state && BMC.state(); } catch (e) {}
    var savedLink = st.bookingLink || (s && s.calendar && s.calendar.bookingLink) || "";
    el.innerHTML =
      "<h2>📅 Calendar &amp; booking</h2>" +
      (flashMsg ? "<p class=\"fineprint\"><strong>" + esc(flashMsg) + "</strong></p>" : "") +
      "<p class=\"fineprint\">When a customer calls, Mia captures their name, phone, service and preferred time, checks your calendar for a free slot, and books it directly — no double-booking.</p>" +
      (st.googleConnected
        ? "<p>✅ <strong>Google Calendar connected</strong>" +
          (st.connectedAt ? " since " + esc(new Date(st.connectedAt).toLocaleDateString()) : "") +
          ". Mia books straight into your calendar.</p>" +
          "<button type=\"button\" class=\"btn btn-ghost btn-small\" id=\"calDisconnect\">Disconnect Google Calendar</button>"
        : "<p>" + (st.googleConfigured
            ? "Connect your Google Calendar so Mia can check availability and book appointments directly."
            : "Google Calendar connect is being enabled by the BookMyCall AI team (owner setup). Until it switches on, bookings are captured as <strong>pending</strong> with a calendar file, and you can add a booking link below.") + "</p>" +
          "<a class=\"btn btn-primary btn-small\" href=\"/api/calendar/connect?workspace=" +
          encodeURIComponent(ws) + "&amp;returnTo=" + encodeURIComponent(page) +
          "\">Connect Google Calendar</a>") +
      "<div style=\"margin-top:16px\"><label>Cal.com / Calendly booking link (works today)" +
      "<input id=\"calLink\" type=\"url\" placeholder=\"https://cal.com/your-business\" value=\"" + esc(savedLink) + "\"></label>" +
      "<button type=\"button\" class=\"btn btn-ghost btn-small\" id=\"calLinkSave\" style=\"margin-top:8px\">Save booking link</button>" +
      (savedLink ? " <a href=\"" + esc(savedLink) + "\" target=\"_blank\" rel=\"noopener\">Open link</a>" : "") +
      "<p class=\"fineprint\" id=\"calLinkStatus\"></p></div>" +
      "<p class=\"fineprint\">Microsoft Outlook calendar: <span class=\"badge badge-roadmap\">Roadmap</span> — use Google Calendar or a booking link today. " +
      "Calendar access is used only to check availability and create bookings you approve; disconnect anytime. See <a href=\"privacy.html\">Privacy</a>.</p>";
    var saveBtn = el.querySelector("#calLinkSave");
    if (saveBtn) saveBtn.onclick = async function () {
      var link = el.querySelector("#calLink").value.trim();
      var status = el.querySelector("#calLinkStatus");
      try {
        var rr = await fetch("/api/calendar/link", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ workspace: ws, bookingLink: link })
        });
        var d = await rr.json().catch(function () { return {}; });
        if (!rr.ok) { status.textContent = d.error || "Could not save link."; return; }
        try {
          var stt = BMC.state(); stt.calendar.bookingLink = link || null; BMC.saveState(stt);
        } catch (e) {}
        status.textContent = link ? "Saved ✓ Mia will offer this booking link until Google Calendar is connected." : "Booking link removed.";
        if (window.bmcTrack) bmcTrack("form_submitted", {});
      } catch (e) { status.textContent = "Could not save link — check connection and retry."; }
    };
    var disc = el.querySelector("#calDisconnect");
    if (disc) disc.onclick = async function () {
      if (!confirm("Disconnect Google Calendar? Mia will stop booking directly into it.")) return;
      await fetch("/api/calendar/disconnect", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspace: ws })
      }).catch(function () {});
      renderCard(el);
    };
  }
  window.BMC_CAL = { workspaceId: workspaceId, renderCard: renderCard };
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-calendar-card]").forEach(renderCard);
    /* Demo booking form (landing page) */
    var form = document.getElementById("demoBookForm");
    if (form) {
      var dateInput = form.querySelector("[name=date]");
      if (dateInput && !dateInput.value) {
        var t = new Date(Date.now() + 864e5);
        dateInput.value = t.toISOString().slice(0, 10);
      }
      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        var out = document.getElementById("demoBookStatus");
        var fd = new FormData(form);
        var start = new Date(fd.get("date") + "T" + (fd.get("time") || "10:00") + ":00");
        out.textContent = "Checking availability and booking…";
        try {
          var r = await fetch("/api/calendar/book", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              workspaceId: "demo", demo: true,
              name: fd.get("name"), phone: fd.get("phone"),
              service: fd.get("service"), start: start.toISOString(),
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Chicago",
              notes: "Demo booking from website simulator"
            })
          });
          var d = await r.json().catch(function () { return {}; });
          if (!r.ok) {
            out.textContent = (d.error || "Could not book that time.") +
              ((d.alternatives || []).length
                ? " Next free: " + d.alternatives.map(function (a) {
                    return new Date(a.start).toLocaleString();
                  }).join(" · ")
                : "");
            return;
          }
          var blob = new Blob([d.ics], { type: "text/calendar" });
          var url = URL.createObjectURL(blob);
          out.innerHTML = "✅ <strong>Demo booking captured</strong> for " +
            esc(new Date(d.booking.start).toLocaleString()) + " (" + esc(d.booking.service) + "). " +
            esc(d.confirmation) +
            " <a href=\"" + url + "\" download=\"bookmycall-demo-booking.ics\">Download calendar file (.ics)</a>";
          if (window.bmcTrack) bmcTrack("form_submitted", {});
        } catch (err) {
          out.textContent = "Booking service unreachable — please retry.";
        }
      });
    }
    /* Customer dashboard: real captured bookings */
    var bookingsEl = document.getElementById("realBookings");
    if (bookingsEl) {
      fetch("/api/calendar/bookings?workspace=" + encodeURIComponent(workspaceId()))
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var rows = (d.bookings || []).filter(function (b) { return b.status !== "cancelled"; });
          bookingsEl.innerHTML = rows.length
            ? rows.map(function (b) {
                return "<article class=\"booking-card\"><strong>" +
                  esc(new Date(b.start).toLocaleString()) + "</strong><p>" +
                  esc(b.name) + " — " + esc(b.service) + "<br><span class=\"fineprint\">" +
                  esc(b.phone) + "</span></p><p><span class=\"badge " +
                  (b.status === "booked" ? "badge-green" : "badge-roadmap") + "\">" +
                  (b.status === "booked" ? "On your calendar" : "Pending calendar") + "</span>" +
                  (b.eventLink ? " <a href=\"" + esc(b.eventLink) + "\" target=\"_blank\" rel=\"noopener\">Open event</a>" : "") +
                  "</p></article>";
              }).join("")
            : "<div class=\"empty-state\"><strong>No bookings captured yet</strong>When Mia books a caller, it appears here with caller details and calendar status.<br><a class=\"btn btn-primary\" href=\"index.html#demo\">Try the booking demo</a></div>";
        })
        .catch(function () {
          bookingsEl.innerHTML = "<p class=\"fineprint\">Bookings could not be loaded right now.</p>";
        });
    }
  });
})();
