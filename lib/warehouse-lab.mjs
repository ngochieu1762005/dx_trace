// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
import {apply, initial} from './domain.mjs';
import {seedDemo} from './demo.mjs';
import {filterLots} from './inventory-view.mjs';
import {recallImpact} from './impact.mjs';

// A fixed clock keeps quantities, expiry checks and the alarm window reproducible.
export const labEpoch = '2026-11-29T03:00:00.000Z';
export const labCases = {returns: 'SUA-005', review: 'DAU-101', sensor: 'SUA-006'};

export function matchingLots(state, query) {
  return filterLots(state.lots, state.shipments, {query, today:labEpoch.slice(0,10)});
}

export function openLab() {
  const state = seedDemo(initial(), labEpoch);
  return {state, sequence: 0};
}

export function dossier(session, code) {
  const {state} = session;
  const lot = state.lots.find(item => item.code === code);
  if (!lot) return null;
  return {
    lot, impact: recallImpact(state, lot.id),
    supplier: state.partners.find(item => item.id === lot.supplier),
    device: state.devices.find(item => item.lot === lot.id),
    incident: state.incidents.find(item => item.lot === lot.id),
    readings: state.readings.filter(item => item.lot === lot.id).sort((a,b) => a.recorded.localeCompare(b.recorded)),
    shipments: state.shipments.filter(item => item.lot === lot.id)
  };
}

// Only these practice actions are exposed. The Core decides whether a command succeeds.
// A dispatch check always discards the tentative reservation.
export function runLabAction(session, code, action, role, shipmentId) {
  const record = dossier(session, code);
  if (!record || !['warehouse','manager'].includes(role)) throw new Error('Unknown practice context');
  const {lot, device, incident, shipments} = record;
  const sequence = session.sequence + 1;
  const now = new Date(Date.parse(labEpoch) + sequence * 5000).toISOString();
  const context = {actor:role, role, entity:'LAB-' + sequence, now};
  let command, body;
  switch (action) {
    case 'dispatch': {
      const destination = session.state.partners.find(item => item.kind === 'destination').id;
      apply(session.state, 'shipment.create', {lot:lot.id, destination, quantity:1}, context);
      return session;
    }
    case 'sample':
      if (code !== labCases.sensor || incident || !device) throw new Error('Sensor exercise unavailable');
      command = 'sensor.ingest';
      body = {device:device.id, id:context.entity, temperature:lot.max_temp + 2, recorded:now, synthetic:true};
      context.actor = 'probe';
      break;
    case 'approve':
    case 'close':
      if (!incident || ![labCases.returns, labCases.review].includes(code)) throw new Error('Recall exercise unavailable');
      command = action === 'approve' ? 'incident.approve' : 'incident.close';
      body = {id:incident.id};
      break;
    case 'return':
    case 'cancel': {
      const shipment = shipments.find(item => item.id === shipmentId);
      if (!shipment || ![labCases.returns, labCases.review].includes(code)) throw new Error('Unknown practice shipment');
      command = action === 'return' ? 'shipment.return' : 'shipment.cancel';
      body = {id:shipment.id};
      break;
    }
    default: throw new Error('Unknown practice action');
  }
  const {state} = apply(session.state, command, body, context);
  return {state, sequence};
}
