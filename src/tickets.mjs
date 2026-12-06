import { mark } from './seal.mjs';
import { clearance, goalBay, home as pose } from './stock.mjs';
import { mount, move } from './journal.mjs';
import { arc, peak } from './arc.mjs';
const shoes={standard:0,long:.5};

const version='Rolling Gauge/receiver-ticket/1';

// A receiver ticket carries only that station's local readings. Both readings are re-derived
// from the same sealed fast piece; nothing is copied across from another stand.
export function homeTicket(archive,read,stand){
  if(!archive?.mark)throw new Error('A receiver ticket needs the same sealed fast piece.');
  if(!read||read.step!==0)throw new Error('Read this station\'s home value first.');
  const station=stand??read.stand;
  if(read.stand!==station)throw new Error('The home reading belongs to another station.');
  const entry={version,stand:station,gauge:clearance,seal:archive.mark,source:archive.source,
    original:{log:structuredClone(archive.log)},home:{x:read.home.x,y:read.home.y},
    sweep:null,pending:true,pass:null};
  return {...entry,mark:mark(entry)};
}
export function readTicket(ticket){
  if(!ticket||ticket.version!==version||typeof ticket.mark!=='string')throw new Error('Choose a valid receiver ticket.');
  const {mark:seal,...entry}=ticket;
  if(seal!==mark(entry))throw new Error('The receiver ticket seal does not match its contents.');
  if(!entry.home||typeof entry.home.x!=='number'||typeof entry.home.y!=='number')throw new Error('A ticket must keep its own home reading.');
  if(entry.stand==='hood'&&entry.sweep)throw new Error('The covered sweep stays pending, never filled.');
  if(entry.stand==='hood'&&entry.pending!==true)throw new Error('The covered sweep stays pending, never filled.');
  if(entry.stand!=='hood'&&entry.sweep&&(!entry.sweep.peak||entry.sweep.peak.squared===null))throw new Error('A sweep must be a real reading.');
  const state=replay(entry);
  const at=pose(state);
  if(entry.home.x!==at.x||entry.home.y!==at.y)throw new Error('This home reading belongs to another station or piece.');
  if(entry.stand!=='hood'&&entry.sweep)verifySweep(entry,state);
  return {...entry,mark:seal};
}
function replay(entry){
  if(!Array.isArray(entry.original?.log))throw new Error('The ticket keeps the original motion strokes.');
  let state=mount(entry.source);
  for(const row of entry.original.log)state=move(state,row.action);
  if(state.bay!==goalBay)throw new Error('The ticketed piece is not actually delivered.');
  return state;
}
function verifySweep(entry,state){
  const shoe=shoes[entry.stand];
  if(shoe===undefined)throw new Error('Choose a known station.');
  const actual=peak(arc(state,shoe));
  const shown=entry.sweep.peak;
  if(shown.squared!==actual.squared||shown.angle!==actual.angle)
    throw new Error('The sweep does not match the local fixed-corner geometry.');
  if(entry.sweep.support!==actual.support)throw new Error('The support mode does not match the station shoe.');
}
export function samePiece(ticket,archive){
  const entry=readTicket(ticket);
  if(!archive?.mark||entry.seal!==archive.mark||entry.source!==archive.source)throw new Error('This ticket belongs to a different fast piece.');
  if(JSON.stringify(entry.original.log)!==JSON.stringify(archive.log))throw new Error('The original motion record was changed.');
  return entry;
}
export function sweepTicket(ticket,read){
  const entry=readTicket(ticket);
  if(!read||read.step!==1||read.stand!==entry.stand)throw new Error('The sweep must be taken at this ticket station.');
  if(entry.stand==='hood'||read.pending||!read.peak)throw new Error('The covered sweep stays pending; no value may be written.');
  if(read.gauge!==entry.gauge)throw new Error('The pass uses the one station gauge height.');
  const {mark:_,...body}=entry;
  const sweep={pivot:structuredClone(read.pivot),support:read.support,peak:structuredClone(read.peak)};
  const next={...body,sweep,pending:false,pass:{gauge:read.gauge,held:read.held}};
  return {...next,mark:mark(next)};
}
export function ticketCsv(ticket){
  const entry=readTicket(ticket);
  const peak=entry.sweep?.peak;
  const head=['mark','station','gauge','source','home_x','home_y','original_steps','sweep_state',
    'pivot_x','support','peak_angle_rad','peak_x','peak_height','peak_squared','pass'];
  const row=[entry.mark,entry.stand,entry.gauge,entry.source,entry.home.x,entry.home.y,entry.original.log.length,
    entry.pending?'pending':'measured',entry.sweep?.pivot.x??'',entry.sweep?.support??'',
    peak?.angle??'',peak?.x??'',peak?.height??'',peak?.squared??'',
    entry.pending?'pending':entry.pass?(entry.pass.held?'clear':'over'):''];
  return [head,row].map(row=>row.join(',')).join('\n')+'\n';
}
export function ticketView(ticket){return readTicket(ticket);}
