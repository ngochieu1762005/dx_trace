// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import {readFileSync,statSync} from 'node:fs';
export function loadSecret(env,name){
 const file=env[name+'_FILE'];
 if(!file)return env[name];
 if(env[name])throw Error('Conflicting secret sources: '+name);
 const info=statSync(file);
 if(!info.isFile()||info.size>8192)throw Error('Invalid secret file: '+name);
 const value=readFileSync(file,'utf8').replace(/\r?\n$/,'');
 if(!value||value.includes('\0'))throw Error('Invalid secret value: '+name);
 return value;
}
