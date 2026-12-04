// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
// Derived observed state, not a heartbeat or a prediction of physical equipment.
export function observedTwin(reading,lot,now=Date.now(),staleMs=120000){
 const recorded=Date.parse(reading?.recorded??''),age=now-recorded;
 const valid=Number.isFinite(recorded)&&Number.isFinite(now)&&age>=0&&Number.isFinite(reading?.temperature);
 const bounds=Number.isFinite(lot?.min_temp)&&Number.isFinite(lot?.max_temp)&&lot.min_temp<=lot.max_temp;
 return {observedAt:valid?new Date(recorded).toISOString():null,ageMs:valid?age:null,
  freshness:!valid?'unknown':age>staleMs?'stale':'recent',
  temperature:valid?reading.temperature:null,
  excursion:valid&&bounds?(reading.temperature<lot.min_temp||reading.temperature>lot.max_temp):null,
  lotStatus:lot?.status??null,shipmentBlocked:['quarantine','recall'].includes(lot?.status)};
}
