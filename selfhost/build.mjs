/* SPDX-FileCopyrightText: 2026 DX-TRACE contributors
 * SPDX-License-Identifier: MIT
 * DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
 */
/*
 * DX-TRACE | Production frontend build
 *
 * @Project DX-TRACE
 * @Maintainer DX-TRACE contributors
 * @File selfhost/build.mjs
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
import { build } from 'vite';
import path from 'node:path';
import {copyFile,mkdir} from 'node:fs/promises';
const out='selfhost/generated';
await build({configFile:false,root:'selfhost/ui',publicDir:path.resolve('public'),resolve:{alias:{'@':process.cwd()}},oxc:{jsx:{runtime:'automatic'}},css:{postcss:{plugins:[]}},build:{outDir:path.resolve(out,'web'),emptyOutDir:true}});

const licenses = path.resolve(out,'web','licenses');
await mkdir(licenses,{recursive:true});
for (const [dependency,filename] of [
 ['pdfjs-dist','LICENSE'],['fflate','LICENSE'],
 ['tesseract.js','LICENSE.md'],['tesseract.js-core','LICENSE']
]) {
 await copyFile(path.join('node_modules',dependency,filename),path.join(licenses,dependency+'.txt'));
}

const ocrLanguages = path.resolve(out,'web','ocr','languages');
await mkdir(ocrLanguages,{recursive:true});
for (const language of ['vie','eng']) {
 const filename = language+'.traineddata.gz';
 await copyFile(path.join('node_modules','@tesseract.js-data',language,'4.0.0_best_int',filename),path.join(ocrLanguages,filename));
}
