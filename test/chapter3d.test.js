import assert from 'node:assert/strict';
import test from 'node:test';
import {newNight,nightCheckpoint,nightChoose,nightHint,nightPlatforms,stepNight} from '../src/chapter3d.js';
import {NIGHT_CACHES,NIGHT_MYSTERY} from '../src/night-campaign.js';

const delta=1/120;
const place=(player,x,z)=>Object.assign(player,{x,z,y:0,vy:0,jumps:0});

test('park permits depth movement and requires both cats at the transition',()=>{
  const scene=newNight(2), [lead,partner]=scene.players;
  stepNight(scene,[{up:true}],delta);assert.ok(lead.z<0);
  place(lead,6,-3);stepNight(scene,[{use:true}],delta);assert.match(nightHint(scene),/городская печать/);
  place(lead,13,3);stepNight(scene,[{use:true}],delta);
  place(lead,22,0);assert.equal(stepNight(scene,[{use:true}],delta),false);
  place(partner,22,0);assert.equal(stepNight(scene,[{use:true}],delta),true);
  assert.equal(scene.district,1);assert.equal(scene.players.length,2);
  stepNight(scene,[{up:true,jump:true}],delta);
  assert.equal(scene.players[0].z,0);assert.ok(scene.players[0].y>0);
});

test('subway double jump clears the first gap and a fall recovers without reset',()=>{
  const scene=newNight(1,{district:1}), [player]=scene.players;
  place(player,7.8,0);
  for(let frame=0;frame<100;frame++)stepNight(scene,[{right:true,jump:frame===0||frame===35}],delta);
  assert.ok(player.x>10&&player.y>=0);
  place(player,16.3,0);
  for(let frame=0;frame<120;frame++)stepNight(scene,[],delta);
  assert.ok(player.x>10&&player.x<16);assert.equal(scene.district,1);
  place(player,26,0);stepNight(scene,[{use:true}],delta);
  place(player,30,0);assert.equal(stepNight(scene,[{use:true}],delta),true);assert.equal(scene.district,2);
});

for(const [ally,depth] of [['rat',-3],['pigeon',3]])test(`${ally} opens only its route and persists through the shared clue`,()=>{
  const scene=newNight(1,{district:2}), [player]=scene.players;
  place(player,27,0);assert.equal(stepNight(scene,[{use:true}],delta),false);
  place(player,6,depth);assert.equal(stepNight(scene,[{use:true}],delta),true);
  const restored=newNight(1,nightCheckpoint(scene)), [returned]=restored.players;
  assert.equal(restored.ally,ally);
  assert.ok(nightPlatforms(restored).every(platform=>!platform.ally||platform.ally===ally));
  assert.ok(nightPlatforms(restored).some(platform=>platform.ally===ally));
  place(returned,11.8,depth);
  for(let frame=0;frame<182;frame++)stepNight(restored,[{right:true,jump:ally==='pigeon'&&[0,57,124].includes(frame)}],delta);
  assert.ok(returned.x>=19&&returned.y>=0);
  place(returned,27,0);assert.equal(stepNight(restored,[{use:true}],delta),true);
  assert.equal(restored.district,3);assert.equal(newNight(1,nightCheckpoint(restored)).ally,ally);
});

const useAt=(scene,x,z=0)=>{
  place(scene.players[0],x,z);
  return stepNight(scene,[{use:true}],delta);
};

test('prologue checkpoints upgrade to sewers without unlocking the finale',()=>{
  const scene=newNight(2,{district:2,complete:true,ally:'rat'});
  assert.equal(scene.district,3);assert.equal(scene.ally,'rat');assert.equal(scene.free,false);
});

test('sewer current and bridge counterweight are cleared before the roof crossing',()=>{
  const scene=newNight(1,{district:3,ally:'rat'});
  place(scene.players[0],12,0);stepNight(scene,[],.08);assert.ok(scene.players[0].z>0);
  useAt(scene,6,-3);useAt(scene,12,3);
  place(scene.players[0],12,0);stepNight(scene,[],.08);assert.equal(scene.players[0].z,0);
  useAt(scene,24,-3);assert.equal(useAt(scene,27),true);assert.equal(scene.district,4);
  assert.ok(!nightPlatforms(scene).some(platform=>platform.after));
  useAt(scene,5);useAt(scene,11);assert.ok(nightPlatforms(scene).some(platform=>platform.after));
  useAt(scene,25);assert.equal(useAt(scene,30),true);assert.equal(scene.district,5);
  useAt(scene,7);place(scene.players[0],9.8,0);
  for(let frame=0;frame<140;frame++)stepNight(scene,[{right:true,jump:[0,34].includes(frame)}],delta);
  assert.ok(scene.players[0].x>=16&&scene.players[0].y>=0);
  place(scene.players[0],18.8,0);
  for(let frame=0;frame<113;frame++)stepNight(scene,[{right:true,jump:[0,34].includes(frame)}],delta);
  assert.ok(scene.players[0].x>=24&&scene.players[0].y>=0);
  useAt(scene,26);assert.equal(useAt(scene,32),true);assert.equal(scene.district,6);
});

test('museum requires three sources and retries the current question',()=>{
  const scene=newNight(1,{district:6});
  useAt(scene,20);assert.equal(scene.modal,null);
  useAt(scene,5,-3);useAt(scene,10,3);useAt(scene,15,-3);useAt(scene,20);
  assert.equal(scene.modal,'museum');assert.equal(nightChoose(scene,0),false);
  assert.match(nightHint(scene),/Поезд пуст/);assert.equal(scene.theory,0);
  for(const entry of NIGHT_MYSTERY)nightChoose(scene,entry.correct);
  assert.equal(scene.modal,null);assert.equal(useAt(scene,24),true);assert.equal(scene.district,7);
});

for(const [ally,depth] of [['rat',-3],['pigeon',3]])test(`factory ${ally} crossing reaches the shared pump`,()=>{
  const scene=newNight(1,{district:7,ally});
  assert.ok(!nightPlatforms(scene).some(platform=>platform.ally));
  useAt(scene,6);assert.ok(nightPlatforms(scene).some(platform=>platform.ally===ally));
  place(scene.players[0],10.8,depth);
  for(let frame=0;frame<300;frame++)stepNight(scene,[{right:true,jump:ally==='pigeon'&&[0,54,143,224].includes(frame)}],delta);
  assert.ok(scene.players[0].x>=22&&scene.players[0].y>=0);
  useAt(scene,25,3);useAt(scene,29,-3);assert.equal(useAt(scene,32),true);assert.equal(scene.district,8);
});

for(const [ending,ally] of [['restore','rat'],['dawn','pigeon']])test(`both boss phases precede ${ending} and the unlocked city`,()=>{
  const scene=newNight(1,{district:8,ally,secrets:[0,1]});
  useAt(scene,23);assert.equal(scene.modal,null);
  useAt(scene,6);assert.equal(scene.boss.phase,1);
  place(scene.players[0],17,0);
  scene.boss.target=17;
  stepNight(scene,[{attack:true}],delta);assert.equal(scene.boss.hp,3);
  let knockedBack=false;
  for(let frame=0;frame<3400&&scene.boss.hp;frame++){
    const player=scene.players[0], timing=scene.boss.clock;
    const dodge=(scene.boss.phase===2||knockedBack)&&timing>.92&&timing<1&&player.jumps===0;
    stepNight(scene,[{attack:true,jump:dodge,right:player.x<16.95,left:player.x>17.05}],delta);
    knockedBack||=player.hurt>0;
  }
  assert.ok(knockedBack);
  assert.equal(scene.boss.phase,2);assert.equal(scene.boss.hp,0);
  useAt(scene,23);assert.equal(scene.modal,'ending');assert.equal(nightChoose(scene,ending),true);
  assert.equal(scene.district,0);assert.ok(scene.free);assert.match(nightHint(scene),ending==='dawn'?/рассвете/:/вернули/);
  const restored=newNight(1,nightCheckpoint(scene));assert.equal(restored.ending,ending);assert.equal(restored.ally,ally);
  restored.modal='map';assert.equal(nightChoose(restored,8),true);assert.ok(restored.free);assert.equal(restored.boss,null);
  const cache=NIGHT_CACHES[8];assert.equal(useAt(restored,cache.x,cache.z),true);
  assert.equal(useAt(restored,cache.x,cache.z),false);
  assert.deepEqual(newNight(1,nightCheckpoint(restored)).secrets,[0,1,8]);
});
