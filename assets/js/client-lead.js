/* client-lead.js — the learner's live conversation with this week's client lead.

   Reads the client lead service (fde-backend PR 17):
     GET  /leads/state          week, client, lead, ask, tasks, messages, signoffs, limits
     POST /leads/chat           { message }           -> { reply, scopeChange, newItems }
     POST /leads/email          { subject, body }     -> reply arrives 30-60 min later
     POST /leads/tasks/tick     { id, done }
     POST /leads/signoff        { appeal?, note? }    -> { decision, message, criteria, conditions, missing }
     POST /leads/show-trainer   { note? }
     POST /leads/seen           { channel }           clears the top bar's new-message count (fde-backend PR 28)
   #chat and #email (and the All/Chat/Email filter, where the page has one) show one channel.
   The lead is played by a model, so the lead's words carry the shared AI mark.
   Everything shown here (the learner's own words, the lead's replies, trainer
   notes) is untrusted text: it is set with textContent only, never as HTML. */
(function (root) {
  "use strict";

  var FALLBACK_RUN = "https://fde-backend.jestercharles.workers.dev";
  var REFRESH_MS = 120000, MAX_CHAT = 4000, MAX_EMAIL = 8000;
  var DECISIONS = {
    approved: { w: "Approved", tone: "good" },
    approved_with_conditions: { w: "Approved with conditions", tone: "warn" },
    changes_requested: { w: "Changes requested", tone: "bad" },
    not_ready: { w: "Not ready to review", tone: "muted" },
    escalated: { w: "With the program team", tone: "info" }
  };
  var CRITERION = { met: "Met", partly: "Partly met", not_met: "Not met", unknown: "Couldn't tell" };

  function run() { return String(root.FDE_RUN_URL || FALLBACK_RUN).replace(/\/$/, ""); }
  function firstName(name) { return String(name || "Your lead").trim().split(/\s+/)[0] || "Your lead"; }
  function decisionOf(d) { return DECISIONS[d] || { w: "Decision recorded", tone: "muted" }; }
  function usageWord(l) {
    if (!l || !(l.chatCap > 0)) return "";
    var left = Math.max(0, l.chatCap - (l.chatToday || 0));
    return left === 0 ? "No chat messages left today. Email still works." : left + " of " + l.chatCap + " chat messages left today";
  }
  function when(ms) {
    var d = new Date(Number(ms));
    if (isNaN(d)) return "";
    var today = new Date();
    var t = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    return d.toDateString() === today.toDateString() ? t : d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) + ", " + t;
  }
  /* The latest sign-off this week, if the learner may appeal it. */
  function canAppeal(signoffs) {
    if (!Array.isArray(signoffs) || !signoffs.length) return false;
    var last = signoffs.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); })[0];
    return last.decision === "changes_requested" && !last.appeal;
  }

  var S = { doc: null, data: null, busy: false, timer: null, pendingEmail: false, filter: "all", seen: { chat: 0, email: 0 } };

  function $(id) { return S.doc.getElementById(id); }
  function el(tag, cls, txt) {
    var n = S.doc.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = String(txt);
    return n;
  }
  function say(id, msg, tone) {
    var n = $(id);
    if (!n) return;
    n.textContent = msg || "";
    if (tone) n.setAttribute("data-tone", tone); else n.removeAttribute("data-tone");
  }

  async function token(force) {
    if (typeof root.FDE_ensureSession === "function") return root.FDE_ensureSession(!!force);
    try { return root.localStorage.getItem("fde_session") || ""; } catch (e) { return ""; }
  }
  /* -> { ok, status, body } and never throws. */
  async function call(path, body, retried) {
    var t = await token(retried);
    if (!t) return { ok: false, status: 401, body: null };
    var res;
    try {
      res = await root.fetch(run() + path, {
        method: body ? "POST" : "GET",
        headers: Object.assign({ authorization: "Bearer " + t }, body ? { "content-type": "application/json" } : {}),
        body: body ? JSON.stringify(body) : undefined
      });
    } catch (e) { return { ok: false, status: 0, body: null }; }
    if (res.status === 401 && !retried) return call(path, body, true);
    var data = null;
    try { data = await res.json(); } catch (e) { /* empty */ }
    return { ok: res.ok && !!(data && data.ok), status: res.status, body: data };
  }
  /* The words to show for a failed call: the server's plain-text message when it
     sent one (AI pauses, caps, a paused lead), else a worded fallback. */
  function failWords(r, fallback) {
    var p = root.FDEAI && root.FDEAI.pauseInfo(r.body);
    if (p) return p.message;
    if (r.body && typeof r.body.message === "string" && r.body.message.trim()) return r.body.message.trim().slice(0, 400);
    if (r.status === 0) return "You look offline. Check your connection and try again.";
    if (r.status === 401) return "Your sign-in has lapsed. Reload the page and sign in again.";
    return fallback;
  }

  /* ---- render ---- */
  function renderAsk(d) {
    var lead = d.lead || {}, client = d.client || {};
    $("cl-client").textContent = client.name || "Your client";
    $("cl-week").textContent = "Week " + (d.week || 1);
    $("cl-lead-name").textContent = lead.name || "Client lead";
    $("cl-lead-title").textContent = lead.title || "";
    var ask = d.ask;
    var box = $("cl-ask");
    box.replaceChildren();
    if (!ask) { box.appendChild(el("p", "cl-muted", "No client ask is set for this week yet.")); return; }
    box.appendChild(el("h3", "cl-ask-title", ask.title || "This week's ask"));
    if (ask.request) box.appendChild(el("p", "cl-ask-req", ask.request));
    if (Array.isArray(ask.acceptance) && ask.acceptance.length) {
      box.appendChild(el("p", "cl-label", "Done means"));
      var ul = el("ul", "cl-accept");
      ask.acceptance.forEach(function (a) { ul.appendChild(el("li", null, a)); });
      box.appendChild(ul);
    }
  }

  function renderTasks(d) {
    var ul = $("cl-tasks");
    ul.replaceChildren();
    var tasks = Array.isArray(d.tasks) ? d.tasks : [];
    $("cl-tasks-empty").hidden = tasks.length > 0;
    tasks.forEach(function (t) {
      var li = el("li", "cl-task");
      var id = "cl-task-" + String(t.item_id).replace(/[^\w-]/g, "");
      var cb = el("input");
      cb.type = "checkbox";
      cb.id = id;
      cb.checked = t.status === "done";
      var lab = el("label", null, t.text);
      lab.htmlFor = id;
      var src = el("span", "cl-task-src", t.source === "brief" ? "From the brief" : t.kind === "user_story" ? "User story" : "From the conversation");
      cb.addEventListener("change", async function () {
        cb.disabled = true;
        var r = await call("/leads/tasks/tick", { id: t.item_id, done: cb.checked });
        cb.disabled = false;
        if (!r.ok) { cb.checked = !cb.checked; say("cl-tasks-status", failWords(r, "That task didn't save. Try again."), "bad"); }
        else { t.status = cb.checked ? "done" : "open"; say("cl-tasks-status", ""); }
      });
      li.append(cb, lab, src);
      ul.appendChild(li);
    });
  }

  function renderMessage(m, leadName) {
    var who = m.sender === "learner" ? "you" : m.sender === "lead" ? "lead" : "system";
    var li = el("li", "cl-msg cl-msg--" + who);
    if (m.channel === "email") li.classList.add("is-email");
    var meta = el("div", "cl-msg-meta");
    if (who === "lead" && root.FDEAI) meta.appendChild(root.FDEAI.mark("AI client lead"));
    meta.appendChild(el("span", "cl-msg-who", who === "you" ? "You" : who === "lead" ? leadName : "Program team"));
    if (m.channel === "email") meta.appendChild(el("span", "cl-msg-chan", "Email"));
    meta.appendChild(el("time", "cl-msg-time", when(m.at)));
    li.appendChild(meta);
    if (m.channel === "email" && m.subject) li.appendChild(el("p", "cl-msg-subject", m.subject));
    li.appendChild(el("p", "cl-msg-body", m.body == null ? "" : m.body));
    return li;
  }

  function renderThread(d) {
    var log = $("cl-log");
    var leadName = (d.lead && d.lead.name) || "Client lead";
    var msgs = Array.isArray(d.messages) ? d.messages : [];
    var nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    log.replaceChildren.apply(log, msgs.map(function (m) { return renderMessage(m, leadName); }));
    $("cl-log-empty").hidden = msgs.length > 0;
    if (nearBottom || !S.data) log.scrollTop = log.scrollHeight;
  }

  function renderSignoffs(d) {
    var ul = $("cl-signoffs");
    ul.replaceChildren();
    var list = (Array.isArray(d.signoffs) ? d.signoffs : []).slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    list.forEach(function (s) {
      var dc = decisionOf(s.decision);
      var li = el("li", "cl-so");
      var top = el("div", "cl-so-top");
      var chip = el("span", "cl-chip", dc.w);
      chip.setAttribute("data-tone", dc.tone);
      top.appendChild(chip);
      if (s.appeal) top.appendChild(el("span", "cl-so-tag", "Appeal"));
      if (s.overridden) top.appendChild(el("span", "cl-so-tag", "Updated by your trainer"));
      top.appendChild(el("time", "cl-msg-time", when(s.at)));
      li.appendChild(top);
      if (s.summary) li.appendChild(el("p", "cl-so-sum", s.summary));
      ul.appendChild(li);
    });
    $("cl-signoffs-empty").hidden = list.length > 0;
    var lead = firstName(d.lead && d.lead.name);
    $("cl-signoff-go").textContent = "Ask " + lead + " for sign-off";
    $("cl-appeal").hidden = !canAppeal(list);
    var cap = d.limits && d.limits.signoffWeekCap;
    $("cl-signoff-cap").textContent = cap ? "Up to " + cap + " sign-off requests a week. A not-ready check doesn't count." : "";
  }

  function renderComposer(d) {
    var off = !!d.paused;
    var lead = firstName(d.lead && d.lead.name);
    $("cl-msg").setAttribute("placeholder", "Write to " + lead + "…");
    ["cl-msg", "cl-subject", "cl-send", "cl-signoff-go", "cl-appeal"].forEach(function (id) { var n = $(id); if (n) n.disabled = off; });
    say("cl-usage", usageWord(d.limits));
    if (off) say("cl-send-status", lead + " is unavailable right now. Your trainer will be in touch.", "warn");
  }

  function render(d) {
    renderAsk(d);
    renderTasks(d);
    renderThread(d);
    renderSignoffs(d);
    renderComposer(d);
    S.data = d;
    markSeen(d);
  }

  /* ---- one channel at a time: #chat, #email, or the filter buttons ---- */
  function filterFromHash() {
    var h = String((root.location && root.location.hash) || "").replace(/^#/, "");
    return h === "chat" || h === "email" ? h : null;
  }
  function setFilter(f) {
    f = f === "chat" || f === "email" ? f : "all";
    S.filter = f;
    var log = $("cl-log");
    if (log) log.setAttribute("data-filter", f);
    S.doc.querySelectorAll("[data-cl-filter]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-cl-filter") === f)); });
    if (f !== "all") {
      var r = S.doc.querySelector('input[name="cl-chan"][value="' + f + '"]');
      if (r && !r.checked) { r.checked = true; syncChannel(); }
    }
    if (S.data) markSeen(S.data);
  }

  // The learner has now seen the lead's messages on the channels in view: clear the top bar's count.
  // Only when something newer than the last mark is showing, and never from a hidden tab.
  function markSeen(d) {
    if (S.doc.hidden) return;
    var newest = { chat: 0, email: 0 };
    (Array.isArray(d.messages) ? d.messages : []).forEach(function (m) {
      if (m.sender !== "learner" && (m.channel === "chat" || m.channel === "email")) newest[m.channel] = Math.max(newest[m.channel], Number(m.at) || 0);
    });
    var calls = [];
    ["chat", "email"].forEach(function (ch) {
      if (S.filter !== "all" && S.filter !== ch) return;
      if (newest[ch] > S.seen[ch]) { S.seen[ch] = newest[ch]; calls.push(call("/leads/seen", { channel: ch })); }
    });
    if (!calls.length) return null;
    return Promise.all(calls).then(function () {
      try { S.doc.dispatchEvent(new CustomEvent("fde-lead-seen")); } catch (e) {}
    });
  }

  function showGate(kind) {
    var g = $("cl-gate");
    $("cl-app").hidden = kind !== "ready";
    g.hidden = kind === "ready";
    var words = {
      loading: ["Loading your client lead…", ""],
      signin: ["Sign in to talk to your client lead", "Use the access code from your trainer."],
      closed: ["Your client lead isn't open yet", "Your trainer opens the client lead for your cohort. Until then, practice on Persona Comms."],
      error: ["Your client lead couldn't load", "Check your connection and reload the page. If it keeps happening, tell your trainer."]
    }[kind];
    if (!words) return;
    $("cl-gate-title").textContent = words[0];
    $("cl-gate-body").textContent = words[1];
    $("cl-gate-practice").hidden = kind !== "closed";
    // The signed-out state needs a way forward: clear the stale sign-in and reload, so the sign-in box opens.
    var again = $("cl-gate-signin"), btn = $("cl-gate-signin-btn");
    if (again && btn) {
      again.hidden = kind !== "signin";
      btn.onclick = function () {
        try { localStorage.removeItem("fde_identity"); localStorage.removeItem("fde_session"); } catch (e) {}
        location.reload();
      };
    }
  }

  async function load(quiet) {
    if (!quiet) showGate("loading");
    var r = await call("/leads/state");
    if (r.ok) { showGate("ready"); render(r.body); return true; }
    if (quiet) return false;
    if (r.status === 401) showGate("signin");
    else if (r.status === 503 || r.status === 404) showGate("closed");
    else showGate("error");
    return false;
  }

  /* ---- actions ---- */
  function channel() { var c = S.doc.querySelector('input[name="cl-chan"]:checked'); return c ? c.value : "chat"; }
  function syncChannel() {
    var email = channel() === "email";
    $("cl-subject-row").hidden = !email;
    $("cl-msg").setAttribute("maxlength", String(email ? MAX_EMAIL : MAX_CHAT));
    $("cl-send").textContent = email ? "Send email" : "Send";
  }

  async function send(e) {
    if (e) e.preventDefault();
    if (S.busy) return;
    var box = $("cl-msg"), text = box.value.trim(), email = channel() === "email";
    var subject = $("cl-subject").value.trim();
    if (!text) { say("cl-send-status", "Write a message first.", "warn"); box.focus(); return; }
    if (email && !subject) { say("cl-send-status", "Add a subject for the email.", "warn"); $("cl-subject").focus(); return; }
    S.busy = true;
    $("cl-send").disabled = true;
    say("cl-send-status", email ? "Sending your email…" : "Waiting for " + firstName(S.data && S.data.lead && S.data.lead.name) + "…");
    var r = email
      ? await call("/leads/email", { subject: subject.slice(0, 200), body: text.slice(0, MAX_EMAIL) })
      : await call("/leads/chat", { message: text.slice(0, MAX_CHAT) });
    S.busy = false;
    $("cl-send").disabled = !!(S.data && S.data.paused);
    if (!r.ok) { say("cl-send-status", failWords(r, "That message didn't send. Try again."), "bad"); return; }
    box.value = "";
    $("cl-subject").value = "";
    var reply = r.body.reply || {};
    var lead = firstName(S.data && S.data.lead && S.data.lead.name);
    if (email && reply.due) {
      S.pendingEmail = true;
      say("cl-send-status", "Sent. " + lead + " usually answers email within the hour" + (reply.visibleAt ? ", around " + when(reply.visibleAt) : "") + ".", "good");
    } else if (r.body.scopeChange) {
      say("cl-send-status", lead + " changed the scope. Your trainer has been told, and your task list may have new items.", "warn");
    } else if (r.body.newItems) {
      say("cl-send-status", "Your task list picked up " + r.body.newItems + (r.body.newItems === 1 ? " new item." : " new items."), "good");
    } else {
      say("cl-send-status", "");
    }
    await load(true);
    $("cl-log").scrollTop = $("cl-log").scrollHeight;
    box.focus();
  }

  function renderResult(b) {
    var host = $("cl-signoff-result");
    host.replaceChildren();
    var dc = decisionOf(b.decision);
    var chip = el("span", "cl-chip", dc.w);
    chip.setAttribute("data-tone", dc.tone);
    host.appendChild(chip);
    if (b.message) host.appendChild(el("p", "cl-so-sum", b.message));
    if (Array.isArray(b.missing) && b.missing.length) {
      host.appendChild(el("p", "cl-label", "Before you ask again"));
      var ul = el("ul", "cl-list");
      b.missing.forEach(function (m) { ul.appendChild(el("li", null, m)); });
      host.appendChild(ul);
    }
    if (Array.isArray(b.criteria) && b.criteria.length) {
      host.appendChild(el("p", "cl-label", "What " + firstName(S.data && S.data.lead && S.data.lead.name) + " checked"));
      var cl = el("ul", "cl-criteria");
      b.criteria.forEach(function (c) {
        var li = el("li", "cl-crit");
        var st = el("span", "cl-chip", CRITERION[c.status] || "Checked");
        st.setAttribute("data-tone", c.status === "met" ? "good" : c.status === "not_met" ? "bad" : "warn");
        li.append(st, el("span", "cl-crit-name", c.criterion || ""));
        if (c.evidence) li.appendChild(el("p", "cl-crit-ev", c.evidence));
        cl.appendChild(li);
      });
      host.appendChild(cl);
    }
    if (Array.isArray(b.conditions) && b.conditions.length) {
      host.appendChild(el("p", "cl-label", "Conditions to close next"));
      var co = el("ul", "cl-list");
      b.conditions.forEach(function (c) { co.appendChild(el("li", null, c)); });
      host.appendChild(co);
    }
    if (b.scopeChange) host.appendChild(el("p", "cl-muted", "This sign-off changed the scope, so your trainers were told."));
    host.hidden = false;
  }

  async function signoff(appeal) {
    if (S.busy) return;
    S.busy = true;
    var go = $("cl-signoff-go"), ap = $("cl-appeal");
    go.disabled = ap.disabled = true;
    say("cl-signoff-status", appeal ? "Sending your appeal…" : "Asking for sign-off. This can take a minute…");
    var note = $("cl-signoff-note").value.trim();
    var r = await call("/leads/signoff", { appeal: !!appeal, note: note.slice(0, 2000) });
    S.busy = false;
    go.disabled = ap.disabled = !!(S.data && S.data.paused);
    if (!r.ok) { say("cl-signoff-status", failWords(r, "The sign-off request didn't go through. Try again."), "bad"); return; }
    say("cl-signoff-status", "");
    $("cl-signoff-note").value = "";
    renderResult(r.body);
    await load(true);
    $("cl-signoff-result").focus();
  }

  async function flag() {
    var btn = $("cl-flag-go");
    btn.disabled = true;
    var r = await call("/leads/show-trainer", { note: $("cl-flag-note").value.trim().slice(0, 800) });
    btn.disabled = false;
    if (!r.ok) { say("cl-flag-status", failWords(r, "That didn't reach your trainer. Try again."), "bad"); return; }
    $("cl-flag-note").value = "";
    say("cl-flag-status", "Your trainer will look at this conversation.", "good");
  }

  function init(doc) {
    S.doc = doc || root.document;
    if (!$("cl-app")) return false;
    S.doc.querySelectorAll('input[name="cl-chan"]').forEach(function (r) { r.addEventListener("change", syncChannel); });
    $("cl-form").addEventListener("submit", send);
    $("cl-msg").addEventListener("keydown", function (e) {
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send(e);
    });
    $("cl-signoff-go").addEventListener("click", function () { signoff(false); });
    $("cl-appeal").addEventListener("click", function () { signoff(true); });
    $("cl-flag-go").addEventListener("click", flag);
    syncChannel();
    S.doc.querySelectorAll("[data-cl-filter]").forEach(function (b) {
      b.addEventListener("click", function () {
        var f = b.getAttribute("data-cl-filter");
        if (root.history && root.history.replaceState) root.history.replaceState(null, "", f === "all" ? root.location.pathname + root.location.search : "#" + f);
        setFilter(f);
      });
    });
    setFilter(filterFromHash());
    if (root.addEventListener) root.addEventListener("hashchange", function () { setFilter(filterFromHash()); });
    S.doc.addEventListener("visibilitychange", function () { if (!S.doc.hidden && S.data) markSeen(S.data); });
    var idt = typeof root.FDE_getIdentity === "function" ? root.FDE_getIdentity() : null;
    if (!idt) { showGate("signin"); return true; }
    load(false);
    // Emails land 30-60 minutes after sending; pick them up while the page is open.
    S.timer = root.setInterval(function () { if (!S.doc.hidden && S.data && !S.busy) load(true); }, REFRESH_MS);
    return true;
  }

  root.FDEClientLead = {
    init: init,
    _test: { setFilter: setFilter, markSeen: markSeen, firstName: firstName, decisionOf: decisionOf, usageWord: usageWord, canAppeal: canAppeal, failWords: failWords, renderMessage: renderMessage, state: S }
  };
  if (root.document) {
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", function () { init(root.document); });
    else init(root.document);
  }
})(typeof window !== "undefined" ? window : globalThis);
