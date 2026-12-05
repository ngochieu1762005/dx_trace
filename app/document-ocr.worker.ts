/* SPDX-FileCopyrightText: 2026 DX-TRACE contributors
 * SPDX-License-Identifier: MIT
 * DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
 */

import {createWorker, OEM, PSM} from 'tesseract.js';
import workerUrl from 'tesseract.js/dist/worker.min.js?url';
import coreUrl from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';

const ocrError = 'Không thể nhận dạng ảnh. Hãy thử lại với ảnh rõ và nhỏ hơn.';

async function prepareImage(file: File) {
 const header = new Uint8Array(await file.slice(0,12).arrayBuffer());
 const png = [137,80,78,71,13,10,26,10].every((byte,index)=>header[index]===byte);
 const jpeg = header[0]===255 && header[1]===216 && header[2]===255;
 const tag = (offset: number)=>String.fromCharCode(...header.subarray(offset,offset+4));
 const webp = tag(0)==='RIFF' && tag(8)==='WEBP';
 if (!png && !jpeg && !webp) return null;

 const bitmap = await createImageBitmap(file);
 try {
  const scale = Math.min(1,3000/Math.max(bitmap.width,bitmap.height));
  const canvas = new OffscreenCanvas(Math.max(1,Math.round(bitmap.width*scale)),Math.max(1,Math.round(bitmap.height*scale)));
  const context = canvas.getContext('2d',{alpha:false});
  if (!context) throw new Error(ocrError);
  context.fillStyle = 'white';
  context.fillRect(0,0,canvas.width,canvas.height);
  context.drawImage(bitmap,0,0,canvas.width,canvas.height);
  return await canvas.convertToBlob({type:'image/png'});
 } finally {
  bitmap.close();
 }
}

self.onmessage = async ({data:file}: MessageEvent<File>) => {
 let engine: Awaited<ReturnType<typeof createWorker>> | undefined;
 try {
  const image = await prepareImage(file);
  if (!image) {
   self.postMessage({error:'Chọn ảnh JPG, PNG hoặc WebP hợp lệ.'});
   return;
  }
  engine = await createWorker('vie+eng',OEM.LSTM_ONLY,{
   workerPath:workerUrl,corePath:coreUrl,
   langPath:new URL('/ocr/languages',self.location.href).href,
   workerBlobURL:false,cacheMethod:'none',
   errorHandler:()=>self.postMessage({error:ocrError})
  });
  await engine.setParameters({tessedit_pageseg_mode:PSM.AUTO});
  const {data:{text}} = await engine.recognize(image);
  self.postMessage({text:text.normalize('NFC')});
 } catch {
  self.postMessage({error:ocrError});
 } finally {
  await engine?.terminate();
 }
};
