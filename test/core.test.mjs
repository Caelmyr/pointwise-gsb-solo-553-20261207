import assert from 'node:assert/strict';
import {test} from 'node:test';
import {home,pinOffset,silhouette} from '../src/stock.mjs';
import {arc,peak,point} from '../src/arc.mjs';
import {actions,mount,move} from '../src/journal.mjs';
import {plans,cost,whyBlocked} from '../src/orders.mjs';
import {probe} from '../src/receiver.mjs';
import {csv,mark,pack,restore,seal} from '../src/archive.mjs';
import {homeTicket,readTicket,samePiece,sweepTicket,ticketCsv} from '../src/tickets.mjs';
const roll=state=>move(state,'roll');
const near=()=>mount('near');
const first=()=>roll(near());
const fast=()=>roll(roll(first()));
const latched=()=>move(first(),'latch');
const push=state=>move(state,'slide');
const slow=()=>push(push(latched()));
const close=(a,b)=>Math.abs(a-b)<1e-12;

test('stock / two originals share one true square outline but have opposite local pin offsets',()=>{assert.deepEqual(silhouette(),{side:2,centerHeight:1});assert.deepEqual([pinOffset('near'),pinOffset('far')],[.5,-.5]);});
test('stock / original Near and Far pins differ in position before motion',()=>{assert.deepEqual([home(near()),home(mount('far'))],[{x:1.5,y:1},{x:.5,y:1}]);});
test('stock / the first true Near roll rotates its local offset downward',()=>assert.deepEqual(home(first()),{x:3,y:.5}));
test('stock / a left bias rotates upward into a distinct actual position',()=>assert.deepEqual(home(roll(mount('far'))),{x:3,y:1.5}));
test('stock / bogus inherited carriers are rejected',()=>assert.throws(()=>mount('constructor'),RangeError));

test('arc / an interior maximum exceeds both real endpoint heights',()=>{const sweep=arc(near()),top=peak(sweep);assert.equal(top.squared,1.25);assert.ok(top.height>Math.max(point(sweep,0).y,point(sweep,Math.PI/2).y));assert.ok(close(top.angle,Math.atan(.5)));assert.deepEqual([top.x,top.support,top.foot], [2,'front foot',{x:2,y:0}]);});
test('arc / the real Far sweep reaches the other radius squared',()=>{const actual=peak(arc(mount('far')));assert.equal(actual.squared,3.25);assert.ok(close(actual.angle,Math.atan(1.5)));});
test('arc / radius is constant throughout a genuine fixed-corner rotation',()=>{const sweep=arc(near());for(const angle of [.1,.4,1.3]){const p=point(sweep,angle);assert.ok(close((p.x-sweep.pivot.x)**2+p.y**2,1.25));}});
test('arc / terminal pivot position advances by one real edge after a roll',()=>assert.deepEqual([arc(near()).pivot,arc(first()).pivot],[{x:2,y:0},{x:4,y:0}]));
test('arc / the next real bay uses a new front lower corner, not the square centre',()=>{assert.deepEqual([arc(first()).pivot,arc(roll(first())).pivot],[{x:4,y:0},{x:6,y:0}]);assert.notEqual(arc(roll(first())).pivot.x,1+2*2);});
test('arc / unknown roll extent cannot be sampled',()=>{assert.throws(()=>point(arc(near()),-.1),RangeError);assert.throws(()=>point(arc(near()),2),RangeError);});

test('journal / clip before the first real roll is impossible',()=>assert.throws(()=>move(near(),'latch'),/cannot follow/));
test('journal / a real latched traverse keeps orientation and nose height',()=>{const next=push(latched());assert.equal(next.turn,1);assert.equal(next.bay,2);assert.equal(next.latched,true);assert.deepEqual(next.log.at(-1).maximum,{angle:null,x:3,height:.5,squared:.25});});
test('journal / a latched part cannot be rolled and a free part cannot be slid',()=>{assert.throws(()=>move(latched(),'roll'),/cannot follow/);assert.throws(()=>push(first()),/cannot follow/);});
test('journal / the actual third-bay arrival ends motion',()=>{assert.deepEqual(actions(fast()),[]);assert.throws(()=>roll(fast()),/cannot follow/);});
test('journal / later histories retain the first actual pin sweep unchanged',()=>assert.deepEqual(first().log[0],slow().log[0]));

test('orders / three actual path sequences survive the ordinary envelope',()=>assert.deepEqual(plans(first(),3,2),[{path:['roll','roll'],moves:2,maxSquared:3.25},{path:['roll','latch','slide'],moves:3,maxSquared:1.25},{path:['latch','slide','slide'],moves:3,maxSquared:.25}]));
test('orders / two real actions and height one make the job impossible',()=>assert.deepEqual(plans(first(),2,1),[]));
test('orders / the intermediate latch still counts against the existing path limit',()=>assert.deepEqual(plans(latched(),2,1),[]));
test('orders / an actual latch and two further slides fit within three strokes',()=>assert.deepEqual(plans(latched(),3,1),[{path:['slide','slide'],moves:2,maxSquared:.25}]));
test('orders / a route cannot start before the original first sweep',()=>assert.deepEqual(plans(near(),3,2),[]));
test('orders / the two uncovered costs are kept apart, one not hiding the other',()=>{const set=cost(plans(first(),3,2));assert.deepEqual(set.pareto.map(p=>[p.moves,p.maxSquared]),[[2,3.25],[3,.25]]);assert.deepEqual(set.dominated.map(p=>[p.moves,p.maxSquared]),[[3,1.25]]);});
test('orders / a tightened cap says exactly which limit stops the job',()=>{const reasons=whyBlocked(first(),2,1);assert.equal(reasons.length,2);assert.match(reasons[0],/2 further strokes.*lifts the pin to 1\.803/);assert.match(reasons[1],/under height 1 needs 3 further strokes.*over the 2 allowed/);});

test('receiver / the genuine long shoe changes the peak on the same fast piece',()=>{const standard=probe(fast(),'standard',1),long=probe(fast(),'long',1);assert.deepEqual([standard.pivot.x,standard.peak.squared,standard.held],[8,3.25,true]);assert.deepEqual([long.pivot.x,long.peak.squared,long.held],[8.5,4.5,false]);});
test('receiver / original home value is the same at independent stations',()=>{const homes=['standard','long','hood'].map(stand=>probe(fast(),stand,0).home);assert.deepEqual(homes,[{x:7,y:1.5},{x:7,y:1.5},{x:7,y:1.5}]);});
test('receiver / the covered sweep is physically missing',()=>{const hood=probe(fast(),'hood',1);assert.equal(hood.peak,null);assert.equal(hood.pending,true);assert.deepEqual(hood.home,{x:7,y:1.5});});
test('receiver / a partly advanced carrier is not a delivered part',()=>assert.throws(()=>probe(first(),'standard',0),/Finish moving/));
test('receiver / a slow delivery keeps a genuinely different pin orientation',()=>assert.notEqual(probe(slow(),'standard',1).peak.squared,probe(fast(),'standard',1).peak.squared));

test('archive / a previous real roll opens and truly permits the final fast action',()=>assert.deepEqual(roll(restore(JSON.parse(JSON.stringify(pack(mount('near')))))),first()));
test('archive / replacing the actual peak with endpoints fails a recomputed checksum',()=>{const {mark:_,...raw}=pack(fast());raw.log[0].maximum.squared=1;assert.throws(()=>restore({...raw,mark:mark(raw)}),/measured arc/);});
test('archive / a preserved latch archive continues actual slide controls',()=>assert.deepEqual(push(push(restore(pack(latched())))),slow()));
test('archive / native export preserves pivot and maximum as distinct fields',()=>{const lines=csv(fast()).trim().split('\n');assert.equal(lines.length,4);assert.match(lines[3],/^2,roll,2,3,3,false,4\.5,1,7,1\.5,6,6,0,front foot,[^,]+,6,[^,]+,3\.25,7,1\.5,4\.5,1,7,1\.5$/);});
test('archive / changing source changes the real first measured position',()=>{const {mark:_,...raw}=pack(first());raw.source='far';assert.throws(()=>restore({...raw,mark:mark(raw)}),/measured arc/);});
test('archive / a part still en route cannot be sealed',()=>assert.throws(()=>seal(first()),/delivered at bay 3/));

test('tickets / the same fast piece gives each station its own home reading',()=>{const archive=pack(fast());for(const stand of ['standard','long','hood']){const ticket=homeTicket(archive,probe(fast(),stand,0),stand);assert.deepEqual([ticket.home,ticket.stand,ticket.pending],[{x:7,y:1.5},stand,true]);assert.deepEqual(readTicket(ticket).original.log,archive.log);}});
test('tickets / a sweep can only be written at the station that read it',()=>{const archive=pack(fast());const ticket=homeTicket(archive,probe(fast(),'standard',0),'standard');assert.throws(()=>sweepTicket(ticket,probe(fast(),'long',1)),/ticket station/);const swept=sweepTicket(ticket,probe(fast(),'standard',1));assert.deepEqual([swept.sweep.pivot.x,swept.sweep.peak.squared,swept.pass.held],[8,3.25,true]);});
test('tickets / a covered sweep stays pending and cannot be filled',()=>{const archive=pack(fast());const hood=homeTicket(archive,probe(fast(),'hood',0),'hood');assert.throws(()=>sweepTicket(hood,probe(fast(),'standard',1)),/ticket station/);assert.equal(hood.pending,true);assert.equal(hood.sweep,null);});
test('tickets / another station home value cannot be written back',()=>{const archive=pack(fast());const ticket=homeTicket(archive,probe(fast(),'standard',0),'standard');const {mark:_,...raw}=ticket;raw.home={x:8.5,y:1.5};assert.throws(()=>readTicket({...raw,mark:mark(raw)}),/another station or piece/);});
test('tickets / the original motion strokes may not be changed',()=>{const archive=pack(fast());const ticket=homeTicket(archive,probe(fast(),'standard',0),'standard');const {mark:_,...raw}=ticket;raw.original.log[0].maximum.squared=1;assert.throws(()=>samePiece({...raw,mark:mark(raw)},archive),/original motion record/);});
test('tickets / the export carries seal, station, original and local sweep',()=>{const archive=pack(fast());const swept=sweepTicket(homeTicket(archive,probe(fast(),'standard',0),'standard'),probe(fast(),'standard',1));const lines=ticketCsv(swept).trim().split('\n');assert.equal(lines.length,2);assert.match(lines[1],/[^,]+,[^,]*,1\.9,near,7,1\.5,3,measured,8,front foot,[^,]+,[^,]+,[^,]+,3\.25,clear$/);});

test('journal / a latched slide keeps the pose and the carried nose height',()=>{let s=move(move(first(),'latch'),'slide');const before=home(s);assert.deepEqual(before,{x:5,y:.5});assert.equal(s.turn,1);const row=s.log.at(-1);assert.deepEqual([row.from,row.to],[{x:3,y:.5},before]);const next=move(s,'slide');assert.deepEqual([home(next),next.turn],[{x:7,y:.5},1]);});
test('journal / a free part still needs its real latch before any slide',()=>{assert.throws(()=>move(first(),'slide'),/cannot follow/);assert.throws(()=>move(latched(),'roll'),/cannot follow/);});

test('orders / planning never touches the actual journal',()=>{const before=JSON.stringify(first());const routes=plans(first(),3,2);assert.equal(JSON.stringify(first()),before);assert.equal(routes.length,3);});
test('orders / exactly the two uncovered costs are shown as reachable',()=>{const shown=cost(plans(first(),3,2));const pairs=shown.pareto.map(p=>[p.moves,Math.sqrt(p.maxSquared)]);assert.deepEqual(pairs,[[2,Math.sqrt(3.25)],[3,.5]]);assert.deepEqual(shown.pareto[1].path,['latch','slide','slide']);});
test('orders / the same three strokes but higher route is preserved as dominated',()=>{const shown=cost(plans(first(),3,2));assert.deepEqual(shown.dominated.map(p=>p.path),[[['roll','latch','slide']][0]]);assert.equal(shown.dominated[0].moves,3);assert.ok(shown.dominated[0].maxSquared>shown.pareto[1].maxSquared);assert.ok(shown.dominated[0].maxSquared<shown.pareto[0].maxSquared);});
test('orders / the two caps each name a concrete blocker',()=>{const reasons=whyBlocked(first(),2,1);assert.match(reasons[0],/2 further strokes.*1\.803/);assert.match(reasons[1],/3 further strokes \(latch \+ slide \+ slide\)/);});

test('receiver / the standard peak is proved at an interior angle, not at either endpoint',()=>{const fast=roll(roll(first()));const read=probe(fast,'standard',1);assert.equal(read.peak.squared,3.25);const sweep=arc(fast);assert.ok(read.peak.height>Math.max(point(sweep,0).y,point(sweep,Math.PI/2).y));assert.ok(close(read.peak.angle,Math.atan(1/1.5)));assert.equal(read.support,'front foot');});
test('receiver / the long shoe moves the actual support to x=8.5 and reaches 9/2',()=>{const fast=roll(roll(first()));const read=probe(fast,'long',1);assert.equal(read.pivot.x,8.5);assert.equal(read.peak.squared,4.5);assert.equal(read.support,'long shoe');assert.equal(read.held,false);});
test('receiver / the two stations keep the one 1.90 gauge and a shared home',()=>{const fast=roll(roll(first()));const [std,lng]=['standard','long'].map(stand=>probe(fast,stand,1));assert.deepEqual([std.gauge,lng.gauge,std.home,lng.home],[1.9,1.9,{x:7,y:1.5},{x:7,y:1.5}]);});

test('tickets / the hood home is real and its sweep stays pending',()=>{const archive=pack(roll(roll(first())));const hood=homeTicket(archive,probe(roll(roll(first())),'hood',0),'hood');assert.deepEqual([hood.home.x,hood.home.y,hood.pending,hood.sweep],[7,1.5,true,null]);assert.throws(()=>sweepTicket(hood,probe(roll(roll(first())),'standard',1)),/ticket station/);});
test('tickets / a borrowed sweep from another stand is refused',()=>{const archive=pack(roll(roll(first())));const std=homeTicket(archive,probe(roll(roll(first())),'standard',0),'standard');assert.throws(()=>sweepTicket(std,probe(roll(roll(first())),'long',1)),/ticket station/);});
test('tickets / a fabricated sweep does not match the local geometry',()=>{const archive=pack(roll(roll(first())));const std=sweepTicket(homeTicket(archive,probe(roll(roll(first())),'standard',0),'standard'),probe(roll(roll(first())),'standard',1));const {mark:_,...raw}=std;raw.sweep.peak.squared=4.5;assert.throws(()=>readTicket({...raw,mark:mark(raw)}),/local fixed-corner geometry/);});
test('tickets / the original reading may not be rewritten by another station',()=>{const archive=pack(roll(roll(first())));const std=homeTicket(archive,probe(roll(roll(first())),'standard',0),'standard');assert.throws(()=>samePiece(std,{...archive,mark:'00000000'}),/different fast piece|does not match/);});
test('tickets / a draft cannot yield a station ticket',()=>{const draft=pack(first());assert.throws(()=>homeTicket(draft,probe(first(),'standard',0),'standard'),/Finish moving/);});

test('journal / every roll lands in the next bay and every slide keeps the pose',()=>{
  let s=mount('near');const seen=[];
  for(const action of ['roll','latch','slide','slide']){s=move(s,action);seen.push([action,s.bay,s.turn,home(s)]);}
  assert.deepEqual(seen,[['roll',1,1,{x:3,y:.5}],['latch',1,1,{x:3,y:.5}],['slide',2,1,{x:5,y:.5}],['slide',3,1,{x:7,y:.5}]]);
  assert.deepEqual(actions(s),[]);assert.throws(()=>move(s,'roll'),/cannot follow/);
});
test('journal / a latched part is never rolled and a free part is never slid',()=>{const free=first();const clipped=move(free,'latch');assert.throws(()=>move(free,'slide'),/cannot follow/);assert.throws(()=>move(clipped,'roll'),/cannot follow/);});
test('journal / the first actual near sweep is preserved in every later history',()=>{
  const baseline=mount('near');const firstRoll=move(baseline,'roll');
  const a=move(move(firstRoll,'roll'),'roll');const b=move(move(move(firstRoll,'latch'),'slide'),'slide');
  assert.deepEqual(a.log[0],b.log[0]);assert.deepEqual(a.log[0].maximum,{angle:.4636476090008061,x:2,height:1.118033988749895,squared:1.25});
});
test('orders / a preview route never adds strokes to the running journal',()=>{
  const before=mount('near');const firstRoll=move(before,'roll');
  const snapshot=JSON.stringify(firstRoll);
  plans(firstRoll,3,2);cost(plans(firstRoll,3,2));whyBlocked(firstRoll,2,1);
  assert.equal(JSON.stringify(move(before,'roll')),snapshot);
});
