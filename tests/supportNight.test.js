'use strict';
/* 🌙 Support night mode: 00:00–08:00 Tunis, one answer per night. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'night-')), 'store.db');
const queries = require('../database/queries');
const N = require('../services/supportNight');

// Tunis is UTC+1 all year
const at = (utc) => new Date(utc);

test('window 00:00–08:00 Tunis', () => {
  assert.equal(N.isNight(at('2026-12-06T23:30:00Z')), true);   // 00:30 Tunis
  assert.equal(N.isNight(at('2026-12-07T06:59:00Z')), true);   // 07:59
  assert.equal(N.isNight(at('2026-12-07T07:00:00Z')), false);  // 08:00
  assert.equal(N.isNight(at('2026-12-06T22:59:00Z')), false);  // 23:59
});

test('one automatic answer per customer per night', () => {
  assert.equal(N.firstTonight(11, at('2026-12-06T23:30:00Z')), true);
  assert.equal(N.firstTonight(11, at('2026-12-07T03:00:00Z')), false);
  assert.equal(N.firstTonight(12, at('2026-12-07T03:00:00Z')), true);
  assert.equal(N.nightCount('2026-12-07'), 2);
  assert.equal(N.firstTonight(11, at('2026-12-07T23:30:00Z')), true);   // next night
});

test('custom hours across midnight, OFF switch, custom text', () => {
  queries.setSetting('support_night_from', '23:00'); queries.setSetting('support_night_to', '07:00');
  assert.equal(N.isNight(at('2026-12-06T22:10:00Z')), true);   // 23:10 Tunis
  assert.equal(N.nightKey(at('2026-12-06T22:10:00Z')), '2026-12-07');
  assert.match(N.message(), /23:00/);
  queries.setSetting('support_night_on', '0');
  assert.equal(N.isNight(at('2026-12-06T23:30:00Z')), false);
  queries.setSetting('support_night_message', 'Back at 8');
  assert.equal(N.message(), 'Back at 8');
});
