'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'assets/js/trainer-ai-usage.js'), 'utf8');

function load() {
  let api = null;
  const window = { __FDE_AI_USAGE_EXPORT__: (x) => { api = x; } };
  vm.runInNewContext(SRC, { window, document: {}, localStorage: { getItem: () => '' }, location: { hash: '' } });
  return api;
}

const DATE = '2026-12-09';
const row = (over) => Object.assign({
  id: 'a'.repeat(32), name: 'Learner A', cohort: 'DEC-2026', limit: 2.5, customLimit: false, paused: null,
  today: { usd: 2.1, n: 30, byFeature: { coach: { usd: 1.6, n: 20 }, lead: { usd: 0.5, n: 10 } }, flags: { burst: 1 } },
  trend: [{ date: '2026-12-07', usd: 0.6, n: 9 }, { date: '2026-12-08', usd: 1.0, n: 12 }, { date: DATE, usd: 2.1, n: 30 }],
}, over || {});

test('trainer.html loads the AI usage card after the desk scripts', () => {
  const html = fs.readFileSync(path.join(ROOT, 'trainer.html'), 'utf8');
  const at = html.indexOf('assets/js/trainer-ai-usage.js');
  assert.ok(at > html.indexOf('assets/js/trainer-desk.js'), 'loaded after trainer-desk.js');
});

test('the card reads the meter report and uses the unpause and limit routes', () => {
  assert.match(SRC, /"\/trainer\/burn"/);
  assert.match(SRC, /"\/trainer\/burn\/unpause"/);
  assert.match(SRC, /"\/trainer\/burn\/limit"/);
  assert.match(SRC, /card\.id = "ai-usage"/, 'the bell and alert emails link to #ai-usage');
});

test('burn: today against the limit, 7-day spend and today against the usual day', () => {
  const b = load().burn(row(), DATE);
  assert.equal(b.spent, 2.1);
  assert.equal(b.pct, 84);
  assert.equal(b.week, 3.7);
  assert.equal(b.usual, 0.8);
  assert.equal(b.vsUsual, 2.6);
  assert.equal(b.topFeature, 'coach');
  assert.deepEqual(Array.from(b.flags), ['bursts 1']);
  assert.equal(b.paused, '');
});

test('burn: a first day has no usual, and today missing from the trend still counts', () => {
  const b = load().burn(row({ trend: [] }), DATE);
  assert.equal(b.vsUsual, null);
  assert.equal(b.week, 2.1);
});

test('burn: a paused learner reads in words, a missing limit gives no percent', () => {
  const b = load().burn(row({ limit: 0, paused: { reason: 'daily_cap', until: null } }), DATE);
  assert.equal(b.paused, 'daily limit reached');
  assert.equal(b.pct, null);
});

test('rows never echo markup from the server', () => {
  const html = load().rowHtml(row({ name: '<img src=x onerror=alert(1)>', cohort: '"><b>', today: { usd: 1, n: 1, byFeature: { '<script>': { usd: 1, n: 1 } }, flags: {} } }), DATE);
  assert.doesNotMatch(html, /<img|<script|"><b>/);
  assert.match(html, /Lift pause|Set limit/);
});

test('alert lines and errors are plain words', () => {
  const api = load();
  assert.equal(api.eventLine({ type: 'site80', at: '' }).title, "Site at 80% of today's AI ceiling");
  assert.equal(api.eventLine({ type: 'hard', learnerId: 'x', name: 'Learner A' }).who, 'Learner A');
  assert.match(api.errText(503, { error: 'meter_unavailable' }), /meter could not be reached/);
  assert.match(api.errText(500, null), /answered 500/);
  assert.doesNotMatch(api.errText(400, { error: '<b>x</b>' }), /[<>]/);
});

// Direction D look (the locked mockup, folder d/ of the site redesign files): the card uses D's
// components and tokens, scoped to #ai-usage, not the old desk styles.
const CSS = fs.readFileSync(path.join(ROOT, 'assets/css/trainer-ai-usage.css'), 'utf8');

test('trainer.html loads the D stylesheet for the card after the desk styles', () => {
  const html = fs.readFileSync(path.join(ROOT, 'trainer.html'), 'utf8');
  const at = html.indexOf('assets/css/trainer-ai-usage.css');
  assert.ok(at > html.indexOf('assets/css/trainer-desk.css'), 'loaded after trainer-desk.css');
});

test('every card rule is scoped to #ai-usage, so the rest of the desk is untouched', () => {
  const rules = CSS.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map((r) => r.split('{')[0].trim()).filter((sel) => sel && !sel.startsWith('@media') && !sel.startsWith('@'));
  for (const sel of rules) for (const one of sel.split(',')) assert.match(one.trim(), /#ai-usage/, one.trim());
});

test('the D tokens match shell.css in light and dark', () => {
  const light = { '--surface-1': '#ffffff', '--hairline': '#dadee4', '--text': '#1c1e22', '--text-muted': '#555b64', '--healthy': '#246b32', '--degraded': '#a35200', '--fault': '#c22a2a', '--r-panel': '18px' };
  const dark = { '--surface-1': '#202327', '--hairline': '#373b42', '--text': '#f1f3f5', '--text-muted': '#a9afb8', '--healthy': '#63cf78', '--degraded': '#f0a73a', '--fault': '#ff7676' };
  const block = (head) => CSS.slice(CSS.indexOf(head), CSS.indexOf('}', CSS.indexOf(head)));
  const lb = block('#ai-usage {'), db = block('html[data-theme="dark"] #ai-usage {');
  for (const [k, v] of Object.entries(light)) assert.match(lb, new RegExp(k + ': ' + v + ';'), k);
  for (const [k, v] of Object.entries(dark)) assert.match(db, new RegExp(k + ': ' + v + ';'), k);
});

test('the card is built from D parts: card, sub-h, tbl-wrap/rt, worded pace pill, quiet small buttons, audit list', () => {
  assert.match(SRC, /card\.className = "card"/);
  assert.match(SRC, /class=\\"sub-h\\"/);
  assert.match(SRC, /class=\\"tbl-wrap\\"/);
  assert.match(SRC, /class=\\"rt\\"/);
  assert.match(SRC, /class=\\"audit\\"/);
  assert.doesNotMatch(SRC, /tr-msg|tr-err|tr-ov|btn secondary|style=\\"font-size/);
  const html = load().rowHtml(row({ paused: { reason: 'daily_cap', until: null } }), DATE);
  assert.match(html, /<th scope="row"><span class="rname">Learner A<\/span><span class="rco">DEC-2026<\/span><\/th>/);
  assert.match(html, /class="pace" data-tone="fault">Paused: daily limit reached</);
  assert.match(html, /class="btn btn-quiet btn-sm" type="button" data-ai-unpause>Lift pause</);
});

test('status: worded, with D state tones', () => {
  const { burn, status } = load();
  assert.deepEqual({ ...status(burn(row(), DATE)) }, { tone: 'degraded', w: 'Near the limit' });
  assert.deepEqual({ ...status(burn(row({ today: { usd: 0.5, n: 2 } }), DATE)) }, { tone: 'healthy', w: 'Under the limit' });
  assert.deepEqual({ ...status(burn(row({ today: { usd: 3, n: 2 } }), DATE)) }, { tone: 'fault', w: 'At the limit' });
  assert.deepEqual({ ...status(burn(row({ limit: 0 }), DATE)) }, { tone: '', w: 'No limit set' });
  const bar = load().rowHtml(row({ today: { usd: 9, n: 2 } }), DATE);
  assert.match(bar, /width:100%/, 'the bar stops at 100%');
});
