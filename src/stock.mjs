const pins={near:.5,far:-.5};
export const goalBay=3;
export const clearance=1.9;
export function pinOffset(key){
  if(!Object.hasOwn(pins,key))throw new RangeError('Choose a known pin carrier.');
  return pins[key];
}
export function silhouette(){return {side:2,centerHeight:1};}
export function home({bay,turn,key}){
  const amount=pinOffset(key);
  const [dx,dy]=[[amount,0],[0,-amount],[-amount,0],[0,amount]][turn];
  return {x:1+2*bay+dx,y:1+dy};
}
