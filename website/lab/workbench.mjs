// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import {openLab, dossier, matchingLots, runLabAction, labCases, labEpoch} from './core/warehouse-lab.mjs';

const $ = id => document.getElementById(id);
const en = document.documentElement.lang === 'en';
const t = (vi, english) => en ? english : vi;
const format = new Intl.NumberFormat(en ? 'en' : 'vi', {maximumFractionDigits: 2});
const stamp = new Intl.DateTimeFormat(en ? 'en-GB' : 'vi-VN', {day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit', timeZone:'Asia/Ho_Chi_Minh'});
const units = {hộp:'boxes', chai:'bottles', túi:'bags', khay:'trays', gói:'packs', thùng:'cartons', quả:'pieces'};
const states = {
  active:t('Đang hoạt động','Active'), expired:t('Quá hạn','Expired'), quarantine:t('Cách ly','Quarantined'), recall:t('Thu hồi','Recall'),
  delivered:t('Đã giao','Delivered'), reserved:t('Giữ tại kho','Reserved'), returned:t('Đã trả đủ','Returned'),
  cancelled:t('Đã hủy','Cancelled'), closed:t('Đã đóng sự cố','Incident closed')
};
const actionNames = {
  dispatch:t('Kiểm tra xuất 1 đơn vị','Test dispatch of 1 unit'), sample:t('Gửi mẫu 10 °C','Send a 10 °C sample'),
  approve:t('Duyệt thu hồi','Approve recall'), close:t('Đóng sự cố','Close incident'),
  cancel:t('Hủy giữ hàng','Cancel reservation'), return:t('Nhận trả','Receive return')
};
const denied = {
  'Lô bị chặn hoặc đã hết hạn':t('Lô bị chặn xuất hoặc đã hết hạn.', 'Dispatch blocked because the lot is on hold or expired.'),
  'Cần quyền quản lý để phê duyệt':t('Thao tác này cần quyền quản lý kho.', 'A warehouse manager must make this decision.'),
  'Cần hủy phiếu chưa giao và nhận trả hết hàng đã giao':t('Còn hàng phải nhận trả hoặc phiếu giữ hàng cần hủy.', 'Reconcile all delivered stock and cancel remaining reservations first.'),
  'Không đủ tồn kho khả dụng':t('Không đủ tồn kho khả dụng.', 'Insufficient available stock.')
};
let session = openLab();
let selected;
let entries = [];
let changes = [];
const sessionKey = 'dxtrace.warehouse-lab.v1';

function remember() {
  try {
    sessionStorage.setItem(sessionKey, JSON.stringify({changes,entries,role:$('role').value}));
  } catch { /* The exercise also runs when browser storage is unavailable. */ }
}

function restore() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(sessionKey));
    if (!saved || !Array.isArray(saved.changes) || !Array.isArray(saved.entries)) return;
    let restored = openLab();
    for (const event of saved.changes) {
      restored = runLabAction(restored,event.code,event.action,event.role,event.shipment);
    }
    session = restored;
    changes = saved.changes;
    entries = saved.entries;
    $('role').value = saved.role === 'manager' ? 'manager' : 'warehouse';
  } catch { /* Incompatible practice sessions start with the original fixture. */ }
}

function outcome(entry) {
  if (entry.error) return t('Từ chối · ', 'Denied · ') + (denied[entry.error] || entry.error);
  if (entry.action === 'dispatch') return t('Cho phép xuất. Đây là lần kiểm tra, số lượng giữ hàng vẫn như cũ.', 'Dispatch allowed. This check leaves the reserved quantity unchanged.');
  if (entry.alarm) return t('Đã cách ly lô sau ba số đo vượt ngưỡng.', 'Lot quarantined after three out-of-range readings.');
  return t('Đã ghi nhận · ', 'Recorded · ') + actionNames[entry.action];
}

function actorName(entry) {
  if (entry.action === 'sample') return t('Đầu dò mẫu','Sample probe');
  return entry.role === 'manager' ? t('Quản lý kho','Warehouse manager') : t('Nhân viên kho','Warehouse staff');
}


function node(tag, value, className) {
  const element = document.createElement(tag);
  if (value != null) element.textContent = value;
  if (className) element.className = className;
  return element;
}
function stateOf(lot) {
  if (lot.status === 'active' && lot.expiry < labEpoch.slice(0,10)) return 'expired';
  return lot.status;
}
function actionButton(action, shipment, suffix = '') {
  const button = node('button', actionNames[action] + suffix);
  button.type = 'button';
  button.dataset.action = action;
  if (shipment) button.dataset.shipment = shipment.id;
  return button;
}
function showMessage(message, bad = false) {
  $('result').textContent = message;
  $('result').className = bad ? 'denied' : 'accepted';
}
function listLots() {
  const matches = matchingLots(session.state, $('query').value);
  const list = $('lot-list');
  list.replaceChildren();
  list.add(new Option(matches.length ? t('Chọn hồ sơ…','Choose a record…') : t('Không có lô phù hợp','No matching lots'), ''));
  for (const lot of matches) list.add(new Option(lot.code + ' · ' + lot.product, lot.code));
  list.value = matches.some(l => l.code === selected) ? selected : '';
  list.disabled = !matches.length;
  $('match-count').textContent = matches.length + t(' lô phù hợp',' matching lots');
}
function plot(readings, lot) {
  const canvas = $('trend');
  canvas.hidden = !readings.length;
  $('samples').hidden = !readings.length;
  $('readings').replaceChildren(...readings.map(row => node('li', stamp.format(new Date(row.recorded)) + ' · ' + format.format(row.temperature) + ' °C')));
  const range = format.format(lot.min_temp) + '–' + format.format(lot.max_temp) + ' °C';
  $('thermal').textContent = t('Ngưỡng bảo quản ', 'Storage range ') + range + ' · ' + readings.length + t(' số đo mẫu · giờ Việt Nam', ' sample readings · Vietnam time');
  if (!readings.length) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width, h = canvas.height, left = 48, right = w - 28;
  const values = readings.map(row => row.temperature);
  const lo = Math.min(lot.min_temp,...values) - 1, hi = Math.max(lot.max_temp,...values) + 1;
  const y = n => h - 26 - (n-lo)/(hi-lo)*(h-39);
  const first = Date.parse(readings[0].recorded), last = Date.parse(readings.at(-1).recorded);
  const x = row => left + (Date.parse(row.recorded)-first)/Math.max(1,last-first)*(right-left);
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle = '#e1f5ee';
  ctx.fillRect(left,y(lot.max_temp),right-left,y(lot.min_temp)-y(lot.max_temp));
  ctx.font = '14px sans-serif'; ctx.fillStyle = '#425770';
  for (const value of [lot.max_temp,lot.min_temp]) ctx.fillText(format.format(value)+'°',3,y(value)+4);
  ctx.beginPath();
  readings.forEach((row,i) => i ? ctx.lineTo(x(row),y(row.temperature)) : ctx.moveTo(x(row),y(row.temperature)));
  ctx.strokeStyle = '#1767bf'; ctx.lineWidth = 2.5; ctx.stroke();
  for (const row of readings) {
    ctx.beginPath(); ctx.arc(x(row),y(row.temperature),4,0,Math.PI*2);
    ctx.fillStyle = row.temperature > lot.max_temp || row.temperature < lot.min_temp ? '#b84028' : '#1767bf'; ctx.fill();
  }
  ctx.fillStyle = '#425770'; ctx.fillText(stamp.format(first),left,h-4);
  ctx.textAlign = 'right'; ctx.fillText(stamp.format(last),right,h-4); ctx.textAlign = 'left';
}

function renderRecord() {
  const {lot,impact,supplier,device,incident,readings,shipments} = dossier(session, selected);
  const isRecallCase = [labCases.returns,labCases.review].includes(selected);
  const status = stateOf(lot);
  const unit = en ? units[lot.unit] || lot.unit : lot.unit;
  $('code').textContent = lot.code;
  $('lot-status').textContent = states[status] + (incident?.status === 'closed' ? ' · '+states.closed : '');
  $('lot-status').dataset.state = status;
  $('product').textContent = lot.product;
  $('origin').textContent = [supplier?.name,lot.location].filter(Boolean).join('  /  ');
  const measures = [
    [t('Đã giao','Delivered'),impact.total.sent], [t('Đã trả','Returned'),impact.total.received],
    [incident ? t('Còn phải thu','To recover') : t('Tại điểm nhận','At destinations'),impact.total.outstanding],
    [t('Đang giữ','Reserved'),impact.total.reserved]
  ];
  $('metrics').replaceChildren(...measures.map(([name,value]) => {
    const term = node('div'), dd = node('dd',format.format(value));
    dd.append(node('small',' '+unit)); term.append(node('dt',name),dd); return term;
  }));
  $('guidance').textContent = incident?.status === 'closed' ? t('Hồ sơ đã đối soát xong. Kiểm tra xem lô còn được phép xuất không.', 'Reconciliation is complete. Test whether the lot can ship again.')
    : selected === labCases.sensor ? (incident ? t('Lô đã bị cách ly. Thử xuất một đơn vị để xem quyết định của Core. Trong kho có đăng nhập, luồng duyệt chạy trên máy chủ.', 'The lot is quarantined. Test a dispatch to see the Core decision. The signed-in warehouse runs the review on the server.')
      : t('Thử xuất một đơn vị, rồi gửi ba số đo mẫu trên 8 °C liên tiếp. Kiểm tra lại lệnh xuất sau lần đo thứ ba.', 'Test a dispatch, then send three consecutive samples above 8 °C. Test dispatch again after the third sample.'))
    : isRecallCase && incident?.status === 'pending' ? t('Thử duyệt với vai trò nhân viên, sau đó chuyển sang quản lý để xử lý cùng hồ sơ.', 'Try approval as warehouse staff, then switch to manager and repeat the decision.')
    : isRecallCase ? t('Nhận hàng trả theo từng phiếu, hủy phiếu chưa xuất rồi đóng sự cố bằng vai trò quản lý.', 'Register each return, cancel any reservation, then close the incident as warehouse manager.')
    : t('Đối chiếu các điểm nhận và thử điều kiện xuất kho cho lô này.', 'Inspect destinations and test whether this lot can ship.');
  const buttons = [];
  if (selected === labCases.sensor && device?.active && !incident) buttons.push(actionButton('sample'));
  if (isRecallCase && incident?.status === 'pending') buttons.push(actionButton('approve'));
  if (isRecallCase && incident?.status === 'approved') buttons.push(actionButton('close'));
  buttons.push(actionButton('dispatch'));
  $('actions').replaceChildren(...buttons);
  const rows = shipments.map(sh => {
    const row = node('div',null,'delivery');
    const origin = node('div'); origin.append(node('b',session.state.partners.find(p=>p.id===sh.destination)?.name || sh.destination),
      node('small',sh.id+' · '+states[sh.status]));
    const returned = sh.returnedQuantity ?? (sh.status === 'returned' ? sh.quantity : 0);
    const qty = node('div',format.format(sh.quantity)+' '+unit,'qty');
    if (returned) qty.append(node('small',t('Đã trả ','Returned ')+format.format(returned)));
    row.append(origin,qty);
    if (isRecallCase && incident?.status === 'approved' && sh.status === 'delivered') row.append(actionButton('return',sh,' '+format.format(sh.quantity-returned)+' '+unit));
    if (isRecallCase && incident?.status === 'approved' && sh.status === 'reserved') row.append(actionButton('cancel',sh));
    return row;
  });
  $('deliveries').replaceChildren(...(rows.length ? rows : [node('p',t('Chưa có phiếu giao.', 'No shipments recorded.'))]));
  plot(readings, lot);
  const logs = entries.filter(entry => entry.code === selected).slice().reverse();
  $('log').replaceChildren(...(logs.length ? logs.map(entry=>node('li',actorName(entry)+' · '+outcome(entry)+(entry.shipment ? ' · '+entry.shipment : ''))) : [node('li',t('Chưa có thao tác cho lô này trong phiên.', 'No actions for this lot in this session.'))]));
  for (const link of document.querySelectorAll('.case-nav a')) {
    if (link.hash === '#'+selected) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');
  }
  $('alternate').hash = selected;
}
function chooseLot() {
  const code = location.hash.slice(1);
  selected = session.state.lots.some(lot => lot.code === code) ? code : labCases.returns;
  $('query').value = '';
  listLots(); renderRecord(); showMessage('');
}
$('query').addEventListener('input',listLots);
$('lot-list').addEventListener('change', event => { if (event.target.value) location.hash = event.target.value; });
window.addEventListener('hashchange',chooseLot);
$('workbench').addEventListener('click',event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const {action,shipment} = button.dataset;
  const role = $('role').value;
  const entry = {code:selected,action,role,shipment};
  try {
    session = runLabAction(session,selected,action,role,shipment);
    if (action !== 'dispatch') changes.push({code:selected,action,role,shipment});
    entry.alarm = action === 'sample' && Boolean(dossier(session,selected).incident);
  } catch (error) {
    entry.error = error.message;
  }
  entries.push(entry);
  entries = entries.slice(-100);
  remember();
  renderRecord(); showMessage(outcome(entry),Boolean(entry.error));
  // Successful commands may remove the control. Keep keyboard users at the decision.
  const next = [...document.querySelectorAll('button[data-action]')].find(el => el.dataset.action === action && el.dataset.shipment === shipment);
  (next || $('role')).focus({preventScroll:true});
});
$('reset').addEventListener('click',() => {
  session=openLab(); changes=[]; entries=[]; $('role').value='warehouse'; remember();
  if (location.hash !== '#'+labCases.returns) history.replaceState(null,'','#'+labCases.returns);
  chooseLot(); showMessage(t('Đã khôi phục bộ mẫu ban đầu.', 'Original practice records restored.'));
});
$('role').addEventListener('change',remember);
document.querySelector('.skip').addEventListener('click',event => {event.preventDefault(); $('record').focus();});
restore(); chooseLot(); $('workbench').hidden = false; $('reset').hidden = false;
