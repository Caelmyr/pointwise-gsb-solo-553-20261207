import { point } from './arc.mjs';
import { home,silhouette } from './stock.mjs';
const quarter=Math.PI/2;
const poseDegrees=state=>90*state.turn;

function spin(dx,dy,degrees){
  if(degrees===0)return {x:dx,y:dy};
  const a=degrees*Math.PI/180;
  return {x:dx*Math.cos(a)+dy*Math.sin(a),y:-dx*Math.sin(a)+dy*Math.cos(a)};
}
function centre(state){return {x:1+2*state.bay,y:1};}
function squareAt(origin,degrees){
  const size=silhouette().side/2;
  return [[-size,-size],[size,-size],[size,size],[-size,size]]
    .map(([dx,dy])=>{const r=spin(dx,dy,degrees);return {x:origin.x+r.x,y:origin.y+r.y};});
}
export function draw(canvas,state,old=false,preview=null,scale=59,floor=205,left=31){
  const c=canvas.getContext('2d');
  const x=value=>left+value*scale,y=value=>floor-value*scale;
  const polyline=poly=>{c.beginPath();for(const [i,p] of poly.entries())i?c.lineTo(x(p.x),y(p.y)):c.moveTo(x(p.x),y(p.y));};
  c.fillStyle='#153a37';c.fillRect(0,0,canvas.width,canvas.height);
  c.lineWidth=2;c.strokeStyle='#6b9187';c.beginPath();c.moveTo(x(0),y(0));c.lineTo(x(9),y(0));c.stroke();
  c.fillStyle='#d3e8e1';c.font='13px system-ui';
  for(let i=0;i<4;i++){c.fillRect(x(i*2)-1,y(0),2,10);c.fillText(`Bay ${i}`,x(i*2+.55),floor+24);}
  c.fillStyle='#f3e6c4';c.font='14px system-ui';
  c.fillText(old?'Old square outline — both originals':'Actual pin, arcs and supports',33,25);

  if(!old){
    for(const row of state.log){
      if(!row.pivot)continue;
      const u=row.from.x-row.pivot.x,v=row.from.y-row.pivot.y;
      c.strokeStyle='#efb462';c.lineWidth=2;polyline(Array.from({length:49},(_,i)=>point({pivot:row.pivot,u,v},i*quarter/48)));c.stroke();
      c.fillStyle='#f5c479';c.beginPath();c.arc(x(row.maximum.x),y(row.maximum.height),4,0,Math.PI*2);c.fill();
      c.fillStyle='#f7d9a2';c.fillText(`${Number(row.maximum.height.toFixed(3))}`,x(row.maximum.x)+7,y(row.maximum.height)+3);
      c.fillStyle='#f7bc69';c.fillRect(x(row.pivot.x)-3,y(0)-3,6,6);
    }
  }

  const current=preview?.state??state;
  const slide=preview?.action==='slide'?2*preview.fraction:0;
  let corners, pin;
  if(preview?.action==='roll'){
    const pivot={x:2+2*current.bay,y:0};
    const sweep={pivot,u:home(current).x-pivot.x,v:home(current).y};
    corners=squareAt({x:1+2*current.bay,y:1},poseDegrees(current)+preview.fraction*90);
    pin=point(sweep,preview.angle??0);
  }else{
    const c0={x:1+2*current.bay+slide,y:1};
    corners=squareAt(c0,poseDegrees(current));
    const at=home(current);pin={x:at.x+slide,y:at.y};
  }
  c.strokeStyle='#e9d0a4';c.fillStyle='#698982';c.lineWidth=3;
  c.beginPath();
  for(const [i,p] of corners.entries())i?c.lineTo(x(p.x),y(p.y)):c.moveTo(x(p.x),y(p.y));
  c.closePath();c.fill();c.stroke();
  if(old)return;

  if(current.latched&&!preview){c.fillStyle='#85cbbc';c.fillRect(x(2*current.bay),y(0)+1,2*scale,4);}
  c.fillStyle='#f1ba68';c.beginPath();c.arc(x(pin.x),y(pin.y),6,0,Math.PI*2);c.fill();
  c.fillStyle='#f3e6c4';c.font='12px system-ui';
  const label=`pin (${Number(pin.x.toFixed(2))}, ${Number(pin.y.toFixed(2))})`;
  c.fillText(label,Math.min(x(0),Math.max(33,x(pin.x)-45)),canvas.height-10);
}
