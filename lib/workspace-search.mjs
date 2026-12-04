// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
export function searchWorkspace(state,term){
 const q=normalize(term).trim();if(q.length<2||q.length>100)return [];
 const groups=[['lots','Lô hàng','trace',x=>x.code+' · '+x.product],['shipments','Giao nhận','shipments',x=>x.id],['incidents','Sự cố','incidents',x=>x.id+' · '+x.reason],['devices','Thiết bị','devices',x=>x.name],['partners','Đối tác','partners',x=>x.name]];
 const result=[];
 for(const [key,kind,page,label] of groups)for(const row of state?.[key]||[]){
  const title=label(row);if(!normalize(title+' '+row.id).includes(q))continue;
  const href='#'+page+(page==='trace'?'/'+encodeURIComponent(row.id):'');
  result.push({kind,title,href});if(result.length>=12)return result;
 }
 return result;
}
