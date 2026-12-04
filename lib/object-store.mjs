// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import {createHash,createHmac} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
const hmac=(key,data)=>createHmac('sha256',key).update(data).digest();
const escape=s=>encodeURIComponent(s).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
const MAX=5*1024*1024;
export function s3Bucket({endpoint,bucket,region='us-east-1',accessKey,secretKey,request=fetch,clock=()=>new Date()}){
 const origin=new URL(endpoint);
 if(origin.username||origin.password||origin.search||origin.hash||origin.pathname!=='/'||
  (origin.protocol!=='https:'&&!(origin.protocol==='http:'&&['127.0.0.1','localhost','seaweed-s3'].includes(origin.hostname))))throw Error('S3 endpoint must be HTTPS or explicitly private local service');
 if(!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket)||! /^[a-z0-9-]{1,50}$/.test(region)||!/^[A-Za-z0-9]{8,128}$/.test(accessKey)||typeof secretKey!=='string'||secretKey.length<20)throw Error('Invalid S3 settings');
 async function send(method,key,body){
  if(!/^[a-zA-Z0-9:_-]+\/[a-f0-9]{64}$/.test(key))throw Error('Invalid object key');
  const path='/'+bucket+'/'+key.split('/').map(escape).join('/');
  const url=new URL(path,origin);
  const data=body===undefined?Buffer.alloc(0):Buffer.from(body);
  if(data.length>MAX)throw Error('Object too large');
  if(method==='PUT'&&hash(data)!==key.split('/')[1])throw Error('Object content hash mismatch');
  const stamp=clock().toISOString().replace(/[:-]|\.\d{3}/g,''),date=stamp.slice(0,8);
  const contentHash=hash(data),signedHeaders='host;x-amz-content-sha256;x-amz-date';
  const canonical=[method,path,'','host:'+url.host+'\nx-amz-content-sha256:'+contentHash+'\nx-amz-date:'+stamp+'\n',signedHeaders,contentHash].join('\n');
  const scope=date+'/'+region+'/s3/aws4_request';
  const toSign=['AWS4-HMAC-SHA256',stamp,scope,hash(canonical)].join('\n');
  const signingKey=hmac(hmac(hmac(hmac('AWS4'+secretKey,date),region),'s3'),'aws4_request');
  const signature=hmac(signingKey,toSign).toString('hex');
  return request(url,{method,headers:{'x-amz-content-sha256':contentHash,'x-amz-date':stamp,authorization:'AWS4-HMAC-SHA256 Credential='+accessKey+'/'+scope+', SignedHeaders='+signedHeaders+', Signature='+signature},...(method==='PUT'?{body:data}:{}),redirect:'error',signal:AbortSignal.timeout(15000)});
 }
 return {async put(key,bytes){const r=await send('PUT',key,bytes);await r.body?.cancel();if(!r.ok)throw Error('Object storage write failed: '+r.status)},
 async get(key){const r=await send('GET',key);if(!r.ok){await r.body?.cancel();if(r.status===404)return null;throw Error('Object storage read failed: '+r.status)}
  const chunks=[];let size=0;for await(const chunk of r.body??[]){size+=chunk.length;if(size>MAX)throw Error('Object exceeds size limit');chunks.push(chunk)}
  const data=Buffer.concat(chunks);if(hash(data)!==key.split('/')[1])throw Error('Object storage integrity mismatch');return {body:data}}
 };
}
// Keep the filesystem authoritative so existing backup/restore remains valid.
// Failed remote writes do not commit file metadata. Reads fall back only on absence, not corruption.
export function mirroredBucket(local,remote){
 return {async put(key,bytes){await local.put(key,bytes);await remote.put(key,bytes)},
 async get(key){const value=await local.get(key);if(value){if(hash(value.body)!==key.split('/')[1])throw Error('Local object integrity mismatch');return value}return remote.get(key)}};
}
