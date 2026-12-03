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

// Runs news.js against one week of news-data.js with a bare stand-in for the page, and returns the cards' HTML.
function renderNewsWeek(week) {
  const vm = require("node:vm");
  const els = {};
  const el = (k) => els[k] || (els[k] = {
    innerHTML: "", textContent: "", hidden: false, value: "",
    querySelector: (s) => el(k + " " + s), querySelectorAll: () => [],
    addEventListener() {}, setAttribute() {}, getAttribute: () => "", closest: () => null, focus() {},
  });
  const ctx = { window: { NEWS: [week], PAGES: [], WEEKS: [] }, document: { getElementById: (id) => el("#" + id) }, URL, Date, Math, String, JSON };
  ctx.window.window = ctx.window;
  vm.runInNewContext("var window = this.window, document = this.document;\n" + read("news.js"), ctx);
  return el("#nw #nw-lead").innerHTML + el("#nw #nw-list").innerHTML;
}

test("News links each story to its article only when it has a safe https source, in a new tab; no dead # links", () => {
  const js = read("news.js"), html = read("news.html");
  assert.doesNotMatch(js, /href="#"|data-read|nw-toast/, "no placeholder Read link or its note");
  assert.doesNotMatch(html, /nw-toast/);
  const ctx = {}; require("node:vm").runInNewContext(read("news-data.js"), (ctx.window = ctx, ctx));
  let linked = 0, unlinked = 0;
  for (const week of ctx.NEWS) {
    const out = renderNewsWeek(week);
    assert.doesNotMatch(out, /href="#"/, week.week + " has a dead link");
    for (const a of out.match(/<a [^>]*>/g) || []) {
      if (!/href="https?:/.test(a)) continue;
      assert.match(a, /^<a (class="[^"]*" )?href="https:\/\/[^"\s]+" target="_blank" rel="noopener"( aria-label="[^"]*")?>$/, a);
    }
    for (const it of week.items.filter((x) => !x.superseded)) {
      const u = it.sources[0] && it.sources[0].url;
      if (u) {
        assert.match(u, /^https:\/\/[^\s@"]+$/, it.id + " source url");
        assert.ok(out.includes('href="' + new URL(u).href.replace(/&/g, "&amp;") + '"'), it.id + " is shown without its link");
        linked++;
      } else unlinked++;
    }
  }
  assert.ok(linked >= 20 && unlinked >= 1, "stories with and without a source link: " + linked + ", " + unlinked);
  // a story without a source shows its headline as text and no Read link
  const bare = renderNewsWeek({ week: "2026-W01", from: "2026-01-05", to: "2026-01-11", items: [{ id: "x", section: "dev", badge: "fyi", published: "2026-01-06",
    headline: "Plain story", summary: "A story. More.", tags: [], dates: [], sources: [{ org: "Org", title: "t", kind: "primary" }, { org: "B", title: "b", kind: "primary", url: "https://b.example/x" }], superseded: null, flags: [], links: [] },
    { id: "y", section: "dev", badge: "fyi", published: "2026-01-06", headline: "Odd story", summary: "Another. More.", tags: [], dates: [],
    sources: [{ org: "Org", title: "t", kind: "primary", url: "javascript:alert(1)" }], superseded: null, flags: [], links: [] }] });
  assert.doesNotMatch(bare, /<a [^>]*href=/, "no link without a safe first source: " + bare);
  assert.doesNotMatch(bare, /Read (article|on)/);
});

test("every resource page in next/ shows the signed-in badge (learner.js after shell.js)", () => {
  for (const f of ["news.html", "atlas.html", "certifications.html", "alt-research.html", "alt-research-example.html", "delivery-track.html", "estimating-delivery.html", "fde-insights.html"]) {
    assert.match(read(f), /<script src="shell\.js"><\/script>\s*<script src="learner\.js"><\/script>/, f);
    assert.match(read(f), /<link rel="stylesheet" href="learner\.css">/, f + " styles the badge");
  }
});
