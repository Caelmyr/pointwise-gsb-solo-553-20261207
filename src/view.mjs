import { arc,point } from './arc.mjs';
import { home,silhouette } from './stock.mjs';
export function draw(canvas,state,old=false,preview=null){
  const c=canvas.getContext('2d');
  const left=31, floor=205, scale=59;
  const x=value=>left+value*scale,y=value=>floor-value*scale;
  c.fillStyle='#153a37';c.fillRect(0,0,canvas.width,canvas.height);
  c.lineWidth=2;c.strokeStyle='#6b9187';c.beginPath();c.moveTo(x(0),y(0));c.lineTo(x(9),y(0));c.stroke();
  c.fillStyle='#d3e8e1';c.font='14px system-ui';
  for(let i=0;i<4;i++){
    c.fillRect(x(i*2)-1,y(0),2,10);c.fillText(`Bay ${i}`,x(i*2+.65),floor+26);
  }
  c.font='15px system-ui';c.fillText(old?'Old carrier outline':'Angular support and probe pin',31,27);
  const pose=old?{...state,bay:0,turn:0,latched:false}:state;
  const current=preview?.state??pose;
  const size=silhouette().side;
  const theta=preview?.angle??0;
  const roll=preview?.action==='roll'?arc(current):null;
  const moved=preview?.action==='slide'?2*preview.fraction:0;
  const corner=(dx,dy)=>roll?point({...roll,u:1+2*current.bay+dx-roll.pivot.x,v:1+dy},theta):{x:1+2*current.bay+dx+moved,y:1+dy};
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([dx,dy])=>corner(dx*size/2,dy*size/2));
  c.strokeStyle='#e9d0a4';c.fillStyle='#698982';c.lineWidth=3;c.beginPath();
  for(const [i,p] of corners.entries())i?c.lineTo(x(p.x),y(p.y)):c.moveTo(x(p.x),y(p.y));
  c.closePath();c.fill();c.stroke();
  if(old)return;
  const last=state.log.at(-1);
  if(last?.pivot&&!preview){
    const previous={...state,bay:state.bay-1,turn:(state.turn+3)%4};
    const swept=arc(previous);
    c.strokeStyle='#efb462';c.lineWidth=2;c.beginPath();
    for(let i=0;i<=32;i++){
      const p=point(swept,i*Math.PI/64);
      i?c.lineTo(x(p.x),y(p.y)):c.moveTo(x(p.x),y(p.y));
    }
    c.stroke();c.fillStyle='#f7bc69';c.fillRect(x(last.pivot.x)-3,y(0)-3,6,6);
  }
  if(current.latched){c.fillStyle='#85cbbc';c.fillRect(x(2*current.bay+moved),y(0)+2,2*scale,4);}
  const pin=roll?point(roll,theta):{...home(current),x:home(current).x+moved};
  c.fillStyle='#f1ba68';c.beginPath();c.arc(x(pin.x),y(pin.y),6,0,Math.PI*2);c.fill();
}
