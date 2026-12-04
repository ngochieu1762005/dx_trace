/* SPDX-FileCopyrightText: 2026 DX-TRACE contributors
 * SPDX-License-Identifier: MIT
 * DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
 */
/* DX-TRACE | Observed cold-chain status, including synthetic-source labels.
 * SPDX-License-Identifier: MIT
 * Copyright (c) 2026 DX-TRACE contributors. See LICENSE. */
import React,{useEffect,useState} from 'react';
import {observedTwin} from '../lib/digital-twin.mjs';
import {AlertTriangle,FlaskConical,ShieldAlert} from 'lucide-react';

export default function ColdChainStatus({reading,lot,incident,synthetic,onIncident,onEvidence}:any){
 const [now,setNow]=useState(()=>Date.now());
 useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),15000);return ()=>clearInterval(timer)},[]);
 if(!reading||!lot)return null;
 const twin=observedTwin(reading,lot,now);
 const outside=twin.excursion===true;
 const held=['quarantine','recall'].includes(lot.status);
 return <div className="cold-chain-status">
  {(synthetic||incident?.synthetic)&&<span className="cold-chain-fixture"><FlaskConical size={13} aria-hidden="true"/>Dữ liệu cảm biến mô phỏng</span>}
  <p className="cold-chain-observation" role="status">{twin.freshness==='recent'?'Số đo gần đây':twin.freshness==='stale'?'Số đo cũ · cần kiểm tra kết nối':'Chưa có thời điểm đo hợp lệ'}{twin.observedAt&&' · '+new Date(twin.observedAt).toLocaleString('vi-VN')}{twin.temperature!==null&&' · '+twin.temperature+' °C'}</p>
  {outside&&<p className="cold-chain-excursion"><AlertTriangle size={15} aria-hidden="true"/><span>Phát hiện nhiệt độ vượt ngưỡng{!held&&' · chờ đủ chuỗi số đo để kích hoạt cách ly'}</span></p>}
  {held&&<p className="cold-chain-hold"><ShieldAlert size={15} aria-hidden="true"/>{lot.status==='recall'?'Lô đang thu hồi · đã chặn giao':'Lô đã cách ly · đã chặn giao'}</p>}
  {incident&&<div className="cold-chain-review"><button className="text-link" onClick={onIncident}>Mở sự cố {incident.id}</button>{incident.review&&<small>{incident.review.outcome?'Flowable đã có kết quả: '+incident.review.outcome:incident.review.instance?'Flowable đang thẩm định':'Đã giữ lô; đang chờ đồng bộ Flowable'}</small>}{onEvidence&&<button className="text-link" onClick={onEvidence}>Đối chiếu bằng chứng</button>}</div>}
 </div>;
}
