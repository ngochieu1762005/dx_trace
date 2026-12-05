/* SPDX-FileCopyrightText: 2026 DX-TRACE contributors
 * SPDX-License-Identifier: MIT
 * DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
 */
/*
 * DX-TRACE | Workspace isolation, revisions and command persistence
 *
 * @Project DX-TRACE
 * @Maintainer DX-TRACE contributors
 * @File lib/server.ts
 * SPDX-License-Identifier: MIT
 *
 * MIT License
 *
 * Copyright (c) 2026 DX-TRACE contributors
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import {withWorkspace} from './workspace-queue.mjs';
import {env, getSessionUser} from '../selfhost/runtime.mjs';
import {seedDemo,expandTraining,TRAINING_EDITION} from './demo.mjs';
import {trainingOperations,TRAINING_OPERATIONS_EDITION} from './training-operations.mjs';
import {initial,apply,DomainError,insights} from './domain.mjs';
import {decisionSnapshot} from './evidence-capture.mjs';
import {evidenceInsert} from './evidence-store.ts';
export const db=()=>{if(!env.DB)throw new DomainError('Cơ sở dữ liệu chưa sẵn sàng',503);return env.DB};
export const q=(sql:string,...args:any[])=>db().prepare(sql).bind(...args);
export const hash=async(value:string|ArrayBuffer)=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',typeof value==='string'?new TextEncoder().encode(value):value))].map(x=>x.toString(16).padStart(2,'0')).join('');
export async function ctx(request:Request){
 const u=await getSessionUser();if(!u)throw new DomainError('Vui lòng đăng nhập bằng tài khoản kho',401);
 let m:any=await q('SELECT * FROM members WHERE id=?',u.userId).first();
 if(!m){const invite:any=await q('SELECT * FROM invitations WHERE email=?',u.email.toLowerCase()).first();const wid=invite?.workspace||'ws-'+await hash(u.userId);
 await db().batch([...(invite?[]:[q('INSERT OR IGNORE INTO workspaces(id,owner,state,created) VALUES(?,?,?,?)',wid,u.userId,JSON.stringify(initial()),new Date().toISOString())]),q('INSERT OR IGNORE INTO members(id,workspace,email,name,role) VALUES(?,?,?,?,?)',u.userId,wid,u.email,u.displayName,invite?.role||'owner')]);m=await q('SELECT * FROM members WHERE id=?',u.userId).first()}
 if(m.role==='disabled')throw new DomainError('Quyền truy cập đã bị thu hồi. Liên hệ chủ không gian.',403);
 return memberArea(m,request);
}
export async function memberArea(m:any,request:Request){
 const base=await read(m.workspace);
 const training=new URL(request.url).searchParams.get('area')==='training';
 // A rehearsal has its own data and audit history. Live requests always use the normal workspace.
 const rehearsal=training ? process.env.DX_TRAINING_SESSION?.trim() : '';
 if(rehearsal && !/^[a-zA-Z0-9_-]{1,40}$/.test(rehearsal))throw new DomainError('Tên phiên diễn tập không hợp lệ',500);
 const useBase=!rehearsal && Boolean(base.data.demo)===training;
 const workspace=rehearsal?m.workspace+':rehearsal:'+rehearsal+':training':useBase?m.workspace:m.workspace+(training?':training':':live');
 if(!useBase && !await q('SELECT id FROM workspaces WHERE id=?', workspace).first()){
   const now=new Date().toISOString();
   const fresh=training?seedDemo(initial(),now):initial();
   await q('INSERT OR IGNORE INTO workspaces(id,owner,state,created) VALUES(?,?,?,?)',workspace,base.owner,JSON.stringify(fresh),now).run();
 }
 if(training){
   for(let attempt=0;attempt<6;attempt++){
     const row=await read(workspace);
     const seedOperations=(row.data.trainingOperationsEdition??0)<TRAINING_OPERATIONS_EDITION;
     if(!row.data.demo || (row.data.trainingEdition>=TRAINING_EDITION&&!seedOperations))break;
     const now=new Date().toISOString();
     const next=expandTraining(row.data,now);
     const statements=[];
     if(seedOperations){
       const existing=new Set((await q('SELECT id FROM platform_models WHERE workspace=?',workspace).all()).results.map((model:any)=>model.id));
       const seed=trainingOperations(now,existing);
       const guard=' WHERE EXISTS (SELECT 1 FROM workspaces WHERE id=? AND revision=?)';
       statements.push(
         ...seed.models.map(model=>q('INSERT INTO platform_models(workspace,id,payload) SELECT ?,?,?'+guard,
           workspace,model.id,JSON.stringify(model),workspace,row.revision)),
         ...seed.records.map(record=>q('INSERT INTO platform_records(workspace,model,id,actor,status,updated,due_at,payload) SELECT ?,?,?,?,?,?,?,?'+guard,
           workspace,record.model,record.id,record.createdBy,record.status,record.updated,record.dueAt||null,JSON.stringify(record),workspace,row.revision))
       );
       next.trainingOperationsEdition=TRAINING_OPERATIONS_EDITION;
     }
     statements.push(q('UPDATE workspaces SET state=?,revision=revision+1 WHERE id=? AND revision=?',JSON.stringify(next),workspace,row.revision));
     if((await db().batch(statements)).at(-1).meta.changes)break;
   }
 }
 return {...m,organization:m.workspace,workspace};
}
export async function read(workspace:string){const r:any=await q('SELECT * FROM workspaces WHERE id=?',workspace).first();if(!r)throw new DomainError('Không gian không tồn tại',404);return {...r,data:JSON.parse(r.state)}}
export async function snapshot(c:any,includePendingInvitations=false){
 const r=await read(c.workspace);
 const s=r.data;
 delete s.requests;
 delete s.models;
 delete s.records;
 const showPending=includePendingInvitations&&c.role==='owner';
 // Read members and unused invitations together so a first login can move an email between lists.
 const {results:accounts}=await q(`
  SELECT id,name,email,role FROM members WHERE workspace=?
  UNION ALL
  SELECT NULL,NULL,i.email,i.role FROM invitations i
  WHERE ? AND i.workspace=? AND NOT EXISTS (
   SELECT 1 FROM members m WHERE lower(m.email)=i.email
  )
 `,c.organization,showPending?1:0,c.organization).all();
 const members=accounts.filter((account:any)=>account.id!==null);
 const pendingInvitations=accounts.filter((account:any)=>account.id===null)
  .map(({email,role}:any)=>({email,role}))
  .sort((a,b)=>a.email.localeCompare(b.email));
 return {...s,revision:r.revision,me:{name:c.name,email:c.email,role:c.role},members,
  ...(showPending?{pendingInvitations}:{}),alerts:insights(s),
  capabilities:{storage:true,uploads:!!env.BUCKET,ai:!!(env as any).AI_API_KEY},
  serverTime:new Date().toISOString()};
}
export async function change(c:any,cmd:string,b:any,key:string,evidenceContext:any={}){
 return withWorkspace(c.workspace,()=>changeUnlocked(c,cmd,b,key,evidenceContext));
}
async function changeUnlocked(c:any,cmd:string,b:any,key:string,evidenceContext:any){
 if(!key||key.length>100)throw new DomainError('Thiếu mã yêu cầu duy nhất',400);
 const fingerprint=await hash(cmd+JSON.stringify(b));const entity=cmd.split('.')[0].slice(0,3).toUpperCase()+'-'+crypto.randomUUID().slice(0,8).toUpperCase();
 for(let attempt=0;attempt<6;attempt++){
  const r=await read(c.workspace),actor=c.id||c.email||c.name;
  const previous:any=await q('SELECT actor,fingerprint,result FROM warehouse_commands WHERE workspace=? AND key=?',c.workspace,key).first();
  if(previous){if(previous.fingerprint!==fingerprint||(previous.actor&&previous.actor!==actor))throw new DomainError('Mã yêu cầu đã dùng cho thao tác khác',409);return JSON.parse(previous.result)}
  const sensorKey=JSON.stringify([c.workspace,b.device,b.id]);
  if(cmd==='sensor.ingest'){
   const old:any=await q('SELECT fingerprint,payload FROM sensor_history WHERE key=?',sensorKey).first();
   if(old){
    if(old.fingerprint!==fingerprint)throw new DomainError('Mã số đo đã dùng với nội dung khác',409);
    return {id:JSON.parse(old.payload).id,duplicate:true};
   }
  }
  const created=new Date().toISOString();
  const out=apply(r.data,cmd,b,{role:c.role,actor:c.email||c.name,now:created,entity});
  if(cmd==='sensor.ingest'&&process.env.DX_FLOWABLE_URL){
   const alarm=out.state.incidents.find((i:any)=>!r.data.incidents.some((old:any)=>old.id===i.id));
   if(alarm){
    alarm.review={engine:'Flowable',ticket:await hash(JSON.stringify(['cold-chain',c.workspace,b.device,b.id])),
     reporter:'device:'+b.device,instance:null,outcome:null,trigger:'cold-chain'};
    out.result={...out.result,incident:alarm.id,workflowPending:true};
   }
  }
  out.state.requests[key]={fingerprint,result:out.result,actor};const keys=Object.keys(out.state.requests);while(keys.length>600)delete out.state.requests[keys.shift()!];
  const last:any=await q('SELECT hash FROM audit_ledger WHERE workspace=? ORDER BY seq DESC LIMIT 1',c.workspace).first();
  const previousHash=last?.hash||'0'.repeat(64);
  const payload=JSON.stringify({action:cmd,actor:c.email||c.name,entity:out.result.id,created,...(cmd.startsWith('quality.')?{quality:b}:{})});
  const digest=await hash(previousHash+'\n'+(r.revision+1)+'\n'+payload);
  const ledger=q('INSERT INTO audit_ledger(workspace,seq,previous,hash,payload,created) SELECT ?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM workspaces WHERE id=? AND revision=?)',c.workspace,r.revision+1,previousHash,digest,payload,created,c.workspace,r.revision);
  const command=q('INSERT INTO warehouse_commands(workspace,key,actor,fingerprint,result,created) SELECT ?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM workspaces WHERE id=? AND revision=?)',c.workspace,key,actor,fingerprint,JSON.stringify(out.result),created,c.workspace,r.revision);
  const evidence=await evidenceInsert(c,decisionSnapshot({context:c,command:cmd,body:b,before:r.data,after:out.state,result:out.result,
   seq:r.revision+1,created,...evidenceContext}),{seq:r.revision+1,previous:previousHash,hash:digest,payload},r.revision);
  const statements=[command,ledger,...(evidence?[evidence]:[])];
  const revisionUpdate=()=>q('UPDATE workspaces SET state=?,revision=revision+1 WHERE id=? AND revision=?',JSON.stringify(out.state),c.workspace,r.revision);
  if(cmd==='sensor.ingest'&&!('duplicate' in out.result)){
   const reading=out.state.readings.find((v:any)=>v.id===out.result.id);
   reading.archived=true;
   let kept=0;
   out.state.readings=out.state.readings.filter((v:any)=>v.device!==b.device||!v.archived||++kept<=3);
   // Keep alarm-generating samples in the workspace audit. Routine samples have their own durable history.
   if(out.state.incidents.length===r.data.incidents.length)out.state.events.shift();
   const insert=q('INSERT INTO sensor_history(key,workspace,device,recorded,fingerprint,payload) SELECT ?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM workspaces WHERE id=? AND revision=?)',
    sensorKey,c.workspace,b.device,reading.recorded,fingerprint,JSON.stringify(reading),c.workspace,r.revision);
   const results=await db().batch([insert,...statements,revisionUpdate()]);
   if(results.at(-1).meta.changes===1)return out.result;
  }else if((await db().batch([...statements,revisionUpdate()])).at(-1).meta.changes===1)return out.result;
 }
 throw new DomainError('Dữ liệu đang được cập nhật đồng thời. Vui lòng thử lại.',409)
}
