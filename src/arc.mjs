import { home } from './stock.mjs';
const quarter=Math.PI/2;
export function arc(state,extension=0){
  const support=extension===0?'front foot':extension>0?'long shoe':'receiver shoe';
  const pivot={x:2+2*state.bay+extension,y:0};
  const first=home(state);
  const u=first.x-pivot.x,v=first.y;
  return {pivot,u,v,support,extension};
}
export function point({pivot,u,v},angle){
  if(!Number.isFinite(angle)||angle<0||angle>quarter)throw new RangeError('Sweep angle is outside the quarter roll.');
  if(angle===0)return {x:pivot.x+u,y:v};
  if(angle===quarter)return {x:pivot.x+v,y:-u};
  return {x:pivot.x+u*Math.cos(angle)+v*Math.sin(angle),y:-u*Math.sin(angle)+v*Math.cos(angle)};
}
export function peak(sweep){
  const {u,v, pivot, support}=sweep;
  const interior=Math.atan2(-u,v);
  const options=[0,quarter];
  if(interior>0&&interior<quarter)options.push(interior);
  const angle=options.reduce((best,value)=>point(sweep,value).y>point(sweep,best).y?value:best);
  const loc=point(sweep,angle);
  const atInterior=angle===interior&&angle>0&&angle<quarter;
  return {angle,x:loc.x,height:loc.y,squared:atInterior?u*u+v*v:loc.y*loc.y,support,foot:{...pivot}};
}
