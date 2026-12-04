// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,generateKeyPairSync} from 'node:crypto';
import {auditBundle} from '../lib/audit-proof.mjs';
import {issueWitness,inclusionProof} from '../lib/witness.mjs';
import {verifyWitnessProof} from '../public/shared/witness-verify.mjs';
test('WebCrypto independently verifies genuine CLI proof and rejects modified proof or untrusted key',async()=>{
 let previous='0'.repeat(64);const events=[1,2,3].map(seq=>{const payload=JSON.stringify({seq});const hash=createHash('sha256').update(previous+'\n'+seq+'\n'+payload).digest('hex');const row={seq,previous,payload,hash};previous=hash;return row});
 const {privateKey,publicKey}=generateKeyPairSync('ed25519');
 const pem=publicKey.export({type:'spki',format:'pem'});
 const receipt=await issueWitness(auditBundle('ws-a',events),privateKey);
 const input={receipt,eventHash:events[1].hash,proof:inclusionProof(events.map(x=>x.hash),1)};
 assert.ok(await verifyWitnessProof(input,pem));
 assert.equal(await verifyWitnessProof({...input,eventHash:'0'.repeat(64)},pem),false);
 assert.equal(await verifyWitnessProof(input,generateKeyPairSync('ed25519').publicKey.export({type:'spki',format:'pem'})),false);
});
