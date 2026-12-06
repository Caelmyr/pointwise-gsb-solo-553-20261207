import { arc, peak } from './arc.mjs';
import { clearance, goalBay, home, silhouette } from './stock.mjs';
const shoes={standard:{ext:0,support:'front foot'},long:{ext:.5,support:'long shoe'},hood:{ext:null,support:'covered'}};

export function probe(state,stand,step){
  if(!Object.hasOwn(shoes,stand)||![0,1].includes(step))throw new RangeError('Choose a stand and gauge reading.');
  if(state.bay!==goalBay)throw new Error('Finish moving the part before a receiving sweep.');
  const at=home(state);
  if(step===0)return {stand,step,home:{x:at.x,y:at.y},state};
  const shoe=shoes[stand];
  if(shoe.ext===null)return {stand,step,home:{x:at.x,y:at.y},peak:null,pending:true,support:shoe.support};
  const sweep=arc(state,shoe.ext);
  const maximum=peak(sweep);
  return {stand,step,home:{x:at.x,y:at.y},pivot:{...sweep.pivot},support:shoe.support,peak:maximum,
    gauge:clearance,held:maximum.squared<=clearance*clearance};
}
export {clearance,silhouette};
