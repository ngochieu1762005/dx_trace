/* SPDX-FileCopyrightText: 2026 DX-TRACE contributors
 * SPDX-License-Identifier: MIT
 * DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
 */
import React, {useEffect, useRef, useState} from 'react';
import {createPortal, flushSync} from 'react-dom';
import {Printer} from 'lucide-react';
import {recallImpact} from '../lib/impact.mjs';
import {lotTraceUrl} from './scanner';
import './lot-print.css';

type Lot = {
 id: string; code: string; product: string; supplier: string; location: string;
 created: string; expiry: string; quantity: number; unit: string; status: string;
 min_temp: number; max_temp: number; barcode?: string; notes?: string;
};
type State = {
 name: string; demo?: boolean; serverTime: string;
 lots: Lot[];
 partners: {id: string; name: string}[];
 shipments: {id: string; lot: string; destination: string; status: string; quantity: number;
   returnedQuantity?: number; created: string; updated?: string}[];
 incidents: {id: string; lot: string; status: string; reason: string; severity: string;
   created: string; updated?: string}[];
 devices: {id: string; lot: string; name: string}[];
 readings: {id: string; lot?: string; device: string; recorded: string; temperature: number; synthetic?: boolean}[];
 events: {id: string; entity: string; action: string; detail: string; actor: string; created: string}[];
 files: {id: string; entity: string; name: string}[];
};
type Report = {
 state: State; lot: Lot; available: number; labels: Record<string,string>; online: boolean;
 printedAt: Date; link: string; qr: string;
};

const number = new Intl.NumberFormat('vi-VN');
const dayParts = {day:'2-digit',month:'2-digit',year:'numeric',timeZone:'Asia/Ho_Chi_Minh'} as const;
const calendar = new Intl.DateTimeFormat('vi-VN',dayParts);
const clock = new Intl.DateTimeFormat('vi-VN',{...dayParts,hour:'2-digit',minute:'2-digit'});
function date(value: string | Date, withTime = false) {
 const instant = new Date(value);
 return Number.isFinite(instant.getTime()) ? (withTime ? clock : calendar).format(instant) : '—';
}

function PrintReport({state,lot,available,labels,online,printedAt,link,qr}: Report) {
 const flow = recallImpact(state,lot.id)!;
 const {total,destinations} = flow;
 const partners = new Map(state.partners.map(p=>[p.id,p.name]));
 const shipments = state.shipments.filter(row=>row.lot===lot.id);
 const incidents = state.incidents.filter(row=>row.lot===lot.id);
 const related = new Set([lot.id,...shipments.map(row=>row.id),...incidents.map(row=>row.id)]);
 const events = state.events.filter(row=>related.has(row.entity))
  .sort((a,b)=>b.created.localeCompare(a.created)).slice(0,8);
 const devices = new Map(state.devices.filter(row=>row.lot===lot.id).map(row=>[row.id,row.name]));
 const readings = state.readings.filter(row=>row.lot===lot.id || (!row.lot && devices.has(row.device)))
  .sort((a,b)=>b.recorded.localeCompare(a.recorded)).slice(0,6);
 const attachments = state.files.filter(row=>row.entity===lot.id);
 const qty = (value: number)=>number.format(value);
 const status = (value: string)=>value==='review-rejected'?'Thẩm định từ chối':labels[value]||value;
 const expired = lot.expiry<printedAt.toISOString().slice(0,10);
 const openIncident = incidents.some(row=>row.status!=='closed');
 const restriction = [
  lot.status==='quarantine'?'Đang cách ly':
   lot.status==='recall'?(openIncident?'Đang thu hồi':'Lô vẫn bị chặn xuất'):
   lot.status!=='active'?status(lot.status):'',
  expired?'Đã hết hạn sử dụng':''
 ].filter(Boolean).join(' · ');
 const hasRecall = lot.status==='recall';
 const fields = [
  ['Nhà cung cấp',partners.get(lot.supplier)||lot.supplier||'—'],['Vị trí lưu kho',lot.location||'—'],
  ['Ngày nhập',date(lot.created)],['Hạn sử dụng',date(lot.expiry)],
  ['Ngưỡng bảo quản',`${qty(lot.min_temp)} đến ${qty(lot.max_temp)} °C`],['Mã vạch',lot.barcode||'Chưa khai báo']
 ];

 return <article className="lot-print-report" lang="vi">
  <div className="lot-print-masthead">
   <div>
    <div className="lot-print-brand">DX-TRACE <span>{state.name}</span></div>
    <h1>Hồ sơ truy xuất lô hàng</h1>
    <p className="lot-print-product">{lot.product} <span>· {lot.code}</span></p>
    <p className="lot-print-meta">
     {state.demo?'Kho thực hành · Dữ liệu mô phỏng':'Kho vận hành'}<br/>
     Lập lúc {date(printedAt,true)} (GMT+7) · {online?'Đồng bộ lúc':'Mất kết nối · Đồng bộ gần nhất lúc'} {date(state.serverTime,true)}
    </p>
   </div>
   <a className="lot-print-link" href={link}>
    {qr&&<img src={qr} alt="" width={96} height={96}/>}
    <span>Mở hồ sơ nội bộ</span>
   </a>
  </div>

  <dl className="lot-print-facts">
   {fields.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>

  <section>
   <h2>Đối soát số lượng <small>Đơn vị {lot.unit}</small></h2>
   {restriction&&<p className="lot-print-hold"><strong>Chặn xuất</strong> · {restriction}</p>}
   <dl className="lot-print-totals">
    <div><dt>Đã nhập</dt><dd>{qty(lot.quantity)}</dd></div>
    <div><dt>Có thể xuất</dt><dd>{qty(available)}</dd></div>
    <div><dt>Giữ tại kho</dt><dd>{qty(total.reserved)}</dd></div>
    <div><dt>Đã giao</dt><dd>{qty(total.sent)}</dd></div>
    <div><dt>Đã nhận trả</dt><dd>{qty(total.received)}</dd></div>
    <div><dt>{hasRecall?'Còn phải thu':'Còn tại điểm nhận'}</dt><dd>{qty(total.outstanding)}</dd></div>
   </dl>
   {destinations.length>0?<>
    <table className="lot-print-numbers">
     <thead><tr><th scope="col">Điểm nhận</th><th scope="col">Giữ tại kho</th><th scope="col">Đã giao</th><th scope="col">Đã nhận trả</th><th scope="col">Còn tại điểm nhận</th></tr></thead>
     <tbody>{destinations.map(row=><tr key={row.id}>
      <th scope="row">{row.name}</th><td>{qty(row.reserved)}</td><td>{qty(row.sent)}</td>
      <td>{qty(row.received)}</td><td>{qty(row.outstanding)}</td>
     </tr>)}</tbody>
    </table>
    <p className="lot-print-caption">Còn tại điểm nhận = đã giao − đã nhận trả. Hàng giữ tại kho đang chờ giao.</p>
   </>:<p>Chưa có phiếu giữ hàng hoặc giao hàng cho lô này.</p>}
  </section>

  {incidents.length>0&&<section>
   <h2>Sự cố và thu hồi</h2>
   {incidents.map(row=><div className="lot-print-incident" key={row.id}>
    <p><b>{row.id}</b> · {status(row.status)} · Mức độ {status(row.severity)}</p>
    <p>{row.reason}</p>
    <p className="lot-print-caption">Ghi nhận {date(row.created,true)} · Cập nhật {date(row.updated||row.created,true)}</p>
   </div>)}
  </section>}

  {shipments.length>0&&<section>
   <h2>Phiếu xuất liên quan <small>Đơn vị {lot.unit}</small></h2>
   <table>
    <thead><tr><th scope="col">Mã phiếu / Điểm nhận</th><th scope="col">Trạng thái</th><th scope="col">Theo phiếu</th><th scope="col">Nhận trả</th><th scope="col">Cập nhật</th></tr></thead>
    <tbody>{shipments.map(row=><tr key={row.id}>
     <th scope="row">{row.id}<span>{partners.get(row.destination)||row.destination}</span></th>
     <td>{status(row.status)}</td><td>{qty(row.quantity)}</td>
     <td>{row.status==='reserved'||row.status==='cancelled'?'—':qty(row.returnedQuantity??(row.status==='returned'?row.quantity:0))}</td>
     <td>{date(row.updated||row.created,true)}</td>
    </tr>)}</tbody>
   </table>
  </section>}

  {readings.length>0&&<section className="lot-print-readings">
   <h2>Số đo nhiệt độ gần nhất <small>Tối đa 6 lần đo</small></h2>
   <table>
    <thead><tr><th scope="col">Thời điểm đo</th><th scope="col">Thiết bị</th><th scope="col">Nhiệt độ</th><th scope="col">Theo ngưỡng lô</th></tr></thead>
    <tbody>{readings.map(row=><tr key={row.id}>
     <td>{date(row.recorded,true)}</td><td>{devices.get(row.device)||row.device}{row.synthetic?' · Mô phỏng':''}</td>
     <td>{qty(row.temperature)} °C</td>
     <td>{row.temperature<lot.min_temp||row.temperature>lot.max_temp?'Vượt ngưỡng':'Trong ngưỡng'}</td>
    </tr>)}</tbody>
   </table>
  </section>}

  {events.length>0&&<section>
   <h2>Nhật ký gần nhất <small>Tối đa 8 thao tác</small></h2>
   <table className="lot-print-events">
    <thead><tr><th scope="col">Thời điểm</th><th scope="col">Người thực hiện</th><th scope="col">Thao tác</th></tr></thead>
    <tbody>{events.map(row=><tr key={row.id}>
     <td>{date(row.created,true)}</td><td>{row.actor}</td><td>{row.detail||row.action}</td>
    </tr>)}</tbody>
   </table>
  </section>}

  {attachments.length>0&&<section>
   <h2>Tệp đính kèm <small>{qty(attachments.length)} tệp</small></h2>
   <ul>{attachments.map(row=><li key={row.id}>{row.name}</li>)}</ul>
   <p className="lot-print-caption">Mở hồ sơ nội bộ để xem hoặc tải tệp gốc.</p>
  </section>}

  {lot.notes&&<section><h2>Ghi chú lô</h2><p>{lot.notes}</p></section>}

  <section className="lot-print-signoff">
   <h2>Xác nhận đối soát</h2>
   <div className="lot-print-signatures"><div>Người lập</div><div>Người kiểm tra</div></div>
  </section>
 </article>;
}

export default function LotPrintButton(props: Omit<Report,'link'|'qr'|'printedAt'>) {
 const button = useRef<HTMLButtonElement>(null);
 const [report,setReport] = useState<Report|null>(null);
 const [preparing,setPreparing] = useState(false);
 useEffect(()=>{
  const clearReport = ()=>setReport(null);
  window.addEventListener('afterprint',clearReport);
  return ()=>window.removeEventListener('afterprint',clearReport);
 },[]);

 async function print() {
  setPreparing(true);
  const previousTitle = document.title;
  try {
   const printedAt = new Date();
   const link = lotTraceUrl(props.lot.id);
   let qr = '';
   try {
    const {toDataURL} = await import('qrcode');
    qr = await toDataURL(link,{width:320,margin:4,errorCorrectionLevel:'M'});
    const image = new Image();
    image.src = qr;
    await image.decode();
   } catch {
    qr = ''; // The internal link still works if the QR cannot be prepared.
   }
   if (!button.current?.isConnected) return;
   flushSync(()=>setReport({...props,printedAt,link,qr}));
   document.title = 'DX-TRACE - Hồ sơ lô '+props.lot.code;
   window.print();
  } finally {
   document.title = previousTitle;
   setPreparing(false);
  }
 }

 return <>
  <button ref={button} type="button" className="secondary" onClick={print} disabled={preparing}>
   <Printer size={14}/>{preparing?'Đang chuẩn bị…':'In hồ sơ'}
  </button>
  {report&&createPortal(<PrintReport {...report}/>,document.body)}
 </>;
}
