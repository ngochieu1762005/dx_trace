// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtemp,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {archiveClosedMonths} from '../tools/archive-schedule.mjs';
test('schedule isolates allowed tenants, excludes hot months, idempotently verifies and rejects late data',async()=>{
 const root=await mkdtemp(join(tmpdir(),'dx-schedule-')),file=join(root,'snapshot.sqlite'),archive=join(root,'archive');
 const db=new DatabaseSync(file);
 try{
  db.exec('CREATE TABLE sensor_history(key TEXT PRIMARY KEY,workspace TEXT,device TEXT,recorded TEXT,fingerprint TEXT,payload TEXT)');
  function add(w,id,recorded){db.prepare('INSERT INTO sensor_history VALUES(?,?,?,?,?,?)').run(JSON.stringify([w,'dev',id]),w,'dev',recorded,'a'.repeat(64),JSON.stringify({id:'dev:'+id,device:'dev',recorded,temperature:4}))}
  add('ws-a','old','2026-09-01T00:00:00.000Z');add('ws-a','warm','2026-11-01T00:00:00.000Z');add('ws-b','foreign','2026-09-01T00:00:00.000Z');
  const policy={workspaces:['ws-a'],retainHotMonths:1},now=new Date('2026-12-04T00:00:00Z');
  const a=await archiveClosedMonths(file,archive,policy,now);
  assert.deepEqual(a.partitions,[{month:'2026-09',rows:1,status:'archived'}]);assert.equal(a.sourceDeleted,false);
  assert.equal((await archiveClosedMonths(file,archive,policy,now)).partitions[0].status,'unchanged');
  assert.equal((await readdir(archive)).length,1);
  add('ws-a','late','2026-09-02T00:00:00.000Z');
  await assert.rejects(archiveClosedMonths(file,archive,policy,now),/Archive drift/);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM sensor_history').get().n,4);
 }finally{db.close();await rm(root,{recursive:true,force:true})}
});
