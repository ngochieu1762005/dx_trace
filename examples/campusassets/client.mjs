// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
// Copy this file into a new directory and install the released SDK tarball there.
import {DXTraceClient} from '@dxtrace/sdk';
const model='pkg_campusassets_asset';
const dx=new DXTraceClient({baseUrl:process.env.DXTRACE_API_ORIGIN,accessToken:()=>process.env.DXTRACE_ACCESS_TOKEN});
const mode=process.argv[2]??'list';
if(mode==='list'){
 const schema=await dx.models.schema(model);
 const page=await dx.records.list(model,{limit:5});
 console.log(JSON.stringify({model:schema.model,version:schema.version,visibleIds:page.records.map(r=>r.id)},null,2));
}else if(mode==='create'){
 const [code,location,description,key]=process.argv.slice(3);
 if(!code||!location||!description||!key)throw Error('Usage: client.mjs create CODE LOCATION DESCRIPTION STABLE_REQUEST_KEY');
 const row=await dx.records.create(model,{code,location,description},key);
 console.log(JSON.stringify({id:row.id,version:row.version},null,2));
}else throw Error('Usage: client.mjs list | create CODE LOCATION DESCRIPTION STABLE_REQUEST_KEY');
