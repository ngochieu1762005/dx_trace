// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {dossier, labCases, matchingLots, openLab, runLabAction} from '../lib/warehouse-lab.mjs';

test('guest lookup includes accented product names, shared barcodes and empty results', () => {
  const {state} = openLab();
  assert.equal(matchingLots(state, '').length,state.lots.length);
  assert.ok(matchingLots(state,' dau tay da lat ').some(l => l.code === labCases.review));
  const {barcode} = state.lots.find(l => l.code === labCases.review);
  assert.equal(matchingLots(state,barcode).length,4);
  assert.equal(matchingLots(state,'missing-lot').length,0);
});

test('three simulated readings trigger the Core dispatch rule only in this practice session', () => {
  const code = labCases.sensor;
  let session = openLab();
  assert.equal(runLabAction(session,code,'dispatch','warehouse'),session);
  for (let i=0;i<2;i++) session=runLabAction(session,code,'sample','warehouse');
  assert.equal(dossier(session,code).incident,undefined);
  session=runLabAction(session,code,'sample','warehouse');
  assert.equal(dossier(session,code).lot.status,'quarantine');
  assert.equal(dossier(session,code).incident.synthetic,true);
  assert.throws(()=>runLabAction(session,code,'dispatch','warehouse'),{status:409});
  assert.equal(dossier(openLab(),code).lot.status,'active');
});

test('a manager can approve the quarantined lot, staff cannot', () => {
  const session = openLab(), code = labCases.review;
  assert.throws(()=>runLabAction(session,code,'approve','warehouse'),{status:403});
  assert.equal(dossier(session,code).incident.status,'pending');
  const approved = runLabAction(session,code,'approve','manager');
  assert.equal(dossier(approved,code).incident.status,'approved');
});

test('33 outstanding boxes and a separate reservation must be reconciled before closure', () => {
  let session = openLab();
  const code = labCases.returns, record = dossier(session,code);
  assert.deepEqual(record.impact.total,{sent:50,received:17,outstanding:33,reserved:12});
  assert.throws(()=>runLabAction(session,code,'close','manager'),{status:409});
  for (const shipment of record.shipments.filter(sh=>sh.status === 'delivered')) {
    session = runLabAction(session,code,'return','warehouse',shipment.id);
  }
  assert.throws(()=>runLabAction(session,code,'close','manager'),{status:409});
  const held=record.shipments.find(sh=>sh.status==='reserved');
  session=runLabAction(session,code,'cancel','warehouse',held.id);
  assert.throws(()=>runLabAction(session,code,'close','warehouse'),{status:403});
  session=runLabAction(session,code,'close','manager');
  const closed=dossier(session,code);
  assert.equal(closed.incident.status,'closed');
  assert.deepEqual(closed.impact.total,{sent:50,received:50,outstanding:0,reserved:0});
  assert.throws(()=>runLabAction(session,code,'dispatch','warehouse'),{status:409});
});
