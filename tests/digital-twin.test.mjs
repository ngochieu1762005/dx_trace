// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {observedTwin} from '../lib/digital-twin.mjs';
test('twin distinguishes observed temperature, stale and missing data and quarantine',()=>{
 const lot={min_temp:2,max_temp:8,status:'quarantine'},now=Date.parse('2026-12-04T12:00:00Z');
 const r={temperature:12.4,recorded:'2026-12-04T11:59:59Z'};
 const t=observedTwin(r,lot,now);
 assert.equal(t.freshness,'recent');assert.equal(t.excursion,true);assert.equal(t.shipmentBlocked,true);
 assert.equal(observedTwin(r,lot,now+120001).freshness,'stale');
 assert.equal(observedTwin(null,lot,now).freshness,'unknown');
 assert.equal(observedTwin({...r,recorded:'2026-12-05'},lot,now).freshness,'unknown');
 assert.equal(observedTwin(r,{...lot,max_temp:null},now).excursion,null);
});
