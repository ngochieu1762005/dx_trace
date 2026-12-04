// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import {createHash,createPublicKey,sign,verify} from 'node:crypto';
import {verifyAuditBundle} from './audit-proof.mjs';

const hex=/^[a-f0-9]{64}$/;
const sha=b=>createHash('sha256').update(b).digest();
const leaf=h=>sha(Buffer.concat([Buffer.from([0]),Buffer.from(h,'hex')]));
const branch=(a,b)=>sha(Buffer.concat([Buffer.from([1]),a,b]));
function split(n){return 2**Math.floor(Math.log2(n-1))}
function subtree(h,start,n){
 if(!n)return sha(Buffer.alloc(0));
 if(n===1)return leaf(h[start]);
 const k=split(n);return branch(subtree(h,start,k),subtree(h,start+k,n-k));
}
function hashes(h){if(!Array.isArray(h)||h.length>100000||h.some(x=>typeof x!=='string'||!hex.test(x)))throw Error('Invalid Merkle leaves');return h}
export function merkleRoot(h){return subtree(hashes(h),0,h.length).toString('hex')}
export function inclusionProof(h,index){
 hashes(h);
 if(!Number.isSafeInteger(index)||index<0||index>=h.length)throw Error('Invalid leaf index');
 const path=[];
 function walk(start,n,i){
  if(n===1)return;
  const k=split(n);
  if(i<k){walk(start,k,i);path.push(subtree(h,start+k,n-k).toString('hex'))}
  else{walk(start+k,n-k,i-k);path.push(subtree(h,start,k).toString('hex'))}
 }
 walk(0,h.length,index);return {index,total:h.length,path};
}
export function verifyInclusion(hash,proof,root){
 if(typeof hash!=='string'||!hex.test(hash)||typeof root!=='string'||!hex.test(root)||!proof||!Number.isSafeInteger(proof.index)||!Number.isSafeInteger(proof.total)||proof.total<1||proof.total>100000||proof.index<0||proof.index>=proof.total||!Array.isArray(proof.path)||proof.path.some(x=>typeof x!=='string'||!hex.test(x)))return false;
 let at=0;
 function walk(n,i){
  if(n===1)return leaf(hash);
  const k=split(n),child=walk(i<k?k:n-k,i<k?i:i-k);
  if(at>=proof.path.length)throw Error('Missing sibling');
  const sibling=Buffer.from(proof.path[at++],'hex');
  return i<k?branch(child,sibling):branch(sibling,child);
 }
 try{return walk(proof.total,proof.index).toString('hex')===root&&at===proof.path.length}catch{return false}
}
const body=r=>Buffer.from(JSON.stringify([r.schema,r.workspace,r.entries,r.seq,r.head,r.root,r.previous,r.issuedAt,r.keyId]));
const receiptHash=r=>sha(Buffer.concat([body(r),Buffer.from(r.signature,'base64')])).toString('hex');
function key(publicKey){
 const k=publicKey?.type==='public'?publicKey:createPublicKey(publicKey);
 if(k.asymmetricKeyType!=='ed25519')throw Error('Witness requires Ed25519');
 return k;
}
export function witnessKeyId(publicKey){return sha(key(publicKey).export({type:'spki',format:'der'})).toString('hex')}
export function verifyWitnessReceipt(r,publicKey){
 try{
  if(!r||r.schema!=='dxtrace.witness.v1'||typeof r.workspace!=='string'||!r.workspace||r.workspace.length>256||
   !Number.isSafeInteger(r.entries)||r.entries<1||r.entries>100000||!Number.isSafeInteger(r.seq)||r.seq<1||
   ![r.head,r.root,r.keyId].every(x=>typeof x==='string'&&hex.test(x))||
   !(r.previous===null||typeof r.previous==='string'&&hex.test(r.previous))||
   typeof r.issuedAt!=='string'||new Date(r.issuedAt).toISOString()!==r.issuedAt||
   typeof r.signature!=='string'||!/^[A-Za-z0-9+/]{86}==$/.test(r.signature))return false;
  return r.keyId===witnessKeyId(publicKey)&&verify(null,body(r),key(publicKey),Buffer.from(r.signature,'base64'));
 }catch{return false}
}
export async function issueWitness(bundle,privateKey,previous=null,now=new Date()){
 const pub=createPublicKey(privateKey);
 if(previous&&!verifyWitnessReceipt(previous,pub))throw Error('Untrusted previous receipt');
 const checkpoint=previous?{workspace:previous.workspace,entries:previous.entries,seq:previous.seq,head:previous.head}:undefined;
 const checked=await verifyAuditBundle(bundle,checkpoint);
 if(!checked.valid)throw Error(checked.reason);
 if(!checked.entries||checked.entries>100000)throw Error('Witness requires 1..100000 events');
 if(previous){
  if(merkleRoot(bundle.events.slice(0,previous.entries).map(e=>e.hash))!==previous.root)throw Error('Previously witnessed root differs');
  if(checked.entries<=previous.entries)throw Error('Witness requires a strict append');
 }
 const receipt={schema:'dxtrace.witness.v1',workspace:bundle.workspace,entries:checked.entries,seq:checked.seq,head:checked.head,
  root:merkleRoot(bundle.events.map(e=>e.hash)),previous:previous?receiptHash(previous):null,issuedAt:now.toISOString(),keyId:witnessKeyId(pub)};
 receipt.signature=sign(null,body(receipt),privateKey).toString('base64');
 return receipt;
}
export async function verifyWitnessedBundle(bundle,receipt,pub){
 if(!verifyWitnessReceipt(receipt,pub))return {valid:false,reason:'Invalid witness signature or pinned key'};
 const result=await verifyAuditBundle(bundle,{workspace:receipt.workspace,entries:receipt.entries,seq:receipt.seq,head:receipt.head});
 if(!result.valid)return result;
 if(merkleRoot(bundle.events.slice(0,receipt.entries).map(e=>e.hash))!==receipt.root)return {valid:false,reason:'Witnessed Merkle root differs'};
 return {...result,witnessedEntries:receipt.entries,witnessKeyId:receipt.keyId};
}
export function receiptExtends(previous,next,pub){
 return verifyWitnessReceipt(previous,pub)&&verifyWitnessReceipt(next,pub)&&previous.workspace===next.workspace&&next.entries>previous.entries&&next.seq>previous.seq&&next.previous===receiptHash(previous);
}
