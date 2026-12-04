// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import {execFileSync} from 'node:child_process';
import {readFile,mkdir,rmdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {planServiceRecovery} from '../lib/compose-reconcile.mjs';
const [policyPath,mode='plan',...extra]=process.argv.slice(2);
try{
 if(!policyPath||extra.length||!['plan','apply'].includes(mode))throw Error('Usage: reconcile-compose.mjs POLICY_JSON [plan|apply]');
 const p=JSON.parse(await readFile(policyPath,'utf8'));
 if(typeof p.directory!=='string'||!/^([a-f0-9]{40})$/.test(p.commit)||typeof p.project!=='string'||!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(p.project)||!Array.isArray(p.files)||p.files[0]!=='compose.yaml'||new Set(p.files).size!==p.files.length||p.files.some(f=>!/^compose(?:\.[a-z0-9-]+)?\.yaml$/.test(f)))throw Error('Invalid pinned deployment policy');
 const cwd=resolve(p.directory),git=args=>execFileSync('git',args,{cwd,encoding:'utf8',timeout:10000}).trim();
 if(git(['rev-parse','HEAD'])!==p.commit||git(['status','--porcelain','--untracked-files=no']))throw Error('Deployment checkout differs from approved clean commit');
 const lock=join(cwd,'.dx-reconcile-lock');await mkdir(lock,{mode:0o700});
 try{
  const compose=(args,timeout=60000)=>execFileSync('docker',['compose','-p',p.project,...p.files.flatMap(f=>['-f',f]),...args],{cwd,encoding:'utf8',timeout,maxBuffer:4*1024*1024,stdio:['ignore','pipe','pipe']});
  const configured=compose(['config','--services']).trim().split(/\r?\n/);
  if(!Array.isArray(p.services)||p.services.some(s=>!configured.includes(s)))throw Error('Desired services absent from approved Compose');
  const observe=()=>{const raw=compose(['ps','-a','--format','json']).trim();return !raw?[]:raw.startsWith('[')?JSON.parse(raw):raw.split('\n').map(x=>JSON.parse(x))};
  const initial=planServiceRecovery(p.services,observe());
  if(mode==='apply'){
   // Only restart existing stopped containers. Missing or unhealthy containers require a human.
   for(const x of initial.filter(x=>x.action==='start'))compose(['start',x.service]);
  }
  const final=planServiceRecovery(p.services,observe());
  console.log(JSON.stringify({commit:p.commit,project:p.project,mode,initial,final},null,2));
  if(mode==='apply'&&final.some(x=>x.action!=='none'))process.exitCode=1;
 }finally{await rmdir(lock)}
}catch(e){console.error('Reconcile stopped: '+(e.status!==undefined?'command failed (details suppressed)':e.message));process.exitCode=1}
