/* SPDX-FileCopyrightText: 2026 DX-TRACE contributors
 * SPDX-License-Identifier: MIT
 * DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
 */
import maintenance from '../examples/maintenance/model.json' with {type:'json'};
import parallel from '../examples/maintenance/process.parallel.json' with {type:'json'};
import purchase from '../examples/purchase/model.json' with {type:'json'};
import quality from '../examples/quality/model.json' with {type:'json'};
import customer from '../examples/customer/model.json' with {type:'json'};
import {applyPlatform} from './platform.mjs';

export const TRAINING_OPERATIONS_EDITION = 1;

const equipment = (name,description,cost,priority='Thường') => ({equipment:name,description,cost,priority});
const fixtures = [
 [maintenance,[
  ['M001',equipment('Máy nén kho lạnh A','Rung mạnh khi khởi động, cần kiểm tra chân đế.',1800000,'Khẩn cấp'),50,['submitted']],
  ['M002',equipment('Máy in tem QR','In mờ ở mép tem, cần vệ sinh đầu in.',250000),2,['submitted']],
  ['M003',equipment('Xe đẩy khu xuất hàng','Thay bánh kẹt và kiểm tra tải.',480000),72,['submitted','approved','done']]
 ]],
 [purchase,[
  ['P001',{title:'Mua cuộn tem QR cho khu xuất hàng',amount:840000},1,['submitted']],
  ['P002',{title:'Mua đầu dò nhiệt độ cho kho lạnh B',amount:7800000},3,['submitted','escalated']],
  ['P003',{title:'Bổ sung pin dự phòng cho máy quét',amount:320000},4,['submitted','approved']]
 ]],
 [quality,[
  ['Q001',{lot:'SUA-005',finding:'Tem niêm phong rách ở hai thùng, cần thẩm định.'},2,['submitted']],
  ['Q002',{lot:'DAU-101',finding:'Đối chiếu nhiệt độ và hạn dùng trước khi giao.'},25,['submitted','approved']],
  ['Q003',{lot:'SUA-003',finding:'Bao gói móp, thiếu thông tin ngày sản xuất.'},22,['submitted','rejected']]
 ]],
 [customer,[
  ['C001',{title:'Đối soát hàng trả từ Long Biên',detail:'Xác nhận đã nhận lại 17 hộp lô SUA-005.'},0,[]],
  ['C002',{title:'Xin hồ sơ truy xuất lô SUA-005',detail:'Điểm nhận Tây Hồ cần bản đối chiếu phiếu giao.'},3,['submitted']],
  ['C003',{title:'Xác nhận đã xử lý khiếu nại bao gói',detail:'Điểm nhận Hà Đông đã nhận phản hồi.'},72,['submitted','approved','done']]
 ]],
 [{...maintenance,id:'maintenance_parallel',name:'Bảo trì · kiểm tra song song',orchestration:parallel},[
  ['S001',equipment('Cảm biến kho lạnh B','Kiểm tra sai lệch nhiệt độ sau thay pin.',550000),2,[]],
  ['S002',equipment('Cửa kho lạnh A','Kiểm tra gioăng cửa và độ kín.',1100000),4,['intake','timer']],
  ['S003',equipment('Quạt dàn lạnh','Kiểm tra vận hành sau khi thay bạc đạn.',900000),48,['intake','quality_review','timer','owner_signoff']]
 ]]
];

const staff = {role:'warehouse',actor:'nhan-vien-mau@example.invalid'};
const reviewer = {role:'manager',actor:'quan-ly-mau@example.invalid'};
const owner = {role:'owner',actor:'chu-kho-mau@example.invalid'};

export function trainingOperations(now, existing) {
 const state = {models:[],records:[]};
 for (const [template, cases] of fixtures) {
  // Separate demo identifiers leave the original templates available for installation exercises.
  const model = 'demo_' + template.id;
  if (existing.has(model)) continue;
  const definition = {...template,id:model,name:template.name+' · Mẫu'};
  applyPlatform(state,'platform.apply',{definition,baseVersion:0},{...owner,now});
  for (const [code,data,hoursAgo,steps] of cases) {
   const id = 'DEMO-OPS-' + code;
   const at = (minute) => new Date(Date.parse(now)-hoursAgo*3600000+minute*60000).toISOString();
   let receipt = applyPlatform(state,'platform.create',{model,data},{...staff,entity:id,now:at(0)});
   for (const [index,step] of steps.entries()) {
    const input = {id,model,version:receipt.version,reason:'Kết quả xử lý trong tình huống mẫu.'};
    const context = {...(step==='submitted'||step==='intake'?staff:step==='owner_signoff'?owner:reviewer),now:at((index+1)*2)};
    const command = !template.orchestration ? 'transition' : step==='timer' ? 'process.tick' : 'process.complete';
    receipt = applyPlatform(state,'platform.'+command,{...input,target:step,task:step},context);
   }
  }
 }
 return state;
}
