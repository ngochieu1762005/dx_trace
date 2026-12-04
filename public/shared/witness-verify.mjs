// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
// Verify the real signed witness receipt and event inclusion proof in WebCrypto.
const hex=/^[a-f0-9]{64}$/;
const bytes=h=>Uint8Array.from(h.match(/../g),x=>parseInt(x,16));
const join=(...a)=>Uint8Array.from(a.flatMap(x=>Array.from(x)));
const sha=async b=>new Uint8Array(await crypto.subtle.digest('SHA-256',b));
const toHex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');
const from64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
export async function verifyWitnessProof({receipt:r,eventHash,proof:p},pem){
 try{
  if(!r||r.schema!=='dxtrace.witness.v1'||typeof r.workspace!=='string'||!r.workspace||r.workspace.length>256||
   !Number.isSafeInteger(r.entries)||r.entries<1||r.entries>100000||!Number.isSafeInteger(r.seq)||r.seq<1||
   ![r.head,r.root,r.keyId,eventHash].every(x=>typeof x==='string'&&hex.test(x))||
   !(r.previous===null||typeof r.previous==='string'&&hex.test(r.previous))||
   typeof r.issuedAt!=='string'||new Date(r.issuedAt).toISOString()!==r.issuedAt||
   typeof r.signature!=='string'||!/^[A-Za-z0-9+/]{86}==$/.test(r.signature))return false;
  if(!p||p.total!==r.entries||!Number.isSafeInteger(p.index)||p.index<0||p.index>=p.total||!Array.isArray(p.path)||p.path.length>17||p.path.some(x=>typeof x!=='string'||!hex.test(x)))return false;
  const match=/^-----BEGIN PUBLIC KEY-----\s*([A-Za-z0-9+/=\s]+?)\s*-----END PUBLIC KEY-----\s*$/.exec(pem);
  if(!match)return false;
  const der=from64(match[1].replace(/\s/g,''));
  if(toHex(await sha(der))!==r.keyId)return false;
  const key=await crypto.subtle.importKey('spki',der,{name:'Ed25519'},false,['verify']);
  const body=new TextEncoder().encode(JSON.stringify([r.schema,r.workspace,r.entries,r.seq,r.head,r.root,r.previous,r.issuedAt,r.keyId]));
  if(!await crypto.subtle.verify('Ed25519',key,from64(r.signature),body))return false;
  let at=0;
  async function walk(n,i){
   if(n===1)return sha(join([0],bytes(eventHash)));
   const k=2**Math.floor(Math.log2(n-1)),left=i<k,child=await walk(left?k:n-k,left?i:i-k);
   if(at>=p.path.length)throw Error('Missing sibling');
   const sibling=bytes(p.path[at++]);
   return sha(left?join([1],child,sibling):join([1],sibling,child));
  }
  return toHex(await walk(p.total,p.index))===r.root&&at===p.path.length;
 }catch{return false}
}
