/* next/tools/lesson-lib.cjs: reads a current lesson page (weeks/wNN/dN.html) and turns its reading content into
   clean markup for the new design. Used by build-lessons.cjs.

   Everything read from a lesson is treated as data, not markup to trust: the page is parsed into a tree, and only
   a short list of tags and attributes is written back out (no scripts, no event handlers, no inline styles, no
   outside links, which the staged site may not name). Old layout classes are mapped onto the new design's
   classes (see the MAP comments below), so one stylesheet covers every day. */
"use strict";
const path = require("path");
const vm = require("vm");

/* ---------- a small HTML parser: enough for our own lesson pages ---------- */
const VOID = new Set(["area", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const RAW = new Set(["script", "style"]);
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
  e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e.toLowerCase()] ?? m));
const escText = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s) => escText(s).replace(/"/g, "&quot;");

function parse(html) {
  const root = { tag: "#root", attrs: {}, children: [] };
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/gi;
  let last = 0, m;
  const text = (t) => { if (t) stack[stack.length - 1].children.push({ text: t }); };
  while ((m = re.exec(html))) {
    text(html.slice(last, m.index));
    last = re.lastIndex;
    if (m[1]) {
      const t = m[1].toLowerCase();
      const at = stack.map((n) => n.tag).lastIndexOf(t);
      if (at > 0) stack.length = at;
    } else if (m[2]) {
      const tag = m[2].toLowerCase();
      const attrs = {};
      const ar = /([^\s"'>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
      let a;
      while ((a = ar.exec(m[3] || ""))) attrs[a[1].toLowerCase()] = decode(a[2] ?? a[3] ?? a[4] ?? "");
      const node = { tag, attrs, children: [] };
      stack[stack.length - 1].children.push(node);
      if (RAW.has(tag)) {
        const end = html.toLowerCase().indexOf("</" + tag, last);
        node.children.push({ text: html.slice(last, end < 0 ? html.length : end) });
        last = end < 0 ? html.length : html.indexOf(">", end) + 1;
        re.lastIndex = last;
      } else if (!VOID.has(tag) && !m[4]) stack.push(node);
    }
  }
  text(html.slice(last));
  return root;
}
const cls = (n) => (n.attrs && n.attrs.class ? n.attrs.class.split(/\s+/) : []);
const has = (n, c) => cls(n).includes(c);
function all(n, pred, out = []) {
  for (const c of n.children || []) { if (c.tag && pred(c)) out.push(c); all(c, pred, out); }
  return out;
}
const first = (n, pred) => all(n, pred)[0] || null;
const textOf = (n) => n.text !== undefined ? decode(n.text) : (n.children || []).map(textOf).join("");
const isBlank = (n) => n.text !== undefined && !n.text.trim();

/* ---------- the clean-markup writer ---------- */
const INLINE = new Set(["a", "b", "strong", "em", "i", "code", "kbd", "sub", "sup", "br", "span", "abbr", "s", "mark", "small"]);
const KEEP = new Set([...INLINE, "p", "ul", "ol", "li", "h3", "h4", "blockquote", "pre", "table", "caption", "thead", "tbody", "tfoot",
  "tr", "th", "td", "dl", "dt", "dd", "figure", "figcaption", "hr"]);
const KEEP_ATTR = { th: ["scope", "colspan", "rowspan"], td: ["colspan", "rowspan"], ol: ["start"], li: ["data-correct", "data-why"] };
const DROP_CLASS = ["tag", "ix-legend", "ix-k", "w1-source-anchor", "cloud-role", "w1-nojs", "modal-close", "cc-ico", "quiz-sub", "reading-sources", "side"];
const DEMOS = ["ix-predict", "ix-spot", "ix-cost", "ix-retry", "ix-temp"];
const DEMO_ATTR = ["data-q", "data-a", "data-snippet"];
// the Week 2 retrieval demos (next/viz/rag.js): their settings are short keywords, so anything else is dropped
const RAG_DEMOS = ["ix-chunk", "ix-sim", "ix-retrieve", "ix-dims", "ix-precision", "ix-faith", "ix-ragas"];
const RAG_ATTR = ["data-doc", "data-overlap", "data-strategy", "data-mode", "data-scenario"];
// Week 3 practice pieces the new design doesn't draw yet: each leaves a placeholder note on this page.
// Nothing under next/ links to the current site's pages, so a note names the piece and says it is coming.
const LATER_DEMOS = { "ix-agent": "The live agent you can run and steer here", "ix-mcp": "The tool inspector practice",
  "ix-transport": "The transport viewer practice", "ix-consent": "The consent gate practice", "ix-handoff": "The handoff practice",
  "ix-frameworks": "The framework picker practice", "ix-compress": "The compaction practice", "ix-paging": "The memory paging practice" };
const soon = (what) => '<p class="slot-note">' + what + " is coming to this page.</p>";

/* ctx: { from: "weeks/w01/d2.html", modals: {id: node}, inPre } */
/* A link inside the current site: only pages that have a next/ version keep their link; the rest become text, so
   nothing under next/ links back to the current site. */
function nextPage(abs) {
  let m;
  if ((m = /^weeks\/w01\/d([1-5])\.html$/.exec(abs))) return "w01d" + m[1] + ".html";
  if ((m = /^weeks\/w(\d\d)\/w\1d([1-5])\.html$/.exec(abs))) return "w" + m[1] + "d" + m[2] + ".html";
  return { "weeks/w01/survey.html": "survey.html", "market-brief.html": "news.html", "atlas/index.html": "atlas.html", "atlas": "atlas.html",
    "index.html": "index.html", "alt-research.html": "alt-research.html", "system-design.html": "system-design.html",
    "coding-prep.html": "coding-prep.html", "persona-communications.html": "persona-communications.html" }[abs] || null;
}
function rebase(href, ctx) {
  if (!href || /^(javascript|data|vbscript):/i.test(href.trim())) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("//")) return null; // outside the staged site: text only
  if (href.startsWith("#")) return null; // an anchor on the old page: no target here
  const abs = path.posix.normalize(path.posix.join(path.posix.dirname(ctx.from), href.replace(/[?#].*$/, ""))).replace(/\/$/, "");
  if (abs.startsWith("next/")) return path.posix.relative("next", abs);
  return nextPage(abs);
}
/* the day's Sources section, as a list: outside https links open in a new tab, everything else is text */
function sources(html, from) {
  const root = parse(html);
  const sec = first(root, (x) => has(x, "reading-sources"));
  if (!sec) return [];
  const ctx = { from, modals: {} };
  return all(sec, (x) => x.tag === "li").map((li) => li.children.map((c) => {
    if (c.tag === "a") {
      let u = null;
      try { u = new URL(decode(c.attrs.href || "")); } catch (e) { /* not a full address */ }
      const text = kids(c, ctx).trim();
      return u && u.protocol === "https:" && !u.username && !u.password
        ? '<a href="' + escAttr(u.href) + '" target="_blank" rel="noopener">' + text + "</a>" : text;
    }
    return xf(c, ctx);
  }).join("").replace(/\s+/g, " ").trim()).filter(Boolean);
}

function kids(n, ctx) {
  let out = "", run = [];
  const flush = () => { if (run.length) { out += cloudRun(run, ctx); run = []; } };
  for (const c of n.children || []) {
    if (c.tag === "details" && has(c, "cloud-block")) { run.push(c); continue; }
    if (run.length && isBlank(c)) continue;
    flush();
    out += xf(c, ctx);
  }
  flush();
  return out;
}
// MAP: consecutive <details class="cloud-block" data-cloud> -> one div.cloudpath with a section.cloud-pane each
function cloudRun(blocks, ctx) {
  return '<div class="cloudpath">' + blocks.map((b) => {
    const sum = first(b, (x) => x.tag === "summary");
    const tag = sum && first(sum, (x) => has(x, "cloud-tag"));
    const rest = sum ? sum.children.filter((x) => x !== tag && !(x.tag && has(x, "cloud-role"))) : [];
    const cloud = /^(aws|gcp)$/.test(b.attrs["data-cloud"]) ? b.attrs["data-cloud"] : "aws";
    return '<section class="cloud-pane" data-cloud="' + cloud + '"><h3 class="cloud-h"><span class="cloud-tag">' +
      escText(tag ? textOf(tag).trim() : cloud.toUpperCase()) + "</span> " + rest.map((x) => xf(x, ctx)).join("").trim() + "</h3>" +
      kids({ children: b.children.filter((x) => x !== sum) }, ctx) + "</section>";
  }).join("") + "</div>";
}
const SUMMARY_TRIM = (s) => s.replace(/^\s*Deeper:\s*/i, "").replace(/\s*·\s*outside Core 30\s*$/i, "").trim();

function xf(n, ctx) {
  if (n.text !== undefined) return ctx.inPre ? n.text : n.text.replace(/\s+/g, " ");
  const tag = n.tag, c = cls(n);
  if (RAW.has(tag) || DROP_CLASS.some((k) => c.includes(k)) || tag === "button" && !has(n, "code-cta")) return "";
  if (["input", "textarea", "select", "form", "iframe", "object", "embed", "svg", "canvas", "img", "video", "audio"].includes(tag)) return "";
  // MAP: div.w1-optional-body -> its content
  if (has(n, "w1-optional-body")) return kids(n, ctx);
  // MAP: nested details.deep / any other details -> details.more with a clean summary
  if (tag === "details" && !has(n, "ix-cloud-answer")) {
    const sum = first(n, (x) => x.tag === "summary");
    const title = sum ? SUMMARY_TRIM(kids(sum, ctx)) : "More";
    return '<details class="more"><summary>' + title + '</summary><div class="more-body">' +
      kids({ children: n.children.filter((x) => x !== sum) }, ctx) + "</div></details>";
  }
  // MAP: button.code-cta -> details.more holding the code sample from its modal
  if (has(n, "code-cta")) {
    const modal = ctx.modals[n.attrs["data-modal"]];
    if (!modal) return "";
    const h = first(modal, (x) => x.tag === "h2");
    const file = first(n, (x) => has(x, "cc-meta"));
    const parts = [];
    for (const x of all(modal, (y) => has(y, "cv-cap") || has(y, "cv") || has(y, "cv-foot"))) {
      if (has(x, "cv-cap")) parts.push('<p class="code-cap">' + kids(x, ctx).trim() + "</p>");
      else if (has(x, "cv-foot")) parts.push('<p class="code-foot">' + kids(x, ctx).trim() + "</p>");
      else {
        const pre = first(x, (y) => y.tag === "pre");
        const lang = (x.attrs["data-lang"] || "").replace(/[^a-z0-9+-]/gi, "");
        parts.push('<pre><code' + (lang ? ' data-lang="' + lang + '"' : "") + ">" + escText(pre ? textOf(pre) : textOf(x)).replace(/\s+$/, "") + "</code></pre>");
      }
    }
    return '<details class="more code-more"><summary>' + escText(h ? textOf(h).trim() : "See the production code") +
      (file ? ' <span class="more-meta">' + escText(textOf(file).replace(/^[\s·]+/, "").trim()) + "</span>" : "") +
      '</summary><div class="more-body">' + parts.join("") + "</div></details>";
  }
  // MAP: div.callout.mindset > div.k -> aside.mindset > p.mindset-k
  if (has(n, "callout")) {
    const k = first(n, (x) => has(x, "k"));
    return '<aside class="mindset"><p class="mindset-k">' + escText(k ? textOf(k).trim() : "FDE mindset") + "</p>" +
      kids({ children: n.children.filter((x) => x !== k) }, ctx) + "</aside>";
  }
  // MAP: the interactive demos keep their data, cleaned (the demo script fills them)
  const demo = DEMOS.find((d) => c.includes(d));
  if (demo) {
    return '<div class="' + demo + '"' + DEMO_ATTR.filter((a) => n.attrs[a] !== undefined)
      .map((a) => " " + a + '="' + escAttr(a === "data-snippet" ? n.attrs[a] : inlineClean(n.attrs[a], ctx)) + '"').join("") + "></div>";
  }
  const rag = RAG_DEMOS.find((d) => c.includes(d));
  if (rag) {
    return '<div class="' + rag + '"' + RAG_ATTR.filter((a) => /^[a-z0-9]{1,24}$/.test(n.attrs[a] || ""))
      .map((a) => " " + a + '="' + n.attrs[a] + '"').join("") + "></div>";
  }
  // MAP (Week 5): div.w5-lab, a one-pick decision whose answer and feedback live in the week's script (ctx.lab),
  // -> the shared single-choice practice, div.ix-cloud; without ctx.lab it leaves a placeholder note
  if (has(n, "w5-lab")) {
    const legend = first(n, (x) => x.tag === "legend");
    const opts = all(n, (x) => x.tag === "label").map((l) => ({ input: first(l, (x) => x.tag === "input"), text: textOf(l).replace(/\s+/g, " ").trim() }));
    const lab = ctx.lab;
    if (!lab || !legend || !opts.length || !opts.some((o) => o.input && o.input.attrs.value === lab.answer))
      return soon("This decision practice");
    const k = first(n, (x) => has(x, "ix-k"));
    const kick = k ? textOf(k).replace(/^.*·\s*/, "").trim() : "";
    return '<div class="ix-cloud">' + (kick ? '<p class="ix-cloud-k">' + escText(kick) + "</p>" : "") +
      '<p class="ix-cloud-q">' + kids(legend, ctx).replace(/\s+/g, " ").trim() + '</p><ol class="ix-cloud-options">' +
      opts.map((o) => "<li" + (o.input && o.input.attrs.value === lab.answer ? " data-correct" : "") + ' data-why="' + escAttr(lab.feedback) + '">' + escText(o.text) + "</li>").join("") +
      "</ol></div>";
  }
  // MAP (Week 5): figure.fde-diagram is a hand-drawn SVG, which is not carried over: its caption stays, with a pointer
  if (tag === "figure" && has(n, "fde-diagram")) {
    const cap = first(n, (x) => x.tag === "figcaption");
    return '<p class="slot-note">' + (cap ? kids(cap, ctx).trim() + " " : "") + "The drawn figure is coming to this page.</p>";
  }
  // MAP: div.core-practice (Week 4 on) is a static "pick, then reveal" check: its fieldset becomes the question and a
  // list of the choices (the inputs are dropped), and its details the reveal
  if (has(n, "core-practice")) {
    return n.children.filter((x) => x.tag).map((x) => {
      if (x.tag !== "fieldset") return xf(x, ctx);
      const lg = first(x, (y) => y.tag === "legend");
      const opts = all(x, (y) => y.tag === "label").map((l) => "<li>" + kids(l, ctx).trim() + "</li>").join("");
      return (lg ? "<p><b>" + kids(lg, ctx).trim() + "</b></p>" : "") + (opts ? "<ul>" + opts + "</ul>" : "");
    }).join("");
  }
  // MAP: div.lesson-activity-host (Week 4 on): the interactive activity needs the current site's script, so only its
  // static path (details.activity-fallback) comes over, as a details.more, with a pointer to the interactive version
  if (has(n, "lesson-activity-host")) {
    const fb = first(n, (x) => x.tag === "details" && has(x, "activity-fallback"));
    if (!fb) return "";
    const sum = first(fb, (x) => x.tag === "summary");
    const title = sum ? kids(sum, ctx).replace(/\s*·\s*static path\s*$/i, "").replace(/^\s*Required practice\s*·\s*/i, "Required practice: ").trim() : "Required practice";
    return '<details class="more"><summary>' + title + '</summary><div class="more-body">' +
      kids({ children: fb.children.filter((x) => x !== sum) }, ctx) +
      soon("The interactive version of this practice") + "</div></details>";
  }
  // MAP: div.ix-checkpoint (Week 4) is the crash-and-resume simulator, a script of the current site's own
  if (has(n, "ix-checkpoint")) return soon("The crash-and-resume simulator");
  const later = Object.keys(LATER_DEMOS).find((d) => c.includes(d));
  if (later) return soon(escText(LATER_DEMOS[later]));
  // MAP: div.ix-run is the live call, which needs the signed-in backend the new site doesn't have yet. It is left out
  // with no placeholder note (Charles, Dec 3: no "coming to this page" notes on weeks learners open), so the sentence
  // before it in the lesson must read on its own, not introduce the call with a colon.
  if (has(n, "ix-run")) return "";
  if (has(n, "ix-cloud")) {
    return '<div class="ix-cloud">' + kids(n, ctx) + "</div>";
  }
  if (tag === "details" && has(n, "ix-cloud-answer")) {
    const sum = first(n, (x) => x.tag === "summary");
    return '<details class="reveal ix-cloud-answer"><summary class="btn btn-outline">' + (sum ? kids(sum, ctx).trim() : "Show the answer") +
      '</summary><div class="reveal-body">' + kids({ children: n.children.filter((x) => x !== sum) }, ctx) + "</div></details>";
  }
  // MAP: div.w1-table-wrap -> div.table-wrap (keyboard-scrollable region)
  if (has(n, "w1-table-wrap")) {
    return '<div class="table-wrap" role="region" tabindex="0" aria-label="' + escAttr(n.attrs["aria-label"] || "Table; scroll sideways if needed") + '">' + kids(n, ctx) + "</div>";
  }
  if (has(n, "ma-k")) return "<h4>" + kids(n, ctx).trim() + "</h4>";
  if (tag === "h2" || tag === "h1") return "<h3>" + kids(n, ctx).trim() + "</h3>";
  if (tag === "h5" || tag === "h6") return "<h4>" + kids(n, ctx).trim() + "</h4>";
  if (tag === "a") {
    const href = rebase(n.attrs.href, ctx);
    return href ? '<a href="' + escAttr(href) + '">' + kids(n, ctx) + "</a>" : kids(n, ctx);
  }
  if (tag === "span") {
    const keep = c.filter((k) => k === "src" || k === "nowrap");
    return keep.length ? '<span class="' + keep.join(" ") + '">' + kids(n, ctx) + "</span>" : kids(n, ctx);
  }
  if (tag === "p" && has(n, "ix-cloud-q")) return '<p class="ix-cloud-q">' + kids(n, ctx).trim() + "</p>";
  if (tag === "ol" && has(n, "ix-cloud-options")) return '<ol class="ix-cloud-options">' + kids(n, ctx) + "</ol>";
  if (tag === "pre") return "<pre>" + escText(textOf(n)).replace(/\s+$/, "") + "</pre>";
  if (KEEP.has(tag)) {
    const at = (KEEP_ATTR[tag] || []).filter((a) => n.attrs[a] !== undefined)
      .map((a) => " " + a + (n.attrs[a] === "" && a.startsWith("data-correct") ? "" : '="' + escAttr(n.attrs[a]) + '"')).join("");
    if (VOID.has(tag)) return "<" + tag + at + ">";
    return "<" + tag + at + ">" + kids(n, ctx) + "</" + tag + ">";
  }
  return kids(n, ctx); // any other wrapper (div, section, summary...): keep the content, drop the wrapper
}
// demo questions and answers are HTML the demo shows with innerHTML: let only inline tags through
function inlineClean(html, ctx) {
  const walk = (n) => {
    if (n.text !== undefined) return n.text.replace(/\s+/g, " ");
    if (INLINE.has(n.tag) && n.tag !== "a" && n.tag !== "span") return n.tag === "br" ? "<br>" : "<" + n.tag + ">" + n.children.map(walk).join("") + "</" + n.tag + ">";
    if (n.tag === "a") { const h = rebase(n.attrs.href, ctx); const t = n.children.map(walk).join(""); return h ? '<a href="' + escAttr(h) + '">' + t + "</a>" : t; }
    return RAW.has(n.tag) ? "" : n.children.map(walk).join("");
  };
  return parse(html).children.map(walk).join("").trim();
}
const clean = (nodes, ctx) => kids({ children: nodes }, ctx).replace(/\s+(<\/(p|li|h3|h4|td|th|dd|summary)>)/g, "$1").replace(/(<(p|li|h3|h4|td|th|dd)>)\s+/g, "$1").trim();

/* ---------- reading one lesson ---------- */
function runData(src, name, html) {
  // the data block either closes on a line of its own, or (Week 4 on) sits on one line
  const m = html.match(new RegExp("window\\." + name + "\\s*=\\s*[\\[{][\\s\\S]*?\\n[\\]}];")) ||
    html.match(new RegExp("window\\." + name + "\\s*=\\s*[\\[{].*[\\]}];[ \\t]*$", "m"));
  if (!m) return null;
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(m[0], ctx, { timeout: 1000 });
  return JSON.parse(JSON.stringify(ctx.window[name]));
}

/* opts (optional): data a week keeps in its own script rather than in the page, as Week 5 does
   (assets/js/curriculum-week5.js): { quiz, diagrams, lab: { answer, feedback } }, and depthSteps (see below) */
/* opts.optionalDepth: steps inside a <details class="deep" data-core="optional"> wrapper are optional depth, as the
   current lesson shows them (Week 3 on; Weeks 1 and 2 keep their pages as built). */
function readLesson(html, from, current, opts) {
  opts = opts || {};
  const root = parse(html);
  const modals = {};
  for (const m of all(root, (x) => has(x, "modal-overlay") && x.attrs.id)) modals[m.attrs.id] = m;
  const ctx = { from, modals, lab: opts.lab || null };
  const main = first(root, (x) => x.tag === "main") || root;
  const lede = first(main, (x) => has(x, "lede"));
  const h1 = lede && first(lede, (x) => x.tag === "h1");
  const metaSpans = lede ? first(lede, (x) => has(x, "meta")).children.filter((x) => x.tag === "span") : [];
  const coreMeta = all(main, (x) => has(x, "core30-meta"));
  const summary = lede && first(lede, (x) => has(x, "summary"));

  // reading order: part briefs and steps, as they come
  const seq = [];
  (function walk(n, inOpt) {
    for (const c of n.children || []) {
      if (!c.tag) continue;
      // Week 4 on: a required practice between steps belongs to the step before it
      if (has(c, "lesson-activity-host") && seq.length && seq[seq.length - 1].kind === "step") {
        seq[seq.length - 1].html += clean([c], ctx);
        continue;
      }
      // Week 3 on: a section.source-bridge is a short required brief between steps (a comparison, a lab, a milestone)
      if (c.tag === "section" && has(c, "source-bridge")) {
        const h = first(c, (x) => x.tag === "h2");
        const tagEl = first(c, (x) => has(x, "tag"));
        seq.push({ kind: "bridge", id: (c.attrs["aria-labelledby"] || "").replace(/[^a-z0-9-]/gi, ""), tag: tagEl ? textOf(tagEl).replace(/\s+/g, " ").trim() : "",
          h: h ? clean(h.children, ctx) : "", html: clean(c.children.filter((x) => x !== h), ctx) });
      } else if (has(c, "w1-core-brief")) {
        const h = first(c, (x) => x.tag === "h2");
        seq.push({ kind: "brief", h: h ? clean(h.children, ctx) : "", html: clean(c.children.filter((x) => x !== h), ctx) });
      } else if (has(c, "lesson-activity-host") || c.tag === "figure" && has(c, "fde-diagram")) {
        // a practice or figure between two steps belongs to the step before it
        const last = seq.filter((x) => x.kind === "step").pop();
        if (last) last.html += clean([c], ctx);
      } else if (opts.depthSteps && c.tag === "details" && has(c, "deep") && c.attrs["data-step"] === undefined && seq.some((x) => x.kind === "step")) {
        // opts.depthSteps (Week 5): optional depth blocks after the steps, outside any step, each become a "Go deeper"
        // step on the last part. Off by default, so earlier weeks' pages stay as they were built.
        const last = seq.filter((x) => x.kind === "step").pop();
        const sum = c.children.find((x) => x.tag === "summary");
        seq.push({ kind: "step", part: last.part, step: last.step, optional: true, extra: false, tag: "",
          h: sum ? SUMMARY_TRIM(clean(sum.children, ctx)).replace(/\s*·\s*optional depth\s*$/i, "") : "Go deeper",
          html: clean(c.children.filter((x) => x !== sum), ctx) });
      } else if (has(c, "step") && c.attrs["data-step"] !== undefined) {
        const sum = c.tag === "details" ? c.children.find((x) => x.tag === "summary") : null;
        const tagEl = first(c, (x) => has(x, "tag"));
        const h2 = first(c, (x) => x.tag === "h2");
        const body = (sum ? c.children.filter((x) => x !== sum) : c.children);
        const strip = (nodes) => nodes.map((x) => x.tag && has(x, "w1-optional-body") ? { tag: "div", attrs: {}, children: x.children.filter((y) => y !== h2) } : x).filter((x) => x !== h2);
        seq.push({
          kind: "step", part: +(c.attrs["data-diagram"] || 0), step: +c.attrs["data-step"],
          optional: has(c, "deep") || has(c, "w1-optional") || !!inOpt, extra: has(c, "extra"),
          tag: tagEl ? textOf(tagEl).trim() : "", h: h2 ? clean(h2.children, ctx) : (sum ? SUMMARY_TRIM(clean(sum.children, ctx)) : ""),
          html: clean(strip(body), ctx),
        });
      } else walk(c, inOpt || (opts.optionalDepth && c.tag === "details" && has(c, "deep") && c.attrs["data-core"] === "optional"));
    }
  })(main, false);

  const goals = modals["goals-modal"];
  const listItems = (sel) => goals ? all(goals, sel).flatMap((ul) => ul.children.filter((x) => x.tag === "li").map((li) => clean(li.children, ctx))) : [];
  const deepDives = Object.keys(modals).filter((k) => /^deep-modal/.test(k)).map((k) => {
    const m = modals[k], h = first(m, (x) => x.tag === "h2"), sub = first(m, (x) => has(x, "quiz-sub"));
    const card = first(m, (x) => has(x, "modal-card")) || m;
    return { title: h ? clean(h.children, ctx).replace(/^Deep dive:\s*/i, "") : "Deep dive", meta: sub ? textOf(sub).trim() : "",
      html: clean(card.children.filter((x) => x !== h && x !== sub), ctx) };
  });

  // Week 2 on: the project's step for the day (aside.project-progress) and the milestone close (section.project-closure)
  const prog = first(main, (x) => has(x, "project-progress"));
  const progB = prog && first(prog, (x) => x.tag === "b");
  let progress = prog ? { label: progB ? textOf(progB).replace(/\s+/g, " ").trim() : "Project progress",
    html: clean(prog.children.filter((x) => x !== progB), ctx) } : null;
  // Week 5: the project line is p.project-context in the lede, led by a <strong>
  const pctx = !prog && lede && first(lede, (x) => has(x, "project-context"));
  if (pctx) {
    const lead = first(pctx, (x) => x.tag === "strong" || x.tag === "b");
    progress = { label: lead ? textOf(lead).replace(/\s+/g, " ").replace(/\.\s*$/, "").trim() : "Project",
      html: "<p>" + clean(pctx.children.filter((x) => x !== lead), ctx) + "</p>" };
  }
  const closures = all(main, (x) => has(x, "project-closure")).map((c) => {
    const h = first(c, (x) => x.tag === "h2");
    return { h: h ? clean(h.children, ctx) : "Milestone", html: clean(c.children.filter((x) => x !== h), ctx) };
  });

  let diagrams = runData(html, "DIAGRAMS", html);
  if (!diagrams) { const one = runData(html, "DIAGRAM", html); diagrams = one ? [one] : (opts.diagrams || []); }
  return {
    title: h1 ? textOf(h1).replace(/\s+/g, " ").trim() : "",
    subtitle: metaSpans[1] ? textOf(metaSpans[1]).trim() : "",
    summary: summary ? clean(summary.children, ctx) : "",
    coreMeta: coreMeta.map((s) => ({ cloud: s.attrs["data-cloud"] || "", words: +(s.attrs["data-core-words"] || 0), text: textOf(s).replace(/\s+/g, " ").trim() })),
    seq,
    goals: listItems((x) => has(x, "goals-list")),
    deliverable: listItems((x) => has(x, "deliv-list")),
    deepDives, progress, closures,
    quiz: runData(html, "QUIZ", html) || opts.quiz || null,
    sources: sources(html, from),
    diagrams: diagrams.filter((d) => !/check your understanding/i.test(d.title || "")),
  };
}


/* A "Go deeper" block opens in place under the chapter it belongs to (Charles, Dec 3): it is written into the end of
   its parent chapter's section as a <details class="deep-dive">, never as a step of its own. html must end with the
   parent's </section>; the first deep dive opens a "Go deeper, optional" list, later ones join it. */
function addDeepDive(html, d) {
  const END = "</section>", LIST_END = "</div></section>";
  if (!html.endsWith(END)) throw new Error("a deep dive (" + d.id + ") has no chapter before it");
  const dd = '<details class="deep-dive" id="' + d.id + '" data-fig="' + d.fig + '"><summary><span class="dd-t">' + d.title +
    '</span><span class="dd-m">' + (d.kind || "Go deeper") + ', <span class="num">about ' + d.mins + " min</span></span></summary>" +
    '<div class="dd-body"><div class="prose">' + d.body + "</div>" + (d.extra || "") + "</div></details>";
  const last = html.slice(html.lastIndexOf("<section "));
  if (last.includes('<div class="deeper">')) return html.slice(0, -LIST_END.length) + dd + LIST_END;
  return html.slice(0, -END.length) + '<div class="deeper"><h3 class="deeper-h">Go deeper, optional</h3>' + dd + "</div>" + END;
}

module.exports = { addDeepDive, sources, parse, all, first, has, textOf, decode, escText, escAttr, xf, clean, inlineClean, readLesson };
