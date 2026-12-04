// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import React,{useState} from 'react';
import {searchWorkspace} from '../lib/workspace-search.mjs';
export default function WorkspaceSearch({state}:any){
 const [term,setTerm]=useState('');
 const results=searchWorkspace(state,term);
 return <details className="workspace-global-search"><summary>Tìm trong kho</summary>
  <label>Tìm hồ sơ<input value={term} onChange={e=>setTerm(e.target.value)} maxLength={100} placeholder="Mã lô, thiết bị, sự cố"/></label>
  <div role="status">{term.trim().length>=2?results.length+' kết quả (tối đa 12)':'Nhập ít nhất 2 ký tự'}</div>
  {results.map((r,i)=><p key={i}><a href={r.href} onClick={()=>setTerm('')}>{r.title}</a> · {r.kind}</p>)}
  <small>Chỉ tìm trên dữ liệu của kho hiện tại đã tải về. Với hồ sơ mở rộng, dùng tìm kiếm trong Nghiệp vụ mở rộng.</small>
 </details>
}
