'use strict';
/* 🎨 V167.90: "already a member" seen in Canva's invite window; panels per Canva product. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cvp-'));
process.env.DB_PATH = path.join(dir, 'store.db');
const C = require('../services/canvaBot');

test('the invite window text: already a member / already invited / nothing', () => {
  const v = C._test.inlineVerdict;
  assert.equal(v('Invite people to your team\nYour team has 23 people.\nrawandnajat95@gmail.com\nTeam member\nrawandnajat95@gmail.com is already a member of your team\nConfirm and invite', 'RawandNajat95@gmail.com'), 'member');
  assert.equal(v('sara@x.com has already been invited', 'sara@x.com'), 'invited');
  assert.equal(v('Invite people via email sara@x.com Team member', 'sara@x.com'), null);
  assert.equal(v('other@x.com is already a member of your team', 'sara@x.com'), null, 'another address');
});

test('panels per product: own panels only; the others use what is left', () => {
  C.addPanel('Team B'); C.addPanel('Team C');
  const ids = C.panelList().map((p) => p.id);        // main, teamb, teamc
  assert.deepEqual(C.poolFor(5).ids, ids, 'nothing claimed → all');
  C.setProductPanels(9, [ids[2]]);
  assert.deepEqual(C.poolFor(9), { ids: [ids[2]], own: true });
  assert.deepEqual(C.poolFor(5).ids, ids.slice(0, 2), 'the cheap product no longer uses Team C');
  assert.equal(C.isProductMapped(9), true);
  const r = C.newAccountForLogin({ productId: 9 });
  assert.deepEqual(C.productPanels(9), [ids[2], r.id], 'a new account made for the product joins its panels');
  assert.equal(C.activeId(), 'main', 'and does not take over the main panel');
  C.setProductPanels(9, []);
  assert.equal(C.isProductMapped(9), false);
});
