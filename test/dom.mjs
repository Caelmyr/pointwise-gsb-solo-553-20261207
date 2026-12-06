// A tiny DOM shim for the bench page: enough for src/ui.mjs to run against real elements.
class El{
  constructor(tag){
    this.tag=tag;this.children=[];this.attrs={};this.textContent='';this.value='';this.disabled=false;
    this.listeners={};this.files=[];this.width=610;this.height=255;
  }
  append(...kids){this.children.push(...kids);for(const k of kids)k.parent=this;}
  replaceChildren(...kids){this.children=kids;for(const k of kids)k.parent=this;}
  addEventListener(type,fn){(this.listeners[type]??=[]).push(fn);}
  set onclick(fn){this.addEventListener('click',fn);}
  get onclick(){return (this.listeners.click??[])[0];}
  set onchange(fn){this.addEventListener('change',fn);}
  get onchange(){return (this.listeners.change??[])[0];}
  click(){for(const fn of this.listeners.click??[])fn({});}
  async fire(type,event={target:this}){for(const fn of this.listeners[type]??[])await fn(event);}
  getContext(){return new Proxy({},{get:()=>()=>{}});}
  toDataURL(){return 'data:image/png;base64,';}
  getAttribute(name){return this.attrs[name];}
}
const byId=new Map();
function ensure(id){if(!byId.has(id))byId.set(id,new El(id));return byId.get(id);}
['rail','old','live','source','mount','roll','latch','slide','position','maximum','status',
 'stand','step','read','save-ticket','open-ticket','export-ticket','local','cap-strokes','cap-height',
 'routes','why','order','route-list','order-note','save','seal','open','export','rows'].forEach(ensure);
['source','stand','step','cap-strokes','cap-height'].forEach(id=>{byId.get(id).value='';});
byId.get('source').value='near';byId.get('stand').value='standard';byId.get('step').value='0';
byId.get('cap-strokes').value='3';byId.get('cap-height').value='2';
const registry={};
globalThis.document={
  getElementById:id=>ensure(id),
  createElement:tag=>new El(tag),
  body:new El('body')
};
globalThis.performance={now:()=>registry.time??0};
globalThis.requestAnimationFrame=fn=>{registry.time=registry.time??0;registry.time+=1000;fn(registry.time)};
globalThis.URL.createObjectURL=()=>'blob:mock';
globalThis.URL.revokeObjectURL=()=>{};
globalThis.Blob=class{constructor(){}};
export {byId};
