export function mark(value){
  let key=2166136261;
  for(const c of JSON.stringify(value))key=Math.imul(key^c.charCodeAt(0),16777619);
  return (key>>>0).toString(16).padStart(8,'0');
}
