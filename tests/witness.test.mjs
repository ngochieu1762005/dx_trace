// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,generateKeyPairSync} from 'node:crypto';
import {auditBundle} from '../lib/audit-proof.mjs';
import {issueWitness,verifyWitnessReceipt,verifyWitnessedBundle,receiptExtends,merkleRoot,inclusionProof,verifyInclusion} from '../lib/witness.mjs';
function bundle(values,workspace='ws-a'){
 let previous='0'.repeat(64);
 const events=values.map((v,i)=>{const seq=i+1,payload=JSON.stringify(v),hash=createHash('sha256').update(previous+'\n'+seq+'\n'+payload).digest('hex'),row={seq,payload,previous,hash};previous=hash;return row});
 return auditBundle(workspace,events);
}
test('independent signed witness prevents rewritten prefix, truncation, cross-tenant and wrong key',async()=>{
 const {privateKey,publicKey}=generateKeyPairSync('ed25519');
 const other=generateKeyPairSync('ed25519');
 const first=bundle([{a:1},{a:2}]),next=bundle([{a:1},{a:2},{a:3}]);
 const r=await issueWitness(first,privateKey);
 assert.equal(verifyWitnessReceipt(r,publicKey),true);
 assert.equal(verifyWitnessReceipt(r,other.publicKey),false);
 assert.equal(verifyWitnessReceipt({...r,root:'f'.repeat(64)},publicKey),false);
 assert.equal((await verifyWitnessedBundle(next,r,publicKey)).valid,true);
 assert.equal((await verifyWitnessedBundle(bundle([{a:9},{a:2},{a:3}]),r,publicKey)).valid,false);
 assert.equal((await verifyWitnessedBundle(bundle([{a:1}]),r,publicKey)).valid,false);
 assert.equal((await verifyWitnessedBundle(bundle([{a:1},{a:2}],'ws-b'),r,publicKey)).valid,false);
 await assert.rejects(issueWitness(first,privateKey,r),/strict append/);
 const r2=await issueWitness(next,privateKey,r);
 assert.ok(receiptExtends(r,r2,publicKey));
 assert.equal(receiptExtends(r2,r,publicKey),false);
});
test('Merkle proofs for every index across non-power-of-two lengths',()=>{
 for(let n=1;n<=17;n++){
  const hashes=Array.from({length:n},(_,i)=>createHash('sha256').update(String(i)).digest('hex'));
  const root=merkleRoot(hashes);
  for(let i=0;i<n;i++){
   const p=inclusionProof(hashes,i);
   assert.ok(verifyInclusion(hashes[i],p,root));
   assert.equal(verifyInclusion('f'.repeat(64),p,root),false);
   assert.equal(verifyInclusion(hashes[i],{...p,path:[...p.path,'0'.repeat(64)]},root),false);
  }
 }
});
