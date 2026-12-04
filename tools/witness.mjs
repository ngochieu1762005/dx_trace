// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
// Run on an independently administered machine. No service or network access.
import {readFile,mkdir,readdir,writeFile,link,unlink,rmdir,lstat} from 'node:fs/promises';
import {createHash,createPrivateKey,generateKeyPairSync} from 'node:crypto';
import {join,resolve} from 'node:path';
import {issueWitness,verifyWitnessReceipt,verifyWitnessedBundle,receiptExtends,inclusionProof,verifyInclusion} from '../lib/witness.mjs';
const json=async p=>JSON.parse(await readFile(p,'utf8'));
const output=(p,v)=>writeFile(p,JSON.stringify(v,null,2)+'\n',{flag:'wx',mode:0o600});
const [cmd,...args]=process.argv.slice(2);
try{
 if(cmd==='keygen'&&args.length===1){
  const dir=resolve(args[0]);await mkdir(dir,{mode:0o700});
  const {privateKey,publicKey}=generateKeyPairSync('ed25519');
  await writeFile(join(dir,'private.pem'),privateKey.export({type:'pkcs8',format:'pem'}),{flag:'wx',mode:0o600});
  await writeFile(join(dir,'public.pem'),publicKey.export({type:'spki',format:'pem'}),{flag:'wx',mode:0o644});
  console.log('Generated keys; keep private.pem off the Core host.');
 }else if(cmd==='issue'&&args.length===3){
  const [bundleFile,keyFile,store]=args,bundle=await json(bundleFile);
  if(typeof bundle.workspace!=='string'||!bundle.workspace||bundle.workspace.length>256)throw Error('Invalid workspace');
  const privateKey=createPrivateKey(await readFile(keyFile));
  await mkdir(store,{recursive:true,mode:0o700});
  const dir=join(store,createHash('sha256').update(bundle.workspace).digest('hex'));
  await mkdir(dir,{recursive:true,mode:0o700});
  if(!(await lstat(dir)).isDirectory())throw Error('Invalid witness store');
  const lock=join(dir,'.lock');await mkdir(lock,{mode:0o700});
  try{
   const names=(await readdir(dir)).filter(n=>/^\d{12}\.json$/.test(n)).sort();
   let previous=null;
   for(const name of names){
    const next=await json(join(dir,name));
    if(!verifyWitnessReceipt(next,privateKey)||next.workspace!==bundle.workspace||name!==String(next.entries).padStart(12,'0')+'.json'||(previous?!receiptExtends(previous,next,privateKey):next.previous!==null))throw Error('Witness store history invalid');
    previous=next;
   }
   const receipt=await issueWitness(bundle,privateKey,previous);
   const dest=join(dir,String(receipt.entries).padStart(12,'0')+'.json'),tmp=join(lock,'receipt.json');
   await output(tmp,receipt);
   // Publish without replacing an existing receipt. Keep the signed receipt on the independent host.
   await link(tmp,dest);await unlink(tmp);
   console.log(JSON.stringify(receipt,null,2));
  }finally{await unlink(join(lock,'receipt.json')).catch(e=>{if(e.code!=='ENOENT')throw e});await rmdir(lock)}
 }else if(cmd==='verify'&&args.length===3){
  const result=await verifyWitnessedBundle(await json(args[0]),await json(args[1]),await readFile(args[2]));
  console.log(JSON.stringify(result));if(!result.valid)process.exitCode=1;
 }else if(cmd==='prove'&&args.length===5){
  const [bundlePath,receiptPath,pubPath,index,out]=args,b=await json(bundlePath),r=await json(receiptPath),pub=await readFile(pubPath);
  const verified=await verifyWitnessedBundle(b,r,pub);if(!verified.valid)throw Error(verified.reason);
  if(!/^\d+$/.test(index))throw Error('Expected zero-based event index');
  const h=b.events.slice(0,r.entries).map(e=>e.hash),i=Number(index);
  await output(out,{receipt:r,eventHash:h[i],proof:inclusionProof(h,i)});
 }else if(cmd==='verify-proof'&&args.length===2){
  const {receipt,eventHash,proof}=await json(args[0]),pub=await readFile(args[1]);
  const valid=verifyWitnessReceipt(receipt,pub)&&proof?.total===receipt.entries&&verifyInclusion(eventHash,proof,receipt.root);
  console.log(JSON.stringify({valid}));if(!valid)process.exitCode=1;
 }else throw Error('Usage: witness.mjs keygen NEW_DIR | issue BUNDLE PRIVATE_KEY STORE | verify BUNDLE RECEIPT PUBLIC_KEY | prove BUNDLE RECEIPT PUBLIC_KEY INDEX NEW_FILE | verify-proof PROOF PUBLIC_KEY');
}catch(e){console.error(e.message);process.exitCode=1}
