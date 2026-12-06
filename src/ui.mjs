import { csv,pack,restore } from './archive.mjs';
import { actions,mount,move } from './journal.mjs';
import { probe } from './receiver.mjs';
import { goalBay,home } from './stock.mjs';
import { draw } from './view.mjs';
const at=id=>document.getElementById(id);
const cell=text=>Object.assign(document.createElement('td'),{textContent:String(text)});
const number=value=>Number(value.toFixed(5));
let state=mount('near'),busy=false;
function render(){
  const pos=home(state),latest=state.log.at(-1);
  at('position').textContent=`Bay ${state.bay} · ${90*state.turn}° · pin (${pos.x}, ${pos.y})`;
  at('maximum').textContent=latest?`Peak ${number(latest.maximum.height)}${latest.maximum.angle===null?'':' at '+number(latest.maximum.angle*180/Math.PI)+'°'}`:'';
  for(const action of ['roll','latch','slide'])at(action).disabled=busy||!actions(state).includes(action);
  for(const id of ['source','mount','open'])at(id).disabled=busy;
  at('read').disabled=busy||state.bay!==goalBay;
  at('local').value='';
  at('rows').replaceChildren(...state.log.map(row=>{
    const tr=document.createElement('tr');tr.append(...[row.action,row.bay,90*row.turn,row.pivot?.x??'—',row.to.y,number(row.maximum.height)].map(cell));return tr;
  }));
  draw(at('rail'),state);
}
function apply(transform,message){
  try{state=transform();render();at('status').value=message;}
  catch(error){at('status').value=error.message;}
}
function animate(action){
  if(busy)return;
  if(action==='latch'){apply(()=>move(state,action),'Recorded the cradle latch.');return;}
  const initial=state,next=move(state,action),started=performance.now();
  busy=true;render();
  const frame=now=>{
    const fraction=Math.min(1,(now-started)/360);
    if(fraction<1){draw(at('rail'),initial,false,{action,state:initial,fraction,angle:fraction*Math.PI/2});requestAnimationFrame(frame);return;}
    busy=false;apply(()=>next,'Recorded the actual '+action+'.');
  };
  requestAnimationFrame(frame);
}
function download(name,data,type){
  const link=document.createElement('a');link.download=name;link.href=type?URL.createObjectURL(new Blob([data],{type})):data;
  link.click();if(type)setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
for(const action of ['roll','latch','slide'])at(action).onclick=()=>animate(action);
at('mount').onclick=()=>apply(()=>mount(at('source').value),'Carrier mounted.');
at('read').onclick=()=>{
  try{
    const data=probe(state,at('stand').value,Number(at('step').value));
    at('local').value=data.step===0?`Home ${data.home.y}`:data.peak?`Pivot x ${data.pivot.x} · peak ${number(data.peak.height)} at ${number(data.peak.angle*180/Math.PI)}° · ${data.held?'clear':'over 1.9'}`:'Sweep covered · pending';
  }catch(error){at('local').value=error.message;}
};
at('save').onclick=()=>download('carrier.json',JSON.stringify(pack(state),null,2),'application/json');
at('export').onclick=()=>download('travel.csv',csv(state),'text/csv');
at('open').onchange=async event=>{
  try{const record=JSON.parse(await event.target.files[0].text());const opened=restore(record);at('source').value=opened.key;apply(()=>opened,`Reopened ${opened.log.length} true motions.`);}
  catch(error){at('status').value=error.message;}
  event.target.value='';
};
at('old').onclick=()=>{
  const old=document.createElement('canvas');old.width=610;old.height=255;draw(old,state,true);download('carrier-outline.png',old.toDataURL());
};
at('live').onclick=()=>download('rail.png',at('rail').toDataURL());
render();
