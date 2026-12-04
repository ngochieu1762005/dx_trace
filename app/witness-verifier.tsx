// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import React,{useState} from 'react';
import {verifyWitnessProof} from '../public/shared/witness-verify.mjs';

export default function WitnessVerifier(){
 const [proof,setProof]=useState<File|null>(null),[key,setKey]=useState<File|null>(null);
 const [status,setStatus]=useState(''),[busy,setBusy]=useState(false);
 async function run(){
  setBusy(true);setStatus('');
  try{
   if(!proof||!key||proof.size>65536||key.size>4096)throw Error('Chọn hai tệp hợp lệ trong giới hạn kích thước.');
   if(!crypto.subtle)throw Error('Cần HTTPS hoặc localhost để kiểm chứng.');
   const valid=await verifyWitnessProof(JSON.parse(await proof.text()),await key.text());
   setStatus(valid?'Hợp lệ: mã băm sự kiện nằm trong cây đã được khóa witness này ký.':'Không hợp lệ hoặc trình duyệt không hỗ trợ Ed25519.');
  }catch(e:any){setStatus(e.message||'Không đọc được tệp.')}finally{setBusy(false)}
 }
 return <details className="evidence-demo">
  <summary>Kiểm chứng Merkle Proof thực</summary>
  <p>Chọn proof JSON do witness tạo và khóa công khai PEM nhận từ nguồn tin cậy riêng. Tệp được đọc trên thiết bị, không gửi lên máy chủ. Đây là xác minh sự kiện nằm trong checkpoint, không thay thế kiểm tra toàn bộ quyết định.</p>
  <p><label>Gói Merkle Proof <input type="file" accept=".json,application/json" disabled={busy} onChange={e=>{setProof(e.target.files?.[0]??null);setStatus('')}}/></label></p>
  <p><label>Khóa công khai độc lập <input type="file" accept=".pem" disabled={busy} onChange={e=>{setKey(e.target.files?.[0]??null);setStatus('')}}/></label></p>
  <button className="secondary" disabled={busy||!proof||!key} onClick={run}>{busy?'Đang kiểm tra…':'Xác minh tại thiết bị'}</button>
  <p role="status" aria-live="polite">{status}</p>
 </details>;
}
