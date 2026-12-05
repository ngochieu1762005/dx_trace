/* SPDX-FileCopyrightText: 2026 DX-TRACE contributors
 * SPDX-License-Identifier: MIT
 * DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
 */
/*
 * DX-TRACE | Headless core / second application integration tests
 * SPDX-License-Identifier: MIT
 * Copyright (c) 2026 DX-TRACE contributors
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL
 * THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
 * FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
 * DEALINGS IN THE SOFTWARE.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomBytes,randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {DatabaseSync} from 'node:sqlite';
import {seedDemo} from '../lib/demo.mjs';
import {initial} from '../lib/domain.mjs';

test('headless core preserves identity, isolation and integrated approvals',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'dx-headless-'));
 const corePort=38681,webPort=38682;
 const web='http://127.0.0.1:'+webPort,core='http://127.0.0.1:'+corePort;
 const secret=randomBytes(32).toString('hex');
 let coreProcess,webProcess;
 async function ready(url,headers={}){
  for(let n=0;n<75;n++){
   try{const response=await fetch(url,{headers});if(response.ok)return}
   catch{}
   await new Promise(resolve=>setTimeout(resolve,100));
  }
  throw Error('Service did not become ready: '+url);
 }
 async function stop(child){
  if(child&&!child.killed&&child.exitCode===null){const done=once(child,'exit');child.kill();await done}
 }
 async function api(name,body,who='owner'){
  return fetch(web+'/api/'+name,{method:body===undefined?'GET':'POST',headers:{
   'x-forwarded-user':who,'x-forwarded-email':who+'@example.test',
   'idempotency-key':randomUUID(),
   ...(body===undefined?{}:{'content-type':'application/json'})
  },body:body===undefined?undefined:JSON.stringify(body)});
 }
 try{
  coreProcess=spawn(process.execPath,['selfhost/core-server.mjs'],{
   env:{...process.env,DATA_DIR:path.join(dir,'data'),PUBLIC_ORIGIN:web,PORT:String(corePort),DX_CORE_TOKEN:secret},
   stdio:'inherit'
  });
  await ready(core+'/api/health',{'x-dx-core-token':secret});
  assert.equal((await fetch(core+'/api/health')).status,403,'internal token required');
  assert.equal((await fetch(core+'/api/health',{'x-dx-core-token':'bad'})).status,403);
  assert.equal((await fetch(core+'/apps/approvals/index.html',{headers:{'x-dx-core-token':secret}})).status,404,
   'core must never serve user interfaces');
  webProcess=spawn(process.execPath,['selfhost/server.mjs'],{
   env:{...process.env,PUBLIC_ORIGIN:web,PORT:String(webPort),DX_CORE_URL:core,DX_CORE_TOKEN:secret},
   stdio:'inherit'
  });
  await ready(web+'/api/health');
  assert.equal((await fetch(web+'/api/state')).status,401);
  const helper=await fetch(web+'/shared/session.mjs');
  assert.equal(helper.status,200);
  assert.match(helper.headers.get('content-type'),/javascript/,'shared ES module must have a JavaScript MIME type');
  for(const [old,target] of [['/apps/approvals/index.html','/#requests'],['/demo/index.html','/#overview'],['/try','/#overview']]){
   const page=await fetch(web+old,{redirect:'manual'});
   assert.equal(page.status,302);
   assert.equal(page.headers.get('location'),target);
  }
  const invalid=await fetch(web+'/api/state',{headers:{'x-forwarded-user':'subject','x-forwarded-email':'subject'}});
  assert.equal(invalid.status,401,'UUID cannot substitute for an email');
  const state=await (await api('state')).json();
  assert.equal(state.me.role,'owner');
  assert.deepEqual(state.pendingInvitations,[]);
  const invitedRoles={checker:'warehouse',supervisor:'manager',observer:'viewer'};
  for(const [name,role] of Object.entries(invitedRoles)){
   assert.equal((await api('members',{email:name+'@example.test',role})).status,200);
  }
  // Simulate an already used training workspace before the new sample edition.
  const database=new DatabaseSync(path.join(dir,'data','warehouse.sqlite'));
  try{
   const {workspace,id}=database.prepare('SELECT workspace,id FROM members WHERE email=?').get('owner@example.test');
   const training=seedDemo(initial(),'2026-01-01T00:00:00Z');
   training.name='Kho thực hành đã chỉnh sửa';
   database.prepare('INSERT INTO workspaces(id,owner,state,created) VALUES(?,?,?,?)')
    .run(workspace+':training',id,JSON.stringify(training),'2026-01-01T00:00:00Z');
  }finally{database.close();}
  const waiting=await (await api('state?area=training')).json();
  assert.deepEqual(waiting.pendingInvitations,[
   {email:'checker@example.test',role:'warehouse'},
   {email:'observer@example.test',role:'viewer'},
   {email:'supervisor@example.test',role:'manager'}
  ]);
  assert.deepEqual(waiting.members.map(m=>m.email),['owner@example.test']);
  assert.equal(waiting.name,'Kho thực hành đã chỉnh sửa');
  const trainingViews=await Promise.all([api('models?area=training'),api('models?area=training')]);
  for(const response of trainingViews){
   assert.equal(response.status,200);
   const view=await response.json();
   assert.equal(view.models.length,5);
   assert.equal(view.records.length,15);
   assert.equal(view.summary.overdue,1);
   assert.equal(view.records.find(r=>r.id==='DEMO-OPS-P002').status,'escalated');
   assert.equal(view.records.find(r=>r.id==='DEMO-OPS-S003').process.status,'completed');
  }
  const approve=await api('models/demo_maintenance/transition?area=training',
   {id:'DEMO-OPS-M002',version:2,target:'approved'});
  assert.equal(approve.status,200);
  const refreshed=await (await api('models?area=training')).json();
  assert.equal(refreshed.records.length,15);
  assert.equal(refreshed.records.find(r=>r.id==='DEMO-OPS-M002').status,'approved');
  assert.deepEqual((await (await api('models')).json()).models,[]);

  const otherOwner=await (await api('state',undefined,'another')).json();
  assert.deepEqual(otherOwner.pendingInvitations,[],'invitations are scoped to the organization');
  assert.equal((await (await api('export')).json()).pendingInvitations,undefined);
  const checker=await (await api('state',undefined,'checker')).json();
  assert.equal(checker.me.role,'warehouse');
  assert.equal(checker.pendingInvitations,undefined,'only the owner can view invitations');
  const afterLogin=await (await api('state')).json();
  assert.ok(afterLogin.members.some(m=>m.email==='checker@example.test'&&m.role==='warehouse'));
  assert.deepEqual(afterLogin.pendingInvitations,waiting.pendingInvitations.slice(1));
  const document=await (await api('documents',{title:'SOP cũ',content:'Mẫu thử chỉnh sửa'})).json();
  const editPath='documents/'+document.id+'/update';
  const deletePath='documents/'+document.id+'/delete';
  const edit={title:'SOP mới',content:'Nội dung đã chỉnh sửa',version:1};
  assert.equal((await api(editPath,edit,'checker')).status,403);
  assert.equal((await api(deletePath,{version:1},'checker')).status,403);
  assert.equal((await api(editPath,edit,'another')).status,404);
  assert.equal((await api(editPath,edit,'supervisor')).status,200);
  const updatedDoc=(await (await api('state')).json()).documents.find(item=>item.id===document.id);
  assert.equal(updatedDoc.title,edit.title);
  assert.equal(updatedDoc.content,edit.content);
  assert.equal(updatedDoc.version,2);
  assert.equal((await api(deletePath,{version:1})).status,409);
  assert.equal((await api(deletePath,{version:2},'supervisor')).status,200);
  const afterDelete=await (await api('state')).json();
  assert.ok(!afterDelete.documents.some(item=>item.id===document.id));
  assert.ok(afterDelete.events.some(item=>item.entity===document.id&&item.action==='document.delete'));

  const platform=await (await api('platform')).json();
  assert.deepEqual(platform.applications.map(x=>x.id),['trace','requests']);
  const draftRes=await api('workflow',{title:'Review stock policy',content:'Shared DX-OS workflow'});
  assert.equal(draftRes.status,200);
  const draft=await draftRes.json();
  assert.equal(draft.id.startsWith('WOR-'),true);
  assert.equal((await api('workflow/'+draft.id+'/transition',{target:'submitted'})).status,200);
  assert.equal((await api('workflow/'+draft.id+'/transition',{target:'approved'})).status,200);
  const list=await (await api('state')).json();
  assert.equal(list.workflowRuns.find(x=>x.id===draft.id).status,'approved');
  const another=await (await api('state',undefined,'another')).json();
  assert.equal((another.workflowRuns||[]).length,0,'workspace isolation preserved');
  assert.equal((await api('workflow',{title:'Denied',content:'No permission'},'another')).status,200);
  assert.equal((await api('state',undefined,'another')).status,200);
 }finally{
  await stop(webProcess);await stop(coreProcess);
  await rm(dir,{recursive:true,force:true});
 }
});
