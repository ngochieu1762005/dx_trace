/* SPDX-FileCopyrightText: 2026 DX-TRACE contributors
 * SPDX-License-Identifier: MIT
 * DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
 */
/* DX-TRACE | SPDX-License-Identifier: MIT
 * Copyright (c) 2026 DX-TRACE contributors. See LICENSE. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCatalog} from '../lib/data-catalog.mjs';
import {manifestToModel} from '../lib/appkit.mjs';
import {readFileSync} from 'node:fs';

test('catalog respects model read policy and does not expose records',()=>{
  const d=manifestToModel(JSON.parse(readFileSync(new URL('../examples/maintenance/app.json',import.meta.url),'utf8')));
  d.permissions.read=['owner'];
  const models=[{id:d.id,version:1,definition:d,records:[{private:'not catalog metadata'}]}];
  assert.deepEqual(buildCatalog(models,'viewer'),[]);
  const [entry]=buildCatalog(models,'owner');
  assert.equal(entry.id,d.id);assert.equal(entry.lineage.kind,'declared');
  assert.equal(entry.fields.length,d.fields.length);
  assert.equal(JSON.stringify(entry).includes('not catalog metadata'),false);
});
