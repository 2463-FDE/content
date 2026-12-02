"use strict";
// Staged redesign shell (next/): theme tokens, accessibility hooks, no outside hosts, no private names.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const dir = path.join(__dirname, "..", "next");
const read = (f) => fs.readFileSync(path.join(dir, f), "utf8");
const files = fs.readdirSync(dir).filter((f) => /\.(html|css|js|md)$/.test(f));
const css = read("shell.css");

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
    const s = read(f).replace(/http:\/\/www\.w3\.org\/[^"']*/g, "");
    assert.doesNotMatch(s, /https?:\/\//, f + " names an outside address");
    assert.doesNotMatch(s, /XMLHttpRequest|WebSocket|sendBeacon|EventSource/, f + " opens a network channel");
  }
  const calls = (read("ask.js").match(/fetch\(([^)]*)\)/g) || []);
  for (const c of calls) assert.match(c, /^fetch\(BASE \+ "context\//, "unexpected fetch: " + c);
});

test("no private names in the staged shell", () => {
  const bad = /\bLTI?M\b|LTIMindtree|Mindtree|Revature|\b2463\b|workers\.dev|office\.com/i;
  for (const f of files) assert.doesNotMatch(read(f), bad, f);
});

test("every page has lang, title, skip link, one h1 and the shell", () => {
  const pages = files.filter((f) => f.endsWith(".html"));
  assert.ok(pages.length >= 1);
  for (const f of pages) {
    const s = read(f);
    assert.match(s, /<html lang="en">/, f);
    assert.match(s, /<title>[^<]+<\/title>/, f);
    assert.match(s, /class="skip" href="#main"/, f);
    assert.match(s, /<main id="main"/, f);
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
