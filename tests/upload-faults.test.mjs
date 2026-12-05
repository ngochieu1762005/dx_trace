/* SPDX-FileCopyrightText: 2026 DX-TRACE contributors
 * SPDX-License-Identifier: MIT
 * DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('attachments validate format, enforce workspace access and preserve existing download decisions',async(t)=>{
 const dir=await mkdtemp(join(tmpdir(),'dx-attachments-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 process.env.DATA_DIR=dir;
 const {env,identity}=await import('../selfhost/runtime.mjs');
 const {GET,POST}=await import('../app/api/[...path]/route.ts');
 const user={userId:'upload-owner',email:'upload@example.test',displayName:'Test uploader'};
 const request=(path,body,actor=user)=>identity.run(actor,()=>{
  const form=body instanceof FormData;
  const req=new Request('http://localhost/api/'+path,{method:body?'POST':'GET',
   headers:{'idempotency-key':crypto.randomUUID(),...(!form&&body?{'content-type':'application/json'}:{})},
   body:body?form?body:JSON.stringify(body):undefined});
  return (body?POST:GET)(req);
 });
 async function call(path,body,status=200){const response=await request(path,body);assert.equal(response.status,status,await response.clone().text());return response.json();}
 await call('state');
 const supplier=await call('partners',{name:'Upload supplier',kind:'supplier'});
 const lot=await call('lots',{code:'UPLOAD-LOT',product:'Milk',supplier:supplier.id,quantity:1,unit:'box',expiry:'2099-12-31',location:'A',min_temp:2,max_temp:8});
 const upload=bytes=>{const form=new FormData();form.set('entity',lot.id);form.set('file',new Blob([bytes]),'synthetic-test.pdf');return form;};
 let writes=0;const put=env.BUCKET.put;
 env.BUCKET.put=async(...args)=>{writes++;return put(...args);};
 await call('files',upload('unsupported format'),422);
 await call('files',upload(new Uint8Array(5*1024*1024+1)),422);
 assert.equal(writes,0,'invalid attachments must not reach storage');
 assert.deepEqual((await call('state')).files,[]);

 const bytes='%PDF-1.7\nSynthetic test document';
 const attachment=await call('files',upload(bytes));
 assert.equal(writes,1);
 const download=await request('files/'+attachment.id);
 assert.equal(download.status,200);
 assert.equal(download.headers.get('content-type'),'application/octet-stream');
 assert.match(download.headers.get('content-disposition'),/^attachment;/);
 assert.equal(download.headers.get('x-content-type-options'),'nosniff');
 assert.equal(await download.text(),bytes);
 const outsider={...user,userId:'upload-outsider',email:'outsider@example.test'};
 assert.equal((await request('files/'+attachment.id,undefined,outsider)).status,404);

 const {id,state}=env.DB.prepare('SELECT id,state FROM workspaces WHERE owner=?').bind(user.userId).first();
 const stored=JSON.parse(state);
 const file=stored.files[0];
 assert.equal(file.downloadable,true);
 assert.equal('scan' in file,false);
 const {downloadable,...legacy}=file;
 stored.files.push({...legacy,id:'existing-approved',scan:'clean'},{...legacy,id:'existing-pending',scan:'pending'});
 env.DB.prepare('UPDATE workspaces SET state=? WHERE id=?').bind(JSON.stringify(stored),id).run();
 assert.equal((await request('files/existing-approved')).status,200);
 assert.equal((await request('files/existing-pending')).status,423);
});
