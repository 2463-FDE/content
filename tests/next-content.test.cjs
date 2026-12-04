/* The rewritten lessons' words fit the new design: next/tools/content-check.cjs holds the rules.
   Only rewritten days (a note in next/tools/rewritten/) fail here; the rest are reported by `node next/tools/content-check.cjs`. */
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const check = require("../next/tools/content-check.cjs");

test("AC-CHECK-1: content check runs on every lesson page", () => {
  for (const id of check.lessonIds()) {
    const r = check.checkDay(id);
    assert.ok(r.stats.chapters > 0, id + ": no required chapters found");
  }
});

for (const id of check.REWRITTEN) {
  test("AC-CHECK-2: " + id + " (rewritten) has 0 content-check errors: chapter size, one click to go deeper, quiz counts", () => {
    const r = check.checkDay(id);
    assert.deepStrictEqual(r.errors, [], id + " has content errors:\n" + r.errors.join("\n"));
  });
}

test("AC-CHECK-3: one click to go deeper: a chapter's deep dives and collapsed blocks become one Go deeper, open inside", () => {
  const lib = require("../next/tools/lesson-lib.cjs");
  const dd = (id, t) => '<details class="deep-dive" id="' + id + '" data-fig="1.2"><summary><span class="dd-t">' + t +
    '</span><span class="dd-m">Go deeper, <span class="num">about 2 min</span></span></summary><div class="dd-body"><div class="prose"><p>' + t +
    ' body.</p><details class="more"><summary>Inner</summary><div class="more-body"><p>Inner text.</p></div></details></div></div></details>';
  const html = '<section class="step core" id="ch" data-fig="1.1" data-path aria-labelledby="ch-h"><h2 id="ch-h" class="step-h">Ch</h2>' +
    '<div class="prose"><p>Text.</p><details class="more"><summary>Deeper practice: try it</summary><div class="more-body"><div class="ix-spot" data-q="Q"></div></div></details>' +
    '<details class="reveal"><summary>Reveal</summary><div>A</div></details></div>' +
    '<div class="deeper"><h3 class="deeper-h">Go deeper, optional</h3>' + dd("a", "Alpha") + dd("b", "Beta") + "</div></section>";
  const out = lib.oneClick(html);
  assert.strictEqual((out.match(/<details class="deep-dive"/g) || []).length, 1, "one Go deeper");
  assert.strictEqual((out.match(/<details class="more"/g) || []).length, 0, "nothing collapses inside it, nothing else to open in the chapter");
  assert.match(out, /<details class="reveal">/, "an answer reveal stays");
  assert.match(out, /<details class="deep-dive" id="a"/, "the first topic keeps its id on the Go deeper");
  assert.match(out, /<h3 class="dd-sub" id="b">Beta<\/h3>/, "later topics keep theirs on their heading");
  assert.match(out, /Go deeper, 3 topics/);
  assert.match(out, /class="ix-spot"/, "the practice moved, not dropped");
  assert.ok(out.indexOf("Alpha body") < out.indexOf("ix-spot"), "deep dives first, then the chapter's practice");
});
