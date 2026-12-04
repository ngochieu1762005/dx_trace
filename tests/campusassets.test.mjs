// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {loadPackage} from '../tools/app-cli.mjs';
import {compilePackage} from '../lib/app-package.mjs';
test('independent campus asset manifest compiles into generic model without warehouse-specific logic',async()=>{
 const input=await loadPackage(fileURLToPath(new URL('../examples/campusassets',import.meta.url)));
 const p=compilePackage(input);
 assert.equal(p.name,'campusassets');assert.equal(p.models[0].id,'pkg_campusassets_asset');
 assert.equal(p.route.path,'/campusassets');assert.equal(p.models[0].permissions.create.includes('warehouse'),false);
});
