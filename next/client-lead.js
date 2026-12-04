/* client-lead.js (next/) — the client lead workspace: chat and email with this week's client lead, laid out as the
   Dec 2 client workspace design (direction D, pass 4) and wired to the real client lead service.

   Reads the client lead service (the program's backend):
     GET  /leads/state          week, client, lead, ask, tasks, messages, signoffs, limits
     GET  /leads/unread         new lead chat and email counts (fde-backend PR 28)
     POST /leads/chat           { message }           -> { reply, scopeChange, newItems }
     POST /leads/email          { subject, body }     -> { reply: { due, visibleAt } }; the lead answers 30-60 min later
     POST /leads/tasks/tick     { id, done }
     POST /leads/signoff        { appeal?, note? }    -> { decision, message, criteria, conditions, missing }
     POST /leads/show-trainer   { note? }
     POST /leads/seen           { channel }           clears the top bar's new-message count
   #chat and #email open one view. The lead is played by a model, so the lead's words carry the shared AI mark.
   Everything shown (the learner's words, the lead's replies, trainer notes) is untrusted text: it is set with
   textContent only, never as HTML. The old page (root client-lead.html) keeps assets/js/client-lead.js. */
(function (root) {
  "use strict";

  var REFRESH_MS = 120000, MAX_CHAT = 4000, MAX_EMAIL = 8000, GROUP_MS = 5 * 60000;
  var DECISIONS = {
    approved: { w: "Approved", kind: "agreed" },
    approved_with_conditions: { w: "Approved with conditions", kind: "held" },
    changes_requested: { w: "Changes requested", kind: "refused" },
    not_ready: { w: "Not ready to review", kind: "" },
    escalated: { w: "With the program team", kind: "held" }
  };
  var CRITERION = { met: "Met", partly: "Partly met", not_met: "Not met", unknown: "Couldn't tell" };
  var PROMPTS = [
    "What does done look like for you this week?",
    "Who will use this first, and what do they do today?",
    "What's the one thing that can't slip?",
    "Can I play the ask back to check I've got it?"
  ];
  var SVG = "http://www.w3.org/2000/svg";

  /* ---- small pure helpers (exported for tests) ---- */
  // the service address comes only from window.FDE_RUN_URL (../assets/js/roster.js), never from this page
  function run() { return String(root.FDE_RUN_URL || "").replace(/\/$/, ""); }
  function firstName(name) { return String(name || "Your lead").trim().split(/\s+/)[0] || "Your lead"; }
  function initials(name) {
    var parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
  }
  function decisionOf(d) { return DECISIONS[d] || { w: "Decision recorded", kind: "" }; }
  function usageWord(l) {
    if (!l || !(l.chatCap > 0)) return "";
    var left = Math.max(0, l.chatCap - (l.chatToday || 0));
    return left === 0 ? "No chat messages left today. Email still works." : left + " of " + l.chatCap + " chat messages left today.";
  }
  function canAppeal(signoffs) {
    if (!Array.isArray(signoffs) || !signoffs.length) return false;
    var last = signoffs.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); })[0];
    return last.decision === "changes_requested" && !last.appeal;
  }
  function clock(ms) {
    var d = new Date(Number(ms));
    return isNaN(d) ? "" : d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }
  function dayWord(ms, now) {
    var d = new Date(Number(ms)), t = new Date(now || Date.now());
    if (isNaN(d)) return "";
    if (d.toDateString() === t.toDateString()) return "Today";
    var y = new Date(t); y.setDate(t.getDate() - 1);
    if (d.toDateString() === y.toDateString()) return "Yesterday";
    return d.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
  }
  function shortWhen(ms, now) {
    var d = new Date(Number(ms)), t = new Date(now || Date.now());
    if (isNaN(d)) return "";
    return d.toDateString() === t.toDateString() ? clock(ms) : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }
  /* The thread an email belongs to: its subject without Re:/Fwd: and case. */
  function threadKey(subject) {
    var s = String(subject || "").trim();
    for (var i = 0; i < 5; i++) { var n = s.replace(/^(re|fwd?|fw)\s*:\s*/i, ""); if (n === s) break; s = n; }
    return s.toLowerCase().replace(/\s+/g, " ") || "(no subject)";
  }
  /* Email messages -> threads, newest thread first. */
  function groupThreads(messages) {
    var by = {}, order = [];
    (Array.isArray(messages) ? messages : []).filter(function (m) { return m.channel === "email"; })
      .sort(function (a, b) { return (a.at || 0) - (b.at || 0); })
      .forEach(function (m) {
        var k = threadKey(m.subject);
        if (!by[k]) { by[k] = { key: k, subject: String(m.subject || "(no subject)").replace(/^(re|fwd?|fw)\s*:\s*/i, ""), msgs: [], at: 0, fromLead: false, fromMe: false }; order.push(k); }
        var t = by[k];
        t.msgs.push(m);
        t.at = Math.max(t.at, Number(m.at) || 0);
        if (m.sender === "learner") t.fromMe = true; else t.fromLead = true;
      });
    return order.map(function (k) { return by[k]; }).sort(function (a, b) { return b.at - a.at; });
  }
  /* Chat messages and email notes -> day separators and sender groups (same sender, within five minutes). */
  function groupChat(messages, now) {
    var out = [], lastDay = "", g = null;
    (Array.isArray(messages) ? messages : []).slice().sort(function (a, b) { return (a.at || 0) - (b.at || 0); }).forEach(function (m) {
      var day = dayWord(m.at, now);
      if (day !== lastDay) { out.push({ type: "day", label: day }); lastDay = day; g = null; }
      if (m.channel === "email" || m.sender === "system") { out.push({ type: "note", m: m }); g = null; return; }
      if (g && g.sender === m.sender && (Number(m.at) || 0) - g.last <= GROUP_MS) { g.msgs.push(m); g.last = Number(m.at) || 0; return; }
      g = { type: "group", sender: m.sender, at: Number(m.at) || 0, last: Number(m.at) || 0, msgs: [m] };
      out.push(g);
    });
    return out;
  }
  /* The unread mark for a channel from the server's count: the time of the newest lead message the learner has seen. */
  function markFromCount(messages, channel, count) {
    var lead = (Array.isArray(messages) ? messages : []).filter(function (m) { return m.channel === channel && m.sender !== "learner"; })
      .map(function (m) { return Number(m.at) || 0; }).sort(function (a, b) { return b - a; });
    if (!(count > 0)) return lead[0] || 0;
    return lead[count] || 0;
  }

  var S = {
    doc: null, data: null, busy: false, timer: null, view: "chat", folder: "inbox", open: null, compose: null,
    seen: { chat: 0, email: 0 }, mailMark: 0, opened: {}, expect: {}, pending: null, marked: false
  };

  function $(id) { return S.doc.getElementById(id); }
  function el(tag, cls, txt) {
    var n = S.doc.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = String(txt);
    return n;
  }
  function icon(paths) {
    var s = S.doc.createElementNS(SVG, "svg");
    s.setAttribute("class", "sim-ico"); s.setAttribute("viewBox", "0 0 20 20");
    s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false");
    paths.forEach(function (d) { var p = S.doc.createElementNS(SVG, "path"); p.setAttribute("d", d); s.appendChild(p); });
    return s;
  }
  function say(id, msg, tone) {
    var n = $(id);
    if (!n) return;
    n.textContent = msg || "";
    if (tone) n.setAttribute("data-tone", tone); else n.removeAttribute("data-tone");
  }
  function announce(msg) { var n = $("live"); if (n) { n.textContent = ""; n.textContent = msg; } }
  function leadName() { return (S.data && S.data.lead && S.data.lead.name) || "Client lead"; }
  function avatar(name, cls) { var a = el("span", "sim-av" + (cls ? " " + cls : ""), initials(name)); a.setAttribute("aria-hidden", "true"); return a; }

  async function token(force) {
    if (typeof root.FDE_ensureSession === "function") return root.FDE_ensureSession(!!force);
    try { return root.localStorage.getItem("fde_session") || ""; } catch (e) { return ""; }
  }
  /* -> { ok, status, body } and never throws. */
  async function call(path, body, retried) {
    if (!run()) return { ok: false, status: 0, body: null };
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
  function failWords(r, fallback) {
    var p = root.FDEAI && root.FDEAI.pauseInfo(r.body);
    if (p) return p.message;
    if (r.body && typeof r.body.message === "string" && r.body.message.trim()) return r.body.message.trim().slice(0, 400);
    if (r.status === 0) return "You look offline. Check your connection and try again.";
    if (r.status === 401) return "Your sign-in has lapsed. Reload the page and sign in again.";
    return fallback;
  }

  /* ======================================================================== render */
  function renderFrame(d) {
    var lead = d.lead || {}, client = d.client || {}, name = lead.name || "Client lead";
    $("cl-client").textContent = client.name || "Your client";
    $("cl-week").textContent = "Week " + (d.week || 1);
    $("cl-ask-short").textContent = d.ask && d.ask.title ? d.ask.title : "";
    $("cl-rail-client").textContent = client.name || "Client";
    $("cl-rail-week").textContent = "Week " + (d.week || 1);
    ["cl-lead-name", "cl-conv-name", "cl-contact-name", "cl-mto"].forEach(function (id) { $(id).textContent = name; });
    $("cl-lead-title").textContent = lead.title || "";
    $("cl-contact-title").textContent = lead.title || "";
    ["cl-conv-av", "cl-contact-av"].forEach(function (id) { $(id).textContent = initials(name); });
    var thAv = $("cl-th-av"), dot = thAv.querySelector(".sim-dot");
    thAv.textContent = initials(name);
    if (dot) thAv.appendChild(dot);
    var off = !!d.paused;
    if (dot) dot.setAttribute("data-p", off ? "away" : "available");
    var pres = S.doc.querySelector(".sim-th-meta .sim-pres");
    if (pres) { pres.setAttribute("data-p", off ? "away" : "available"); pres.textContent = off ? "Away" : "Available"; }
    var mark = $("cl-ai-mark");
    if (mark && !mark.firstChild && root.FDEAI && root.FDEAI.mark) mark.appendChild(root.FDEAI.mark("AI client lead"));
  }

  function renderAsk(d) {
    var ask = d.ask, box = $("cl-ask"), pin = $("cl-pin"), full = $("cl-pin-full");
    box.replaceChildren(); full.replaceChildren();
    if (!ask) { box.appendChild(el("p", "sim-empty", "No client ask is set for this week yet.")); pin.hidden = true; return; }
    box.appendChild(el("p", null, null)).appendChild(el("b", null, ask.title || "This week's ask"));
    if (ask.request) box.appendChild(el("p", null, ask.request));
    if (Array.isArray(ask.acceptance) && ask.acceptance.length) {
      box.appendChild(el("p", "cw-k", "Done means"));
      var ul = el("ul");
      ask.acceptance.forEach(function (a) { ul.appendChild(el("li", null, a)); });
      box.appendChild(ul);
    }
    pin.hidden = false;
    $("cl-pin-line").textContent = ask.title || ask.request || "This week's ask";
    if (ask.request) full.appendChild(el("p", null, ask.request));
    if (Array.isArray(ask.acceptance) && ask.acceptance.length) {
      full.appendChild(el("p", "sim-pin-k", "Done means"));
      var ul2 = el("ul");
      ask.acceptance.forEach(function (a) { ul2.appendChild(el("li", null, a)); });
      full.appendChild(ul2);
    }
    $("cl-pin-more").hidden = !full.firstChild;
  }

  function renderTasks(d) {
    var ul = $("cl-tasks");
    ul.replaceChildren();
    var tasks = Array.isArray(d.tasks) ? d.tasks : [];
    $("cl-tasks-empty").hidden = tasks.length > 0;
    var done = tasks.filter(function (t) { return t.status === "done"; }).length;
    $("cl-tasks-n").textContent = tasks.length ? done + " of " + tasks.length : "";
    tasks.forEach(function (t) {
      var li = el("li", "cw-task");
      if (t.status === "done") li.setAttribute("data-done", "");
      var id = "cl-task-" + String(t.item_id).replace(/[^\w-]/g, "");
      var cb = el("input");
      cb.type = "checkbox"; cb.id = id; cb.checked = t.status === "done";
      var lab = el("label", null, t.text);
      lab.htmlFor = id;
      lab.appendChild(el("span", "cw-task-src", t.source === "brief" ? "From the brief" : t.kind === "user_story" ? "User story" : "From the conversation"));
      cb.addEventListener("change", async function () {
        cb.disabled = true;
        var r = await call("/leads/tasks/tick", { id: t.item_id, done: cb.checked });
        cb.disabled = false;
        if (!r.ok) { cb.checked = !cb.checked; say("cl-tasks-status", failWords(r, "That task didn't save. Try again."), "error"); return; }
        t.status = cb.checked ? "done" : "open";
        if (cb.checked) li.setAttribute("data-done", ""); else li.removeAttribute("data-done");
        var n = tasks.filter(function (x) { return x.status === "done"; }).length;
        $("cl-tasks-n").textContent = n + " of " + tasks.length;
        say("cl-tasks-status", "");
      });
      li.append(cb, lab);
      ul.appendChild(li);
    });
  }

  function renderChat(d) {
    var log = $("cl-log"), name = leadName();
    var msgs = (Array.isArray(d.messages) ? d.messages : []).filter(function (m) {
      return m.channel === "chat" || (m.channel === "email" && m.sender === "lead") || m.sender === "system";
    });
    if (S.pending) msgs = msgs.concat([S.pending]);
    var nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    var items = groupChat(msgs).map(function (it) {
      if (it.type === "day") { var dl = el("li", "sim-day", it.label); dl.setAttribute("role", "separator"); return dl; }
      if (it.type === "note") {
        var m = it.m, li = el("li", "sim-note");
        if (m.channel === "email") {
          li.setAttribute("data-k", "mail");
          li.appendChild(icon(["M3 5h14v10H3z", "M3 5l7 6 7-6"]));
          var p = el("p");
          p.append(el("b", null, firstName(name)), " emailed you: " + (m.subject || "(no subject)") + ". ");
          var open = el("button", "linkish", "Open in Email");
          open.type = "button";
          open.addEventListener("click", function () { openThread(threadKey(m.subject)); });
          p.appendChild(open);
          li.appendChild(p);
        } else {
          li.appendChild(icon(["M10 3a7 7 0 100 14 7 7 0 000-14z", "M10 9v4", "M10 6.5v.01"]));
          var q = el("p");
          q.append(el("b", null, "Program team"), " " + (m.body == null ? "" : m.body));
          li.appendChild(q);
        }
        return li;
      }
      var me = it.sender === "learner";
      var g = el("li", "sim-grp");
      g.setAttribute("data-from", me ? "me" : "lead");
      g.appendChild(avatar(me ? "You" : name, me ? "sim-av-me" : ""));
      var b = el("div", "sim-grp-b");
      var h = el("p", "sim-grp-h");
      h.appendChild(el("b", null, me ? "You" : name));
      var t = el("time", null, clock(it.at));
      t.dateTime = new Date(it.at).toISOString();
      h.appendChild(t);
      b.appendChild(h);
      it.msgs.forEach(function (m) {
        var mm = el("div", "sim-msg", m.body == null ? "" : m.body);
        if (m === S.pending) mm.setAttribute("data-pending", "");
        b.appendChild(mm);
      });
      g.appendChild(b);
      return g;
    });
    log.replaceChildren.apply(log, items);
    var chatCount = msgs.length;
    $("cl-log-empty").hidden = chatCount > 0;
    if (nearBottom || !S.marked) log.scrollTop = log.scrollHeight;

    // the rail's one conversation: preview, time, unread
    var chats = (d.messages || []).filter(function (m) { return m.channel === "chat"; });
    var last = chats[chats.length - 1];
    $("cl-conv-pre").textContent = last ? (last.sender === "learner" ? "You: " : "") + String(last.body || "").replace(/\s+/g, " ").slice(0, 140) : "Say hello and ask what matters most this week.";
    $("cl-conv-time").textContent = last ? shortWhen(last.at) : "";
    var unread = chats.filter(function (m) { return m.sender !== "learner" && (Number(m.at) || 0) > S.seen.chat; }).length;
    var conv = $("cl-conv");
    if (unread) conv.setAttribute("data-unread", ""); else conv.removeAttribute("data-unread");
    $("cl-conv-dot").hidden = !unread;
    badge("cl-badge-chat", S.view === "chat" ? 0 : unread);

    // quick prompts until the learner has asked a couple of things
    var mine = chats.filter(function (m) { return m.sender === "learner"; }).length;
    var pr = $("cl-prompts");
    if (mine >= 2 || d.paused) pr.replaceChildren();
    else if (!pr.firstChild) PROMPTS.forEach(function (q) {
      var c = el("button", "chip sim-prompt", q);
      c.type = "button";
      c.addEventListener("click", function () { var box = $("cl-msg"); box.value = q; grow(box); box.focus(); });
      pr.appendChild(c);
    });
  }

  function badge(id, n) { var b = $(id); if (!b) return; b.hidden = !(n > 0); b.textContent = n > 0 ? String(n) : ""; }

  function threadUnread(t) {
    if (S.opened[t.key]) return false;
    return t.msgs.some(function (m) { return m.sender !== "learner" && (Number(m.at) || 0) > S.mailMark; });
  }

  function renderMail(d) {
    var threads = groupThreads(d.messages);
    var inbox = threads.filter(function (t) { return t.fromLead; }), sent = threads.filter(function (t) { return t.fromMe; });
    var unread = inbox.filter(threadUnread).length;
    badge("cl-inbox-n", unread);
    badge("cl-badge-email", S.view === "email" ? 0 : (d.messages || []).filter(function (m) { return m.channel === "email" && m.sender !== "learner" && (Number(m.at) || 0) > S.seen.email; }).length);
    $("cl-sent-n").textContent = sent.length ? String(sent.length) : "";
    S.doc.querySelectorAll(".sim-folder").forEach(function (f) { f.setAttribute("aria-current", String(f.getAttribute("data-folder") === S.folder)); });
    var list = S.folder === "sent" ? sent : inbox;
    var h = $("cl-mail-h");
    h.firstChild.textContent = (S.folder === "sent" ? "Sent" : "Inbox") + " ";
    $("cl-mail-n").textContent = list.length ? String(list.length) : "";
    var ul = $("cl-mrows"), name = leadName();
    ul.replaceChildren();
    $("cl-mrows-empty").hidden = list.length > 0;
    $("cl-mrows-empty").textContent = S.folder === "sent" ? "Emails you send show up here." : "Nothing in your inbox yet. " + firstName(name) + "'s emails land here.";
    list.forEach(function (t) {
      var li = el("li"), row = el("button", "sim-mrow");
      row.type = "button";
      row.setAttribute("aria-current", String(S.open === t.key));
      if (S.folder === "inbox" && threadUnread(t)) row.setAttribute("data-unread", "");
      var lastM = t.msgs[t.msgs.length - 1];
      row.appendChild(avatar(S.folder === "sent" ? "You" : name, "sim-av-s" + (S.folder === "sent" ? " sim-av-me" : "")));
      var tx = el("span", "sim-mrow-t"), top = el("span", "sim-mrow-top");
      top.appendChild(el("b", null, (S.folder === "sent" ? "To: " + name : name) + (t.msgs.length > 1 ? " (" + t.msgs.length + ")" : "")));
      top.appendChild(el("time", null, shortWhen(t.at)));
      tx.append(top, el("span", "sim-mrow-subj", t.subject), el("span", "sim-mrow-meta", (lastM.sender === "learner" ? "You: " : "") + String(lastM.body || "").replace(/\s+/g, " ").slice(0, 120)));
      row.appendChild(tx);
      row.addEventListener("click", function () { openThread(t.key); });
      li.appendChild(row);
      ul.appendChild(li);
    });
    renderRead(threads);
  }

  function renderRead(threads) {
    var t = null;
    (threads || groupThreads(S.data && S.data.messages)).forEach(function (x) { if (x.key === S.open) t = x; });
    var wrap = $("cl-read-thread"), empty = $("cl-read-empty"), comp = $("cl-compose-wrap");
    comp.hidden = !S.compose;
    empty.hidden = !!t || !!S.compose;
    wrap.hidden = !t || S.compose === "new";
    if (!t) return;
    var name = leadName();
    $("cl-read-h").textContent = t.subject;
    $("cl-read-meta").textContent = t.msgs.length + (t.msgs.length === 1 ? " message" : " messages") + " with " + name;
    var ol = $("cl-mails");
    ol.replaceChildren();
    t.msgs.forEach(function (m) {
      var me = m.sender === "learner";
      var li = el("li", "sim-mailmsg");
      li.setAttribute("data-from", me ? "me" : "lead");
      var hd = el("div", "sim-mailmsg-h");
      hd.appendChild(avatar(me ? "You" : name, "sim-av-s" + (me ? " sim-av-me" : "")));
      var p = el("p");
      p.append(el("b", null, me ? "You" : name), el("span", null, "to " + (me ? name : "you")));
      hd.appendChild(p);
      if (!me && root.FDEAI && root.FDEAI.mark) hd.appendChild(root.FDEAI.mark("AI client lead"));
      var tm = el("time", null, dayWord(m.at) + ", " + clock(m.at));
      tm.dateTime = new Date(Number(m.at) || 0).toISOString();
      hd.appendChild(tm);
      li.append(hd, el("div", "sim-mailmsg-b", m.body == null ? "" : m.body));
      ol.appendChild(li);
    });
    var lastM = t.msgs[t.msgs.length - 1];
    if (lastM && lastM.sender === "learner") {
      var ex = el("p", "sim-expect");
      ex.appendChild(icon(["M10 3a7 7 0 100 14 7 7 0 000-14z", "M10 6v4l3 2"]));
      var at = S.expect[t.key];
      ex.appendChild(S.doc.createTextNode(at ? "Expected reply around " + clock(at) + "." : firstName(name) + " usually answers email within the hour."));
      ol.lastChild.appendChild(ex);
    }
  }

  function renderSignoffs(d) {
    var ul = $("cl-signoffs");
    ul.replaceChildren();
    var list = (Array.isArray(d.signoffs) ? d.signoffs : []).slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    list.forEach(function (s) {
      var dc = decisionOf(s.decision);
      var li = el("li");
      if (dc.kind) li.setAttribute("data-kind", dc.kind);
      li.appendChild(el("span", "sim-dk", dc.w + (s.appeal ? " · appeal" : "") + (s.overridden ? " · updated by your trainer" : "")));
      if (s.summary) li.appendChild(el("span", null, s.summary));
      li.appendChild(el("time", null, dayWord(s.at) + ", " + clock(s.at)));
      ul.appendChild(li);
    });
    $("cl-signoffs-empty").hidden = list.length > 0;
    $("cl-signoff-go").textContent = "Ask " + firstName(leadName()) + " for sign-off";
    $("cl-appeal").hidden = !canAppeal(list);
    var cap = d.limits && d.limits.signoffWeekCap;
    $("cl-signoff-cap").textContent = cap ? "Up to " + cap + " sign-off requests a week. A not-ready check doesn't count." : "";
  }

  function renderComposer(d) {
    var off = !!d.paused, lead = firstName(leadName());
    $("cl-msg").setAttribute("placeholder", "Message " + lead + "…");
    ["cl-msg", "cl-send", "cl-subject", "sim-body", "cl-msend", "cl-newmail", "cl-reply", "cl-signoff-go", "cl-appeal"].forEach(function (id) { var n = $(id); if (n) n.disabled = off || (S.busy && /send/.test(id)); });
    say("cl-usage", usageWord(d.limits));
    if (off) say("cl-send-status", lead + " is unavailable right now. Your trainer will be in touch.", "error");
  }

  function render(d) {
    S.data = d;
    renderFrame(d);
    renderAsk(d);
    renderTasks(d);
    renderChat(d);
    renderMail(d);
    renderSignoffs(d);
    renderComposer(d);
    markSeen(d);
    S.marked = true;
  }

  /* ======================================================================== views and panes */
  function setPane(p) { $("cl-ws").setAttribute("data-pane", p); }
  function setView(v, fromHash) {
    v = v === "email" ? "email" : "chat";
    S.view = v;
    $("cl-ws").setAttribute("data-view", v);
    S.doc.querySelectorAll("[data-cw-view]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-cw-view") === v)); });
    $("cl-rail-chat").hidden = v !== "chat";
    $("cl-rail-email").hidden = v !== "email";
    $("cl-chat").hidden = v !== "chat";
    $("cl-mail").hidden = v !== "email";
    if (!fromHash && root.history && root.history.replaceState) root.history.replaceState(null, "", "#" + v);
    if (S.data) { renderChat(S.data); renderMail(S.data); markSeen(S.data); }
  }
  function viewFromHash() {
    var h = String((root.location && root.location.hash) || "").replace(/^#/, "");
    return h === "email" ? "email" : h === "chat" ? "chat" : null;
  }
  function openThread(key) {
    S.open = key; S.opened[key] = true; S.compose = null;
    if (S.view !== "email") setView("email");
    var threads = groupThreads(S.data && S.data.messages);
    var inInbox = threads.some(function (t) { return t.key === key && t.fromLead; });
    if (S.folder === "inbox" && !inInbox) S.folder = "sent";
    $("cl-mail").setAttribute("data-mpane", "read");
    setPane("main");
    renderMail(S.data);
    var h = $("cl-read-h"); if (h) h.focus();
  }
  function startCompose(kind) {
    S.compose = kind;
    $("cl-mform-h").textContent = kind === "reply" ? "Reply" : "New email";
    $("cl-mform-err").textContent = "";
    say("cl-mform-status", "");
    var subj = $("cl-subject");
    if (kind === "reply") {
      var t = null;
      groupThreads(S.data.messages).forEach(function (x) { if (x.key === S.open) t = x; });
      subj.value = t ? "Re: " + t.subject : "";
    } else { subj.value = ""; S.open = null; }
    if (S.view !== "email") setView("email");
    $("cl-mail").setAttribute("data-mpane", "read");
    setPane("main");
    renderMail(S.data);
    (kind === "reply" ? $("sim-body") : subj).focus();
  }
  function closeCompose() {
    S.compose = null;
    $("sim-body").value = "";
    $("cl-subject").value = "";
    if (!S.open) $("cl-mail").setAttribute("data-mpane", "list");
    renderMail(S.data);
  }

  /* The learner has seen the lead's messages on the channel in view: clear the top bar's count. */
  function markSeen(d) {
    if (S.doc.hidden) return null;
    var ch = S.view, newest = 0;
    (Array.isArray(d.messages) ? d.messages : []).forEach(function (m) {
      if (m.sender !== "learner" && m.channel === ch) newest = Math.max(newest, Number(m.at) || 0);
    });
    if (!(newest > S.seen[ch])) return null;
    S.seen[ch] = newest;
    badge(ch === "chat" ? "cl-badge-chat" : "cl-badge-email", 0);
    return call("/leads/seen", { channel: ch }).then(function () {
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
      closed: ["Your client lead isn't open yet", "Your trainer opens the client lead for your cohort. Until then, practise with Persona communications."],
      error: ["Your client lead couldn't load", "Check your connection and reload the page. If it keeps happening, tell your trainer."]
    }[kind];
    if (!words) return;
    $("cl-gate-title").textContent = words[0];
    $("cl-gate-body").textContent = words[1];
    $("cl-gate-practice").hidden = kind !== "closed";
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
    var calls = [call("/leads/state")];
    if (!S.marked) calls.push(call("/leads/unread"));
    var rs = await Promise.all(calls), r = rs[0];
    if (r.ok) {
      if (!S.marked) {
        var u = rs[1] && rs[1].ok ? rs[1].body : null, msgs = r.body.messages;
        S.seen.chat = markFromCount(msgs, "chat", u ? u.chat : Infinity);
        S.seen.email = markFromCount(msgs, "email", u ? u.email : Infinity);
        S.mailMark = S.seen.email;
      }
      showGate("ready");
      render(r.body);
      return true;
    }
    if (quiet) return false;
    if (r.status === 401) showGate("signin");
    else if (r.status === 503 || r.status === 404) showGate("closed");
    else showGate("error");
    return false;
  }

  /* ======================================================================== actions */
  function grow(box) { box.style.height = "auto"; box.style.height = Math.min(box.scrollHeight + 2, 160) + "px"; }

  async function sendChat(e) {
    if (e) e.preventDefault();
    if (S.busy || !S.data) return;
    var box = $("cl-msg"), text = box.value.trim();
    if (!text) { say("cl-send-status", "Write a message first.", "error"); box.focus(); return; }
    S.busy = true;
    $("cl-send").disabled = true;
    say("cl-send-status", "");
    S.pending = { id: "pending", channel: "chat", sender: "learner", body: text.slice(0, MAX_CHAT), at: Date.now() };
    box.value = ""; grow(box);
    renderChat(S.data);
    $("cl-log").scrollTop = $("cl-log").scrollHeight;
    $("cl-typing-t").textContent = firstName(leadName()) + " is typing…";
    $("cl-typing").hidden = false;
    var r = await call("/leads/chat", { message: text.slice(0, MAX_CHAT) });
    $("cl-typing").hidden = true;
    S.pending = null;
    S.busy = false;
    $("cl-send").disabled = !!S.data.paused;
    if (!r.ok) {
      box.value = text; grow(box);
      renderChat(S.data);
      say("cl-send-status", failWords(r, "That message didn't send. Try again."), "error");
      return;
    }
    var lead = firstName(leadName());
    if (r.body.scopeChange) say("cl-send-status", lead + " changed the scope. Your trainer has been told, and your task list may have new items.", "error");
    else if (r.body.newItems) say("cl-send-status", "Your task list picked up " + r.body.newItems + (r.body.newItems === 1 ? " new item." : " new items."), "ok");
    await load(true);
    $("cl-log").scrollTop = $("cl-log").scrollHeight;
    announce(lead + " replied.");
    box.focus();
  }

  async function sendMail(e) {
    if (e) e.preventDefault();
    if (S.busy || !S.data) return;
    var subj = $("cl-subject").value.trim(), body = $("sim-body").value.trim(), err = $("cl-mform-err");
    err.textContent = "";
    if (!subj) { err.textContent = "Add a subject."; $("cl-subject").focus(); return; }
    if (!body) { err.textContent = "Write your email first."; $("sim-body").focus(); return; }
    S.busy = true;
    $("cl-msend").disabled = true;
    say("cl-mform-status", "Sending…");
    var r = await call("/leads/email", { subject: subj.slice(0, 200), body: body.slice(0, MAX_EMAIL) });
    S.busy = false;
    $("cl-msend").disabled = !!S.data.paused;
    if (!r.ok) { say("cl-mform-status", ""); err.textContent = failWords(r, "That email didn't send. Try again."); return; }
    var key = threadKey(subj), reply = (r.body && r.body.reply) || {};
    if (reply.visibleAt) S.expect[key] = reply.visibleAt;
    S.compose = null;
    $("sim-body").value = ""; $("cl-subject").value = "";
    S.open = key;
    await load(true);
    openThread(key);
    announce("Sent. " + firstName(leadName()) + (reply.visibleAt ? " should answer around " + clock(reply.visibleAt) + "." : " usually answers within the hour."));
  }

  function renderResult(b) {
    var host = $("cl-signoff-result");
    host.replaceChildren();
    var dc = decisionOf(b.decision);
    if (dc.kind) host.setAttribute("data-kind", dc.kind); else host.removeAttribute("data-kind");
    host.appendChild(el("p", null, null)).appendChild(el("span", "sim-dk", dc.w));
    if (b.message) host.appendChild(el("p", null, b.message));
    function list(label, items) {
      if (!Array.isArray(items) || !items.length) return;
      host.appendChild(el("p", "cw-label", label));
      var ul = el("ul");
      items.forEach(function (x) { ul.appendChild(x && x.nodeType ? x : el("li", null, x)); });
      host.appendChild(ul);
    }
    list("Before you ask again", b.missing);
    if (Array.isArray(b.criteria) && b.criteria.length) {
      list("What " + firstName(leadName()) + " checked", b.criteria.map(function (c) {
        var li = el("li");
        li.append(el("b", null, (CRITERION[c.status] || "Checked") + ": "), S.doc.createTextNode(c.criterion || ""));
        if (c.evidence) li.appendChild(el("span", "sim-small", " " + c.evidence));
        return li;
      }));
    }
    list("Conditions to close next", b.conditions);
    if (b.scopeChange) host.appendChild(el("p", "sim-small", "This sign-off changed the scope, so your trainers were told."));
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
    if (!r.ok) { say("cl-signoff-status", failWords(r, "The sign-off request didn't go through. Try again."), "error"); return; }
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
    if (!r.ok) { say("cl-flag-status", failWords(r, "That didn't reach your trainer. Try again."), "error"); return; }
    $("cl-flag-note").value = "";
    say("cl-flag-status", "Your trainer will look at this conversation.", "ok");
  }

  function init(doc) {
    S.doc = doc || root.document;
    if (!$("cl-ws")) return false;
    S.doc.documentElement.classList.add("cw-on");
    S.doc.querySelectorAll("[data-cw-view]").forEach(function (b) {
      b.addEventListener("click", function () { setView(b.getAttribute("data-cw-view")); });
    });
    S.doc.querySelectorAll("[data-cw-pane]").forEach(function (b) {
      b.addEventListener("click", function () { setPane(b.getAttribute("data-cw-pane")); });
    });
    $("cl-conv").addEventListener("click", function () { setPane("main"); $("cl-msg").focus(); });
    S.doc.querySelectorAll(".sim-folder").forEach(function (f) {
      f.addEventListener("click", function () {
        S.folder = f.getAttribute("data-folder");
        $("cl-mail").setAttribute("data-mpane", "list");
        setPane("main");
        if (S.data) renderMail(S.data);
      });
    });
    S.doc.querySelectorAll("[data-mback]").forEach(function (b) {
      b.addEventListener("click", function () { $("cl-mail").setAttribute("data-mpane", "list"); });
    });
    $("cl-pin-more").addEventListener("click", function () {
      var full = $("cl-pin-full"), open = full.hidden;
      full.hidden = !open;
      this.setAttribute("aria-expanded", String(open));
      this.textContent = open ? "Less" : "More";
    });
    $("cl-form").addEventListener("submit", sendChat);
    var box = $("cl-msg");
    box.setAttribute("maxlength", String(MAX_CHAT));
    box.addEventListener("input", function () { grow(box); });
    box.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) sendChat(e);
    });
    $("cl-newmail").addEventListener("click", function () { startCompose("new"); });
    $("cl-reply").addEventListener("click", function () { startCompose("reply"); });
    $("cl-mform").addEventListener("submit", sendMail);
    $("cl-mdiscard").addEventListener("click", closeCompose);
    $("cl-mdiscard-x").addEventListener("click", closeCompose);
    $("cl-signoff-go").addEventListener("click", function () { signoff(false); });
    $("cl-appeal").addEventListener("click", function () { signoff(true); });
    $("cl-flag-go").addEventListener("click", flag);
    if (root.ResizeObserver) {
      new root.ResizeObserver(function () {
        S.doc.body.style.setProperty("--cw-compose-h", $("cl-form").offsetHeight + "px");
      }).observe($("cl-form"));
    }
    setView(viewFromHash() || "chat", true);
    if (root.addEventListener) root.addEventListener("hashchange", function () { var v = viewFromHash(); if (v && v !== S.view) setView(v, true); });
    S.doc.addEventListener("visibilitychange", function () { if (!S.doc.hidden && S.data) markSeen(S.data); });
    var idt = typeof root.FDE_getIdentity === "function" ? root.FDE_getIdentity() : null;
    if (!idt) { showGate("signin"); return true; }
    load(false);
    // Emails land 30-60 minutes after sending; pick them up while the page is open.
    S.timer = root.setInterval(function () { if (!S.doc.hidden && S.data && !S.busy) load(true); }, REFRESH_MS);
    return true;
  }

  root.FDELeadWorkspace = {
    init: init,
    _test: {
      firstName: firstName, initials: initials, decisionOf: decisionOf, usageWord: usageWord, canAppeal: canAppeal,
      failWords: failWords, threadKey: threadKey, groupThreads: groupThreads, groupChat: groupChat,
      markFromCount: markFromCount, render: render, setView: setView, openThread: openThread, startCompose: startCompose, state: S
    }
  };
  if (root.document) {
    if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", function () { init(root.document); });
    else init(root.document);
  }
})(typeof window !== "undefined" ? window : globalThis);
