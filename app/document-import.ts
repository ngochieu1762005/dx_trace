/* SPDX-FileCopyrightText: 2026 DX-TRACE contributors
 * SPDX-License-Identifier: MIT
 * DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
 */

const fileLimit = 10 * 1024 * 1024;
const xmlLimit = 2 * 1024 * 1024;
const textLimit = 100_000;
const docxNamespaces = [
 'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
 'http://purl.oclc.org/ooxml/wordprocessingml/main'
];

class ImportError extends Error {}

async function readDocx(bytes: Uint8Array) {
 const {unzipSync} = await import('fflate');
 let found = false;
 const path = 'word/document.xml';
 const parts = unzipSync(bytes, {filter(entry) {
  if (entry.name!==path) return false;
  if (found || !Number.isSafeInteger(entry.originalSize) || entry.originalSize<1 || entry.originalSize>xmlLimit) {
   throw new ImportError('Nội dung DOCX vượt giới hạn hoặc cấu trúc tệp không hợp lệ.');
  }
  found = true;
  return true;
 }});
 if (!parts[path] || parts[path].length>xmlLimit) throw new ImportError('Không tìm thấy nội dung chính của tệp DOCX.');
 const xml = new TextDecoder('utf-8',{fatal:true}).decode(parts[path]);
 if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new ImportError('Cấu trúc XML trong DOCX không được hỗ trợ.');
 const parsed = new DOMParser().parseFromString(xml,'application/xml');
 const {documentElement} = parsed;
 const ns = documentElement.namespaceURI;
 if (!ns || !docxNamespaces.includes(ns) || documentElement.localName!=='document') {
  throw new ImportError('Nội dung tệp DOCX không hợp lệ.');
 }
 const body = documentElement.getElementsByTagNameNS(ns,'body')[0];
 if (!body) throw new ImportError('Không tìm thấy nội dung chính của tệp DOCX.');
 const paragraphs = [];
 let length = 0;
 for (const paragraph of body.getElementsByTagNameNS(ns,'p')) {
  const fragments = [];
  for (const node of paragraph.querySelectorAll('*')) {
   if (node.namespaceURI!==ns) continue;
   if (node.localName==='t') fragments.push(node.textContent || '');
   if (node.localName==='tab') fragments.push('\t');
   if (node.localName==='br' || node.localName==='cr') fragments.push('\n');
  }
  const text = fragments.join('').trim();
  if (!text) continue;
  length += text.length + 2;
  if (length>textLimit) throw new ImportError('Tài liệu có quá nhiều chữ. Hãy tách thành các tệp nhỏ hơn.');
  paragraphs.push(text);
 }
 return paragraphs.join('\n\n');
}

async function readPdf(bytes: Uint8Array) {
 if (!new TextDecoder().decode(bytes.subarray(0,1024)).includes('%PDF-')) {
  throw new ImportError('Tệp không có định dạng PDF hợp lệ.');
 }
 const [{getDocument,GlobalWorkerOptions},{default:workerUrl}] = await Promise.all([
  import('pdfjs-dist'),
  import('pdfjs-dist/build/pdf.worker.mjs?url')
 ]);
 GlobalWorkerOptions.workerSrc = workerUrl;
 const task = getDocument({data:bytes,useWasm:false,useSystemFonts:false,disableFontFace:true,stopAtErrors:true});
 let expired = false;
 const timeout = window.setTimeout(()=>{
  expired = true;
  void task.destroy().catch(()=>{});
 },30_000);
 try {
  const pdf = await task.promise;
  if (pdf.numPages>100) throw new ImportError('PDF tối đa 100 trang. Hãy tách thành các tệp nhỏ hơn.');
  const pages = [];
  let length = 0;
  for (let i=1;i<=pdf.numPages;i++) {
   const page = await pdf.getPage(i);
   const {items} = await page.getTextContent();
   const text = items.map(item=>'str' in item ? item.str+(item.hasEOL?'\n':' ') : '').join('').trim();
   page.cleanup();
   length += text.length + 2;
   if (length>textLimit) throw new ImportError('Tài liệu có quá nhiều chữ. Hãy tách thành các tệp nhỏ hơn.');
   if (text) pages.push(text);
  }
  return pages.join('\n\n');
 } catch (error) {
  if (expired) throw new ImportError('Đọc PDF quá lâu. Hãy thử với một tệp nhỏ hơn.');
  if (error instanceof Error && error.name==='PasswordException') {
   throw new ImportError('PDF có mật khẩu. Hãy chọn bản PDF đã mở khóa.');
  }
  throw error;
 } finally {
  window.clearTimeout(timeout);
  await task.destroy();
 }
}

function readImage(file: File): Promise<string> {
 return new Promise((resolve,reject)=>{
  const worker = new Worker(new URL('./document-ocr.worker.ts',import.meta.url));
  const finish = ({text='',error}: {text?: string;error?: string})=>{
   window.clearTimeout(timeout);
   worker.terminate();
   if (error) reject(new ImportError(error));
   else resolve(text);
  };
  const timeout = window.setTimeout(()=>finish({error:'OCR mất quá nhiều thời gian. Hãy thử ảnh nhỏ hơn.'}),60_000);
  worker.onmessage = ({data})=>finish(data);
  worker.onerror = ()=>finish({error:'Không thể khởi động OCR. Hãy tải lại trang và thử lại.'});
  worker.postMessage(file);
 });
}

export async function importDocument(file: File) {
 const extension = file.name.split('.').at(-1)?.toLowerCase();
 const isImage = extension==='jpg' || extension==='jpeg' || extension==='png' || extension==='webp';
 if (!isImage && extension!=='pdf' && extension!=='docx') {
  throw new ImportError('Chọn tệp PDF, DOCX hoặc ảnh JPG, PNG, WebP.');
 }
 if (!file.size || file.size>fileLimit) throw new ImportError('Chọn tệp có nội dung, tối đa 10 MB.');
 try {
  let text;
  if (isImage) text = await readImage(file);
  else {
   const bytes = new Uint8Array(await file.arrayBuffer());
   text = extension==='pdf' ? await readPdf(bytes) : await readDocx(bytes);
  }
  const content = text.trim();
  if (isImage && !content) throw new ImportError('Không tìm thấy chữ trong ảnh. Hãy thử ảnh rõ hơn.');
  if (content.length>textLimit) throw new ImportError('Tài liệu có quá nhiều chữ. Hãy tách thành các tệp nhỏ hơn.');
  if (!content) throw new ImportError(extension==='pdf'
   ? 'PDF không có lớp chữ. Hãy chọn PDF có thể bôi chữ, tệp DOCX hoặc ảnh từng trang để dùng OCR.'
   : 'Tệp DOCX không có đoạn chữ để nhập.');
  return {title:file.name.slice(0,-extension.length-1).trim().slice(0,200),content};
 } catch (error) {
  if (error instanceof ImportError) throw error;
  throw new ImportError('Không đọc được tệp. Hãy kiểm tra định dạng và thử mở tệp trước khi nhập.');
 }
}
