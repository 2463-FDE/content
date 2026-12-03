"use strict";
// The sign-in card that auth.js draws on every page names the program the way the site does.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("the sign-in card says FDE program, not 2463", () => {
  const js = fs.readFileSync(path.join(__dirname, "..", "assets", "js", "auth.js"), "utf8");
  assert.match(js, /'<div class="lc-brand">FDE program<\/div>'/);
  assert.doesNotMatch(js, /2463/);
});
