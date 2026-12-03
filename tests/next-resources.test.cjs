"use strict";
// Resource pages in next/: checks the shared next-shell test doesn't cover.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = (f) => fs.readFileSync(path.join(__dirname, "..", "next", f), "utf8");

test("News works out today from the learner's clock, not a fixed date", () => {
  const js = read("news.js"), data = read("news-data.js");
  assert.doesNotMatch(data, /NEWS_TODAY/, "news-data.js sets no fixed today");
  assert.doesNotMatch(js, /NEWS_TODAY/);
  assert.match(js, /new Date\(\)/);
  assert.match(js, /function passed\(k\) \{ return daysTo\(k\.date\) < 0; \}/, "a date counts as passed only once it is behind today");
  assert.doesNotMatch(js, /k\.passed/, "the stored passed flag is not used");
});

test("Coding prep writes every problem into the page, each with a new-tab LeetCode link and a data-only row", () => {
  const html = read("coding-prep.html");
  const rows = html.match(/<li class="cd-prob"[^>]*>/g) || [];
  assert.ok(rows.length >= 60, "problem rows are in the page: " + rows.length);
  for (const r of rows) assert.match(r, /data-slug="[a-z0-9-]+" data-n="[^"]+" data-p="[^"]*" data-d="[emh]"/, r);
  const lc = html.match(/<a [^>]*data-lc>/g) || [];
  assert.equal(lc.length, rows.length, "one LeetCode link per row");
  for (const a of lc) assert.match(a, /^<a href="https:\/\/leetcode\.com\/problems\/[a-z0-9-]+\/" target="_blank" rel="noopener" data-lc>$/, a);
  const inline = (html.match(/<script>window\.PR = ([\s\S]*?);<\/script>/) || [])[1];
  assert.ok(inline, "the page keeps its small inline data");
  assert.doesNotMatch(inline, /https?:/, "the inline data carries no addresses");
  assert.match(read("practice.js"), /\$\("#cd-sh-lc", sheet\)\.href = \$\("\[data-lc\]", row\)\.href;/, "the partner takes its link from the row");
});

test("preview pages say so and send learners to the live feature until it is connected here", () => {
  for (const [f, live] of [["ai-interview.html", "../gauntlet.html"], ["coding-prep.html", "../coding-prep.html"], ["survey.html", "../weeks/w01/survey.html"]]) {
    const html = read(f);
    assert.match(html, new RegExp('<p class="sim-banner"><span>[^<]*preview[^<]*</span><a class="btn btn-primary" href="' + live.replace(/\./g, "\\.") + '">'), f);
  }
});
