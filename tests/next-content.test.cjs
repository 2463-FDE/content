/* The rewritten lessons' words fit the new design: next/tools/content-check.cjs holds the rules.
   Only rewritten days (a note in next/tools/rewritten/) fail here; the rest are reported by `node next/tools/content-check.cjs`. */
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const check = require("../next/tools/content-check.cjs");

test("content check runs on every lesson page", () => {
  for (const id of check.lessonIds()) {
    const r = check.checkDay(id);
    assert.ok(r.stats.chapters > 0, id + ": no required chapters found");
  }
});

for (const id of check.REWRITTEN) {
  test(id + ": rewritten text fits the new design", () => {
    const r = check.checkDay(id);
    assert.deepStrictEqual(r.errors, [], id + " has content errors:\n" + r.errors.join("\n"));
  });
}
