'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
require('../assets/js/trainer-desk.js');

const desk = globalThis.FDETrainerDesk._test;

test('lesson schedule skips weekends and cohort holidays', () => {
  const sch = desk.schedule('2026-11-23', ['2026-11-26']);
  assert.equal(sch.length, 50);
  assert.deepEqual(sch.slice(0, 5), ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-27', '2026-11-30']);
  assert.ok(sch.every((d) => { const w = new Date(d + 'T12:00:00').getDay(); return w !== 0 && w !== 6; }));
});

test('pace marks inactive, behind, on pace and ahead from furthest day and last activity', () => {
  const sch = desk.schedule('2026-11-23', ['2026-11-26']);
  desk.state.today = '2026-12-03';
  const t = desk.todayDay(sch);
  assert.equal(t, 8);
  assert.equal(desk.pace({ furthestDay: 8, lastActive: '2026-12-03' }, sch, t).k, 'on');
  assert.equal(desk.pace({ furthestDay: 10, lastActive: '2026-12-03' }, sch, t).k, 'ahead');
  assert.equal(desk.pace({ furthestDay: 5, lastActive: '2026-12-03' }, sch, t).k, 'behind');
  const gone = desk.pace({ furthestDay: 6, lastActive: '2026-12-01' }, sch, t);
  assert.equal(gone.k, 'stuck');
  assert.equal(gone.gone, 2);
  assert.equal(desk.pace({ furthestDay: 0, lastActive: null }, sch, t).w, 'Not started');
});

test('weeks map to the six program sections', () => {
  assert.equal(desk.sectionOf(1).name, 'Foundation AI Engineering');
  assert.equal(desk.sectionOf(5).name, 'Agentic Systems');
  assert.equal(desk.sectionOf(7).name, 'Production AI Systems');
  assert.equal(desk.sectionOf(8).name, 'AI Observability');
  assert.equal(desk.sectionOf(9).name, 'Production and Security');
  assert.equal(desk.sectionOf(10).name, 'Delivery and Handover');
});
