import { actions, move } from './journal.mjs';
import { goalBay } from './stock.mjs';

const baseline = state => state.log.slice(1);
const highest = rows => Math.max(0,...rows.map(row=>row.maximum.squared));
const enough = 12;

// Enumerate only motions that the real carrier can take. The opening sweep (log[0]) is the
// empirical baseline and is never counted or re-run; each later action is one appended stroke.
export function plans(state,maxSteps,maxHeight){
  if(!state.log.length||!Number.isInteger(maxSteps)||maxSteps<1||!Number.isFinite(maxHeight)||maxHeight<0)return [];
  const entries=baseline(state);
  if(entries.some(row=>row.maximum.height>maxHeight)||entries.length>=maxSteps)return [];
  const result=[];
  const visit=(current,path,top)=>{
    if(current.bay===goalBay){if(path.length)result.push({path,moves:path.length,maxSquared:top});return;}
    if(entries.length+path.length===maxSteps)return;
    for(const action of actions(current)){
      const advanced=move(current,action),{maximum}=advanced.log.at(-1);
      if(maximum.height<=maxHeight)visit(advanced,[...path,action],Math.max(top,maximum.squared));
    }
  };
  visit(state,[],highest(entries));
  return result;
}

// Two costs, kept apart: strokes and the peak the appended segment reaches. A route is
// dominated only when another route is no worse on BOTH costs and strictly better on one.
export function cost(routes){
  const buckets=new Map();
  for(const route of routes){
    const key=`${route.moves}/${route.maxSquared}`;
    buckets.set(key,(buckets.get(key)??[]).concat([route]));
  }
  const points=[...buckets.values()].map(routes=>({...routes[0],routes}));
  const pareto=points.filter(point=>!points.some(other=>other.moves<=point.moves&&other.maxSquared<=point.maxSquared&&
    (other.moves<point.moves||other.maxSquared<point.maxSquared)));
  const dominated=points.filter(point=>!pareto.includes(point));
  return {all:points,pareto,dominated};
}

// A read-only explanation. It names the empirical baseline and both caps honestly; it never
// walks a preview route or writes anything into the actual log.
export function whyBlocked(state,maxSteps,maxHeight){
  if(!state.log.length)return ['There is no actual first sweep yet; a route cannot start before it.'];
  if(state.bay===goalBay)return ['The part is already at bay 3, so it can be sealed by arrival.'];
  const entries=baseline(state);
  if(entries.some(row=>row.maximum.height>maxHeight))
    return ['The extra strokes already taken rise above the height cap, so the running peak is already over.'];
  if(entries.length>=maxSteps)
    return ['The extra strokes already taken reach the stroke cap before any further stroke.'];
  const all=search(state,enough,Number.POSITIVE_INFINITY);
  const within=all.filter(route=>route.moves<=maxSteps);
  const under=all.filter(route=>route.maxSquared<=maxHeight*maxHeight);
  const reasons=[];
  if(!all.length)return [`Bay 3 cannot be reached from bay ${state.bay} by rolls or latching.`];
  if(!within.length)reasons.push(`Bay 3 needs at least ${Math.min(...all.map(r=>r.moves))} further strokes from bay ${state.bay}, over the ${maxSteps} allowed.`);
  else{
    const lowestWithin=Math.min(...within.map(r=>r.maxSquared));
    if(lowestWithin>maxHeight*maxHeight)
      reasons.push(`Every route that reaches bay 3 in at most ${maxSteps} further stroke${maxSteps===1?'':'s'} lifts the pin to ${format(Math.sqrt(lowestWithin))}, above the height cap ${format(maxHeight)}.`);
  }
  if(!under.length)reasons.push(`No route from bay ${state.bay} stays at or under height ${format(maxHeight)}.`);
  else{
    const fewest=Math.min(...under.map(r=>r.moves));
    if(fewest>maxSteps)
      reasons.push(`The route that stays at or under height ${format(maxHeight)} needs ${fewest} further strokes (${routeWords(under.find(r=>r.moves===fewest))}), over the ${maxSteps} allowed.`);
  }
  return reasons.length?reasons:[`A route fits both caps; the job can go on.`];
}

function search(state,depth,maxHeight){
  const base=highest(baseline(state)),found=[];
  const visit=(current,path,top)=>{
    if(current.bay===goalBay){if(path.length)found.push({path,moves:path.length,maxSquared:top});return;}
    if(path.length>=depth)return;
    for(const action of actions(current)){
      const advanced=move(current,action),{maximum}=advanced.log.at(-1);
      if(maximum.height<=maxHeight)visit(advanced,[...path,action],Math.max(top,maximum.squared));
    }
  };
  visit(state,[],base);
  return found;
}
function format(value){return Number(value.toFixed(3)).toString()}
function routeWords(route){return route.path.join(' + ')}
