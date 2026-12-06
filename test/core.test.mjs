import assert from 'node:assert/strict';
import {test} from 'node:test';
import {home,pinOffset,silhouette} from '../src/stock.mjs';
import {arc,peak,point} from '../src/arc.mjs';
import {actions,mount,move} from '../src/journal.mjs';
import {plans} from '../src/orders.mjs';
import {probe} from '../src/receiver.mjs';
import {csv,mark,pack,restore} from '../src/archive.mjs';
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

test('arc / an interior maximum exceeds both real endpoint heights',()=>{const sweep=arc(near()),top=peak(sweep);assert.equal(top.squared,1.25);assert.ok(top.height>Math.max(point(sweep,0).y,point(sweep,Math.PI/2).y));assert.ok(close(top.angle,Math.atan(.5)));});
test('arc / the real Far sweep reaches the other radius squared',()=>{const actual=peak(arc(mount('far')));assert.equal(actual.squared,3.25);assert.ok(close(actual.angle,Math.atan(1.5)));});
test('arc / radius is constant throughout a genuine fixed-corner rotation',()=>{const sweep=arc(near());for(const angle of [.1,.4,1.3]){const p=point(sweep,angle);assert.ok(close((p.x-sweep.pivot.x)**2+p.y**2,1.25));}});
test('arc / terminal pivot position advances by one real edge after a roll',()=>assert.deepEqual([arc(near()).pivot,arc(first()).pivot],[{x:2,y:0},{x:4,y:0}]));
test('arc / unknown roll extent cannot be sampled',()=>{assert.throws(()=>point(arc(near()),-.1),RangeError);assert.throws(()=>point(arc(near()),2),RangeError);});

test('journal / clip before the first real roll is impossible',()=>assert.throws(()=>move(near(),'latch'),/cannot follow/));
test('journal / a real latched traverse keeps orientation and nose height',()=>{const next=push(latched());assert.equal(next.turn,1);assert.equal(next.bay,2);assert.deepEqual(next.log.at(-1).maximum,{angle:null,x:3,height:.5,squared:.25});});
test('journal / a latched part cannot be rolled and a free part cannot be slid',()=>{assert.throws(()=>roll(latched()),/cannot follow/);assert.throws(()=>push(first()),/cannot follow/);});
test('journal / the actual third-bay arrival ends motion',()=>{assert.deepEqual(actions(fast()),[]);assert.throws(()=>roll(fast()),/cannot follow/);});
test('journal / later histories retain the first actual pin sweep unchanged',()=>assert.deepEqual(first().log[0],slow().log[0]));

test('orders / three actual path sequences survive the ordinary envelope',()=>assert.deepEqual(plans(first(),3,2),[{path:['roll','roll'],moves:2,maxSquared:3.25},{path:['roll','latch','slide'],moves:3,maxSquared:1.25},{path:['latch','slide','slide'],moves:3,maxSquared:.25}]));
test('orders / two real actions and height one make the job impossible',()=>assert.deepEqual(plans(first(),2,1),[]));
test('orders / the intermediate latch still counts against the existing path limit',()=>assert.deepEqual(plans(latched(),2,1),[]));
test('orders / an actual latch and two further slides fit only when all three actions are allowed',()=>assert.deepEqual(plans(latched(),3,1),[{path:['slide','slide'],moves:2,maxSquared:.25}]));
test('orders / a route cannot start before the original first sweep',()=>assert.deepEqual(plans(near(),3,2),[]));

test('receiver / the genuine long shoe changes the peak on the same fast piece',()=>{const standard=probe(fast(),'standard',1),long=probe(fast(),'long',1);assert.deepEqual([standard.pivot.x,standard.peak.squared,standard.held],[8,3.25,true]);assert.deepEqual([long.pivot.x,long.peak.squared,long.held],[8.5,4.5,false]);});
test('receiver / original home value is the same at independent stations',()=>{const homes=['standard','long','hood'].map(stand=>probe(fast(),stand,0).home);assert.deepEqual(homes,[{x:7,y:1.5},{x:7,y:1.5},{x:7,y:1.5}]);});
test('receiver / the covered sweep is physically missing',()=>assert.deepEqual(probe(fast(),'hood',1),{stand:'hood',step:1,peak:null}));
test('receiver / a partly advanced carrier is not a delivered part',()=>assert.throws(()=>probe(first(),'standard',0),/Finish moving/));
test('receiver / a slow delivery keeps a genuinely different pin orientation',()=>assert.notEqual(probe(slow(),'standard',1).peak.squared,probe(fast(),'standard',1).peak.squared));

test('archive / a previous real roll opens and truly permits the final fast action',()=>assert.deepEqual(roll(restore(JSON.parse(JSON.stringify(pack(roll(first())))))),fast()));
test('archive / replacing the actual peak with endpoints fails a recomputed checksum',()=>{const {mark:_,...raw}=pack(fast());raw.log[0].maximum.squared=1;assert.throws(()=>restore({...raw,mark:mark(raw)}),/measured arc/);});
test('archive / a preserved latch archive continues actual slide controls',()=>assert.deepEqual(push(push(restore(pack(latched())))),slow()));
test('archive / native export preserves pivot and maximum as distinct fields',()=>{const lines=csv(fast()).trim().split('\n');assert.equal(lines.length,4);assert.match(lines[3],/^2,roll,3,3,false,4\.5,1,7,1\.5,6,[^,]+,[^,]+,3\.25$/);});
test('archive / changing source changes the real first measured position',()=>{const {mark:_,...raw}=pack(first());raw.source='far';assert.throws(()=>restore({...raw,mark:mark(raw)}),/measured arc/);});
