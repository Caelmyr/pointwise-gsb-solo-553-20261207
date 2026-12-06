import { mount, move } from './journal.mjs';
import { goalBay } from './stock.mjs';
import { mark } from './seal.mjs';
const draftVersion='Rolling Gauge/draft/1';
const sealVersion='Rolling Gauge/seal/1';
export { mark };

// A draft records exactly the motions taken so far and may still be en route; a sealed file is
// only written after the part actually stands in bay 3.
export function pack(state){
  const entry={version:draftVersion,source:state.key,log:structuredClone(state.log)};
  return {...entry,mark:mark(entry)};
}
export function seal(state){
  if(state.bay!==goalBay)throw new Error('Only a part actually delivered at bay 3 may be sealed.');
  const entry={version:sealVersion,source:state.key,log:structuredClone(state.log)};
  return {...entry,mark:mark(entry)};
}
export function restore(record){
  if(!record||typeof record.mark!=='string'||!Array.isArray(record.log))throw new Error('Choose a valid carrier archive.');
  const {mark:sealMark,...entry}=record;
  if(entry.version!==draftVersion&&entry.version!==sealVersion)throw new Error('Choose a valid carrier archive.');
  if(sealMark!==mark(entry)||entry.log.length>8)throw new Error('The carrier archive seal does not match the measured history.');
  let state=mount(entry.source);
  for(const row of entry.log)state=move(state,row.action);
  if(JSON.stringify(pack(state))!==JSON.stringify({...record,version:draftVersion}))
    throw new Error('The measured arc history does not match the carrier.');
  if(entry.version===sealVersion&&state.bay!==goalBay)throw new Error('Only a part actually delivered at bay 3 may be sealed.');
  return state;
}
export function isSealed(record){return record?.version===sealVersion;}
const header=['step','action','from_bay','to_bay','turn','latched','from_x','from_y','to_x','to_y',
  'pivot_x','foot_x','foot_y','support','peak_angle_rad','peak_x','peak_y','peak_squared','end_x','end_y',
  'arc_start_x','arc_start_y','arc_end_x','arc_end_y'];
export function csv(state){
  const rows=state.log.map(({action,fromBay,bay,turn,latched,from,to,pivot,foot,support,maximum,peakAt,ends},i)=>{
    const [first,last]=ends??[from,to];
    return [i,action,fromBay,bay,turn,latched,from.x,from.y,to.x,to.y,pivot?.x??'',
      foot?.x??'',foot?.y??'',support,maximum.angle??'',maximum.x,peakAt?.y??maximum.height,maximum.squared,
      to.x,to.y,first.x,first.y,last.x,last.y];
  });
  return [header,...rows].map(row=>row.join(',')).join('\n')+'\n';
}
