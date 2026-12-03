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

  function boot() {
    var lead = document.getElementById("hub-lead");
    if (lead && window.FDE_LEAD_PAGE && window.FDE_LEARNER && window.FDE_LEARNER.signedIn()) lead.hidden = false;
    render();
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }
  document.addEventListener("fde-learner-progress", render);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
