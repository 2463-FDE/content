/* trainer-ai-usage.js: the "AI usage" card on the trainer desk (Roster tab).
   One row per learner the trainer can see, from GET /trainer/burn: today's spend
   against their daily limit, calls, the last 7 days, how today compares with their
   usual day, the feature that cost most, guardrail flags and any pause. Trainers can
   lift a pause (POST /trainer/burn/unpause) or set a lower daily limit
   (POST /trainer/burn/limit). Owners also see the whole-site total against the
   site ceiling. Recent alerts (the same ones that go out by email and to the bell)
   are listed under the table. Dollars are the backend's estimates at list price.
   The bell and alert emails link here with #ai-usage. Kept in its own file so it
   does not touch the desk scripts other open changes edit. */
(function () {
  "use strict";
  var RUN = (window.FDE_RUN_URL || "").replace(/\/$/, "");

  var EVENT_TITLES = {
    soft: "Near today's AI limit",
    hard: "Reached today's AI limit (paused)",
    loop: "Same message repeated (tool paused)",
    burst: "Burst of calls (short cool-down)",
    site80: "Site at 80% of today's AI ceiling",
    site100: "Site at today's AI ceiling (learner AI paused)",
    injection: "Prompt-injection attempt flagged",
    unpaused: "Pause lifted by a trainer",
    limit: "Daily limit changed by a trainer"
  };
  var PAUSE_WORDS = {
    daily_cap: "daily limit reached",
    burst: "short cool-down",
    loop: "repeated message"
  };
  var FLAG_WORDS = { burst: "bursts", loop: "loops", injection: "injection", redacted: "redactions" };
  var ERR = {
    forbidden: "Your trainer session has expired. Sign in again to see AI usage.",
    meter_unavailable: "The AI usage meter could not be reached. Try Refresh in a minute.",
    not_found: "That learner was not found.",
    bad_limit: "Enter a dollar amount of 0 or more, or leave it empty for the default."
  };

  function token() { try { return localStorage.getItem("fde_session") || ""; } catch (e) { return ""; } }
  function headers() { return { "content-type": "application/json", "Authorization": "Bearer " + token() }; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]; }); }
  function num(x) { var n = Number(x); return Number.isFinite(n) ? n : 0; }
  function usd(x) { return "$" + num(x).toFixed(2); }
  function word(map, key) { return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : String(key || "").replace(/[^a-z0-9_ -]/gi, "").replace(/_/g, " ").slice(0, 40); }
  function errText(status, data) {
    var e = data && data.error;
    if (e) return word(ERR, e) + (Object.prototype.hasOwnProperty.call(ERR, e) ? "" : ".");
    return "The backend answered " + (Number(status) || "with no status") + ".";
  }
  function when(iso) {
    if (!iso) return "";
    try { return new Date(iso).toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); }
    catch (e) { return ""; }
  }

  // The burn-rate numbers for one learner row from /trainer/burn. Pure, so it is
  // unit-tested: today against their limit, their 7-day spend, and today against
  // their usual day (the average of the earlier days they used AI).
  function burn(row, date) {
    var today = row && row.today ? row.today : {};
    var spent = num(today.usd);
    var limit = num(row && row.limit);
    var trend = Array.isArray(row && row.trend) ? row.trend : [];
    var week = 0, earlier = [];
    trend.forEach(function (d) {
      week += num(d.usd);
      if (d.date !== date && num(d.usd) > 0) earlier.push(num(d.usd));
    });
    if (!trend.some(function (d) { return d.date === date; })) week += spent;
    var usual = earlier.length ? earlier.reduce(function (a, b) { return a + b; }, 0) / earlier.length : 0;
    var top = "", topUsd = 0;
    var by = today.byFeature || {};
    Object.keys(by).forEach(function (k) {
      var v = num(by[k] && typeof by[k] === "object" ? by[k].usd : by[k]);
      if (v > topUsd) { topUsd = v; top = k; }
    });
    var flags = [];
    var f = today.flags || {};
    Object.keys(f).forEach(function (k) { if (num(f[k]) > 0) flags.push(word(FLAG_WORDS, k) + " " + num(f[k])); });
    return {
      spent: spent,
      calls: num(today.n),
      limit: limit,
      pct: limit > 0 ? Math.round((spent / limit) * 100) : null,
      week: Math.round(week * 100) / 100,
      usual: Math.round(usual * 100) / 100,
      vsUsual: usual > 0 ? Math.round((spent / usual) * 10) / 10 : null,
      topFeature: top,
      flags: flags,
      paused: row && row.paused ? word(PAUSE_WORDS, row.paused.reason) + (row.paused.until ? " until " + when(row.paused.until) : "") : "",
      customLimit: !!(row && row.customLimit)
    };
  }

  function eventLine(e) {
    var who = e.name ? e.name : (e.learnerId ? "A learner" : "Whole site");
    return { title: word(EVENT_TITLES, e.type), who: who, at: when(e.at), feature: e.feature ? String(e.feature).slice(0, 40) : "" };
  }

  // The worded state for one row, in the D desk's status colors: a pause or a spent
  // limit is a fault, 80% or more is degraded, anything under that is healthy.
  function status(b) {
    if (b.paused) return { tone: "fault", w: "Paused: " + b.paused };
    if (b.pct == null) return { tone: "", w: "No limit set" };
    if (b.pct >= 100) return { tone: "fault", w: "At the limit" };
    if (b.pct >= 80) return { tone: "degraded", w: "Near the limit" };
    return { tone: "healthy", w: "Under the limit" };
  }

  function rowHtml(r, date) {
    var b = burn(r, date);
    var s = status(b);
    var tone = s.tone ? " data-tone=\"" + s.tone + "\"" : "";
    var fill = b.pct == null ? 0 : Math.max(0, Math.min(100, b.pct));
    return "<tr data-ai-row=\"" + esc(r.id) + "\">" +
      "<th scope=\"row\"><span class=\"rname\">" + esc(r.name) + "</span>" + (r.cohort ? "<span class=\"rco\">" + esc(r.cohort) + "</span>" : "") + "</th>" +
      "<td><div class=\"aiu-today\">" +
        "<span class=\"aiu-fig num\">" + usd(b.spent) + " of " + usd(b.limit) + (b.pct == null ? "" : " (" + b.pct + "%)") + (b.customLimit ? " · custom limit" : "") + "</span>" +
        "<span class=\"rub-b\"" + tone + " aria-hidden=\"true\"><i style=\"width:" + fill + "%\"></i></span>" +
        "<span class=\"pace" + (s.tone ? "" : " muted") + "\"" + tone + ">" + esc(s.w) + "</span>" +
      "</div></td>" +
      "<td class=\"num\">" + b.calls + "</td>" +
      "<td class=\"num\">" + usd(b.week) + "</td>" +
      "<td class=\"num\">" + (b.vsUsual == null ? "<span class=\"muted\">First day</span>" : b.vsUsual + "× usual") + "</td>" +
      "<td>" + (b.topFeature ? esc(b.topFeature) : "<span class=\"muted\">None</span>") + "</td>" +
      "<td>" + (b.flags.length ? esc(b.flags.join(", ")) : "<span class=\"muted\">None</span>") + "</td>" +
      "<td><div class=\"aiu-acts\">" +
        (b.paused ? "<button class=\"btn btn-quiet btn-sm\" type=\"button\" data-ai-unpause>Lift pause</button>" : "") +
        "<button class=\"btn btn-quiet btn-sm\" type=\"button\" data-ai-limit>Set limit</button>" +
      "</div></td></tr>";
  }

  var STATE = { date: "" };

  function easternToday() {
    try { return new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" }); } catch (e) { return ""; }
  }

  function say(el, text, fault) {
    el.textContent = text;
    if (fault) el.setAttribute("data-tone", "fault"); else el.removeAttribute("data-tone");
  }

  async function load(card) {
    var msg = card.querySelector("[data-ai-msg]");
    var wrap = card.querySelector("[data-ai-wrap]");
    var body = card.querySelector("[data-ai-body]");
    var site = card.querySelector("[data-ai-site]");
    var events = card.querySelector("[data-ai-events]");
    var count = card.querySelector("[data-ai-count]");
    var paused = card.querySelector("[data-ai-paused]");
    say(msg, "Loading…"); msg.hidden = false; wrap.hidden = true;
    var r, data = null;
    try {
      r = await fetch(RUN + "/trainer/burn", { headers: headers() });
      try { data = await r.json(); } catch (e) { data = null; }
    } catch (e) {
      say(msg, "The backend could not be reached. Check your connection and try Refresh.", true); return;
    }
    if (!(r.ok && data && data.ok)) { say(msg, errText(r.status, data), true); return; }
    STATE.date = (data.site && data.site.date) || easternToday();
    if (data.metered === false) { say(msg, "AI usage metering is not set up on the backend, so there is nothing to show yet."); site.hidden = true; events.innerHTML = ""; count.hidden = true; paused.hidden = true; return; }
    site.textContent = data.site
      ? "Whole site today: " + usd(data.site.usd) + " of " + usd(data.site.ceiling) + (data.site.pct == null ? "" : " (" + Math.round(num(data.site.pct) * 100) + "%)") + ", " + num(data.site.n) + " calls."
      : "";
    site.hidden = !data.site;
    var learners = Array.isArray(data.learners) ? data.learners : [];
    var nPaused = learners.filter(function (l) { return l && l.paused; }).length;
    count.textContent = String(learners.length); count.hidden = !learners.length;
    paused.textContent = nPaused + " paused"; paused.hidden = !nPaused;
    if (!learners.length) { say(msg, "No learners you can see have used AI yet."); }
    else { msg.hidden = true; wrap.hidden = false; }
    body.innerHTML = learners.map(function (l) { return rowHtml(l, STATE.date); }).join("");
    var ev = (Array.isArray(data.events) ? data.events : []).slice(0, 10).map(eventLine);
    events.innerHTML = ev.length
      ? "<div class=\"aiu-alerts\"><h3 class=\"sub-h\">Recent alerts</h3><ul class=\"audit\">" + ev.map(function (x) {
          return "<li><span class=\"num muted\">" + esc(x.at || "") + "</span><span><b>" + esc(x.title) + "</b> " + esc(x.who) + (x.feature ? " · " + esc(x.feature) : "") + "</span></li>";
        }).join("") + "</ul></div>"
      : "";
  }

  async function post(path, payload) {
    var r = await fetch(RUN + path, { method: "POST", headers: headers(), body: JSON.stringify(payload) });
    var data = null;
    try { data = await r.json(); } catch (e) { data = null; }
    return { ok: !!(r.ok && data && data.ok), status: r.status, data: data };
  }

  async function onClick(card, ev) {
    var btn = ev.target.closest("button");
    if (!btn) return;
    var row = btn.closest("[data-ai-row]");
    if (!row) return;
    var id = row.getAttribute("data-ai-row");
    var out = card.querySelector("[data-ai-out]");
    var res;
    if (btn.hasAttribute("data-ai-unpause")) {
      btn.disabled = true;
      res = await post("/trainer/burn/unpause", { id: id });
    } else if (btn.hasAttribute("data-ai-limit")) {
      var v = window.prompt("New daily AI limit in dollars for this learner (0 turns their AI off; leave empty to go back to the default):", "");
      if (v === null) return;
      btn.disabled = true;
      res = await post("/trainer/burn/limit", { id: id, usd: String(v).trim() === "" ? null : String(v).trim() });
    } else { return; }
    btn.disabled = false;
    say(out, res.ok ? "Saved." : errText(res.status, res.data), !res.ok);
    if (res.ok) load(card);
  }

  function mount() {
    var panel = document.getElementById("panel-reports");
    if (!panel || document.getElementById("ai-usage")) return null;
    var card = document.createElement("section");
    card.className = "card";
    card.id = "ai-usage";
    card.setAttribute("aria-labelledby", "ai-usage-title");
    card.innerHTML =
      "<div class=\"aiu-head\"><h2 class=\"sub-h\" id=\"ai-usage-title\">AI usage today" +
        "<span class=\"cnt num\" data-ai-count hidden></span><span class=\"cnt-f\" data-ai-paused hidden></span></h2>" +
        "<button class=\"btn btn-quiet btn-sm\" type=\"button\" data-ai-refresh>Refresh</button></div>" +
      "<p class=\"muted aiu-sub\">Each learner's AI spend against their daily limit, and how today compares with their usual day. Dollars are estimates at list price. Alerts at 80% and at the limit also go to the bell and by email.</p>" +
      "<p class=\"note num\" data-ai-site hidden></p>" +
      "<p class=\"aiu-msg\" role=\"status\" aria-live=\"polite\" data-ai-msg>Loading…</p>" +
      "<div class=\"tbl-wrap\" data-ai-wrap hidden><table class=\"rt\"><thead><tr>" +
        "<th scope=\"col\">Learner</th><th scope=\"col\">Today</th><th scope=\"col\">Calls</th><th scope=\"col\">7 days</th><th scope=\"col\">Vs usual</th><th scope=\"col\">Top feature</th><th scope=\"col\">Flags</th><th scope=\"col\"><span class=\"vh\">Actions</span></th>" +
      "</tr></thead><tbody data-ai-body></tbody></table></div>" +
      "<p class=\"aiu-msg\" role=\"status\" aria-live=\"polite\" data-ai-out></p>" +
      "<div data-ai-events></div>";
    var overview = panel.querySelector(".tr-card");
    if (overview && overview.nextSibling) panel.insertBefore(card, overview.nextSibling);
    else panel.appendChild(card);
    card.querySelector("[data-ai-refresh]").addEventListener("click", function () { load(card); });
    card.addEventListener("click", function (ev) { onClick(card, ev); });
    load(card);
    if (location.hash === "#ai-usage") card.scrollIntoView();
    return card;
  }

  if (typeof window !== "undefined" && window.__FDE_AI_USAGE_EXPORT__) {
    window.__FDE_AI_USAGE_EXPORT__({ burn: burn, status: status, eventLine: eventLine, rowHtml: rowHtml, errText: errText, mount: mount });
    return;
  }
  function start() {
    if (mount()) return;
    // The desk renders its panels after sign-in; wait for the Roster panel.
    var tries = 0;
    var t = setInterval(function () { if (mount() || ++tries > 40) clearInterval(t); }, 250);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
