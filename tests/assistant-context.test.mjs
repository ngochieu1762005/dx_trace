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
