// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import assert from 'node:assert/strict';
import test from 'node:test';
import {warehouseContext} from '../lib/assistant-context.mjs';

test('expiry uses workspace lots, includes the seventh day and handles an empty result', () => {
  const state = {lots: ['2026-01-01','2026-01-09','2026-01-10'].map((expiry,id) => ({id,code:'LOT-'+id,expiry})), partners:[],readings:[]};
  const day = Date.parse('2026-01-02');
  const ask = q => warehouseContext(state,q,day);
  assert.deepEqual(ask('Lô nào cần chú ý về hạn sử dụng?').rows.map(r=>r.title),['LOT-0','LOT-1']);
  assert.equal(ask('Hạn dùng LOT-2').rows[0].title,'LOT-2');
  state.lots=[];
  assert.match(ask('Lô nào hết hạn?').summary,/^0 lô/);
});

test('blocked lot answer tracks partial receipts from the workspace ledger', () => {
  const lot = {id:'l',code:'SUA-003',unit:'hộp',status:'recall',expiry:'2027-01-01'};
  const shipment = {lot:'l',destination:'d',quantity:50,status:'delivered',returnedQuantity:0};
  const state = {lots:[lot], shipments:[shipment],partners:[],readings:[],
    incidents:[{lot:'l',status:'approved',reason:'Vượt ngưỡng'}]};
  const ask = () => warehouseContext(state,'Lô nào đang bị chặn và còn bao nhiêu hàng ngoài kho?',Date.UTC(2026,11,2));
  assert.match(ask().rows[0].detail,/50 hộp/);
  shipment.returnedQuantity=7;
  assert.match(ask().rows[0].detail,/Vượt ngưỡng.*43 hộp/);
});
