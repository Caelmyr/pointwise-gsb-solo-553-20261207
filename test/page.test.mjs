import './dom.mjs';
import {byId} from './dom.mjs';
import assert from 'node:assert/strict';
import {test} from 'node:test';

await import('../src/ui.mjs');
const at=id=>byId.get(id);
const kids=id=>at(id).children??[];
const say=id=>at(id).value||at(id).textContent;
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
const reset=()=>{at('source').value='near';at('stand').value='standard';at('step').value='0';at('mount').click();};

test('page / a real roll and latch are taken through the visible controls',async()=>{
  reset();
  assert.equal(say('position'),'Bay 0 · 0° · pin (1.5, 1)');
  assert.equal(at('latch').disabled,true);
  at('roll').click();await tick();
  assert.match(say('position'),/Bay 1/);assert.match(say('maximum'),/1\.11803/);
  at('latch').click();
  assert.match(say('position'),/latched/);
  assert.match(say('status'),/cradle latch/);
});

test('page / planning shows both uncovered costs and the higher same-count route',()=>{
  reset();at('roll').click();
  at('cap-strokes').value='3';at('cap-height').value='2';
  at('routes').click();
  const items=kids('route-list').map(child=>child.textContent);
  assert.equal(items.length,3);
  assert.match(items[0],/roll → roll · 2 appended strokes · appended peak 1\.80278/);
  assert.match(items[1],/latch → slide → slide · 3 appended strokes · appended peak 0\.5/);
  assert.match(items[2],/Kept but not equal-cost: roll → latch → slide · 3 appended strokes · appended peak 1\.11803/);
});

test('page / tightening to two strokes and peak one states the blockers',()=>{
  reset();at('roll').click();
  at('cap-strokes').value='2';at('cap-height').value='1';
  at('routes').click();assert.match(say('order'),/No reachable route/);
  at('why').click();assert.match(say('order'),/1\.803/);assert.match(say('order'),/3 further strokes/);
});

test('page / the same real first continues with two rolls then a station ticket',async()=>{
  reset();at('roll').click();await tick();
  assert.equal(say('position'),'Bay 1 · 90° · pin (3, 0.5)');
  at('roll').click();await tick();
  at('roll').click();await tick();
  assert.equal(say('position'),'Bay 3 · 270° · pin (7, 1.5)');
  assert.equal(at('seal').disabled,false);
  at('stand').value='standard';at('step').value='0';at('read').click();
  assert.match(say('local'),/Home 1\.5 at \(7, 1\.5\)/);
  at('save-ticket').click();
  assert.match(say('local'),/standard · home \(7, 1\.5\).*pending/);
  at('step').value='1';at('read').click();
  assert.match(say('local'),/peak 1\.80278 \(²=3\.25\) at 33\.69007° · clear/);
  at('save-ticket').click();
  assert.match(say('local'),/standard · home \(7, 1\.5\).*peak 1\.80278²=3\.25 at 33\.69007° · clear/);
  at('export-ticket').click();
});

test('page / a saved draft reopens on the narrow page and keeps the real strokes',async()=>{
  const {pack}=await import('../src/archive.mjs');
  const {mount,move}=await import('../src/journal.mjs');
  const draft=pack(move(move(mount('near'),'roll'),'roll'));
  const record={text:async()=>JSON.stringify(draft)};
  at('open').files=[record];
  await at('open').fire('change');
  assert.match(say('status'),/Reopened 2 true motions \(draft\)/);
  assert.equal(say('position'),'Bay 2 · 180° · pin (4.5, 1)');
  at('roll').click();await tick();
  assert.equal(say('position'),'Bay 3 · 270° · pin (7, 1.5)');
});

test('page / an en-route draft refuses to seal but still allows the true final stroke',async()=>{
  const {pack}=await import('../src/archive.mjs');
  const {mount,move}=await import('../src/journal.mjs');
  at('open').files=[{text:async()=>JSON.stringify(pack(move(mount('near'),'roll')))}];
  await at('open').fire('change');
  assert.equal(at('seal').disabled,true);
  at('seal').click();
  assert.match(say('status'),/delivered at bay 3/);
});

test('page / the long shoe reads its own pivot on the same piece while the hood stays covered',async()=>{
  reset();at('roll').click();await tick();at('roll').click();await tick();at('roll').click();await tick();
  at('stand').value='long';at('step').value='0';at('read').click();
  assert.match(say('local'),/Home 1\.5 at \(7, 1\.5\)/);
  at('save-ticket').click();assert.match(say('local'),/long · home \(7, 1\.5\).*pending/);
  at('step').value='1';at('read').click();
  assert.match(say('local'),/Pivot x 8\.5 · long shoe · peak 2\.12132 \(²=4\.5\) at 45° · over 1\.9/);
  at('save-ticket').click();
  assert.match(say('local'),/long · home \(7, 1\.5\).*peak 2\.12132²=4\.5 at 45° · over gauge/);
  at('stand').value='hood';at('step').value='0';at('read').click();
  assert.match(say('local'),/Home 1\.5 at \(7, 1\.5\)/);
  at('save-ticket').click();assert.match(say('local'),/hood · home \(7, 1\.5\).*pending/);
  at('step').value='1';at('read').click();assert.equal(say('local'),'Sweep covered · pending');
  at('save-ticket').click();assert.match(say('status'),/covered sweep stays pending/);assert.match(say('local'),/hood · home \(7, 1\.5\).*pending/);
});
