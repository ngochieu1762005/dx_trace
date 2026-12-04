// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {loadSecret} from '../lib/secret-file.mjs';
test('mounted secret file, legacy environment and conflicting sources',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'dx-secret-'));
 try{const file=join(dir,'value');await writeFile(file,'fixture\n',{mode:0o600});
 assert.equal(loadSecret({X_FILE:file},'X'),'fixture');
 assert.equal(loadSecret({X:'legacy'},'X'),'legacy');
 assert.throws(()=>loadSecret({X:'legacy',X_FILE:file},'X'),/Conflicting/);
 }finally{await rm(dir,{recursive:true,force:true})}
});
