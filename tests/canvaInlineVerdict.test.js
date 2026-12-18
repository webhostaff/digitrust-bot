'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { inlineVerdict } = require('../services/canvaBot')._test;

const E = 'itskhunmay@gmail.com';

test('V168.15: "already a member" is detected → delivered without re-sending', () => {
  assert.equal(inlineVerdict(E + ' is already a member of your team', E), 'member');
  // even when Canva renders the verdict away from the email
  assert.equal(inlineVerdict('Already a member of your team\nsome chip\n' + E, E), 'member');
  assert.equal(inlineVerdict('ya es miembro ' + E, E), 'member');
});

test('V168.15: a pending invite is detected as "invited", a brand-new email is null (→ invite)', () => {
  assert.equal(inlineVerdict(E + ' has already been invited', E), 'invited');
  assert.equal(inlineVerdict('Invite people to your team. ' + E, E), null, 'new email → no verdict → proceed to invite');
  assert.equal(inlineVerdict('already a member', E), null, 'no email present → null');
});
