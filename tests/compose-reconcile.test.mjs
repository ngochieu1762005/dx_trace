// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {planServiceRecovery} from '../lib/compose-reconcile.mjs';
test('only stopped approved services qualify for restart; missing and unhealthy need review',()=>{
 const plan=planServiceRecovery(['core','app','quality-portal','model-portal'],[
  {Service:'core',State:'running',Health:'healthy'},{Service:'app',State:'exited'},
  {Service:'quality-portal',State:'running',Health:'unhealthy'},{Service:'other',State:'exited'}]);
 assert.deepEqual(plan.map(x=>x.action),['none','start','manual-review','missing']);
 assert.throws(()=>planServiceRecovery(['arbitrary'],[]));
 assert.equal(planServiceRecovery(['app'],[{Service:'app',State:'running'},{Service:'app',State:'exited'}])[0].action,'manual-review');
});
