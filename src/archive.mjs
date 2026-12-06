import { mount,move } from './journal.mjs';
const version='Rolling Gauge/1';
export function mark(value){
  let key=2166136261;
  for(const c of JSON.stringify(value))key=Math.imul(key^c.charCodeAt(0),16777619);
  return (key>>>0).toString(16).padStart(8,'0');
}
export function pack(state){
  const entry={version,source:state.key,log:structuredClone(state.log)};
  return {...entry,mark:mark(entry)};
}
export function restore(record){
  const {mark:seal,...entry}=record;
  if(entry.version!==version||seal!==mark(entry)||!Array.isArray(entry.log)||entry.log.length>6)throw new Error('Choose a valid carrier archive.');
  let state=mount(entry.source);
  for(const row of entry.log)state=move(state,row.action);
  if(JSON.stringify(pack(state))!==JSON.stringify(record))throw new Error('The measured arc history does not match the carrier.');
  return state;
}
export function csv(state){
  const columns=['step','action','bay','turn','latched','from_x','from_y','to_x','to_y','pivot_x','peak_angle_rad','peak_y','peak_squared'];
  const rows=state.log.map(({action,bay,turn,latched,from,to,pivot,maximum},i)=>[i,action,bay,turn,latched,from.x,from.y,to.x,to.y,pivot?.x??'',maximum.angle??'',maximum.height,maximum.squared]);
  return [columns,...rows].map(row=>row.join(',')).join('\n')+'\n';
}
