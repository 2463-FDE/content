"use strict";
// Staged redesign shell (next/): theme tokens, accessibility hooks, no outside hosts, no private names.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const dir = path.join(__dirname, "..", "next");
const read = (f) => fs.readFileSync(path.join(dir, f), "utf8");
const { execFileSync } = require("node:child_process");
// every source under next/, including board/, context/ and the tools/ that generate the Day 1 page
const files = fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => /\.(html|css|js|cjs|json|md)$/.test(f));
// pages are the top-level HTML files; tools/ holds templates and parts that only the builder reads
const pages = files.filter((f) => f.endsWith(".html") && !f.includes(path.sep));
const css = read("shell.css");
const mediaBase = JSON.parse(read(path.join("tools", "media.json"))).base || "";

function block(src, startRe) {
  const m = startRe.exec(src);
  assert.ok(m, "missing block " + startRe);
  let i = src.indexOf("{", m.index), depth = 0, j = i;
  for (; j < src.length; j++) {
    if (src[j] === "{") depth++;
    else if (src[j] === "}" && --depth === 0) break;
  }
  return src.slice(i, j + 1);
}
const tokensIn = (s) => new Set((s.match(/--[a-z0-9-]+(?=\s*:)/g) || []));
// Tokens with a literal colour value; an alias such as var(--healthy) follows its source.
const literalTokens = (s) => new Set([...s.matchAll(/(--[a-z0-9-]+)\s*:\s*(?![\s]|var\()[^;]+;/g)].map((m) => m[1]));

test("every colour token on :root is redefined in both dark blocks", () => {
  const rootBlock = block(css, /(^|\n):root\s*\{/);
  const light = tokensIn(rootBlock);
  const sys = tokensIn(block(css, /@media \(prefers-color-scheme: dark\)\s*\{/));
  const tog = tokensIn(block(css, /:root\[data-theme="dark"\]\s*\{/));
  const colour = [...literalTokens(rootBlock)].filter((t) => /^--(bg|surface|hairline|control|text|accent|on-fill|healthy|degraded|fault|advisor)/.test(t));
  assert.ok(colour.length >= 12, "expected colour tokens on :root");
  for (const t of colour) {
    assert.ok(sys.has(t), t + " missing from the system dark block");
    assert.ok(tog.has(t), t + " missing from the theme-switch dark block");
  }
  for (const t of [...sys, ...tog]) assert.ok(light.has(t), t + " has no light value on :root");
});

test("focus, reduced motion and print are handled", () => {
  assert.match(css, /:focus-visible\s*\{[^}]*outline/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /@media print/);
  assert.match(read("ask.css"), /prefers-reduced-motion:\s*reduce/);
});

test("no outside hosts and no network calls beyond same-folder files", () => {
  for (const f of files) {
    // the one outside host allowed is where the day videos are hosted, named in tools/media.json
    const s = read(f).replace(/http:\/\/www\.w3\.org\/[^"']*/g, "").split(mediaBase || "\u0000").join("");
    assert.doesNotMatch(s, /https?:\/\//, f + " names an outside address");
    assert.doesNotMatch(s, /XMLHttpRequest|WebSocket|sendBeacon|EventSource/, f + " opens a network channel");
  }
  // Ask fetches its context file, and, for a signed-in learner, the program's own service, whose address
  // comes only from window.FDE_RUN_URL (../assets/js/roster.js), never from a page.
  const calls = (read("ask.js").match(/fetch\(([^)]*)\)/g) || []);
  for (const c of calls) assert.match(c, /^fetch\((BASE \+ "context\/|RUN \+ path)/, "unexpected fetch: " + c);
  for (const f of ["ask.js", "learner.js"]) assert.match(read(f), /var RUN = String\(window\.FDE_RUN_URL \|\| ""\)/, f + " takes the service address from roster.js");
  const lcalls = (read("learner.js").match(/fetch\(([^)]*)\)/g) || []);
  assert.deepEqual(lcalls.map((c) => c.slice(0, 30)), ['fetch(RUN + "/concept-check", '.slice(0, 30)], "learner.js only sends the day summary");
});

test("no private names in the staged shell", () => {
  const bad = /\bLTI?M\b|LTIMindtree|Mindtree|Revature|\b2463\b|workers\.dev|office\.com/i;
  for (const f of files) assert.doesNotMatch(read(f), bad, f);
});

test("every page has lang, title, skip link, one h1 and the shell", () => {
  assert.ok(pages.length >= 2);
  for (const f of pages) {
    const s = read(f);
    assert.match(s, /<html lang="en">/, f);
    assert.match(s, /<title>[^<]+<\/title>/, f);
    const skip = /class="skip" href="#([\w-]+)"/.exec(s);
    assert.ok(skip, f + " needs a skip link");
    assert.match(s, new RegExp('<main\\b[^>]*\\bid="' + skip[1] + '"'), f + " skip link must land on <main>");
    assert.equal((s.match(/<h1[\s>]/g) || []).length, 1, f + " needs one h1");
    assert.match(s, /href="shell\.css"/, f);
    assert.match(s, /src="shell\.js"/, f);
  }
});

test("search lists only pages that exist in next/", () => {
  const src = read("pages.js");
  const listed = [...src.matchAll(/file:\s*"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(listed.length >= 1);
  for (const f of listed) assert.ok(fs.existsSync(path.join(dir, f)), f + " is listed but missing");
});

test("the Day 1 page and its data match the current lesson (run node next/tools/build-w01d1.cjs)", () => {
  // --check exits 1 when weeks/w01/d1.html changed and the generated files were not rebuilt
  execFileSync(process.execPath, [path.join(dir, "tools", "build-w01d1.cjs"), "--check"], { cwd: path.join(dir, ".."), stdio: "pipe" });
});

test("the Day 1 page keeps its demos native and its live call honest", () => {
  const s = read("w01d1.html");
  assert.match(s, /src="demos\.js"/);
  assert.match(s, /href="demos\.css"/);
  assert.doesNotMatch(s, /interactive\.js|class="ix-run"/, "the live call needs the signed-in backend");
  assert.match(read("w01d1-data.js"), /class=\\"slot-note\\"/);
  const media = JSON.parse(read(path.join("tools", "media.json")));
  if (!media.base) assert.doesNotMatch(s, /dayvideo\.js|<dialog class="dv"/, "no video player until media.json names where the videos are");
  else {
    assert.match(media.base, /^https:\/\/[a-z0-9.-]+\/$/, "media base is one https origin");
    assert.ok(s.includes('src="' + media.base + media.lesson + '"'), "the player plays the day's video from the media host");
    assert.ok(fs.existsSync(path.join(dir, "media", "w01d1-lesson-poster.jpg")), "the poster ships with the page");
  }
});

test("stepping the flow from its play-by-play or the arrow keys brings the Flow tab back", () => {
  const js = read("lesson.js");
  const fn = /function showFlow\(\) \{([\s\S]*?)\n  \}/.exec(js);
  assert.ok(fn, "lesson.js defines showFlow()");
  assert.match(fn[1], /sheetMq\.matches/, "below 1024px the flow already sits in its step, so showFlow leaves the tabs alone");
  assert.match(fn[1], /showTab\("board"/, "showFlow switches to the Flow tab");
  assert.match(js, /closest\("\[data-play\]"\);\s*if \(b && board\) \{ showFlow\(\); board\.goTo/, "a pressed step shows the Flow before it moves the flow");
  assert.match(js, /board\.step\(1\)\) showFlow\(\)/, "the right arrow on the flow step shows the Flow");
  assert.match(js, /board\.step\(-1\)\) showFlow\(\)/, "the left arrow on the flow step shows the Flow");
});

test("Week 1 Days 2 to 5 and Week 2 match their current lessons (run node next/tools/build-lessons.cjs)", () => {
  execFileSync(process.execPath, [path.join(dir, "tools", "build-lessons.cjs"), "--check"], { cwd: path.join(dir, ".."), stdio: "pipe" });
});

test("Days 2 to 5 use the shared templates and carry only clean markup", () => {
  for (const id of ["w01d2", "w01d3", "w01d4", "w01d5"]) {
    const s = read(id + ".html");
    assert.match(s, /src="viz\/stepdiagram\.js"/, id);
    assert.match(s, /src="viz\/walkthrough\.js"/, id);
    assert.doesNotMatch(s, /class="ix-run"|interactive\.js/, id + ": the live call needs the signed-in backend");
    const steps = s.slice(s.indexOf('<div class="steps"'), s.indexOf("</main>"));
    assert.doesNotMatch(steps, /\son[a-z]+=|\sstyle=|<script|<iframe|javascript:/i, id + ": lesson content is cleaned");
    assert.match(read(id + "-data.js"), /"viz":"diagram"/, id);
    for (const m of read(id + "-data.js").matchAll(/"spec":"([^"]+)"/g)) {
      assert.match(m[1], /^\.\/board\/specs\/[a-z0-9-]+\.js$/, id + ": the flow loads from next/board/specs/");
      assert.ok(fs.existsSync(path.join(dir, m[1])), id + ": " + m[1] + " exists");
    }
  }
});

test("Week 2 uses the shared templates, the retrieval demos and the week's one flow", () => {
  for (const [id, start] of [["w02d1", "ingest"], ["w02d2", "dims"], ["w02d3", "hybrid"], ["w02d4", "faith"], ["w02d5", "harness"]]) {
    const s = read(id + ".html");
    for (const f of ["stepdiagram", "walkthrough", "rag"]) assert.match(s, new RegExp('src="viz/' + f + '\\.js"'), id + " loads viz/" + f);
    assert.doesNotMatch(s, /interactive-rag\.js|FDE_RAG_URL|rag-live/, id + ": no live search from a lesson");
    assert.match(s, /class="ix-(chunk|sim|retrieve|dims|precision|faith|ragas)"/, id + " keeps its retrieval demos");
    const steps = s.slice(s.indexOf('<div class="steps"'), s.indexOf("</main>"));
    assert.doesNotMatch(steps, /\son[a-z]+=|\sstyle=|<script|<iframe|javascript:/i, id + ": lesson content is cleaned");
    const data = read(id + "-data.js");
    assert.match(data, /"spec":"\.\/board\/specs\/w02-rag-pipeline\.js"/, id);
    assert.match(data, new RegExp('"start":"' + start + '"'), id + " opens the flow on its own run");
  }
  assert.match(read("w01d5.html"), /href="w02d1\.html"/, "Week 1 Day 5 leads to the new Week 2 Day 1");
});

test("Week 4 uses the shared templates and the week's one flow, and keeps only the static practice", () => {
  for (const [id, start] of [["w04d1", "handoff"], ["w04d2", "resume"], ["w04d3", "port"], ["w04d4", "fanout"], ["w04d5", "defend"]]) {
    const s = read(id + ".html");
    for (const f of ["stepdiagram", "walkthrough"]) assert.match(s, new RegExp('src="viz/' + f + '\\.js"'), id + " loads viz/" + f);
    assert.doesNotMatch(s, /lesson-activities\.js|interactive-w4-checkpoint\.js|lesson-activity-host|activity-fallback|core-practice/, id + ": the current site's activities stay there");
    const reading = s.slice(s.indexOf('<div class="steps"'), s.indexOf('id="board"'));
    assert.doesNotMatch(reading, /<fieldset|<input|<label/, id + ": the reading's practice is static text, not a form");
    assert.match(s, /<summary>Required practice: [^<]+<\/summary>/, id + " keeps its required practice as a static path");
    assert.doesNotMatch(s, /2463/, id + ": the program is the FDE program");
    const steps = s.slice(s.indexOf('<div class="steps"'), s.indexOf("</main>"));
    assert.doesNotMatch(steps, /\son[a-z]+=|\sstyle=|<script|<iframe|javascript:/i, id + ": lesson content is cleaned");
    assert.doesNotMatch(steps, /Historical pacing label|GraphRAG End-to-End|former knowledge-graph lesson/, id + ": the old Week 5 bridge stays on the current lesson");
    const data = read(id + "-data.js");
    assert.match(data, /"viz":"diagram"/, id + " has its step diagram");
    assert.match(data, /"spec":"\.\/board\/specs\/w04-multi-agent-triage\.js"/, id);
    assert.match(data, new RegExp('"start":"' + start + '"'), id + " opens the flow on its own run");
    assert.match(data, /"phase":"Agentic Systems"/, id);
    assert.match(data, /"project":"Juniper Vale Mutual Loss Desk, solo, Weeks 1 to 5"/, id);
    assert.ok(/window\.QUIZ = \{/.test(data) && JSON.parse(data.match(/window\.QUIZ = (\{.*\});/)[1]).questions.length >= 5, id + " keeps its check");
  }
  // Days 1 and 2 keep their optional depth outside Core 30
  for (const id of ["w04d1", "w04d2"]) assert.match(read(id + ".html"), /class="step deep"/, id);
  assert.match(read("w04d2.html"), /crash-and-resume simulator stays on/, "the Day 2 simulator points to the current lesson");
  assert.match(read("w04d5.html"), /class="next" href="w05d1\.html"/, "Week 4 Day 5 leads to Week 5 Day 1");
});

test("every flow spec builds without errors, and each Week 2 start run exists", async () => {
  const core = await import(path.join(dir, "board", "flow3d-core.js"));
  for (const f of fs.readdirSync(path.join(dir, "board", "specs")).filter((f) => /\.js$/.test(f))) {
    const spec = (await import(path.join(dir, "board", "specs", f))).default;
    const m = core.buildModel(spec);
    assert.deepEqual(m.errors, [], f);
    if (f === "w02-rag-pipeline.js") for (const s of ["ingest", "dims", "hybrid", "faith", "harness"]) assert.ok(m.scenarios.some((x) => x.id === s), s);
    if (f === "w04-multi-agent-triage.js") for (const s of ["handoff", "resume", "port", "fanout", "defend"]) assert.ok(m.scenarios.some((x) => x.id === s), s);
  }
});

test("every visual is in the template registry with a decision", () => {
  const reg = JSON.parse(read(path.join("viz", "registry.json")));
  assert.ok(reg.components.length >= 10);
  for (const c of reg.components) {
    assert.match(c.decision, /^(template|one-off)$/, c.id);
    for (const k of ["shows", "inputs"]) assert.ok(c[k], c.id + " needs " + k);
    assert.ok(Array.isArray(c.used_in) && Array.isArray(c.could_apply), c.id);
    if (c.decision === "one-off") assert.ok(c.why_one_off, c.id + " says why it is a one-off");
    for (const f of c.files) assert.ok(fs.existsSync(path.join(dir, "..", f)), c.id + ": " + f + " is missing");
  }
  for (const f of fs.readdirSync(path.join(dir, "viz")).filter((f) => /\.js$/.test(f))) {
    assert.ok(reg.components.some((c) => c.files.includes("next/viz/" + f)), "viz/" + f + " is not in the registry");
  }
});
