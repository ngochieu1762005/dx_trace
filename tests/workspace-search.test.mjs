// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {searchWorkspace} from '../lib/workspace-search.mjs';
test('workspace search normalizes Vietnamese and does not accept arbitrary navigation',()=>{
 const state={lots:[{id:'L1',code:'A01',product:'Sữa chua'}],devices:[{id:'D1',name:'Đầu dò'}]};
 assert.equal(searchWorkspace(state,'sua chua')[0].href,'#trace/L1');
 assert.equal(searchWorkspace(state,'dau do')[0].kind,'Thiết bị');
 assert.deepEqual(searchWorkspace(state,'x'),[]);
 assert.deepEqual(searchWorkspace({lots:[]},'A01'),[]);
});
