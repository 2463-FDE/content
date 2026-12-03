'use strict';
// A signed-in trainer or owner must not be shown the sign-in card again; only a
// visitor with no saved identity is.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'assets/js/auth.js'), 'utf8');

function el() {
  return {
    className: '', children: [], style: {}, classList: { add() {} },
    setAttribute() {}, removeAttribute() {}, getAttribute() { return null; }, addEventListener() {},
    appendChild(c) { this.children.push(c); return c; }, append() {}, replaceChildren() {}, insertBefore() {},
    querySelector() { return el(); }, querySelectorAll() { return []; }, focus() {},
  };
}

function boot(identity) {
  const store = new Map();
  if (identity) store.set('fde_identity', JSON.stringify(identity));
  const appended = [];
  let ready = null;
  const body = el();
  body.appendChild = (c) => { appended.push(c); return c; };
  body.classList = { add() {} };
  body.hasAttribute = () => false;
  body.children = [];
  const document = {
    currentScript: null, body, head: el(),
    addEventListener(ev, fn) { if (ev === 'DOMContentLoaded') ready = fn; },
    querySelector() { return null; }, querySelectorAll() { return []; },
    getElementById() { return null; }, createElement: () => el(),
  };
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k),
  };
  const window = { FDE_RUN_URL: '' };
  vm.runInNewContext(SRC, { window, document, localStorage, location: { pathname: '/', reload() {} }, URL, setTimeout: () => 0, Promise, console });
  ready();
  return appended.filter((n) => n.className === 'login-overlay').length;
}

test('no saved identity: the sign-in card shows', () => {
  assert.equal(boot(null), 1);
});

test('signed-in learner: no sign-in card', () => {
  assert.equal(boot({ code: 'x', name: 'Ada', role: 'learner' }), 0);
});

test('signed-in trainer or owner: no sign-in card (regression)', () => {
  assert.equal(boot({ code: 'x', name: 'Charles', role: 'trainer' }), 0);
});
