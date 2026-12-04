// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import React,{useState,useEffect} from 'react';
import {workspaceUrl} from '../public/shared/workspace.mjs';
import campusSchema from '../examples/campusassets/schemas/asset.json';

const campus={manifest:{apiVersion:'dxtrace.io/v1',kind:'Application',metadata:{name:'campusassets',version:'1.0.0'},spec:{
 requiresCore:'>=0.3.0 <1.0.0',permissions:['asset:read','asset:create'],workflows:[],schemas:['schemas/asset.json'],routes:[{path:'/campusassets',service:'model-portal'}],audit:{enabled:true}
}},files:{'schemas/asset.json':JSON.stringify(campusSchema)}};

export default function AppMarketplace({api,onChanged}:any){
 const [apps,setApps]=useState<any[]>([]),[status,setStatus]=useState<any>(null),[candidate,setCandidate]=useState<any>(campus),[error,setError]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[confirmed,setConfirmed]=useState(false);
 async function load(){const v=await api('packages');setApps(v.applications||[])}
 useEffect(()=>{load().catch(e=>setError(e.message))},[]);
 async function run(fn:()=>Promise<any>){setBusy(true);setError('');setMessage('');try{await fn()}catch(e:any){setError(e.message)}finally{setBusy(false)}}
 const name=candidate?.manifest?.metadata?.name;
 async function inspect(){
  setStatus(null);setConfirmed(false);
  if(typeof name!=='string'||!/^[a-z][a-z0-9]{0,15}$/.test(name)||!candidate.files||typeof candidate.files!=='object')throw Error('Gói không đúng định dạng manifest + files');
  setStatus(await api('packages/'+name+'/status'));
 }
 async function apply(action:string,target:any){
  const current=await api('packages/'+target.name+'/status');
  if(current.revision!==target.revision)throw Error('Phiên bản đã thay đổi. Vui lòng xem lại trước khi thao tác.');
  const body={revision:current.revision,...(['install','upgrade'].includes(action)?{package:candidate}:{})};
  const result=await api('packages/'+target.name+'/'+action,body);
  setMessage(result.name+' · '+result.version+' · '+(result.active?'Đang hoạt động':'Đã gỡ; dữ liệu được giữ lại'));
  setStatus(null);setConfirmed(false);await load();await onChanged?.();
 }
 return <section className="panel pad" aria-label="App Store">
  <div className="actions"><h2>Kho ứng dụng · AppKit</h2><button className="secondary" disabled={busy} onClick={()=>run(load)}>Làm mới</button></div>
  <p className="muted">Cài gói khai báo đã kiểm soát. Không chạy JavaScript bên thứ ba; quyền và tương thích được xác minh ở Core khi áp dụng.</p>
  {error&&<p role="alert" className="notice danger">{error}</p>}{message&&<p role="status" className="notice">{message}</p>}
  <div className="actions"><button className="secondary" disabled={busy} onClick={()=>{setCandidate(campus);setStatus(null);setConfirmed(false)}}>Mẫu Campus Assets</button>
  <label>Nhập gói JSON (manifest + files)<input type="file" accept=".json,application/json" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)run(async()=>{setStatus(null);setConfirmed(false);if(f.size>300000)throw Error('Tệp vượt 300 KB');setCandidate(JSON.parse(await f.text()))})}}/></label></div>
  <p><strong>{name||'Gói chưa hợp lệ'}</strong> · {candidate?.manifest?.metadata?.version||'—'}</p>
  <p>Quyền yêu cầu: {Array.isArray(candidate?.manifest?.spec?.permissions)?candidate.manifest.spec.permissions.filter((x:any)=>typeof x==='string').join(', '):'Không hợp lệ'}</p>
  <button className="secondary" disabled={busy} onClick={()=>run(inspect)}>Kiểm tra trạng thái phiên bản</button>
  {status&&<div>
   <p>{status.active?'Đang cài v'+status.version:'Chưa cài hoặc đã gỡ'} · Revision {status.revision}</p>
   <label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)} disabled={busy}/> Tôi đã xem quyền và phiên bản. Core sẽ từ chối schema không tương thích.</label>
   <button disabled={busy||!confirmed} onClick={()=>run(()=>apply(status.active?'upgrade':'install',status))}>{status.active?'Nâng cấp gói':'Cài gói'}</button>
  </div>}
  <h3>Đã cài đặt</h3>
  {apps.length===0?<p>Chưa có gói hoạt động.</p>:<div className="table-scroll"><table><thead><tr><th>Ứng dụng</th><th>Phiên bản</th><th>Thao tác</th></tr></thead><tbody>{apps.map(a=><tr key={a.name}><td><a href={workspaceUrl(a.route.path,location.search)}>{a.name}</a></td><td>{a.version}</td><td><div className="actions"><button className="secondary small" disabled={busy||!a.rollbackVersion} onClick={()=>{if(window.confirm('Quay lại phiên bản '+a.rollbackVersion+'?'))run(()=>apply('rollback',a))}}>Rollback</button><button className="secondary small" disabled={busy} onClick={()=>{if(window.confirm('Gỡ ứng dụng? Hồ sơ được giữ lại.'))run(()=>apply('uninstall',a))}}>Gỡ</button></div></td></tr>)}</tbody></table></div>}
 </section>
}
