// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
// Reconcile running state only; never pull, rebuild, remove volumes or update Git.
const allowed=new Set(['core','gateway-api','app','quality-portal','model-portal','maintenance-portal','identity','identitydb','signin','gateway','flowable','workflow-db','scan-api','clamav','external-api']);
export function planServiceRecovery(services,rows){
 if(!Array.isArray(services)||!services.length||new Set(services).size!==services.length||services.some(s=>!allowed.has(s))||!Array.isArray(rows))throw Error('Invalid desired services or observed state');
 return services.map(service=>{
  const containers=rows.filter(x=>x.Service===service);
  const running=containers.filter(x=>x.State==='running');
  const unhealthy=running.some(x=>x.Health==='unhealthy');
  const action=containers.length===0?'missing':unhealthy?'manual-review':running.length===containers.length?'none':running.length===0&&containers.every(x=>['exited','created'].includes(x.State))?'start':'manual-review';
  return {service,action};
 });
}
