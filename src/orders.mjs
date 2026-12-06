import { actions,move } from './journal.mjs';
import { goalBay } from './stock.mjs';
export function plans(state,maxSteps,maxHeight){
  if(!state.log.length||!Number.isInteger(maxSteps)||maxSteps<1||!Number.isFinite(maxHeight)||maxHeight<0)return [];
  const entries=state.log.slice(1);
  if(entries.some(row=>row.maximum.height>maxHeight)||entries.length>=maxSteps)return [];
  const result=[];
  const visit=(current,path,highest)=>{
    if(current.bay===goalBay){if(path.length)result.push({path,moves:path.length,maxSquared:highest});return;}
    if(entries.length+path.length===maxSteps)return;
    for(const action of actions(current)){
      const advanced=move(current,action),{maximum}=advanced.log.at(-1);
      if(maximum.height<=maxHeight)visit(advanced,[...path,action],Math.max(highest,maximum.squared));
    }
  };
  visit(state,[],Math.max(0,...entries.map(row=>row.maximum.squared)));
  return result;
}
