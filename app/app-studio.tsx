/* SPDX-FileCopyrightText: 2026 DX-TRACE contributors
 * SPDX-License-Identifier: MIT
 * DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
 */
/* SPDX-License-Identifier: MIT
 * SPDX-FileCopyrightText: 2026 DX-TRACE contributors */
import React from 'react';

const roles = {owner: 'Chủ kho', manager: 'Quản lý', warehouse: 'Nhân viên kho', viewer: 'Người xem'};

type Props = {source:string; onChange:(text:string)=>void; disabled:boolean};
export default function AppStudio({source,onChange,disabled}:Props){
 let app;
 try{app=JSON.parse(source)}catch{return null}
 const model=app?.spec?.model;
 if(!model||!Array.isArray(model.fields)||!Array.isArray(model.workflow?.transitions)||!app.metadata ||
    model.fields.some((f:any)=>!f||typeof f.key!=='string') ||
    model.workflow.transitions.some((edge:any)=>!edge||!Array.isArray(edge.roles)))return null;
 function edit(change:()=>void){change();onChange(JSON.stringify(app,null,2))}
 return <fieldset disabled={disabled}><legend>Thiết kế ứng dụng</legend>
  <label>Tên ứng dụng<input value={model.name||''} onChange={e=>edit(()=>{model.name=e.target.value;app.metadata.name=e.target.value})}/></label>
  <label>Phiên bản<input value={app.metadata.version||''} onChange={e=>edit(()=>{app.metadata.version=e.target.value})}/></label>
  <h3>Trường dữ liệu</h3>
  {model.fields.map((field:any,i:number)=><div className="actions" key={i}><code>{field.key}</code>
   <label>Nhãn<input value={field.label||''} onChange={e=>edit(()=>{field.label=e.target.value})}/></label>
   <label><input type="checkbox" checked={!!field.required} onChange={e=>edit(()=>{field.required=e.target.checked})}/> Bắt buộc</label></div>)}
  <button type="button" className="secondary" onClick={()=>edit(()=>{
   const keys=new Set(model.fields.map((f:any)=>f.key));let i=1;while(keys.has('field_'+i))i++;
   model.fields.push({key:'field_'+i,label:'Trường '+i,type:'text',required:false})
  })}>Thêm trường văn bản</button>
  <h3>Thiết kế quy trình trực quan</h3>
  <div className="table-scroll" role="region" aria-label="Sơ đồ trạng thái"><div style={{display:'flex',gap:8,flexWrap:'wrap',padding:8}}>{model.workflow.states?.map((state:string)=><span key={state} className="badge">{state===model.workflow.initial?'Bắt đầu · ':''}{state}{model.workflow.terminal?.includes(state)?' · Kết thúc':''}</span>)}</div></div>
  <p className="muted">Chọn trạng thái đầu và cuối cho từng đường chuyển. Kiểm tra kế hoạch ở Core trước khi cài.</p>
  {model.workflow.transitions.map((edge:any,i:number)=><fieldset key={i}><legend>{edge.from} → {edge.to}</legend>
   <div className="actions"><label>Từ<select value={edge.from} onChange={e=>edit(()=>{edge.from=e.target.value})}>{model.workflow.states?.map((s:string)=><option key={s}>{s}</option>)}</select></label>
   <label>Đến<select value={edge.to} onChange={e=>edit(()=>{edge.to=e.target.value})}>{model.workflow.states?.map((s:string)=><option key={s}>{s}</option>)}</select></label>
   <button type="button" className="secondary small" onClick={()=>edit(()=>{model.workflow.transitions.splice(i,1)})}>Xóa đường chuyển</button></div>
   <label><input type="checkbox" checked={!!edge.differentActor} onChange={e=>edit(()=>{edge.differentActor=e.target.checked})}/> Người thực hiện khác người trước</label>
   <label><input type="checkbox" checked={!!edge.reasonRequired} onChange={e=>edit(()=>{edge.reasonRequired=e.target.checked})}/> Bắt buộc ghi lý do</label>
   {Object.entries(roles).map(([role,label])=><label key={role}><input type="checkbox" checked={edge.roles?.includes(role)||false} onChange={e=>edit(()=>{
    const roles=new Set(edge.roles);if(e.target.checked)roles.add(role);else roles.delete(role);edge.roles=[...roles]
   })}/>{label}</label>)}</fieldset>)}
  <button type="button" className="secondary" disabled={!Array.isArray(model.workflow.states)||model.workflow.states.length<2} onClick={()=>edit(()=>{model.workflow.transitions.push({from:model.workflow.states[0],to:model.workflow.states[1],roles:['owner']})})}>Thêm đường chuyển</button>
 </fieldset>;
}
