/* SPDX-FileCopyrightText: 2026 DX-TRACE contributors
 * SPDX-License-Identifier: MIT
 * DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {initial, apply} from '../lib/domain.mjs';
import {addTrainingDocuments} from '../lib/training-documents.mjs';
import {seedDemo, expandTraining, TRAINING_EDITION} from '../lib/demo.mjs';
import {recallImpact} from '../lib/impact.mjs';
import {resolveScan} from '../lib/scan.mjs';

const now = '2026-05-02T01:00:00.000Z';
test('training network reconciles lot, shipment, incident and sensor histories', () => {
  const state = seedDemo(initial(), now);
  assert.deepEqual([state.lots.length, state.shipments.length, state.partners.length,
    state.devices.length, state.readings.length, state.incidents.length, state.documents.length], [71,214,22,17,344,4,18]);
  for (const table of ['lots','partners','shipments','readings','incidents','events','devices','documents']) {
    const ids = state[table].map(row => row.id);
    assert.equal(new Set(ids).size, ids.length, table);
  }
  for (const lot of state.lots.filter(row => row.id.startsWith('NET-'))) {
    const shipments = state.shipments.filter(sh => sh.lot === lot.id);
    assert.equal(shipments.length, 3);
    assert.ok(state.partners.find(p => p.id === lot.supplier && p.kind === 'supplier'));
    assert.ok(shipments.every(sh => sh.created >= lot.created && sh.updated >= sh.created && sh.updated <= now));
    assert.ok(lot.min_temp < lot.max_temp);
    assert.equal(state.lots.filter(row => row.barcode === lot.barcode).length, 4);
    assert.ok(resolveScan(lot.barcode, state.lots, '').query);
  }
  for (const sample of state.readings) {
    const sensor = state.devices.find(device => device.id === sample.device);
    assert.equal(sensor.lot, sample.lot);
    assert.ok(sensor.created <= sample.recorded && sample.recorded <= now);
  }
  assert.equal(recallImpact(state, 'DX-LOT-SUA-005').total.outstanding, 33);
  const closed = recallImpact(state, 'NET-LOT-TOM-102');
  assert.ok(closed.fullyReconciled && closed.total.received > 0);
  assert.equal(state.incidents.find(i => i.lot === closed.lot).status, 'closed');
  assert.equal(state.lots.find(l => l.code === 'DAU-101').status, 'quarantine');
});

test('upgrading an edited training workspace is repeatable and skips codes in use', () => {
  const edited = seedDemo(initial(), now);
  for (const [key, rows] of Object.entries(edited)) {
    if (Array.isArray(rows)) edited[key] = rows.filter(row => !row.id.startsWith('NET-'));
  }
  edited.trainingEdition = 2;
  edited.lots[0].notes = 'Ghi chú do người vận hành sửa';
  edited.lots.push({...edited.lots[0], id: 'LOCAL-LOT', code: 'DAU-101'});
  const state = expandTraining(edited, now);
  assert.equal(state.trainingEdition, TRAINING_EDITION);
  assert.equal(state.lots[0].notes, 'Ghi chú do người vận hành sửa');
  assert.equal(state.lots.filter(lot => lot.code === 'DAU-101').length, 1);
  assert.ok(!state.shipments.some(sh => sh.lot === 'NET-LOT-DAU-101'));
  assert.ok(!state.incidents.some(i => i.lot === 'NET-LOT-DAU-101'));
  const after = structuredClone(state);
  assert.deepEqual(expandTraining(state, '2026-06-01T00:00:00Z'), after);
  const live = initial();
  expandTraining(live, now);
  assert.deepEqual(live, initial());
});

test('edition 5 adds recent shipments to an existing training warehouse once', () => {
  const state = seedDemo(initial(), '2026-04-01T12:00:00.000Z');
  const isFixture = row => row.id.startsWith('DEMO-DISPATCH-');
  state.lots = state.lots.filter(row => !isFixture(row));
  state.shipments = state.shipments.filter(row => !isFixture(row));
  state.trainingEdition = 4;
  const originalLots = structuredClone(state.lots);
  const originalShipments = structuredClone(state.shipments);
  expandTraining(state, now);

  const recent = state.shipments.filter(isFixture);
  const lots = state.lots.filter(isFixture);
  assert.equal(recent.length, 30);
  assert.equal(lots.length, 7);
  assert.deepEqual(state.lots.filter(row => !isFixture(row)), originalLots);
  assert.deepEqual(state.shipments.filter(row => !isFixture(row)), originalShipments);
  const counts = new Map();
  for (const row of recent) {
    const date = row.created.slice(0, 10);
    counts.set(date, (counts.get(date) || 0) + 1);
    assert.ok(state.partners.some(partner => partner.id === row.destination && partner.kind === 'destination'));
    const lot = lots.find(candidate => candidate.id === row.lot);
    assert.ok(lot.created <= row.created && row.created <= row.updated && row.updated <= now);
    assert.ok(date < lot.expiry);
  }
  assert.deepEqual([...counts.entries()].sort().map(([,count]) => count), [3,5,4,6,4,5,3]);
  assert.equal(recent.filter(row => row.status === 'reserved').length, 2);
  for (const lot of lots) {
    const allocated = recent.filter(row => row.lot === lot.id).reduce((sum,row) => sum + row.quantity, 0);
    assert.ok(allocated < lot.quantity);
  }
  const after = structuredClone(state);
  assert.deepEqual(expandTraining(state, '2026-06-01T00:00:00Z'), after);
});

test('training SOPs refresh unmodified samples once and preserve local documents', () => {
  const state = seedDemo(initial(), now);
  state.trainingEdition = 3;
  const originalText = 'Kiểm tra nhà cung cấp, mã lô, số lượng, hạn dùng và ngưỡng bảo quản. Ưu tiên xuất lô gần hết hạn. Không xuất lô đang cách ly hoặc hết hạn.';
  state.documents = [
    {id:'DEMO-SOP-2',title:'SOP mẫu: nhập kho và hạn dùng',content:originalText,created:now},
    {id:'DEMO-SOP-1',title:'SOP mẫu: xử lý thu hồi',content:'Quy trình đã sửa tại kho',created:now},
    {id:'LOCAL-SOP',title:'Tài liệu nội bộ',content:'Dữ liệu tự thêm',created:now}
  ];
  expandTraining(state,'2026-06-01T00:00:00Z');
  assert.equal(state.documents.length,19);
  const revised = state.documents.find(doc=>doc.id==='DEMO-SOP-2');
  assert.equal(revised.created,now);
  assert.match(revised.content,/Ngoại lệ và chuyển xử lý/);
  assert.equal(state.documents.find(doc=>doc.id==='DEMO-SOP-1').content,'Quy trình đã sửa tại kho');
  assert.equal(state.documents.find(doc=>doc.id==='LOCAL-SOP').content,'Dữ liệu tự thêm');
  assert.match(state.documents.find(doc=>doc.id==='NET-SOP-3').content,/còn 33/);
  const after = structuredClone(state);
  assert.deepEqual(expandTraining(state,'2026-07-01T00:00:00Z'),after);
});

test('a deleted training SOP is not restored by a later data refresh', () => {
  const state = seedDemo(initial(), now);
  const id = 'DEMO-SOP-1';
  const {state:edited} = apply(state, 'document.delete', {id,version:1},
    {role:'manager',actor:'reviewer@example.test',now,entity:'EV-DELETE'});
  addTrainingDocuments(edited, '2026-06-01T00:00:00Z');
  assert.equal(edited.documents.length,17);
  assert.ok(!edited.documents.some(doc=>doc.id===id));
});
