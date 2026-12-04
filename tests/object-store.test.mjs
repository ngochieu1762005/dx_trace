// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {s3Bucket,mirroredBucket} from '../lib/object-store.mjs';
const body=Buffer.from('fixture'),key='ws-a:training/'+createHash('sha256').update(body).digest('hex');
test('S3 uses signed scoped object URL, refuses redirects and verifies bytes',async()=>{
 const calls=[];let data=body;
 const s=s3Bucket({endpoint:'https://s3.example.test',bucket:'dxtrace',accessKey:'testaccess',secretKey:'fixture-only-not-a-real-secret',clock:()=>new Date('2026-12-04T00:00:00Z'),request:async(url,o)=>{calls.push([url,o]);return new Response(o.method==='GET'?data:null)}});
 await s.put(key,body);assert.deepEqual((await s.get(key)).body,body);
 assert.equal(calls[0][0].pathname,'/dxtrace/ws-a%3Atraining/'+key.split('/')[1]);
 assert.match(calls[0][1].headers.authorization,/AWS4-HMAC-SHA256 Credential=testaccess\/20261204/);
 assert.equal(calls[0][1].redirect,'error');
 await assert.rejects(s.put(key,Buffer.from('wrong')),/hash mismatch/);
 data=Buffer.from('wrong');await assert.rejects(s.get(key),/integrity/);
 await assert.rejects(s.get('../x'),/Invalid object key/);
});
test('mirror does not hide remote write failure',async()=>{
 const local={put:async()=>{},get:async()=>({body})};
 const remote={put:async()=>{throw Error('down')},get:async()=>null};
 const mirror=mirroredBucket(local,remote);
 await assert.rejects(mirror.put(key,body),/down/);assert.deepEqual((await mirror.get(key)).body,body);
});
