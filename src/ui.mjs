import { csv,pack,seal,restore,isSealed } from './archive.mjs';
import { actions,mount,move } from './journal.mjs';
import { probe } from './receiver.mjs';
import { cost,plans,whyBlocked } from './orders.mjs';
import { homeTicket,sweepTicket,ticketCsv,ticketView } from './tickets.mjs';
import { goalBay,home } from './stock.mjs';
import { draw } from './view.mjs';
const at=id=>document.getElementById(id);
const cell=text=>Object.assign(document.createElement('td'),{textContent:String(text)});
const number=value=>Number(value.toFixed(5));
const degrees=angle=>angle===null||angle===undefined?'—':number(angle*180/Math.PI)+'°';
let state=mount('near'),busy=false,ticket=null;
function render(){
  const pos=home(state),latest=state.log.at(-1);
  at('position').textContent=`Bay ${state.bay} · ${90*state.turn}° · pin (${pos.x}, ${pos.y})${state.latched?' · latched':''}`;
  at('maximum').textContent=latest?`Peak ${number(latest.maximum.height)}${latest.maximum.angle===null?' (carried, no sweep)':' at '+degrees(latest.maximum.angle)} · support ${latest.support}`:'';
  for(const action of ['roll','latch','slide'])at(action).disabled=busy||!actions(state).includes(action);
  for(const id of ['source','mount','open'])at(id).disabled=busy;
  at('read').disabled=busy||state.bay!==goalBay;
  at('save-ticket').disabled=busy||state.bay!==goalBay;
  at('seal').disabled=busy||state.bay!==goalBay;
  at('local').value=ticket?ticketSummary():'';
  at('rows').replaceChildren(...state.log.map(row=>{
    const tr=document.createElement('tr');tr.append(...[row.action,row.fromBay,row.bay,90*row.turn,row.foot?.x??'—',row.support,number(row.to.y),number(row.maximum.height)].map(cell));return tr;
  }));
  draw(at('rail'),state);
}
function ticketSummary(){
  const t=ticketView(ticket);
  const head=`${t.stand} · home (${t.home.x}, ${t.home.y}) · gauge ${t.gauge}`;
  if(t.pending)return head+' · sweep pending (covered)';
  const p=t.sweep.peak;
  return `${head} · pivot x ${t.sweep.pivot.x} · support ${t.sweep.support} · peak ${number(p.height)}²=${p.squared} at ${degrees(p.angle)} · ${t.pass.held?'clear':'over gauge'}`;
}
function apply(transform,message){
  try{state=transform();render();at('status').value=message;}
  catch(error){at('status').value=error.message;}
}
function animate(action){
  if(busy)return;
  if(action==='latch'){apply(()=>move(state,action),'Recorded the cradle latch (one stroke, part still in this bay).');return;}
  const initial=state,next=move(state,action),started=performance.now();
  busy=true;render();
  const frame=now=>{
    const fraction=Math.min(1,(now-started)/360);
    if(fraction<1){
      if(action==='roll')draw(at('rail'),initial,false,{action,state:initial,fraction,angle:fraction*Math.PI/2});
      else draw(at('rail'),initial,false,{action,state:initial,fraction});
      requestAnimationFrame(frame);return;
    }
    busy=false;apply(()=>next,`Recorded the actual ${action}.`);
  };
  requestAnimationFrame(frame);
}
function download(name,data,type){
  const link=document.createElement('a');link.download=name;link.href=type?URL.createObjectURL(new Blob([data],{type})):data;
  link.click();if(type)setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
function routeText({path,moves,maxSquared}){
  const peakHeight=number(Math.sqrt(maxSquared));
  return `${path.join(' → ')} · ${moves} appended stroke${moves===1?'':'s'} · appended peak ${peakHeight} (² ${number(maxSquared)})`;
}
for(const action of ['roll','latch','slide'])at(action).onclick=()=>animate(action);
at('mount').onclick=()=>apply(()=>mount(at('source').value),'Carrier mounted at the original first position.');
at('read').onclick=()=>{
  try{
    const data=probe(state,at('stand').value,Number(at('step').value));
    at('local').value=data.step===0?`Home ${data.home.y} at (${data.home.x}, ${data.home.y})`:data.peak?`Pivot x ${data.pivot.x} · ${data.support} · peak ${number(data.peak.height)} (²=${data.peak.squared}) at ${degrees(data.peak.angle)} · ${data.held?'clear':'over 1.9'}`:'Sweep covered · pending';
  }catch(error){at('local').value=error.message;}
};
at('save-ticket').onclick=()=>{
  try{
    const stand=at('stand').value,step=Number(at('step').value),read=probe(state,stand,step);
    if(step===0){
      ticket=homeTicket(pack(state),read,stand);
      at('status').value='Home value saved on a fresh ticket for '+stand+' only.';
    }else{
      if(!ticket)throw new Error('Open or save this stand\'s home ticket on this piece before sweeping.');
      ticket=sweepTicket(ticket,read);
      at('status').value='Sweep saved on the same station ticket.';
    }
    at('local').value=ticketSummary();
  }catch(error){at('status').value=error.message;if(ticket)at('local').value=ticketSummary();else at('local').value=error.message;}
};
at('open-ticket').onchange=async event=>{
  try{ticket=JSON.parse(await event.target.files[0].text());at('local').value='Opened: '+ticketSummary();}
  catch(error){at('local').value=error.message;}
  event.target.value='';
};
at('export-ticket').onclick=()=>{
  try{download('station-ticket.csv',ticketCsv(ticket),'text/csv');}
  catch(error){at('local').value=error.message;}
};
at('routes').onclick=()=>{
  const maxSteps=Number(at('cap-strokes').value),maxHeight=Number(at('cap-height').value);
  const routes=plans(state,maxSteps,maxHeight),set=cost(routes);
  at('order').value=routes.length?`${routes.length} reachable route${routes.length===1?'':'s'} within ${maxSteps} appended strokes and peak ≤ ${maxHeight}.`:'No reachable route within these caps.';
  at('route-list').replaceChildren(...set.pareto.map(route=>{
    const li=document.createElement('li');
    li.textContent=routeText(route)+(route.routes.length>1?` (same two costs as ${route.routes.length} variants)`:'');return li;
  }),...set.dominated.map(route=>{
    const li=document.createElement('li');li.textContent='Kept but not equal-cost: '+routeText(route);return li;
  }));
};
at('why').onclick=()=>{
  const reasons=whyBlocked(state,Number(at('cap-strokes').value),Number(at('cap-height').value));
  at('order').value=reasons.join(' ');
};
at('save').onclick=()=>download('carrier-draft.json',JSON.stringify(pack(state),null,2),'application/json');
at('seal').onclick=()=>{
  try{download('carrier-sealed.json',JSON.stringify(seal(state),null,2),'application/json');at('status').value='Sealed at bay 3.';}
  catch(error){at('status').value=error.message;}
};
at('export').onclick=()=>download('travel.csv',csv(state),'text/csv');
at('open').onchange=async event=>{
  try{
    const record=JSON.parse(await event.target.files[0].text());
    const opened=restore(record);at('source').value=opened.key;
    apply(()=>opened,`Reopened ${opened.log.length} true motion${opened.log.length===1?'':'s'} (${isSealed(record)?'sealed':'draft'}).`);
  }catch(error){at('status').value=error.message;}
  event.target.value='';
};
at('old').onclick=()=>{
  const old=document.createElement('canvas');old.width=610;old.height=255;draw(old,state,true);download('carrier-outline.png',old.toDataURL());
};
at('live').onclick=()=>download('rail.png',at('rail').toDataURL());
render();
