// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import {recallImpact} from './impact.mjs';
const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();

export function warehouseContext(s, question, now = Date.now()) {
  const query = normalize(question);
  const today = new Date(now).toISOString().slice(0, 10);
  const cutoff = new Date(now + 7 * 86400000).toISOString().slice(0, 10);
  const lots = new Map(s.lots.map(l => [l.id, l]));
  const partners = new Map(s.partners.map(p => [p.id, p.name]));
  const readings = new Map();
  for (const r of s.readings) {
    if (!readings.has(r.device)) readings.set(r.device, r);
  }
  const rows = [];
  function add(section, id, title, fields) {
    rows.push({section, id, title, detail: fields.filter(v => v != null && v !== '').join(' · ').slice(0, 800)});
  }
  const expiry = /han (su dung|dung)|het han|can han/.test(query) && !/quy trinh|huong dan|sop/.test(query);
  const code = s.lots.find(l => query.split(/[^a-z0-9-]+/).includes(normalize(l.code)));
  if (/bi chan|dang cach ly|con (bao nhieu|phai thu)|ngoai kho/.test(query) && !/quy trinh|huong dan/.test(query)) {
    const matches = s.lots.filter(l => code ? l.id === code.id : l.status !== 'active' || l.expiry < today);
    for (const l of matches) {
      const impact = recallImpact(s, l.id);
      const incident = s.incidents.find(i => i.lot === l.id && i.status !== 'closed');
      add('Lô hàng', l.id, l.code, [l.product, incident?.reason, l.expiry < today ? 'đã hết hạn' : l.status,
        'Còn tại điểm nhận: ' + impact.total.outstanding + ' ' + l.unit]);
    }
    return {summary: code ? 'Đối soát lô ' + code.code : 'Có ' + matches.length + ' lô bị chặn xuất.', rows};
  }
  if (expiry) {
    const matches = s.lots.filter(l => l.expiry && (code ? l.id === code.id : l.expiry <= cutoff))
      .sort((a, b) => a.expiry.localeCompare(b.expiry));
    for (const l of matches.slice(0, 12)) {
      add('Lô hàng', l.id, l.code, [l.product, l.expiry, l.expiry < today ? 'đã hết hạn' : l.expiry <= cutoff ? 'đến hạn trong 7 ngày' : 'còn hạn', l.location]);
    }
    return {summary: code ? 'Hạn sử dụng của ' + code.code : matches.length + ' lô đã hết hạn hoặc đến hạn từ nay đến ' + cutoff + '.', rows};
  }
  for (const l of s.lots) add('Lô hàng', l.id, l.code, [l.product, l.status, l.location, 'HSD ' + l.expiry, partners.get(l.supplier)]);
  for (const sh of s.shipments) add('Giao nhận phiếu xuất', sh.id, sh.id, [lots.get(sh.lot)?.code, partners.get(sh.destination), sh.quantity, sh.status]);
  for (const i of s.incidents) add('Sự cố thu hồi', i.id, i.id, [lots.get(i.lot)?.code, i.reason, i.status, i.severity]);
  for (const d of s.devices) {
    const r = readings.get(d.id);
    add('Thiết bị nhiệt độ', d.id, d.name, [d.id, lots.get(d.lot)?.code, d.active ? 'khóa hoạt động' : 'khóa đã thu hồi', r && r.temperature + ' °C', r?.recorded]);
  }
  for (const p of s.partners) add('Đối tác', p.id, p.name, [p.kind === 'supplier' ? 'nhà cung cấp' : 'điểm nhận']);
  for (const e of s.events) add('Nhật ký', e.id, e.action, [e.created, e.entity]);
  const words = [...new Set(query.match(/[a-z0-9-]+/g) || [])].filter(w => !['nao','cho','toi','cua','cac','trong','nhung','dang','can','co','la'].includes(w));
  const ranked = rows.map(row => {
    const tokens = new Set(normalize([row.section,row.id,row.title,row.detail].join(' ')).match(/[a-z0-9-]+/g));
    return {row, score: words.filter(w => tokens.has(w)).length + (query.includes(normalize(row.id)) ? 8 : 0)};
  }).filter(r => r.score > 0).sort((a,b) => b.score-a.score);
  return {summary: '', rows: ranked.slice(0,12).map(r => r.row)};
}
