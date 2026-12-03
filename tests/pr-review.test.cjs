'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
require('../assets/js/pr-review.js');

const rv = globalThis.FDEReview._test;

test('review text from Codex and PR titles is escaped, and only GitHub links render', () => {
  const html = rv.findingsHTML({ findings: [{ severity: 'major', category: 'issue', title: '<img src=x onerror=alert(1)>', path: 'a"b.py', line: 3 }] }, 3);
  assert.ok(!html.includes('<img'));
  assert.ok(html.includes('&lt;img'));
  assert.ok(html.includes('a&quot;b.py:3'));
  assert.equal(rv.safeUrl('javascript:alert(1)'), '');
  assert.equal(rv.safeUrl('https://evil.example/pull/1'), '');
  assert.equal(rv.safeUrl('https://github.com/fde-program/AB-x/pull/4'), 'https://github.com/fde-program/AB-x/pull/4');
  assert.equal(rv.repoUrl('fde-program/AB-x'), 'https://github.com/fde-program/AB-x');
  assert.equal(rv.repoUrl('../x'), '');
  const line = rv.runLine({ pr: 4, prUrl: 'javascript:x', kind: 'main', label: 'required', status: 'completed', verdict: 'ready' });
  assert.ok(!line.includes('href'));
});

test('majors sort first, scope creep is labelled, and the list is capped', () => {
  const html = rv.findingsHTML({ findings: [
    { severity: 'minor', category: 'issue', title: 'nit' },
    { severity: 'minor', category: 'scope', title: 'dashboard' },
    { severity: 'major', category: 'issue', title: 'budget skipped' },
    { severity: 'minor', category: 'issue', title: 'naming' },
  ] }, 2);
  assert.ok(html.indexOf('budget skipped') < html.indexOf('nit'));
  assert.ok(!html.includes('dashboard') || html.includes('Scope creep'));
  assert.ok(html.includes('2 more on the PR'));
});

test('run status reads as the learner would act on it', () => {
  assert.equal(rv.statusWord({ status: 'completed', verdict: 'fix_first', counts: { major: 2 } }).w, 'Fix first: 2 major');
  assert.equal(rv.statusWord({ status: 'completed', verdict: 'ready' }).w, 'Ready');
  assert.equal(rv.statusWord({ status: 'dispatched' }).w, 'Codex is reviewing');
  assert.equal(rv.statusWord({ status: 'no_response' }).w, 'No answer from Codex, not counted');
  assert.match(rv.why({ data: { error: 'cap_reached' } }), /used up/);
  assert.match(rv.why({ data: { error: 'something_new' } }), /didn't work/);
});
