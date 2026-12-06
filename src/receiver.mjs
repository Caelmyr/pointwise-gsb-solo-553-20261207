import { arc,peak } from './arc.mjs';
import { clearance,goalBay,home } from './stock.mjs';
const shoes={standard:0,long:.5,hood:null};
export function probe(state,stand,step){
  if(!Object.hasOwn(shoes,stand)||![0,1].includes(step))throw new RangeError('Choose a stand and gauge reading.');
  if(state.bay!==goalBay)throw new Error('Finish moving the part before a receiving sweep.');
  if(step===0)return {stand,step,home:home(state)};
  const shoe=shoes[stand];
  if(shoe===null)return {stand,step,peak:null};
  const sweep=arc(state,shoe), maximum=peak(sweep);
  return {stand,step,pivot:sweep.pivot,peak:maximum,held:maximum.squared<=clearance*clearance};
}
