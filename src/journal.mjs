import { arc,peak } from './arc.mjs';
import { goalBay,home,pinOffset } from './stock.mjs';
export function mount(key){pinOffset(key);return {key,bay:0,turn:0,latched:false,log:[]};}
export function actions(state){
  if(state.bay===goalBay)return [];
  if(state.bay===0)return ['roll'];
  return state.latched?['slide']:['roll','latch'];
}
export function move(state,action){
  if(!actions(state).includes(action))throw new Error('This motion cannot follow the actual carrier state.');
  const from=home(state);
  const sweep=action==='roll'?arc(state):null;
  const next={...state,bay:state.bay+(action==='latch'?0:1),turn:(state.turn+(action==='roll'?1:0))%4,
    latched:state.latched||action==='latch'};
  const to=home(next);
  const maximum=sweep?peak(sweep):{angle:null,x:from.x,height:from.y,squared:from.y*from.y};
  const row={action,from,to,pivot:sweep?.pivot??null,maximum,bay:next.bay,turn:next.turn,latched:next.latched};
  return {...next,log:[...state.log,row]};
}
