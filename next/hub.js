/* hub.js: the curriculum page. Lists the ten weeks from data.js.
   Open weeks (open-weeks.js) link each day; locked weeks show what they cover, marked "Opens soon".
   Day states come from the shell (and, when signed in, the server's progress via learner.js). */
(function () {
  "use strict";
  var F = window.FDE || {};
  var WEEKS = window.WEEKS || [];
  var NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  var open = window.FDE_weekOpen || function (w) { return w === 1; };
  var have = {};
  (window.PAGES || []).forEach(function (p) { have[p.file] = true; });
  function id(w, d) { return "w" + String(w).padStart(2, "0") + "d" + d; }
  function esc(s) { return F.esc ? F.esc(s) : String(s); }
  function state(dayId) { return F.dayState ? F.dayState(dayId) : "not-started"; }
  function icon(s) { return F.stateIcon ? F.stateIcon(s) : ""; }
  function word(s) { return F.stateWord ? F.stateWord(s) : ""; }

  function nextDay() {
    var last = null;
    for (var i = 0; i < WEEKS.length; i++) {
      var wk = WEEKS[i];
      if (!open(wk.w)) continue;
      for (var d = 1; d <= wk.days.length; d++) {
        var k = id(wk.w, d);
        if (!have[k + ".html"]) continue;
        last = { w: wk.w, d: d, id: k };
        if (state(k) !== "done") return { w: wk.w, d: d, id: k, fresh: state(k) === "not-started" };
      }
    }
    return last ? { w: last.w, d: last.d, id: last.id, all: true } : null;
  }

  function render() {
    var nd = nextDay();
    var go = document.getElementById("hub-continue");
    if (go && nd) {
      go.href = nd.id + ".html";
      go.textContent = nd.all ? "Review Week " + nd.w + ", Day " + nd.d
        : (nd.w === 1 && nd.d === 1 && nd.fresh ? "Start Week 1" : (nd.fresh ? "Start" : "Continue") + " Week " + nd.w + ", Day " + nd.d);
    }
    var total = 0, done = 0;
    WEEKS.forEach(function (wk) { wk.days.forEach(function (_, i) { total++; if (state(id(wk.w, i + 1)) === "done") done++; }); });
    var bar = document.querySelector("#hub-meter .bar i");
    if (bar) bar.style.width = (total ? Math.round(100 * done / total) : 0) + "%";
    var cnt = document.getElementById("hub-count");
    if (cnt) cnt.textContent = done + " of " + total + " days done";

    var list = document.getElementById("hub-weeks");
    if (!list) return;
    list.innerHTML = WEEKS.map(function (wk) {
      var isOpen = open(wk.w);
      var cur = nd && !nd.all && nd.w === wk.w;
      var days = wk.days.map(function (day, i) {
        var k = id(wk.w, i + 1), s = state(k);
        var body = '<span class="t">Day ' + (i + 1) + ": " + esc(day.t) + '</span><span class="s">' + esc(day.s) + "</span>";
        if (isOpen && have[k + ".html"]) {
          return '<li><a class="hub-day" href="' + k + '.html" aria-label="' + esc("Day " + (i + 1) + ", " + NAMES[i] + ": " + day.t + ". " + word(s)) + '">' +
            '<span class="st">' + icon(s) + "</span>" + body + "</a></li>";
        }
        return '<li><div class="hub-day"><span class="st"></span>' + body + "</div></li>";
      }).join("");
      return '<li class="hub-week' + (isOpen ? "" : " is-locked") + (cur ? " is-current" : "") + '" id="week-' + wk.w + '">' +
        '<header><span class="wk">Week ' + wk.w + "</span><h3>" + esc(wk.title) + "</h3>" +
        (isOpen ? "" : '<span class="soon">Opens soon</span>') + "</header>" +
        '<ol class="hub-days">' + days + "</ol></li>";
    }).join("");
  }

  // The welcome tour: runs once after the learner first signs in, and again from "Show the tour".
  // Steps whose part is hidden (the phone layout swaps the menus for icons) are skipped by the walkthrough.
  var TOUR = [
    { target: "#hub-continue", title: "Start here each day", text: "This button always takes you to your next day. Each day is a short brief, a build and a check." },
    { target: "#hub-weeks", title: "Your ten weeks", text: "Open weeks list their days and show what you have done. Weeks that are not open yet say what they cover and open as the program moves on." },
    { target: function () { return document.querySelector('.nav-trigger[data-menu="client"]') || document.querySelector(".client-icon"); }, title: "Your client", text: "Chat and email with this week's client lead here, and open the week's client ask. A red number means new messages." },
    { target: function () { return document.querySelector('.nav-trigger[data-menu="res"]') || document.querySelector(".menu-btn"); }, title: "Resources", text: "Interview prep, delivery guides, the mindset atlas and the weekly feedback form are all in this menu." },
    { target: ".search-btn", title: "Find anything", text: "Search every page and lesson. Press / on a keyboard to open it." }
  ];
  function tourReady() {
    return window.FDE_LEARNER && window.FDE_LEARNER.signedIn() && !document.querySelector('[role="dialog"][aria-modal="true"]');
  }
  function tour(force) {
    var W = window.FDEViz && window.FDEViz.walkthrough;
    if (!W) return;
    var btn = document.getElementById("hub-tour");
    if (btn) btn.hidden = false;
    if (force) { W.start("welcome", TOUR); return; }
    if (W.seen("welcome")) return;
    var tries = 0;
    (function wait() {                                     // let sign-in, the privacy notice and the nav settle first
      if (tourReady() && (window.FDE_TOPNAV_READY || !window.FDE_TOPNAV)) return W.firstVisit("welcome", TOUR);
      if (++tries < 40) setTimeout(wait, 500);
    })();
  }

  function boot() {
    var tb = document.getElementById("hub-tour");
    if (tb) tb.addEventListener("click", function () { tour(true); });
    tour(false);
    var lead = document.getElementById("hub-lead");
    if (lead && window.FDE_LEAD_PAGE && window.FDE_LEARNER && window.FDE_LEARNER.signedIn()) lead.hidden = false;
    render();
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }
  document.addEventListener("fde-learner-progress", render);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
