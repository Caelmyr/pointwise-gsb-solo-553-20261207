import { arc, peak } from './arc.mjs';
import { goalBay, home } from './stock.mjs';

export function mount(key){home({bay:0,turn:0,key});return {key,bay:0,turn:0,latched:false,log:[]};}

export function actions(state){
  if(state.bay===goalBay)return [];
  if(state.bay===0)return ['roll'];
  return state.latched?['slide']:['roll','latch'];
}

function cradle(bay){return {x:1+2*bay,y:0};}

// A roll is one real quarter turn about this bay's front lower corner and lands in the next bay;
// the next roll takes the next bay's new corner. A latch clips the free part into its cradle
// without moving it (and costs one real action); each later slide is one true bay that keeps
// the pose and the nose height. A latched part can never roll.
export function move(state,action){
  if(!actions(state).includes(action))throw new Error('This motion cannot follow the actual carrier state.');
  const from=home(state);
  const sweep=action==='roll'?arc(state):null;
  const next=action==='roll'
    ?{...state,bay:state.bay+1,turn:(state.turn+1)%4,latched:false}
    :action==='latch'?{...state,latched:true}
    :{...state,bay:state.bay+1};
  const support=action==='roll'?sweep.support:action==='latch'?'cradle bed':'cradle slide';
  const foot=action==='roll'?sweep.pivot:cradle(state.bay);
  const to=home(next);
  const top=sweep?peak(sweep):null;
  const row={action,fromBay:state.bay,bay:next.bay,fromTurn:state.turn,turn:next.turn,latched:next.latched,
    from,to,pivot:sweep?.pivot??null,foot,support,
    maximum:top?{angle:top.angle,x:top.x,height:top.height,squared:top.squared}
      :{angle:null,x:from.x,height:from.y,squared:from.y*from.y},
    peakAt:top?{x:top.x,y:top.height}:{x:from.x,y:from.y},
    start:from, end:to, ends:action==='roll'?[{x:foot.x+sweep.u,y:sweep.v},{x:foot.x+sweep.v,y:-sweep.u}]:[from,to]};
  return {...next,log:[...state.log,row]};
}
