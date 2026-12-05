/* SPDX-FileCopyrightText: 2026 DX-TRACE contributors
 * SPDX-License-Identifier: MIT
 * DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
 */
/*
 * DX-TRACE | Warehouse operations console and navigation
 *
 * @Project DX-TRACE
 * @Maintainer DX-TRACE contributors
 * @File app/console.tsx
 * SPDX-License-Identifier: MIT
 *
 * MIT License
 *
 * Copyright (c) 2026 DX-TRACE contributors
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
'use client';
import {signInUrl, sessionRequest} from '../public/shared/session.mjs';
import Impact from './impact';
import DispatchOverview from './dispatch-overview';
import WorkspaceDialog from './workspace-dialog';
import LotPrintButton from './lot-print';
import {recallImpact} from '../lib/impact.mjs';
import Platform from './platform';
import AuditEvidence from './audit';
import ColdChainStatus from './cold-chain';
import WorkQueue from './work-queue';
import Scanner,{QRLabel} from './scanner';
import {canDownloadAttachment} from '../lib/attachments.mjs';
import {availableStock, filterLots, eligibleLots, csvText, searchText} from '@/lib/inventory-view.mjs';
import {resolveScan} from '@/lib/scan.mjs';
import React,{useEffect,useRef,useState,useCallback} from 'react';
import {ScanLine,LayoutDashboard,Boxes,Truck,GitBranch,ShieldAlert,Building2,Radio,BookOpen,MessageSquare,Activity,Settings,Plus,Search,RefreshCw,ChevronRight,ChevronDown,ArrowRight,ArrowUpRight,Download,Package,Check,CheckCircle2,X,Loader2,LogOut,Menu,Copy,Paperclip,FileText,Send,ShieldCheck,ExternalLink,KeyRound} from 'lucide-react';
const nav=[['overview','Tổng quan',LayoutDashboard],['lots','Lô hàng',Boxes],['shipments','Giao nhận',Truck],['trace','Truy xuất',GitBranch],['incidents','Sự cố & thu hồi',ShieldAlert],['partners','Đối tác',Building2],['devices','Thiết bị',Radio],['inbox','Việc cần làm',CheckCircle2],['documents','Tài liệu',BookOpen],['assistant','Trợ lý nghiệp vụ',MessageSquare],['requests','Đề xuất nội bộ',CheckCircle2],['platform','Nghiệp vụ mở rộng',Boxes],['audit','Nhật ký',Activity],['guide','Hướng dẫn sử dụng',BookOpen]] as const;
const labels:Record<string,string>={draft:'Bản nháp',submitted:'Chờ duyệt',rejected:'Từ chối',disabled:'Đã khóa',active:'Khả dụng',reserved:'Đã giữ hàng',delivered:'Đã giao',returned:'Đã nhận trả',cancelled:'Đã hủy',pending:'Chờ xử lý',approved:'Đang thu hồi',closed:'Đã đóng',quarantine:'Cách ly',recall:'Đang thu hồi',supplier:'Nhà cung cấp',destination:'Điểm nhận',high:'Cao',medium:'Trung bình',critical:'Khẩn cấp',owner:'Chủ không gian',manager:'Quản lý',warehouse:'Nhân viên kho',viewer:'Chỉ xem'};
const date=(d:string,full=false)=>d?new Date(d).toLocaleString('vi-VN',full?{dateStyle:'short',timeStyle:'short'}:{dateStyle:'short'}):'—';
const fmt=(n:number)=>new Intl.NumberFormat('vi-VN').format(n||0);
// Slots in the locally bundled food illustration sheet.
const productPictures = [
  /sữa|váng/i, /xà lách|bó xôi/i, /cà chua/i, /bông cải/i, /phô mai/i,
  /dưa leo/i, /ớt chuông/i, /cà rốt/i, /trà/i, /dâu tây/i, /nấm/i,
  /tôm/i, /mực/i, /gạo/i, /xoài/i, /bưởi/i, /hạt sen/i
];
function ProductPicture({name}:{name:string}){
 const slot=productPictures.findIndex(pattern=>pattern.test(name));
 return <span aria-hidden="true" className="product-picture" style={slot<0?undefined:{backgroundImage:'url(/products/food-illustrations.webp)',backgroundPosition:(slot*100/(productPictures.length-1))+'% center'}}>{slot<0&&<Package size={20}/>}</span>;
}
function areaUrl(path:string){const area=new URLSearchParams(location.search).get('area');return '/api/'+path+(area==='training'?(path.includes('?')?'&':'?')+'area=training':'')}
async function api(path:string,body?:any,requestKey?:string){return sessionRequest(areaUrl(path),{method:body?'POST':'GET',headers:body instanceof FormData?{}:body?{'content-type':'application/json','idempotency-key':requestKey||crypto.randomUUID()}:undefined,body:body instanceof FormData?body:body?JSON.stringify(body):undefined})}
function Badge({value}:{value:string}){return <span className={'badge b-'+value}><i/>{labels[value]||value}</span>}
function Empty({title,description,children,icon:Icon=Package}:any){return <div className="empty"><span className="empty-icon"><Icon size={25} strokeWidth={1.5}/></span><h3>{title}</h3><p>{description}</p>{children}</div>}
function Table({headers,children}:any){
 const rows=React.Children.toArray(children),size=25;
 const [requested,setPage]=useState(0);
 const page=Math.min(requested,Math.max(0,Math.ceil(rows.length/size)-1));
 const first=page*size;
 return <><div className="table-scroll"><table><thead><tr>{headers.map((h:string,i:number)=><th key={i}>{h}</th>)}</tr></thead><tbody>{rows.length?rows.slice(first,first+size):<tr><td colSpan={headers.length} className="empty-result">Không có bản ghi phù hợp.</td></tr>}</tbody></table></div>
 {rows.length>size&&<nav className="pager" aria-label="Trang của bảng"><span>{first+1}–{Math.min(rows.length,first+size)} / {rows.length}</span><button className="small secondary" disabled={!page} onClick={()=>setPage(page-1)}>Trước</button><button className="small secondary" disabled={first+size>=rows.length} onClick={()=>setPage(page+1)}>Sau</button></nav>}</>
}
function TraceLotPicker({lots,current,onSelect}:{lots:any[];current:string;onSelect:(id:string)=>void}){
 const [term,setTerm]=useState('');
 const matches=filterLots(lots,[],{query:term});
 return <div className="trace-picker">
   <input type="search" aria-label="Tìm lô truy xuất" placeholder="Tìm mã lô, tên, mã vạch hoặc vị trí…" value={term} onChange={e=>setTerm(e.target.value)}/>
   <select aria-label="Chọn lô truy xuất" disabled={!matches.length} value={matches.some(l=>l.id===current)?current:''}
     onChange={e=>{if(e.target.value){setTerm('');onSelect(e.target.value)}}}>
     <option value="" disabled>{matches.length?'Chọn lô trong kết quả':'Không tìm thấy lô'}</option>
     {matches.map(l=><option key={l.id} value={l.id}>{l.code} · {l.product}</option>)}
   </select>
 </div>;
}
function Stat({label,value,detail,icon:Icon}:any){return <div className="stat"><label>{label}<Icon size={17}/></label><strong>{fmt(value)}</strong><small>{detail}</small></div>}
export default function Console(){
 const [scanning,setScanning]=useState(false);
 const [lotFocus,setLotFocus]=useState('all');
 const [showAlerts,setShowAlerts]=useState(false);
 const [s,setS]=useState<any>(null),[err,setErr]=useState(''),[unauth,setUnauth]=useState(false),[loading,setLoading]=useState(true),[page,setPage]=useState('overview'),[selected,setSelected]=useState(''),[query,setQuery]=useState(''),[filter,setFilter]=useState('all'),[modal,setModal]=useState<any>(null),[formError,setFormError]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[mobile,setMobile]=useState(false),[barcode,setBarcode]=useState(''),[product,setProduct]=useState<any>(null),[messages,setMessages]=useState<any[]>([]),[question,setQuestion]=useState(''),[answering,setAnswering]=useState(false);
 const load=useCallback(async()=>{try{setS(await api('state'));setErr('');setUnauth(false)}catch(e:any){if(e.status===401||e.status===403)setS(null);setErr(e.message);setUnauth(e.status===401)}finally{setLoading(false)}},[]);
 useEffect(()=>{load()},[load]);
 const historyId = modal?.sensor?.offset === 0 ? modal.sensor.id : undefined;
 const demoHistory = Boolean(s?.demo && historyId?.startsWith('DX-SENSOR-'));
 useEffect(()=>{
   let active = true;
   let pending = false;
   async function refresh(){
     if (!active || pending || document.visibilityState !== 'visible') return;
     pending = true;
     try {
       await Promise.all([
         load(),
         historyId && !demoHistory && api('sensor-history/'+encodeURIComponent(historyId)+'?offset=0')
           .then(data=>{
             if (active) setModal((current:any)=>
               current?.sensor?.id === historyId && current.sensor.offset === 0
                 ? {...current,sensor:{...current.sensor,...data}}
                 : current);
           }).catch(()=>{/* Keep the last readings until the next successful refresh. */})
       ]);
     } finally { pending = false; }
   }
   const timer = window.setInterval(refresh,['devices','trace','incidents'].includes(page) || historyId ? 5000 : 60000);
   document.addEventListener('visibilitychange',refresh);
   return ()=>{
     active = false;
     window.clearInterval(timer);
     document.removeEventListener('visibilitychange',refresh);
   };
 },[load,page,historyId,demoHistory]);
 useEffect(()=>{const update=()=>{let [p,...parts]=(location.hash.slice(1)||'overview').split('/');const id=parts.join('/');if(![...nav.map(x=>x[0]),'settings'].includes(p as any))p='overview';setPage(p);setSelected(id||'');setQuery('');setFilter('all');setLotFocus('all');setMobile(false)};update();addEventListener('hashchange',update);return()=>removeEventListener('hashchange',update)},[]);
 const ready=Boolean(s);
 const previousPage=useRef('');
 useEffect(()=>{
   if(!ready)return;
   const changed=previousPage.current!==page;
   previousPage.current=page;
   const record=page==='incidents'&&selected?document.getElementById('incident-'+selected):null;
   if(record){record.focus();return}
   if(changed){
     window.scrollTo(0,0);
     document.getElementById('workspace-title')?.focus({preventScroll:true});
   }
 },[page,selected,ready]);
 const dismissMenu=useCallback(()=>{
   setMobile(false);
   requestAnimationFrame(()=>document.getElementById('warehouse-menu')?.focus());
 },[]);
 useEffect(()=>{
   if(!mobile)return;
   const close=(event:KeyboardEvent)=>{if(event.key==='Escape')dismissMenu()};
   const wide=matchMedia('(min-width:761px)');
   const resize=()=>{if(wide.matches)setMobile(false)};
   window.addEventListener('keydown',close);
   wide.addEventListener('change',resize);
   document.getElementById('warehouse-nav-close')?.focus();
   return ()=>{window.removeEventListener('keydown',close);wide.removeEventListener('change',resize)};
 },[mobile,dismissMenu]);
 const go=(p:string,id='')=>{location.hash=p+(id?'/'+id:'')};
 const toast=(m:string)=>{setNotice(m);setTimeout(()=>setNotice(''),4500)};
 const can=s&&['owner','manager','warehouse'].includes(s.me.role),manager=s&&['owner','manager'].includes(s.me.role);
 const lot=(id:string)=>s.lots.find((l:any)=>l.id===id),partner=(id:string)=>s.partners.find((p:any)=>p.id===id)?.name||'—';
 const stock=(l:any)=>availableStock(l,s.shipments);
 const active=(l:any)=>l?.status==='active'&&l.expiry>=new Date().toISOString().slice(0,10);
 const match=(...values:any[])=>searchText(values.join(' ')).includes(searchText(query));
 const visibleDocuments=page==='documents'&&s?s.documents.filter((d:any)=>match(d.title,d.id,d.content)):[];
 const form=(title:string,description:string,endpoint:string,fields:any[],payload={})=>{setFormError('');setModal({title,description,endpoint,fields,payload,requestKey:crypto.randomUUID()})};
 const f=(name:string,label:string,type='text',value:any='',options?:any[],optional=false)=>({name,label,type,value,options,optional});
 function partnerForm(kind='supplier'){form('Thêm đối tác','Thông tin dùng chung trong hồ sơ lô hàng và giao nhận.','partners',[f('name','Tên đối tác'),f('kind','Loại đối tác','select',kind,[['supplier','Nhà cung cấp'],['destination','Điểm nhận']]),f('contact','Liên hệ','text','',undefined,true),f('address','Địa chỉ','text','',undefined,true)])}
 function lotForm(){if(!s.partners.some((p:any)=>p.kind==='supplier'))return partnerForm();form('Nhập lô hàng','Tạo hồ sơ nguồn gốc, hạn dùng và ngưỡng bảo quản.','lots',[f('code','Mã lô'),f('barcode','Mã vạch','text',product?.barcode||'',undefined,true),f('product','Tên sản phẩm','text',product?.name||''),f('supplier','Nhà cung cấp','select','',s.partners.filter((p:any)=>p.kind==='supplier').map((p:any)=>[p.id,p.name])),f('quantity','Số lượng nhập','number'),f('unit','Đơn vị','text','hộp'),f('expiry','Hạn sử dụng','date'),f('location','Vị trí lưu kho'),f('min_temp','Nhiệt độ thấp nhất (°C)','number',2),f('max_temp','Nhiệt độ cao nhất (°C)','number',8),f('notes','Ghi chú','textarea','',undefined,true)]);setProduct(null)}
 function shipmentForm(id=''){if(!s.lots.some((l:any)=>active(l)&&stock(l)>0))return toast('Cần có lô còn hạn và khả dụng');if(!s.partners.some((p:any)=>p.kind==='destination'))return partnerForm('destination');form('Lập phiếu xuất','Lô được xếp theo hạn dùng gần nhất (FEFO). Kiểm tra và giữ tồn kho khi lưu phiếu.','shipments',[f('lot','Lô hàng','select',id,eligibleLots(s.lots,s.shipments).map((l:any)=>[l.id,l.code+' · '+l.product+' · còn '+stock(l)+' '+l.unit])),f('destination','Điểm nhận','select','',s.partners.filter((p:any)=>p.kind==='destination').map((p:any)=>[p.id,p.name])),f('quantity','Số lượng','number')])}
 function incidentForm(id=''){if(!s.lots.length)return toast('Nhập lô hàng trước khi ghi nhận sự cố');form('Ghi nhận sự cố','Lô sẽ được cách ly ngay khi lưu.','incidents',[f('lot','Lô liên quan','select',id,s.lots.map((l:any)=>[l.id,l.code+' · '+l.product])),f('severity','Mức ưu tiên','select','medium',[['medium','Trung bình'],['high','Cao'],['critical','Khẩn cấp']]),f('reason','Mô tả sự cố','textarea')])}
 function deviceForm(){if(!s.lots.length)return toast('Cần có lô trước khi kết nối thiết bị');form('Kết nối thiết bị','Khóa chỉ hiển thị một lần. Thiết bị gửi dữ liệu qua HTTPS.','devices',[f('name','Tên thiết bị'),f('lot','Lô theo dõi','select','',s.lots.map((l:any)=>[l.id,l.code+' · '+l.product]))])}
 function documentForm(doc?:{id:string;title:string;content:string;version?:number}){
   form(doc?'Chỉnh sửa tài liệu':'Thêm tài liệu SOP',
    'Nhập nội dung hoặc lấy chữ từ PDF, DOCX hay ảnh rồi kiểm tra trước khi lưu.',
    doc?'documents/'+encodeURIComponent(doc.id)+'/update':'documents',
    [f('title','Tên tài liệu','text',doc?.title),f('content','Nội dung quy trình','textarea',doc?.content)],
    doc?{version:doc.version??1}:{});
 }
 function confirmDocumentDelete(doc:{id:string;title:string;version?:number}){
   setModal({title:'Xóa tài liệu?',description:'Tài liệu “'+doc.title+'” sẽ bị xóa khỏi kho hiện tại.',
    confirmLabel:'Xóa tài liệu',
    confirm:()=>act('documents/'+encodeURIComponent(doc.id)+'/delete',{version:doc.version??1},'Đã xóa tài liệu')});
 }
 async function selectDocument(event:React.ChangeEvent<HTMLInputElement>){
   const picker=event.currentTarget,file=picker.files?.[0],fields=picker.form?.elements;
   const title=fields?.namedItem('title'),body=fields?.namedItem('content');
   if(!file||!(title instanceof HTMLInputElement)||!(body instanceof HTMLTextAreaElement))return;
   picker.value='';
   setBusy(true);
   setFormError('');
   try{
     const {importDocument}=await import('./document-import');
     const imported=await importDocument(file);
     if(!title.value.trim())title.value=imported.title;
     body.value=[body.value.trim(),imported.content].filter(Boolean).join('\n\n');
     body.focus();
     if(body.value.length>20000)setFormError('Nội dung vượt 20.000 ký tự. Rút gọn trước khi lưu.');
   }catch(error){setFormError(error instanceof Error?error.message:'Không thể nhập tài liệu.')}
   finally{setBusy(false)}
 }
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();if(busy)return;setBusy(true);setFormError('');try{const b:any={...modal.payload,...Object.fromEntries(new FormData(e.currentTarget))};if(modal.endpoint.startsWith('documents')&&b.content?.length>20000)throw Error('Nội dung vượt 20.000 ký tự. Rút gọn trước khi lưu.');modal.fields.forEach((x:any)=>{if(x.type==='number')b[x.name]=Number(b[x.name])});const r=await api(modal.endpoint,b,modal.requestKey);if(r.token)setModal({title:'Khóa thiết bị',description:'Lưu khóa an toàn. Khóa này không thể xem lại.',secret:r.token});else setModal(null);toast('Đã lưu thành công');await load()}catch(e:any){setFormError(e.message)}finally{setBusy(false)}}
 async function transition(id:string,target:string){setBusy(true);try{await api('workflow/'+id+'/transition',{target});await load();toast('Đã cập nhật đề xuất')}catch(e:any){toast(e.message)}finally{setBusy(false)}}
 async function act(endpoint:string,body={},message='Đã cập nhật'){setBusy(true);try{await api(endpoint,body);toast(message);await load()}catch(e:any){toast(e.message)}finally{setBusy(false)}}
 async function lookup(value=barcode){setBusy(true);try{setProduct(await api('barcode/'+encodeURIComponent(value.trim())))}catch(e:any){toast(e.message)}finally{setBusy(false)}}
 async function ask(text=question){if(!text.trim())return;setMessages(m=>[...m,{role:'user',text}]);setQuestion('');setAnswering(true);try{const r=await api('assistant',{question:text});setMessages(m=>[...m,{role:'assistant',text:r.answer,sources:r.sources,mode:r.mode}])}catch(e:any){setMessages(m=>[...m,{role:'error',text:e.message}])}finally{setAnswering(false)}}
 async function sensorHistory(id:string,name:string,offset=0){
  setBusy(true);
  try{
   const data=s.demo&&id.startsWith('DX-SENSOR-')?{readings:s.readings.filter((r:any)=>r.device===id),nextOffset:null}:await api('sensor-history/'+encodeURIComponent(id)+'?offset='+offset);
   setModal({title:'Lịch sử nhiệt độ · '+name,description:'Các số đo theo thứ tự mới nhất.',sensor:{id,name,offset,...data}});
  }catch(e:any){toast(e.message)}finally{setBusy(false)}
 }
 async function upload(entity:string,file?:File){if(!file)return;const b=new FormData();b.set('entity',entity);b.set('file',file);setBusy(true);try{await api('files',b);toast('Đã lưu tệp. Kiểm tra trạng thái cách ly trong hồ sơ.');await load()}catch(e:any){toast(e.message)}finally{setBusy(false)}}
 function search(statuses:string[]=[],placeholder="Tìm theo mã, tên hoặc đối tác..."){return <div className="table-toolbar"><div className="search"><Search size={16}/><input placeholder={placeholder} aria-label="Tìm kiếm" value={query} onChange={e=>setQuery(e.target.value)}/></div>{statuses.length>0&&<select aria-label="Lọc trạng thái" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Tất cả trạng thái</option>{statuses.map(v=><option key={v} value={v}>{labels[v]}</option>)}</select>}</div>}
 function shipments(list:any[]){return <Table headers={['Phiếu xuất / lô','Điểm nhận','Số lượng','Ngày tạo','Trạng thái','']} >{list.map(sh=><tr key={sh.id}><td><b className="mono">{sh.id}</b><button className="text-link sub" onClick={()=>go('trace',sh.lot)}>{lot(sh.lot)?.code}</button></td><td>{partner(sh.destination)}</td><td>{fmt(sh.quantity)} {lot(sh.lot)?.unit}{(Boolean(sh.returnedQuantity)||sh.status==='returned')&&<small>Đã thu {fmt(sh.returnedQuantity??sh.quantity)} · Còn {fmt(sh.quantity-(sh.returnedQuantity??sh.quantity))}</small>}</td><td>{date(sh.created)}</td><td><Badge value={sh.status}/></td><td><div className="actions">{can&&sh.status==='reserved'&&<><button className="small" disabled={busy||!active(lot(sh.lot))} onClick={()=>act('shipments/'+sh.id+'/deliver')}>Giao hàng</button><button className="small secondary" disabled={busy} onClick={()=>act('shipments/'+sh.id+'/cancel')}>Hủy phiếu</button></>}{can&&sh.status==='delivered'&&s.incidents.some((i:any)=>i.lot===sh.lot&&i.status==='approved')&&<button className="small" disabled={busy} onClick={()=>form('Ghi nhận hàng trả',sh.id+' · Còn phải thu '+(sh.quantity-(sh.returnedQuantity||0))+' '+lot(sh.lot)?.unit,'shipments/'+sh.id+'/return',[f('quantity','Số lượng thực nhận lần này','number')])}>Nhận trả</button>}</div></td></tr>)}</Table>}
 if(loading)return <div className="loading"><img className="brand-mark brand-symbol" src="/brand-mark.svg" width={38} height={38} alt="" /><Loader2 className="spin"/><p>Đang kết nối không gian làm việc…</p></div>;
 if(!s)return <main className="signin-screen"><section className="signin-card">
   <div className="brand"><img className="brand-mark brand-symbol" src="/brand-mark.svg" width={38} height={38} alt="" />DX-TRACE</div>
   <h1>{unauth?'Đăng nhập vào kho':'Chưa thể kết nối kho'}</h1><p role="status">{err}</p>
   {unauth?<a className="button" href={signInUrl(window.location)} target="_top">Đăng nhập tài khoản kho <ArrowRight size={16}/></a>:<button onClick={load}><RefreshCw size={16}/>Thử lại</button>}
 </section></main>;
 const open=s.incidents.filter((i:any)=>i.status!=='closed'),l=selected?lot(selected):s.lots[0];
 function scanned(raw:string){const result=resolveScan(raw,s.lots,location.origin);if(result.error){toast(result.error);return false}setScanning(false);if(result.lot)go('trace',result.lot);else if(result.query){go('lots');setTimeout(()=>setQuery(result.query!),50)}else if(result.barcode){setBarcode(result.barcode);go('lots');lookup(result.barcode)}return true}
 const visibleLots=filterLots(s.lots,s.shipments,{query,status:filter,focus:lotFocus},partner);
 function exportLots(){
  const rows=[['Mã lô','Sản phẩm','Mã vạch','Nhà cung cấp','Vị trí','Số lượng nhập','Tồn chưa phân phối','Khả dụng','Đơn vị','Hạn dùng','Trạng thái'],...visibleLots.map((l:any)=>[l.code,l.product,l.barcode,partner(l.supplier),l.location,l.quantity,stock(l),active(l)?stock(l):0,l.unit,l.expiry,labels[l.status]||l.status])];
  const url=URL.createObjectURL(new Blob([csvText(rows)],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='DX-TRACE-'+(s.demo?'thuc-hanh':'van-hanh')+'-'+new Date().toISOString().slice(0,10)+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 const title=nav.find(x=>x[0]===page)?.[1]||'Cài đặt không gian';
 const subtitles:Record<string,string>={guide:'Chọn quy trình bạn muốn thực hiện.',settings:'Quản lý thành viên và các kết nối của kho.'};
 const incident=page==='overview'?open.find((entry:any)=>entry.status==='approved'):null;
 const recall=incident?recallImpact(s,incident.lot):null;
 const traceFlow=page==='trace'&&l?recallImpact(s,l.id):null;
 const groups=[
   {label:'Vận hành kho',items:nav.slice(0,7)},
   {label:'Công cụ & quản trị',items:nav.slice(7)}
 ];
 return <div className="shell">
   <a className="warehouse-skip" href="#warehouse-content" onClick={event=>{event.preventDefault();document.getElementById('warehouse-content')?.focus()}}>Đến nội dung chính</a>
   <aside id="warehouse-nav" className={'sidebar '+(mobile?'open':'')}>
     <a className="brand" href="#overview"><img className="brand-mark brand-symbol" src="/brand-mark.svg" width={38} height={38} alt="" /><span className="brand-title">DX-TRACE</span></a>
     <button id="warehouse-nav-close" className="nav-close" aria-label="Đóng menu" onClick={dismissMenu}><X size={18}/></button>
     {groups.map(({label,items})=><nav key={label} aria-label={label} className="warehouse-nav-group">
       <p className="nav-label">{label}</p>
       {items.map(([key,name,Icon])=><a key={key} href={'#'+key} onClick={()=>setMobile(false)} aria-current={page===key?'page':undefined}>
         <Icon size={17} aria-hidden="true"/><span>{name}</span>{key==='incidents'&&open.length>0&&<i>{open.length}</i>}
       </a>)}
     </nav>)}
     <div className="sidebar-bottom"><a className="settings-link" aria-current={page==='settings'?'page':undefined} href="#settings" onClick={()=>setMobile(false)}><Settings size={17}/>Cài đặt không gian</a>
       <div className="profile"><span>{s.me.name[0]}</span><div><b>{s.me.name}</b><small>{labels[s.me.role]}</small></div><a title="Đăng xuất" aria-label="Đăng xuất" href="/oauth2/sign_out"><LogOut size={16}/></a></div>
     </div>
   </aside>
   {mobile&&<button className="scrim" aria-label="Đóng điều hướng" onClick={dismissMenu}/>}
   <div className="main" inert={mobile}><header>
     <div className="breadcrumb"><button id="warehouse-menu" aria-label="Mở điều hướng" aria-controls="warehouse-nav" aria-expanded={mobile} className="icon mobile-menu" onClick={()=>setMobile(!mobile)}><Menu size={20}/></button><span>{s.name}</span><ChevronRight size={13}/><b>{title}</b></div>
     <div className="actions"><span className={'connection '+(err?'offline':'')} title={date(s.serverTime,true)}>{err?'Mất kết nối':'Đã đồng bộ'}</span><button className="icon" title="Làm mới" aria-label="Làm mới dữ liệu" onClick={load}><RefreshCw size={16}/></button></div>
   </header>
   <main id="warehouse-content" tabIndex={-1}>
     <nav className="area-switch" aria-label="Chuyển đổi kho">
       <a href="/#overview" aria-current={!s.demo?'page':undefined}>Kho vận hành</a>
       <a href="/?area=training#overview" aria-current={s.demo?'page':undefined}>Kho thực hành</a>
     </nav>
     <div className="page-heading"><div><h1 id="workspace-title" tabIndex={-1}>{page==='overview'?'Tổng quan kho':title}</h1>
       {page==='overview'?<p>{s.demo?<>Dữ liệu mẫu của kho thực hành. <a className="lot-link" href="#guide">Mở hướng dẫn diễn tập</a></>:'Tồn kho, giao nhận và các hồ sơ cần xử lý.'}</p>:subtitles[page]&&<p>{subtitles[page]}</p>}
     </div><div className="actions">{['overview','lots','trace','shipments'].includes(page)&&<button className="secondary" onClick={()=>setScanning(true)}><ScanLine size={17}/>Quét mã</button>}
       {page==='overview'&&<a className="button secondary" href="#platform"><Boxes size={16}/>Ứng dụng dùng chung</a>}
       {page==='overview'&&can&&<><button className="secondary" onClick={()=>shipmentForm()}><Truck size={16}/>Lập phiếu xuất</button><button onClick={lotForm}><Plus size={17}/>Nhập lô hàng</button></>}
       {page==='audit'&&<a href={areaUrl("export")} className="button secondary"><Download size={15}/>Xuất dữ liệu</a>}{page==='lots'&&<button className="secondary" onClick={exportLots}><Download size={16}/>Xuất CSV</button>}{page==='lots'&&can&&<button onClick={lotForm}><Plus size={16}/>Nhập lô hàng</button>}{page==='shipments'&&can&&<button onClick={()=>shipmentForm()}><Plus size={16}/>Lập phiếu xuất</button>}{page==='incidents'&&can&&<button onClick={()=>incidentForm()}><Plus size={16}/>Ghi nhận sự cố</button>}{page==='requests'&&can&&<button onClick={()=>form('Tạo đề xuất nội bộ','Ví dụ: đề nghị bổ sung thiết bị kho hoặc kiểm tra lô hàng.','workflow',[f('title','Tiêu đề'),f('content','Nội dung','textarea')])}><Plus size={16}/>Tạo đề xuất</button>}{page==='partners'&&can&&<button onClick={()=>partnerForm()}><Plus size={16}/>Thêm đối tác</button>}{page==='devices'&&manager&&<button onClick={deviceForm}><Plus size={16}/>Kết nối thiết bị</button>}{page==='documents'&&can&&<button onClick={()=>documentForm()}><Plus size={16}/>Thêm tài liệu</button>}</div></div>{err&&<div className="notice danger">{err}</div>}
 {page==='guide'&&s.demo&&<section className="training-paths" aria-label="Hồ sơ thực hành">
   {[
     ['NET-LOT-DAU-101','Kiểm tra chuỗi lạnh','Xem nhiệt độ và các điểm đã nhận khay dâu.'],
     ['DX-LOT-SUA-005','Đối soát thu hồi','Đối chiếu số hộp đã trả và phiếu còn giữ trong kho.'],
     ['NET-LOT-TOM-102','Rà soát hồ sơ đã đóng','Lần theo đường đi của lô tôm và kiểm tra từng lần trả.'],
   ].map(([id,title,detail])=>{const lot=s.lots.find((x:any)=>x.id===id);return lot&&<a key={id} href={'#trace/'+id}><small>{lot.code}</small><h2>{title}</h2><p>{detail}</p><ArrowUpRight size={18} aria-hidden="true"/></a>})}
 </section>}
 {page==='guide'&&<section className="panel guide"><div className="panel-head"><h2>Hướng dẫn thao tác</h2><a className="text-link" href="https://dxtrace.hieuds.com/docs/" target="_blank" rel="noreferrer">Tài liệu DX-TRACE <ExternalLink size={13}/></a></div>{[
 ['Nhập lô hàng đầu tiên','Thêm một nhà cung cấp trong Đối tác. Vào Lô hàng, chọn Nhập lô hàng, điền số lượng, hạn dùng và vị trí kho.','partners'],
 ['Xuất hàng đến cửa hàng','Thêm đối tác loại Điểm nhận. Trong Giao nhận, lập phiếu xuất, chọn đúng lô và xác nhận giao khi hàng đến nơi.','shipments'],
 ['Quét mã trên bao bì','Trong Truy xuất, chọn lô và tải tem QR. Mở Quét QR / mã vạch trên điện thoại, cấp quyền camera rồi hướng vào tem.','trace'],
 ['Xử lý sự cố và thu hồi','Ghi nhận sự cố để cách ly lô. Quản lý phê duyệt thu hồi; nhân viên hủy phiếu chưa giao, nhận hàng trả và đối soát trước khi đóng hồ sơ.','incidents'],
 ['Gửi đề xuất cho quản lý','Tạo đề xuất nội bộ, nhập nội dung rồi gửi duyệt. Người có vai trò quản lý hoặc chủ không gian có thể phê duyệt.','requests']
 ].map(([name,desc,target])=><article key={target}><div><h3>{name}</h3><p>{desc}</p></div><button className="secondary" onClick={()=>go(target)} aria-label={name}>Mở <ArrowRight size={14}/></button></article>)}</section>}
 {page==='overview'&&<><div className="stats"><Stat label="Lô khả dụng" value={eligibleLots(s.lots,s.shipments).length} detail={`${s.lots.length} lô đang quản lý`} icon={Boxes}/><Stat label="Chờ giao hàng" value={s.shipments.filter((sh:any)=>sh.status==='reserved').length} detail="Phiếu đã giữ hàng trong kho" icon={Truck}/><Stat label="Sự cố chưa đóng" value={open.length} detail={`${s.incidents.filter((i:any)=>i.status==='pending').length} sự cố chờ duyệt`} icon={ShieldAlert}/><Stat label="Thiết bị hoạt động" value={s.devices.filter((d:any)=>d.active).length} detail="Theo dõi theo từng lô" icon={Radio}/></div>{!s.lots.length&&<section className="onboarding"><div><span className="eyebrow">BẮT ĐẦU VẬN HÀNH</span><h2>Thiết lập dữ liệu đầu tiên</h2><p>Không gian đã sẵn sàng. Thêm đối tác và lô hàng để theo dõi chuỗi cung ứng của bạn.</p><small>{s.partners.length?1:0} / 3 bước đã hoàn thành</small></div><div className="setup-steps">{[[1,'Thêm nhà cung cấp','Lưu thông tin nguồn hàng',()=>partnerForm()],[2,'Nhập lô hàng đầu tiên','Mã lô, số lượng và hạn sử dụng',lotForm],[3,'Lập phiếu giao nhận','Theo dõi hàng đến từng điểm nhận',()=>shipmentForm()]].map(([n,t,d,fn]:any)=><button disabled={!can} key={n} onClick={fn}><span className="step-number">{n===1&&s.partners.length?<Check size={14}/>:String(n).padStart(2,'0')}</span><span className="step-copy"><strong>{t}</strong><span>{d}</span></span><ChevronRight size={16}/></button>)}</div></section>}
 {s.lots.length>0&&<DispatchOverview lots={s.lots} shipments={s.shipments} asOf={s.serverTime}/>}
 {recall&&incident&&<section className="recall-summary" aria-labelledby="active-recall">
   <div className="recall-info"><span className="recall-label"><ShieldAlert size={15}/>Đang thu hồi</span>
     <h2 id="active-recall"><a href={'#incidents/'+incident.id}>{recall.code} <span>·</span> {recall.product}</a></h2>
     <p>{fmt(recall.destinations.filter(d=>d.sent>0).length)} điểm đã nhận hàng · {fmt(recall.total.sent)} {recall.unit} đã giao</p>
   </div>
   <div className="recall-progress"><strong>{fmt(recall.total.outstanding)} {recall.unit}</strong> còn phải thu
     {recall.total.sent>0&&<progress aria-label="Hàng đã nhận trả" max={recall.total.sent} value={recall.total.received}/>}
     <small>Đã nhận trả {fmt(recall.total.received)} {recall.unit}</small>
   </div><a className="button secondary" href={'#incidents/'+incident.id}>Mở hồ sơ <ArrowRight size={15}/></a>
 </section>}
 <div className="two-col"><section className="panel"><div className="panel-head"><h2>Việc cần chú ý <span className="count">{s.alerts.length}</span></h2>{s.alerts.length>6&&<button className="text-link" onClick={()=>setShowAlerts(!showAlerts)}>{showAlerts?"Thu gọn":"Xem tất cả"}</button>}</div>{s.alerts.length?<div className="alert-list">{s.alerts.slice(0,showAlerts?undefined:6).map((a:any,i:number)=><button key={i} onClick={()=>go('trace',a.lot)}><ShieldAlert size={18}/><span><b>{a.title}</b><small>{a.detail}</small></span><ChevronRight size={15}/></button>)}</div>:<Empty icon={ShieldCheck} title="Chưa có cảnh báo cần xử lý" description="Cảnh báo xuất hiện dựa trên hạn dùng, sự cố và dữ liệu thiết bị."/>}</section><section className="panel"><div className="panel-head"><h2>Hoạt động gần đây</h2><button className="text-link" onClick={()=>go('audit')}>Tất cả <ArrowRight size={13}/></button></div>{s.events.length?<div className="activity-list">{s.events.slice(0,5).map((e:any)=><div key={e.id}><i/><div><b>{e.detail}</b><small>{e.actor} · {date(e.created,true)}</small></div></div>)}</div>:<Empty icon={Activity} title="Chưa có hoạt động" description="Nhập hàng, giao nhận và xử lý sự cố sẽ được ghi nhận tại đây."/>}</section></div><section className="panel"><div className="panel-head"><h2>Lô hàng gần nhất</h2><button className="text-link" onClick={()=>go('lots')}>Quản lý lô <ArrowRight size={13}/></button></div>{s.lots.length?<Table headers={['Mã lô','Sản phẩm','Nhà cung cấp','Khả dụng','Hạn dùng','Trạng thái']}>{s.lots.slice(0,5).map((l:any)=><tr className="clickable" key={l.id} onClick={()=>go('trace',l.id)}><td className="mono"><a className="lot-link" href={'#trace/'+l.id} onClick={event=>event.stopPropagation()}>{l.code}</a></td><td><div className="product-cell"><ProductPicture name={l.product}/><div><b>{l.product}</b><small>{l.location}</small></div></div></td><td>{partner(l.supplier)}</td><td>{fmt(active(l)?stock(l):0)} {l.unit}</td><td>{date(l.expiry)}</td><td><Badge value={l.status}/></td></tr>)}</Table>:<div className="empty-table"><Package size={18}/>Dữ liệu sẽ xuất hiện sau lần nhập hàng đầu tiên.</div>}</section></>}
 {page==='inbox'&&<WorkQueue api={api} state={s}/>}
 {page==='platform'&&<Platform api={api} role={s.me.role} actor={s.me.email} selection={selected}/>}
 {page==='lots'&&<><section className="secondary-tool" aria-label="Tra sản phẩm bằng mã vạch"><div className="lookup-bar"><div><Search size={18}/><span><b>Tra sản phẩm theo mã vạch</b><small>Nguồn: Open Food Facts · ODbL</small></span></div><div className="actions"><input placeholder="Nhập mã EAN / UPC" aria-label="Mã vạch" value={barcode} onChange={e=>setBarcode(e.target.value)}/><button className="secondary" disabled={busy||!barcode} onClick={()=>lookup()}><Search size={15}/>Tra cứu</button></div></div></section>{product&&<div className="lookup-result"><div><b>{product.name||'Chưa có tên sản phẩm'}</b><p>{product.brand} · {product.quantity}</p><a href={product.url} target="_blank" rel="noreferrer">Nguồn dữ liệu <ExternalLink size={12}/></a></div>{can&&<button onClick={lotForm}>Tạo lô từ sản phẩm</button>}<button className="icon" aria-label="Đóng kết quả tra cứu" onClick={()=>setProduct(null)}><X size={16}/></button></div>}<section className="panel">{search(['active','quarantine','recall'])}<div className="inventory-filters" role="group" aria-label="Lọc tồn kho và hạn dùng">{[['all','Tất cả'],['expiring','Hết hạn trong 7 ngày'],['expired','Đã hết hạn'],['empty','Hết tồn']].map(([value,label])=><button key={value} className="secondary small" aria-pressed={lotFocus===value} onClick={()=>setLotFocus(value)}>{label}</button>)}<span>{visibleLots.length} / {s.lots.length} lô</span></div>{s.lots.length?<Table key={query+'|'+filter+'|'+lotFocus} headers={['Mã lô / vị trí','Sản phẩm / nhà cung cấp','Nhập','Khả dụng','Hạn dùng','Trạng thái','']}>{visibleLots.map((l:any)=><tr key={l.id}><td><button className="text-link mono" onClick={()=>go('trace',l.id)}>{l.code}</button><small>{l.location}</small></td><td><div className="product-cell"><ProductPicture name={l.product}/><div><b>{l.product}</b><small>{partner(l.supplier)}</small></div></div></td><td>{fmt(l.quantity)} {l.unit}</td><td>{fmt(active(l)?stock(l):0)} {l.unit}</td><td>{date(l.expiry)}</td><td><Badge value={l.status}/></td><td><button className="icon" title="Xem hồ sơ" onClick={()=>go('trace',l.id)}><ArrowUpRight size={16}/></button></td></tr>)}</Table>:<Empty title="Chưa có lô hàng" description="Nhập lô đầu tiên để theo dõi tồn kho và nguồn gốc."/>}<div className="table-footer">{visibleLots.length} lô phù hợp · {s.lots.length} lô trong kho</div></section></>}
 {page==='shipments'&&<section className="panel">{search(['reserved','delivered','returned','cancelled'])}{s.shipments.length?shipments(s.shipments.filter((sh:any)=>match(sh.id,lot(sh.lot)?.code,partner(sh.destination))&&(filter==='all'||filter===sh.status))):<Empty icon={Truck} title="Chưa có phiếu giao nhận" description="Tạo phiếu xuất từ lô còn hạn và khả dụng."/>}</section>}
 {page==='trace'&&(l?<><div className="trace-toolbar"><TraceLotPicker lots={s.lots} current={l.id} onSelect={(id:string)=>go('trace',id)}/><div className="actions"><button className="secondary" onClick={()=>navigator.clipboard.writeText(location.origin+location.pathname+location.search+'#trace/'+l.id).then(()=>toast('Đã sao chép liên kết'))}><Copy size={14}/>Liên kết nội bộ</button><LotPrintButton key={l.id} state={s} lot={l} available={active(l)?stock(l):0} labels={labels} online={!err}/></div></div><section className="panel lot-dossier"><div className="lot-head"><ProductPicture name={l.product}/><div><small className="mono">{l.code}</small><h2>{l.product}</h2></div><Badge value={l.status}/>{can&&<button className="secondary ml-auto" onClick={()=>incidentForm(l.id)}><ShieldAlert size={15}/>Báo sự cố</button>}</div><div className="detail-grid">{[['Nhà cung cấp',partner(l.supplier)],['Vị trí lưu kho',l.location],['Ngày nhập',date(l.created)],['Hạn sử dụng',date(l.expiry)],['Số lượng nhập',fmt(l.quantity)+' '+l.unit],['Có thể xuất',fmt(active(l)?stock(l):0)+' '+l.unit],['Ngưỡng bảo quản',l.min_temp+' → '+l.max_temp+' °C'],['Mã vạch',l.barcode||'Chưa khai báo']].map(([k,v])=><div key={k}><label>{k}</label><b>{v}</b></div>)}</div><details className="secondary-tool qr-fold"><summary>Tem QR của lô</summary><QRLabel id={l.id} code={l.code} product={l.product}/></details></section>
 {s.devices.filter((d:any)=>d.lot===l.id && d.active).map((device:any)=>{
   const latest=s.readings.filter((r:any)=>r.device===device.id).slice(0,3);
   const outside=(r:any)=>r.temperature<l.min_temp || r.temperature>l.max_temp;
   let consecutive=0;
   for(const r of latest){
     if(Date.now()-Date.parse(r.recorded)>=600000 || !outside(r)) break;
     consecutive++;
   }
   return <section className="panel" key={device.id}><div className="panel-head"><h2>{device.name}</h2>
     <button className="text-link" onClick={()=>sensorHistory(device.id,device.name)}>Lịch sử nhiệt độ</button></div>
     <div className="pad"><p>Ngưỡng bảo quản {l.min_temp}–{l.max_temp} °C · {consecutive}/3 lần đo liên tiếp vượt ngưỡng trong 10 phút</p>
     {latest.length?<Table headers={['Giờ đo','Nhiệt độ','Trạng thái']}>{latest.map((r:any)=><tr key={r.id}><td>{new Date(r.recorded).toLocaleString('vi-VN')}</td><td>{r.temperature} °C</td><td>{outside(r)?'Vượt ngưỡng':'Trong ngưỡng'}{r.synthetic?' · Mô phỏng':''}</td></tr>)}</Table>:<p>Đang chờ số đo đầu tiên.</p>}</div></section>
 })}
 {s.incidents.filter((i:any)=>i.lot===l.id && i.status!=='closed').map((i:any)=><div className="notice" key={i.id}><ShieldAlert size={18}/><div><b>Lô đang bị chặn xuất</b><p>{i.reason}</p><button className="text-link" onClick={()=>go('incidents',i.id)}>Mở hồ sơ {i.id}</button></div></div>)}
 <section className="panel distribution-ledger"><div className="panel-head"><h2>Phân phối theo điểm nhận</h2><span className="ledger-unit">Đơn vị: {l.unit}</span></div>
 {traceFlow?.destinations.length?<Table headers={['Điểm nhận','Giữ tại kho','Đã giao','Đã nhận trả','Còn tại điểm nhận']}>
   {traceFlow.destinations.map(d=><tr key={d.id}><td><b>{d.name}</b></td><td>{fmt(d.reserved)}</td><td>{fmt(d.sent)}</td><td>{fmt(d.received)}</td><td>{fmt(d.outstanding)}</td></tr>)}
 </Table>:<div className="empty-table">Chưa có phiếu xuất đang giữ hoặc đã giao cho lô này.</div>}</section><section className="panel"><div className="panel-head"><h2>Phiếu xuất liên quan</h2>{can&&<button className="small secondary" disabled={!active(l)||stock(l)<=0} onClick={()=>shipmentForm(l.id)}><Plus size={14}/>Lập phiếu</button>}</div>{shipments(s.shipments.filter((sh:any)=>sh.lot===l.id))}</section><section className="panel"><div className="panel-head"><h2>Tệp đính kèm</h2>{can&&<label className="button secondary small"><Paperclip size={14}/>Tải tệp<input className="scanner-file" type="file" accept="image/png,image/jpeg,application/pdf" disabled={busy} onChange={e=>upload(l.id,e.target.files?.[0])}/></label>}</div><div className="pad"><p className="muted">Ảnh PNG, JPEG hoặc PDF tối đa 5 MB.</p>{s.files.filter((f:any)=>f.entity===l.id).map((f:any)=><div className="file-row" key={f.id}><FileText size={18}/><div><b>{f.name}</b><small>{fmt(f.size)} byte · SHA-256: {f.hash.slice(0,16)}…</small></div>{canDownloadAttachment(f)?<a href={areaUrl('files/'+f.id)} aria-label={'Tải '+f.name}><Download size={16}/></a>:<Badge value="Không khả dụng"/>}</div>)}</div></section></>:<section className="panel"><Empty icon={GitBranch} title={selected?"Không tìm thấy lô hàng":"Chưa có hồ sơ truy xuất"} description={selected?"Liên kết không thuộc kho hiện tại hoặc lô không còn tồn tại. Hãy chọn lại trong Lô hàng.":"Nhập lô hàng để tạo hành trình nguồn gốc và phân phối."}/></section>)}
 {page==='incidents'&&<>{s.incidents.length?s.incidents.map((i:any)=>{const list=s.shipments.filter((sh:any)=>sh.lot===i.lot),pending=list.filter((sh:any)=>['reserved','delivered'].includes(sh.status)).length;return <section className="panel incident-record" key={i.id} id={'incident-'+i.id} tabIndex={-1}><div className="incident-head"><span className="incident-symbol"><ShieldAlert size={22}/></span><div><div className="actions"><small className="mono">{i.id}</small><Badge value={i.severity}/></div><h2>{i.reason}</h2><button className="text-link" onClick={()=>go('trace',i.lot)}>{lot(i.lot)?.code} · {lot(i.lot)?.product}</button></div><Badge value={i.status}/></div><div className="workflow">{['pending','approved','closed'].map((st,n)=><React.Fragment key={st}><div className={['pending','approved','closed'].indexOf(i.status)>=n?'complete':''}><span>{n+1}</span>{['Ghi nhận & cách ly','Phê duyệt & thu hồi','Đối soát & đóng'][n]}</div>{n<2&&<i/>}</React.Fragment>)}</div><Impact state={s} lotId={i.lot}/><div className="incident-summary"><span><b>{list.length}</b> phiếu liên quan</span><span><b>{list.filter((sh:any)=>sh.status==='returned'||sh.returnedQuantity>0).length}</b> phiếu đã nhận hàng trả</span><span><b>{pending}</b> phiếu cần xử lý</span><div className="ml-auto">{manager&&i.status==='pending'&&<button disabled={busy} onClick={()=>setModal({title:'Phê duyệt thu hồi?',description:'Lô tiếp tục bị chặn xuất và cho phép nhận trả các phiếu đã giao.',confirm:()=>act('incidents/'+i.id+'/approve')})}>Phê duyệt thu hồi</button>}{manager&&i.status==='approved'&&<button disabled={busy||pending>0} onClick={()=>act('incidents/'+i.id+'/close')}>Đóng sự cố</button>}</div></div>{list.length>0&&shipments(list)}</section>}):<section className="panel"><Empty icon={ShieldCheck} title="Chưa ghi nhận sự cố" description="Ghi nhận vấn đề để cách ly lô và điều phối thu hồi."/></section>}</>}
 {page==='partners'&&<section className="panel">{search(['supplier','destination'])}{s.partners.length?<Table headers={['Tên đối tác','Loại','Liên hệ','Địa chỉ','Ngày tạo']}>{s.partners.filter((p:any)=>match(p.name,p.contact,p.address)&&(filter==='all'||filter===p.kind)).map((p:any)=><tr key={p.id}><td><b>{p.name}</b><small className="mono">{p.id}</small></td><td><Badge value={p.kind}/></td><td>{p.contact||'—'}</td><td>{p.address||'—'}</td><td>{date(p.created)}</td></tr>)}</Table>:<Empty icon={Building2} title="Tạo danh bạ đối tác" description="Thêm nhà cung cấp và điểm nhận trước khi lập hồ sơ giao nhận."/>}</section>}
 {page==='devices'&&<><div className="notice"><Radio size={19}/><div><b>Theo dõi nhiệt độ</b><p>Ba lần đo liên tiếp vượt ngưỡng trong 10 phút tạo sự cố. Thiết bị quá 15 phút không gửi dữ liệu được đánh dấu mất cập nhật.</p></div></div>{s.devices.length?<div className="device-grid">{s.devices.map((d:any)=>{const r=s.readings.find((r:any)=>r.device===d.id),fresh=r&&Date.now()-Date.parse(r.recorded)<900000;return <section className="panel device-card" key={d.id}><div className="actions"><Radio size={18}/><b>{d.name}</b><span className="ml-auto badge">{d.active?(fresh?'Đang cập nhật':'Chờ dữ liệu'):'Đã thu hồi khóa'}</span></div><button className="text-link" onClick={()=>go('trace',d.lot)}>{lot(d.lot)?.code}</button><button className="text-link" disabled={busy} onClick={()=>sensorHistory(d.id,d.name)}>Lịch sử nhiệt độ</button><div className="temperature">{r?r.temperature:'—'}<span>°C</span></div><p>Ngưỡng: {lot(d.lot)?.min_temp}–{lot(d.lot)?.max_temp}°C</p><ColdChainStatus reading={r} lot={lot(d.lot)} incident={s.incidents.find((i:any)=>i.lot===d.lot&&i.status!=='closed')} synthetic={r?.synthetic===true||(s.demo&&d.id.startsWith('DX-SENSOR-'))} onIncident={()=>{const i=s.incidents.find((i:any)=>i.lot===d.lot&&i.status!=='closed');if(i)go('incidents',i.id)}} onEvidence={manager?()=>go('audit'):undefined}/><div className="device-footer"><small>{r?date(r.recorded,true):'Chưa có số đo'}</small>{manager&&d.active&&<button className="text-link red" onClick={()=>setModal({title:'Thu hồi khóa thiết bị?',description:'Khóa hiện tại sẽ không gửi được dữ liệu nữa.',confirm:()=>act('devices/'+d.id+'/revoke')})}>Thu hồi khóa</button>}</div></section>})}</div>:<section className="panel"><Empty icon={Radio} title="Chưa kết nối thiết bị" description="Tạo khóa để thiết bị gửi số đo. "/></section>}<details className="secondary-tool"><summary>Hướng dẫn kết nối thiết bị qua API</summary><div className="pad"><pre>{`POST /api/ingest\nAuthorization: Bearer <khóa-thiết-bị>\nContent-Type: application/json\n\n{\n  "id": "ma-su-kien-duy-nhat",\n  "temperature": 4.5,\n  "recorded": "<thời gian ISO 8601 UTC hiện tại>"\n}`}</pre><p className="muted">Mã sự kiện chống ghi trùng. Thời gian đo phải nằm trong vòng 10 phút hiện tại. Khóa chỉ dùng để gửi số đo cho lô đã gắn.</p></div></details></>}
 {page==='documents'&&(s.documents.length?<>{search([],'Tìm tên, mã SOP hoặc nội dung tài liệu…')}
 <div className="documents-grid">{visibleDocuments.map((d:any)=>{
  const preview=d.content.split('\n\n',1)[0];
  return <button className="panel document-card" key={d.id} onClick={()=>setModal({title:d.title,description:d.id+' · '+date(d.updated||d.created),document:d})}>
   <FileText size={25}/><h2>{d.title}</h2><p>{preview.slice(0,150)}{preview.length>150?'…':''}</p>
   <small>{date(d.updated||d.created)} · {d.id}</small><span>Đọc tài liệu <ArrowUpRight size={14}/></span>
  </button>})}</div>
 {!visibleDocuments.length&&<section className="panel"><Empty icon={BookOpen} title="Không tìm thấy tài liệu" description="Thử tìm bằng mã SOP, mã lô hoặc từ khóa ngắn hơn."/></section>}
 </>:<section className="panel"><Empty icon={BookOpen} title="Tri thức dùng chung của tổ chức" description="Thêm SOP, quy định kho và hướng dẫn xử lý để tra cứu."/></section>)}
 {page==='assistant'&&<div className="assistant-layout"><section className="panel chat"><div className="chat-head"><span><BookOpen size={20}/></span><div><h2>Trợ lý DX-TRACE</h2><small>{s.capabilities.ai?'AI tra cứu dữ liệu kho và tài liệu':'Tra cứu dữ liệu kho và tài liệu nội bộ'}</small></div><Badge value="Chỉ đọc"/></div><div className="chat-messages">{!messages.length&&<div className="chat-welcome"><h2>Bạn muốn kiểm tra điều gì?</h2><p>Tra quy trình nội bộ hoặc xem các vấn đề cần xử lý.</p>{['Lô nào đang bị chặn và còn bao nhiêu hàng ngoài kho?','Quy trình thu hồi hàng hóa','Lô nào cần chú ý về hạn sử dụng?'].map(q=><button className="suggestion" key={q} onClick={()=>ask(q)}>{q}<ArrowUpRight size={15}/></button>)}</div>}{messages.map((m,i)=><div key={i} className={'message '+m.role}><small>{m.role==='user'?'Bạn':m.mode==='llm'?'Trợ lý AI':m.role==='error'?'Lỗi kết nối':'Kết quả tra cứu'}</small><p>{m.text}</p>{m.sources?.length>0&&<div className="sources">{m.sources.map((d:any)=>d.id.startsWith("Lô hàng:")?<button key={d.id} className="text-link" onClick={()=>go("trace",d.id.slice("Lô hàng:".length))}>{d.title}</button>:<span key={d.id}><FileText size={12}/>{d.title}</span>)}</div>}</div>)}{answering&&<p className="answering"><Loader2 className="spin" size={15}/>Đang đối chiếu dữ liệu…</p>}</div><form className="chat-input" onSubmit={e=>{e.preventDefault();ask()}}><input value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Nhập câu hỏi về dữ liệu hoặc quy trình..." aria-label="Câu hỏi" maxLength={2000}/><button disabled={!question.trim()||answering} aria-label="Gửi câu hỏi"><Send size={17}/></button></form></section><aside className="assistant-context"><h3>Phạm vi dữ liệu</h3><div><Boxes size={17}/>{s.lots.length} lô hàng</div><div><ShieldAlert size={17}/>{s.incidents.length} hồ sơ sự cố</div><div><BookOpen size={17}/>{s.documents.length} tài liệu</div><hr/><h3>Cách tra cứu</h3><p>{s.capabilities.ai?'AI tổng hợp từ dữ liệu và tài liệu được trích dẫn. Mọi hành động cần người dùng thực hiện.':'Trích nội dung tài liệu khớp câu hỏi và hiển thị cảnh báo theo quy tắc. Chưa kết nối mô hình AI sinh văn bản.'}</p><button className="text-link" onClick={()=>go('documents')}>Quản lý tài liệu <ArrowRight size={13}/></button></aside></div>}
 {page==='requests'&&<section className="panel"><div className="panel-head"><h2>Đề xuất & phê duyệt</h2></div>{s.workflowRuns?.length?<Table headers={['Đề xuất','Nội dung','Trạng thái','Thao tác']}>{s.workflowRuns.map((r:any)=><tr key={r.id}><td><b>{r.title}</b><small>{r.id}</small></td><td style={{whiteSpace:'pre-wrap',maxWidth:350}}>{r.content}</td><td><span className="badge">{({draft:'Bản nháp',submitted:'Chờ duyệt',approved:'Đã duyệt',rejected:'Từ chối'} as any)[r.status]}</span></td><td>{r.status==='draft'&&can&&<button className="small" disabled={busy} onClick={()=>transition(r.id,'submitted')}>Gửi duyệt</button>}{r.status==='submitted'&&manager&&<div className="actions"><button className="small" disabled={busy} onClick={()=>transition(r.id,'approved')}>Duyệt</button><button className="small secondary" disabled={busy} onClick={()=>transition(r.id,'rejected')}>Từ chối</button></div>}</td></tr>)}</Table>:<Empty title="Đề xuất dùng chung trong tổ chức" description="Tạo đề xuất, gửi duyệt và theo dõi kết quả trên cùng nền tảng."/>}</section>}
 {page==='audit'&&manager&&<AuditEvidence api={api}/>}
 {page==='audit'&&<section className="panel">{search()}{s.events.length?<Table headers={['Thời gian','Người thực hiện','Hành động','Đối tượng','Chi tiết']}>{s.events.filter((e:any)=>match(e.actor,e.action,e.detail,e.entity)).map((e:any)=><tr key={e.id}><td className="nowrap">{date(e.created,true)}</td><td>{e.actor}</td><td><span className="event-action">{e.action}</span></td><td className="mono">{e.entity}</td><td>{e.detail}</td></tr>)}</Table>:<Empty icon={Activity} title="Chưa có nhật ký" description="Hệ thống ghi nhận thao tác thành công cùng người thực hiện và thời gian."/>}</section>}
 {page==='settings'&&<><section className="panel"><div className="panel-head"><h2>Thông tin không gian</h2></div><div className="settings-row"><div><b>{s.name}</b><p>{s.me.email}</p></div>{s.me.role==='owner'&&<button className="secondary" onClick={()=>form('Đổi tên không gian','Tên xuất hiện trên các màn hình vận hành.','workspace',[f('name','Tên không gian','text',s.name)])}>Chỉnh sửa</button>}</div></section><section className="panel"><div className="panel-head"><h2>Thành viên & phân quyền</h2>{s.me.role==='owner'&&<button className="small secondary" onClick={()=>form('Cho phép thành viên tham gia','Không gửi email. Thành viên cần được cấp quyền mở website và đăng nhập bằng email này.','members',[f('email','Email đăng nhập','email'),f('role','Vai trò','select','viewer',[['viewer','Chỉ xem'],['warehouse','Nhân viên kho'],['manager','Quản lý']])])}><Plus size={14}/>Thêm thành viên</button>}</div><Table headers={['Thành viên','Email','Vai trò',...(s.me.role==='owner'?['Quản lý']:[])]}>{s.members.map((m:any)=><tr key={m.email}><td>{m.name}</td><td>{m.email}</td><td><Badge value={m.role}/></td>{s.me.role==='owner'&&<td>{m.role!=='owner'&&<button className="small secondary" onClick={()=>form('Quyền của '+m.name,'Thay đổi có hiệu lực từ yêu cầu tiếp theo. Chọn Đã khóa để chặn truy cập.','members/'+encodeURIComponent(m.id)+'/role',[f('role','Quyền truy cập','select',m.role,[['viewer','Chỉ xem'],['warehouse','Nhân viên kho'],['manager','Quản lý'],['disabled','Đã khóa']])])}>Sửa quyền</button>}</td>}</tr>)}</Table></section>
 {s.me.role==='owner'&&<section className="panel" aria-labelledby="pending-members-title">
   <div className="panel-head"><h2 id="pending-members-title">Đang chờ đăng nhập</h2></div>
   {s.pendingInvitations?.length
     ? <Table headers={['Email','Vai trò','Trạng thái']}>
         {s.pendingInvitations.map(({email,role}:{email:string;role:string})=>
           <tr key={email}><td>{email}</td><td><Badge value={role}/></td><td><span className="badge b-pending">Đang chờ</span></td></tr>)}
       </Table>
     : <div className="pad muted">Không có thành viên đang chờ đăng nhập.</div>}
 </section>}
 <section className="panel"><div className="panel-head"><h2>Tích hợp hệ thống</h2></div><div className="integrations">{[['Cơ sở dữ liệu','Lô hàng, giao nhận và nhật ký lưu trên máy chủ.',true],['Kho tệp','Lưu ảnh và PDF gắn với hồ sơ.',s.capabilities.uploads],['Open Food Facts','Tra mã vạch qua API công khai. Nguồn dữ liệu cộng đồng.',true],['AI sinh văn bản','Cần khóa API riêng. Trợ lý tra cứu vẫn sử dụng được.',s.capabilities.ai]].map(([name,desc,ok])=><div key={String(name)}><div><b>{name}</b><p>{desc}</p></div><span className={'badge '+(ok?'b-active':'b-pending')}>{ok?'Đã cấu hình':'Chưa kết nối'}</span></div>)}</div></section></>}
 </main></div>
 {scanning&&<Scanner onResult={scanned} onClose={()=>setScanning(false)}/>}
 {notice&&<div className="toast" role="status"><CheckCircle2 size={17}/>{notice}</div>}{modal&&<WorkspaceDialog labelledBy="modal-title" busy={busy} onDismiss={()=>setModal(null)}><div className="modal-header"><div><h2 id="modal-title">{modal.title}</h2><p>{modal.description}</p></div><button className="icon" disabled={busy} onClick={()=>setModal(null)} aria-label="Đóng"><X size={20}/></button></div>{modal.fields&&<form onSubmit={submit}>{modal.endpoint.startsWith('documents')&&<div className="pad document-import">
 <label><b>Nhập PDF, DOCX hoặc ảnh</b><input type="file" accept=".pdf,.docx,.jpg,.jpeg,.png,.webp" disabled={busy} onChange={selectDocument}/></label>
 <p className="muted" role="status">{busy?'Đang xử lý tài liệu…':'Tối đa 10 MB mỗi tệp. OCR hỗ trợ ảnh JPG, PNG và WebP có chữ tiếng Việt hoặc tiếng Anh.'}</p>
 </div>}<div className="form-grid">{modal.fields.map((x:any)=><label key={x.name} className={['textarea','select'].includes(x.type)||modal.fields.length<4?'span-2':''}><span>{x.label}{!x.optional&&<i>*</i>}</span>{x.type==='select'?<select name={x.name} defaultValue={x.value||x.options?.[0]?.[0]} required={!x.optional}>{x.options.map(([v,t]:any)=><option key={v} value={v}>{t}</option>)}</select>:x.type==='textarea'?<textarea name={x.name} defaultValue={x.value} rows={5} required={!x.optional}/>:<input name={x.name} type={x.type} defaultValue={x.value} required={!x.optional} step={x.type==='number'?'any':undefined}/>}</label>)}</div>{formError&&<div className="form-error">{formError}</div>}<div className="modal-footer"><button type="button" className="secondary" disabled={busy} onClick={()=>setModal(null)}>Hủy</button><button disabled={busy}>{busy?<Loader2 className="spin" size={16}/>:<Check size={16}/>}Lưu thông tin</button></div></form>}{modal.sensor&&<div className="pad">{modal.sensor.readings.length?<Table headers={['Thời gian đo','Nhiệt độ']}>{modal.sensor.readings.map((v:any)=><tr key={v.id}><td>{date(v.recorded,true)}</td><td>{v.temperature} °C{v.synthetic&&<small className="cold-chain-fixture">Mô phỏng</small>}</td></tr>)}</Table>:<p>Chưa có số đo mới từ thiết bị này.</p>}<div className="actions">{modal.sensor.offset>0&&<button disabled={busy} onClick={()=>sensorHistory(modal.sensor.id,modal.sensor.name,modal.sensor.offset-100)}>Trang trước</button>}{modal.sensor.nextOffset!==null&&<button disabled={busy} onClick={()=>sensorHistory(modal.sensor.id,modal.sensor.name,modal.sensor.nextOffset)}>Trang sau</button>}</div></div>}{modal.document&&<>
 {manager&&<div className="actions pad">
  <button type="button" className="secondary" onClick={()=>documentForm(modal.document)}>Chỉnh sửa</button>
  <button type="button" className="danger" onClick={()=>confirmDocumentDelete(modal.document)}>Xóa tài liệu</button>
 </div>}<div className="document-content">{modal.document.content}</div></>}{modal.secret&&<div className="pad"><div className="notice"><KeyRound size={18}/>Khóa chỉ dùng để gửi số đo cho thiết bị này.</div><code className="secret">{modal.secret}</code><button onClick={()=>navigator.clipboard.writeText(modal.secret).then(()=>toast('Đã sao chép khóa'))}><Copy size={15}/>Sao chép</button></div>}{modal.confirm&&<div className="modal-footer"><button className="secondary" disabled={busy} onClick={()=>setModal(null)}>Hủy</button><button className={modal.confirmLabel?"danger-solid":undefined} onClick={()=>{modal.confirm();setModal(null)}}>{modal.confirmLabel||'Xác nhận'}</button></div>}</WorkspaceDialog>}
 </div>
}
