'use strict';
/* 🅰️ V167.91: Autodesk invites — result reading, which products, panels. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
process.env.DB_PATH = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'adsk-')), 'store.db');
const A = require('../services/autodeskBot');

test('what Autodesk says after Send invite', () => {
  const v = A._test.verdict;
  assert.equal(v('Invitation sent to sara@x.com', 'sara@x.com'), 'sent');
  assert.equal(v('Invite sent. We have sent an invitation to the email address.', 'a@b.c'), 'sent');
  assert.equal(v('This user already exists in your team', 'a@b.c'), 'exists');
  assert.equal(v('3ds Max 0 of 250 seats available AutoCAD 0 of 250 seats available', 'a@b.c'), 'noseats');
  assert.equal(v('3ds Max 238 of 250 seats available', 'a@b.c'), null);
});

test('Autodesk products: by name, or added by hand', () => {
  assert.equal(A.isAutodeskProduct({ id: 1, title: 'Autodesk All Apps 1 Year' }), true);
  assert.equal(A.isAutodeskProduct({ id: 2, title: 'AutoCAD 2026' }), true);
  assert.equal(A.isAutodeskProduct({ id: 3, title: 'Canva Pro' }), false);
  A.setProduct(3, true); assert.equal(A.isAutodeskProduct({ id: 3, title: 'Canva Pro' }), true);
  A.setProduct(3, false); assert.equal(A.isAutodeskProduct({ id: 3, title: 'Canva Pro' }), false);
});

test('panels: add, no cookies → not used, remove', async () => {
  const r = A.addPanel('');
  assert.equal(r.name, 'Autodesk 1');
  assert.equal(A.panelsStatus()[0].logged_in, false);
  A.removePanel(r.id);
  assert.equal(A.panelList().length, 0);
});

test('two Cookie-Editor exports pasted one after the other are merged', () => {
  const C = require('../services/canvaBot');
  const a = JSON.stringify([{ name: 'm', value: '1', domain: 'manage.autodesk.com', path: '/' }]);
  const b = JSON.stringify([{ name: 'sso', value: '2', domain: '.accounts.autodesk.com', path: '/' }, { name: 'x', value: '3', domain: '.google.com' }]);
  const st = C.parseSessionText(a + '\n' + b, 'autodesk.com');
  assert.deepEqual(st.cookies.map((c) => c.name), ['m', 'sso']);
});
