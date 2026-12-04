/* pr-review.js — Codex delivery reviews on the learner's fork PRs.
   Learner card (index.html, under Resources): link your fork, see this week's
   client ask and how many reviews are left, and press Review on an open PR.
   Trainer panel (trainer desk learner dialog): the learner's fork, runs and
   findings, merges with open majors, and controls to link a fork or grant a run.
   Reads and writes only the backend's /review/* and /trainer/review/* routes.
   Renders nothing without a session, and never blocks the page. */
(function (root) {
  "use strict";

  var RUN = (root.FDE_RUN_URL || "https://fde-backend.jestercharles.workers.dev").replace(/\/$/, "");
  function token() { try { return root.localStorage.getItem("fde_session") || ""; } catch (e) { return ""; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]; }); }
  function safeUrl(u) { return typeof u === "string" && /^https:\/\/github\.com\/[A-Za-z0-9._\/-]+$/.test(u) ? u : ""; }
  function repoUrl(repo) { return /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(repo || "") ? "https://github.com/" + repo : ""; }

  async function call(path, opts) {
    var headers = { Authorization: "Bearer " + token() };
    if (opts && opts.body) headers["Content-Type"] = "application/json";
    var r = await fetch(RUN + path, Object.assign({ headers: headers }, opts || {}));
    var data = null; try { data = await r.json(); } catch (e) { /* empty body */ }
    return { ok: !!(r.ok && data && data.ok), status: r.status, data: data };
  }

  var ERRORS = {
    cap_reached: "This week's reviews of that kind are used up. Ask your trainer if you need another.",
    already_reviewed_this_commit: "This commit was already reviewed. Push your fixes, then ask again.",
    program_weekly_limit: "The program's reviews for this week are used up. Tell your trainer.",
    codex_quota_exhausted: "Codex is at its usage limit right now. Try again after it resets.",
    github_not_configured: "Reviews start once the program's GitHub app is connected.",
    github_comment_failed: "GitHub didn't take the review request. Try again in a minute.",
    pr_not_open: "That PR isn't open.",
    pr_not_found: "That PR wasn't found on your fork.",
    pr_from_other_repo: "That PR comes from another repo. Open it from a branch on your fork.",
    no_linked_repo: "Link your fork first.",
    bad_repo: "Use your fork's name, like AB-fde-pc-insurance-modernization.",
    not_a_brownfield_fork: "That repo isn't a fork of a client project in the FDE program org.",
    brownfield_not_fork: "That's the client project itself. Link your fork of it.",
    repo_not_found: "That repo wasn't found in the FDE program org.",
    github_unavailable: "GitHub didn't answer. Try again in a minute."
  };
  function why(res) { var e = res && res.data && res.data.error; return ERRORS[e] || "That didn't work. Try again or tell your trainer."; }

  function statusWord(run) {
    if (!run) return { w: "", tone: "" };
    if (run.status === "dispatched") return { w: "Codex is reviewing", tone: "wait" };
    if (run.status === "no_response") return { w: "No answer from Codex, not counted", tone: "muted" };
    if (run.status === "failed") return { w: run.error === "codex_limit" ? "Codex hit its limit" : "Couldn't start", tone: "muted" };
    if (run.verdict === "fix_first") { var n = run.counts && run.counts.major; return { w: "Fix first: " + (n || "some") + " major", tone: "bad" }; }
    return { w: "Ready", tone: "good" };
  }
  function kindWord(run) { return run.kind === "main" ? (run.label === "rerun" ? "Delivery re-run" : "Delivery review") : "Practice"; }
  function left(q) { return Math.max(0, q.cap - q.used); }

  function findingsHTML(run, max) {
    var list = (run && run.findings) || [];
    if (!list.length) return "";
    var order = list.slice().sort(function (a, b) { return (a.severity === "major" ? 0 : 1) - (b.severity === "major" ? 0 : 1); });
    return '<ul class="prr-finds">' + order.slice(0, max).map(function (f) {
      var where = f.path ? '<span class="prr-where">' + esc(f.path) + (f.line ? ":" + esc(f.line) : "") + "</span>" : "";
      var tag = f.category === "scope" ? "Scope creep" : f.severity === "major" ? "Major" : "Minor";
      return '<li><span class="prr-tag" data-sev="' + (f.category === "scope" ? "scope" : esc(f.severity)) + '">' + tag + "</span> " + esc(f.title) + " " + where + "</li>";
    }).join("") + (order.length > max ? '<li class="prr-more">' + (order.length - max) + " more on the PR</li>" : "") + "</ul>";
  }

  function runLine(run) {
    var s = statusWord(run), url = safeUrl(run.prUrl);
    var pr = url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener">PR #' + esc(run.pr) + "</a>" : "PR #" + esc(run.pr);
    return '<div class="prr-run"><div class="prr-run-top">' + pr + ' <span class="prr-kind">' + esc(kindWord(run)) + '</span><span class="prr-st" data-tone="' + s.tone + '">' + esc(s.w) + "</span></div>" +
      (run.overCap ? '<div class="prr-flag">Asked for directly past this week\'s limit</div>' : "") + "</div>";
  }

  /* ---- learner card ---- */
  function mountLearner(el) {
    if (!el || !token()) return;
    var busy = false, msg = "";
    async function load() {
      var res = await call("/review/me");
      if (!res.ok) { el.innerHTML = ""; return; }
      render(res.data);
    }
    function render(d) {
      var h = '<section class="prr-card" aria-labelledby="prr-h"><div class="prr-head"><h3 class="prr-title" id="prr-h">Delivery reviews</h3>' +
        (d.linked && d.linked.client ? '<span class="prr-client">' + esc(d.linked.client) + "</span>" : "") + "</div>";
      if (!d.linked) {
        h += '<p class="prr-p">Link your fork of this week\'s client project to get Codex reviews on your PRs.</p>' +
          '<form class="prr-form" data-link><label class="prr-label" for="prr-repo">Your fork</label>' +
          '<input id="prr-repo" class="prr-input" autocomplete="off" spellcheck="false" placeholder="AB-fde-pc-insurance-modernization" required>' +
          '<button class="btn" type="submit"' + (busy ? " disabled" : "") + ">Link fork</button></form>";
      } else {
        var url = repoUrl(d.linked.repo);
        h += '<p class="prr-p"><a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(d.linked.repo.split("/")[1]) + "</a>" +
          (d.linked.teamSize > 1 ? " · team of " + esc(d.linked.teamSize) : "") + "</p>";
        if (d.ask) h += '<p class="prr-ask"><b>Week ' + esc(d.programWeek) + " ask:</b> " + esc(d.ask.id) + ", " + esc(d.ask.title) + "</p>";
        if (d.quota) h += '<p class="prr-quota">' + left(d.quota.practice) + " of " + esc(d.quota.practice.cap) + " practice reviews left · " +
          left(d.quota.main) + " of " + esc(d.quota.main.cap) + " delivery reviews left this week</p>";
        if (!d.github) h += '<p class="prr-note">' + esc(ERRORS.github_not_configured) + "</p>";
        else if (d.openPrs && d.openPrs.length) {
          h += '<ul class="prr-prs">' + d.openPrs.slice(0, 6).map(function (p) {
            var q = p.toMain ? d.quota.main : d.quota.practice, off = busy || p.reviewedThisCommit || !left(q);
            var label = p.reviewedThisCommit ? "Reviewed" : "Review";
            var link = safeUrl(p.url);
            return '<li><span class="prr-pr">' + (link ? '<a href="' + esc(link) + '" target="_blank" rel="noopener">#' + esc(p.number) + "</a>" : "#" + esc(p.number)) + " " + esc(p.title) +
              ' <span class="prr-kind">' + (p.toMain ? "to main" : "practice") + "</span></span>" +
              '<button type="button" class="btn secondary prr-go" data-pr="' + esc(p.number) + '"' + (off ? " disabled" : "") + ">" + label + "</button></li>";
          }).join("") + "</ul>";
        } else if (d.openPrs) h += '<p class="prr-note">No open PRs on your fork yet.</p>';
        var runs = d.runs || [];
        if (runs.length) {
          h += runLine(runs[0]) + findingsHTML(runs[0], 3);
        }
        h += '<p class="prr-fine">Fix every major finding before you merge to main. Your PR to main is due Friday night.</p>';
      }
      if (msg) h += '<p class="prr-msg" role="status">' + esc(msg) + "</p>";
      el.innerHTML = h + "</section>";
      var form = el.querySelector("[data-link]");
      if (form) form.addEventListener("submit", async function (ev) {
        ev.preventDefault();
        var v = el.querySelector("#prr-repo").value.trim(); if (!v || busy) return;
        busy = true; msg = "";
        var res = await call("/review/link", { method: "POST", body: JSON.stringify({ repo: v }) });
        busy = false; msg = res.ok ? "" : why(res);
        if (res.ok) load(); else render(d);
      });
      el.querySelectorAll("[data-pr]").forEach(function (b) {
        b.addEventListener("click", async function () {
          if (busy) return;
          busy = true; msg = ""; b.disabled = true; b.textContent = "Asking Codex…";
          var res = await call("/review/request", { method: "POST", body: JSON.stringify({ pr: Number(b.getAttribute("data-pr")) }) });
          busy = false; msg = res.ok ? "Codex is reviewing. Its comments land on the PR, usually within a few minutes." : why(res);
          load();
        });
      });
    }
    load().catch(function () { el.innerHTML = ""; });
  }

  /* ---- trainer panel (learner dialog) ---- */
  function mountTrainer(el, opts) {
    if (!el || !opts || !opts.api || !opts.id) return;
    var api = opts.api, id = opts.id, msg = "";
    async function load() {
      var res = await api("/trainer/review/learner?id=" + encodeURIComponent(id));
      if (!res.ok) { el.innerHTML = '<p class="dk-muted">Code reviews couldn\'t load.</p>'; return; }
      render(res.data);
    }
    function render(d) {
      var h = "";
      if (!d.repo) {
        h += '<p class="dk-muted">No fork linked yet. The learner can link it from their home page, or you can here.</p>' +
          '<form class="prr-form" data-tlink><label class="prr-label" for="prr-trepo">Fork</label><input id="prr-trepo" class="prr-input" autocomplete="off" spellcheck="false" placeholder="AB-fde-pc-insurance-modernization" required>' +
          '<button class="btn secondary" type="submit">Link fork</button></form>';
      } else {
        var url = repoUrl(d.repo);
        h += '<p><a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(d.repo.split("/")[1]) + "</a>" + (d.teamSize > 1 ? " · team of " + esc(d.teamSize) : "") + "</p>";
        if (d.quota) h += '<p class="prr-quota">This week: ' + esc(d.quota.practice.used) + " of " + esc(d.quota.practice.cap) + " practice, " + esc(d.quota.main.used) + " of " + esc(d.quota.main.cap) + " delivery reviews used " +
          '<button type="button" class="dk-link" data-grant="practice">+1 practice</button> <button type="button" class="dk-link" data-grant="main">+1 delivery</button></p>';
        var bad = (d.merges || []).filter(function (m) { return m.openMajors || !m.reviewed; });
        if (bad.length) h += '<ul class="prr-merges">' + bad.slice(-3).reverse().map(function (m) {
          return '<li class="prr-flag">Merged PR #' + esc(m.pr) + " to main " + (m.openMajors ? "with major findings still open" : "without a review") + "</li>";
        }).join("") + "</ul>";
        var runs = d.runs || [];
        if (!runs.length) h += '<p class="dk-muted">No reviews yet.</p>';
        runs.slice(0, 4).forEach(function (r, i) { h += runLine(r) + (i === 0 ? findingsHTML(r, 5) : ""); });
        if (d.leadCard && d.leadCard.status !== "not_reviewed") h += '<p class="prr-fine">What the client lead sees: ' + esc(d.leadCard.summary) + "</p>";
      }
      if (msg) h += '<p class="prr-msg" role="status">' + esc(msg) + "</p>";
      el.innerHTML = h;
      var form = el.querySelector("[data-tlink]");
      if (form) form.addEventListener("submit", async function (ev) {
        ev.preventDefault();
        var v = el.querySelector("#prr-trepo").value.trim(); if (!v) return;
        var res = await api("/trainer/review/link", { method: "POST", body: JSON.stringify({ id: id, repo: v }) });
        msg = res.ok ? "" : why(res); load();
      });
      el.querySelectorAll("[data-grant]").forEach(function (b) {
        b.addEventListener("click", async function () {
          b.disabled = true;
          var res = await api("/trainer/review/grant", { method: "POST", body: JSON.stringify({ id: id, kind: b.getAttribute("data-grant"), n: 1 }) });
          msg = res.ok ? "Granted one more this week." : (res.data && res.data.error === "grant_limit" ? "That's the most extra runs for one week." : why(res));
          load();
        });
      });
    }
    el.innerHTML = '<p class="dk-muted">Loading reviews…</p>';
    load().catch(function () { el.innerHTML = '<p class="dk-muted">Code reviews couldn\'t load.</p>'; });
  }

  root.FDEReview = { mountLearner: mountLearner, mountTrainer: mountTrainer, _test: { esc: esc, safeUrl: safeUrl, repoUrl: repoUrl, statusWord: statusWord, findingsHTML: findingsHTML, runLine: runLine, why: why } };
  if (typeof document !== "undefined" && document.getElementById) {
    var go = function () { mountLearner(document.getElementById("pr-review")); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  }
})(typeof window !== "undefined" ? window : globalThis);
