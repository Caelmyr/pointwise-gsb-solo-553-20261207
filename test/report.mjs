import { mount, move, actions } from '../src/journal.mjs';
import { goalBay, home } from '../src/stock.mjs';
import { arc, peak, point } from '../src/arc.mjs';
import { probe } from '../src/receiver.mjs';
import { pack, seal, csv } from '../src/archive.mjs';
import { plans, cost, whyBlocked } from '../src/orders.mjs';
import { homeTicket, sweepTicket, readTicket, ticketCsv, samePiece } from '../src/tickets.mjs';

const quote=value=>Number(value.toFixed(5));
const degrees=angle=>Number(angle*180/Math.PI);
const line=(...cells)=>cells.map(cell=>typeof cell==='object'?JSON.stringify(cell):String(cell)).join(' ');
const rule=title=>console.log(`\n=== ${title} ===`);
const fast=()=>move(move(move(mount('near'),'roll'),'roll'),'roll');

rule('1. two originals, first true sweep (endpoints plus interior extremum)');
for(const key of ['near','far']){
  const start=mount(key), sweep=arc(start), top=peak(sweep);
  const after=move(start,'roll');
  console.log(line(key,'home',home(start),'pivot',sweep.pivot,'u,v',[sweep.u,sweep.v]));
  console.log(line('  endpoints',[point(sweep,0),point(sweep,Math.PI/2)].map(p=>({x:quote(p.x),y:quote(p.y)}))));
  console.log(line('  peak²',top.squared,'height',quote(top.height),'angle',degrees(top.angle)+'°','foot',top.foot,'support',top.support));
  console.log(line('  end pin',home(after)));
}

rule('2. from the first actual bay-1 Near roll to the first true bay 3');
let state=move(mount('near'),'roll');
console.log('bay1 state',home(state),'turn',state.turn,'logged peak²',state.log[0].maximum.squared);
for(const [label,capSteps,capHeight] of [['ordinary 3 streets / ≤2',3,2],['tightened 2 streets / ≤1',2,1]]){
  const routes=plans(state,capSteps,capHeight);
  console.log(`\n${label}: ${routes.length} reachable routes`);
  for(const route of routes)console.log(line('  ',route.path.join(' -> '),'strokes',route.moves,'peak²',route.maxSquared,'peak',quote(Math.sqrt(route.maxSquared))));
  const set=cost(routes);
  console.log(line('  pareto',set.pareto.map(p=>[p.path.join('+'),p.moves,p.maxSquared])));
  console.log(line('  dominated',set.dominated.map(p=>[p.path.join('+'),p.moves,p.maxSquared])));
  if(!routes.length)console.log('  why:',whyBlocked(state,capSteps,capHeight).join(' '));
}

rule('3. two real continuations from the same first sweep');
const rollTwice=move(move(state,'roll'),'roll');
const latchThen=move(move(move(state,'latch'),'slide'),'slide');
for(const [name,result] of [['roll+roll',rollTwice],['latch+slide+slide',latchThen]]){
  console.log(name,'bay',result.bay,'turn',result.turn,'latched',result.latched,'pin',home(result));
  for(const row of result.log)console.log(line('  ',row.action,'bay',row.fromBay,'->',row.bay,'peak²',row.maximum.squared,'height',quote(row.maximum.height)));
}

rule('4. receiver sweeps on the twice-rolled Near piece');
const piece=move(move(state,'roll'),'roll');
for(const stand of ['standard','long','hood']){
  const homeRead=probe(piece,stand,0),read=probe(piece,stand,1);
  const sweep=read.peak?arc(piece,stand==='long'?0.5:0):null;
  console.log(stand,'home',homeRead.home,'gauge',read.gauge??1.9,'pivot',read.pivot??'—','support',read.support);
  if(read.peak){
    console.log(line('  peak²',read.peak.squared,'height',quote(read.peak.height),'angle',degrees(read.peak.angle)+'°','held',read.held));
    console.log(line('  endpoints',[point(sweep,0),point(sweep,Math.PI/2)].map(p=>({x:quote(p.x),y:quote(p.y)}))));
    const archive=pack(piece);
    const ticket=sweepTicket(homeTicket(archive,homeRead,stand),read);
    console.log('  ticket',ticketCsv(ticket).trim().split('\n')[1]);
    console.log('  seal matches',samePiece(ticket,archive).seal===archive.mark);
  }else{
    const archive=pack(piece);
    const ticket=homeTicket(archive,homeRead,stand);
    console.log('  pending',ticket.pending,'ticket',ticketCsv(ticket).trim().split('\n')[1]);
  }
}

rule('5. sealed archive and continuous export');
const sealed=seal(rollTwice);
console.log('sealed source',sealed.source,'steps',sealed.log.length,'mark',sealed.mark);
console.log(csv(sealed).trim());
