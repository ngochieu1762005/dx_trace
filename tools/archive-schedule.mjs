// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {mkdir,mkdtemp,rename,rm,lstat,rmdir,readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {exportMonth,verifyArchive} from './archive-sensors.mjs';
export async function archiveClosedMonths(snapshot,root,policy,now=new Date()){
 if(!policy||!Array.isArray(policy.workspaces)||policy.workspaces.length<1||policy.workspaces.length>100||
   new Set(policy.workspaces).size!==policy.workspaces.length||
   policy.workspaces.some(w=>typeof w!=='string'||!w||w.length>256)||
   !Number.isInteger(policy.retainHotMonths)||policy.retainHotMonths<0||policy.retainHotMonths>120)throw Error('Invalid archive policy');
 const boundary=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-policy.retainHotMonths,1)).toISOString().slice(0,7);
 root=resolve(root);await mkdir(root,{recursive:true,mode:0o700});
 const lock=join(root,'.archive-lock');await mkdir(lock,{mode:0o700});
 let db,stage;const result=[];
 try{
  stage=await mkdtemp(join(root,'.stage-'));db=new DatabaseSync(resolve(snapshot),{readOnly:true});
  if(db.prepare('PRAGMA quick_check').get().quick_check!=='ok')throw Error('Snapshot integrity check failed');
  const select=db.prepare('SELECT DISTINCT substr(recorded,1,7) AS month FROM sensor_history WHERE workspace=? AND substr(recorded,1,7)<? ORDER BY month');
  for(const workspace of policy.workspaces){
   const folder=join(root,createHash('sha256').update(workspace).digest('hex'));await mkdir(folder,{recursive:true,mode:0o700});
   if(!(await lstat(folder)).isDirectory())throw Error('Invalid archive directory');
   for(const {month} of select.all(workspace,boundary)){
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw Error('Invalid recorded month');
    const dest=join(folder,month),candidate=join(stage,'candidate');
    const m=await exportMonth(snapshot,candidate,workspace,month);
    let exists=true;
    try{if(!(await lstat(dest)).isDirectory())throw Error('Invalid archive destination')}catch(e){if(e.code==='ENOENT')exists=false;else throw e}
    if(exists){
     const old=await verifyArchive(dest);
     if(old.workspace!==workspace||old.month!==month||old.rows!==m.rows||old.sha256!==m.sha256)throw Error('Archive drift for '+month+'; preserve old archive and investigate late data');
     await rm(candidate,{recursive:true});result.push({month,rows:m.rows,status:'unchanged'});
    }else{
     await rename(candidate,dest);result.push({month,rows:m.rows,status:'archived'});
    }
   }
  }
  return {boundary,partitions:result,sourceDeleted:false};
 }finally{db?.close();if(stage)await rm(stage,{recursive:true,force:true});await rmdir(lock)}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{
  const [source,root,policy,...extra]=process.argv.slice(2);
  if(!source||!root||!policy||extra.length)throw Error('Usage: archive-schedule.mjs CONSISTENT_SNAPSHOT PRIVATE_ARCHIVE_ROOT POLICY_JSON');
  console.log(JSON.stringify(await archiveClosedMonths(source,root,JSON.parse(await readFile(policy,'utf8'))),null,2));
 }catch(e){console.error(e.message);process.exitCode=1}
}
