import {passageMarks} from '../src/passages.js';
import {BRIDGE,bridgeOpen} from '../src/bridge.js';
import {nightDistrict,nightEchoes,nightThreats} from '../src/chapter3d.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import {NIGHT_MARKET,newNight,newNightTrial,nightCanExit,nightCheckpoint,nightChoose,nightHint,nightPlatforms,stepNight} from '../src/chapter3d.js';
import {NIGHT_CACHES,NIGHT_COSTUMES,NIGHT_MYSTERY} from '../src/night-campaign.js';

const delta=1/120;
const place=(player,x,z)=>Object.assign(player,{x,z,y:0,vy:0,jumps:0});

function finishPassage(scene){
  assert.ok(scene.passage);
  for(const mark of passageMarks(scene)){
    const cat=scene.players[0];
    const shoot=scene.district===7||scene.district===1&&scene.stamps===1;
    place(cat,mark.x-(shoot?2:0),mark.z);
    cat.face=1;
    if(scene.district===8||scene.district===0&&scene.stamps){
      cat.y=1;cat.vy=scene.stamps?-3:3;
    }
    stepNight(scene,[{use:true,attack:true,shoot,dash:scene.district===5}],delta);
    for(let i=0;i<130;i++)stepNight(scene,[],delta);
  }
  const exit=nightDistrict(scene).exit;
  for(const cat of scene.players)place(cat,exit.x,exit.z);
  stepNight(scene,[{use:true}],delta);
}

test('storm and lynx powers follow individual costumes and are disabled in races',()=>{
  const outfits=['storm','lynx'].map(style=>NIGHT_COSTUMES.findIndex(item=>item.style===style));
  const scene=newNight(2);
  scene.costumes=outfits;
  const [storm,lynx]=scene.players;
  for(let i=0;i<120;i++)stepNight(scene,[{right:true},{right:true}],delta);
  assert.ok(storm.x>lynx.x);
  stepNight(scene,[{shoot:true},{shoot:true}],delta);
  assert.equal(scene.shots.length,4);
  assert.equal(scene.shots[0].vx,24);
  assert.equal(new Set(scene.shots.slice(1).map(shot=>shot.vz)).size,3);
  assert.equal(storm.sprint,0);
  for(let i=0;i<4;i++)stepNight(scene,[{jump:true},{jump:true}],delta);
  assert.equal(storm.jumps,2);
  assert.equal(lynx.jumps,3);
  const race=newNightTrial(2,0);
  race.costumes=outfits;
  for(let i=0;i<3;i++)stepNight(race,[{right:true,shoot:true},{jump:true,shoot:true}],delta);
  assert.equal(race.players[0].sprint,0);
  assert.equal(race.players[1].jumps,2);
  assert.equal(race.shots.length,2);
});

test('air dash moves quickly, cannot repeat before landing, and has visible feedback',()=>{
  const scene=newNight(1,{district:1}), [player]=scene.players;
  place(player,7.3,0);stepNight(scene,[{right:true,jump:true}],delta);
  for(let frame=0;frame<14;frame++)stepNight(scene,[{right:true}],delta);
  const before=player.x;
  stepNight(scene,[{right:true,dash:true}],delta);
  assert.ok(player.x-before>.1&&player.airDash);
  for(let frame=0;frame<23;frame++)stepNight(scene,[{right:true}],delta);
  assert.ok(scene.bursts.some(burst=>burst.kind==='dash')&&player.x>10);
  player.dashWait=0;stepNight(scene,[{dash:true}],delta);assert.ok(player.dashTime<.022);
  for(let frame=0;frame<100;frame++)stepNight(scene,[],delta);
  assert.equal(player.airDash,false);
});

test('two cats collect a trial route together and finish only when both reach the gate',()=>{
  const scene=newNightTrial(2,0),[lead,partner]=scene.players;
  place(lead,22,0);place(partner,22,0);assert.equal(stepNight(scene,[],delta),false);
  for(const [index,spark] of scene.trial.route.entries()){
    const player=scene.players[index%2];place(player,spark.x,spark.z);player.y=spark.y-.48;
    stepNight(scene,[],delta);
  }
  assert.equal(scene.trial.found,6);place(lead,22,0);assert.equal(stepNight(scene,[],delta),false);
  place(partner,22,0);assert.equal(stepNight(scene,[],delta),true);assert.equal(scene.modal,'result');
  const finished=scene.time;stepNight(scene,[{right:true}],delta);assert.equal(scene.time,finished);
});

test('market requires a live beam from the first cat and a separate action from the second',()=>{
  const scene=newNight(2), [lead,partner]=scene.players;
  stepNight(scene,[{up:true}],delta);assert.ok(lead.z<0);
  place(lead,6,-3);stepNight(scene,[{use:true}],delta);assert.match(nightHint(scene),/светлячок/);
  place(lead,NIGHT_MARKET.lamp.x,NIGHT_MARKET.lamp.z);place(partner,NIGHT_MARKET.latch.x,NIGHT_MARKET.latch.z);
  stepNight(scene,[{holdUse:true},{}],delta);assert.equal(scene.market.beam,true);assert.equal(scene.progress,1);
  stepNight(scene,[{},{use:true}],delta);assert.equal(scene.market.beam,false);assert.equal(scene.progress,1);
  stepNight(scene,[{holdUse:true},{use:true}],delta);assert.equal(scene.progress,2);
  for(let frame=0;frame<300;frame++)stepNight(scene,[],delta);
  place(partner,NIGHT_MARKET.stop,NIGHT_MARKET.latch.z);stepNight(scene,[{},{use:true}],delta);
  assert.match(nightHint(scene),/городской печатью/);
  place(partner,14,0);
  useAt(scene,45,3);assert.match(nightHint(scene),/Большой/);
  useAt(scene,38,-3);useAt(scene,45,3);assert.equal(scene.progress,6);
  finishMarketFight(scene);
  place(lead,55,0);assert.equal(stepNight(scene,[{use:true}],delta),false);
  place(partner,55,0);assert.equal(stepNight(scene,[{use:true}],delta),true);
  finishPassage(scene);assert.equal(scene.district,1);assert.equal(scene.players.length,2);
  stepNight(scene,[{up:true,jump:true}],delta);
  assert.equal(scene.players[0].z,0);assert.ok(scene.players[0].y>0);
});

test('solo can latch the beam and collect the moving cart clue without a timer',()=>{
  const scene=newNight(1);
  useAt(scene,6,-3);useAt(scene,NIGHT_MARKET.lamp.x,NIGHT_MARKET.lamp.z);
  for(let frame=0;frame<490;frame++)stepNight(scene,[],delta);
  assert.equal(scene.market.beam,true);
  useAt(scene,NIGHT_MARKET.latch.x,NIGHT_MARKET.latch.z);assert.equal(scene.progress,2);
  assert.equal(useAt(scene,22),false);
  for(let frame=0;frame<300;frame++)stepNight(scene,[],delta);
  useAt(scene,NIGHT_MARKET.stop,NIGHT_MARKET.latch.z);assert.equal(scene.progress,4);
  useAt(scene,38,-3);useAt(scene,45,3);finishMarketFight(scene);assert.equal(useAt(scene,55),true);
});

test('subway double jump clears the first gap and a fall recovers without reset',()=>{
  const scene=newNight(1,{district:1}), [player]=scene.players;
  place(player,7.8,0);
  for(let frame=0;frame<100;frame++)stepNight(scene,[{right:true,jump:frame===0||frame===35}],delta);
  assert.ok(player.x>10&&player.y>=0);
  place(player,16.3,0);
  for(let frame=0;frame<120;frame++)stepNight(scene,[],delta);
  assert.ok(player.x>10&&player.x<16);assert.equal(scene.district,1);
  assert.equal(useAt(scene,30),false);
  assert.equal(scene.metro.stage,0);
});

for(const count of [1,2])for(const [ally,z] of [['rat',-3],['pigeon',3]])test(`square route ${ally}, ${count} player(s), clue and checkpoint`,()=>{
  const scene=newNight(count,{district:2}),[lead,partner]=scene.players;
  useAt(scene,6,z);assert.equal(scene.ally,ally);
  assert.equal(useAt(scene,27),false);
  if(ally==='rat'){
    assert.ok(!nightPlatforms(scene).some(p=>p.ally));
    place(lead,9,-3);
    if(partner){
      place(partner,9,0);
      stepNight(scene,[{},{use:true}],delta);assert.equal(scene.progress,0);
      stepNight(scene,[{holdUse:true},{use:true}],delta);
    }else{
      useAt(scene,9,-3);
      assert.equal(newNight(1,nightCheckpoint(scene)).progress,1);
      useAt(scene,9,0);
    }
    assert.equal(scene.progress,3);
    assert.ok(nightPlatforms(scene).some(p=>p.ally==='rat'));
    place(lead,15.5,-3);lead.hurt=0;stepNight(scene,[],delta);assert.equal(lead.x,13.5);
  }else{
    assert.ok(nightPlatforms(scene).every(p=>p.ally!=='rat'));
    for(const [i,x] of [12.8,15.5,18.2].entries()){
      if(partner&&i===1){
        place(lead,x,z);lead.y=1;stepNight(scene,[],delta);assert.equal(scene.progress,1);
      }
      const cat=partner&&i===1?partner:lead;place(cat,x,z);cat.y=1;
      stepNight(scene,[],delta);assert.equal(scene.progress,i+1);
    }
  }
  assert.equal(useAt(scene,27),false);
  useAt(scene,22.4,z);assert.equal(scene.progress,4);
  const saved=newNight(count,nightCheckpoint(scene));assert.equal(saved.progress,4);
  saved.players.forEach(p=>place(p,27,0));stepNight(saved,[{use:true}],delta);
  finishPassage(saved);assert.equal(saved.district,3);assert.equal(saved.ally,ally);
});

const useAt=(scene,x,z=0)=>{
  place(scene.players[0],x,z);
  return stepNight(scene,[{use:true}],delta);
};
const winRival=scene=>{
  const boss=scene.boss;assert.ok(boss?.hp);
  place(scene.players[0],boss.x-3,boss.z);
  for(let frame=0;frame<4400&&boss.hp;frame++){
    const player=scene.players[0], timing=boss.clock;
    stepNight(scene,[{shoot:true,jump:timing>.92&&timing<1&&player.jumps===0,right:player.x<boss.x-3.05,left:player.x>boss.x-2.95}],delta);
  }
  assert.equal(boss.hp,0);
};

test('light shots are blocked by a closed shield; a second cat can amplify an open hit',()=>{
  const scene=newNight(2,{district:5});useAt(scene,7);useAt(scene,26);
  const boss=scene.boss;
  place(scene.players[0],boss.x-3,0);place(scene.players[1],boss.x-2.7,0);
  stepNight(scene,[{shoot:true}],delta);
  assert.equal(scene.shots.length,1);
  for(let frame=0;frame<48;frame++)stepNight(scene,[],delta);
  assert.equal(boss.hp,4);
  while(boss.clock<1.5)stepNight(scene,[],delta);
  place(scene.players[0],boss.x-3,0);place(scene.players[1],boss.x-2.7,0);
  stepNight(scene,[{shoot:true}],delta);
  while(boss.hp===4)stepNight(scene,[],delta);
  stepNight(scene,[{},{shoot:true}],delta);
  for(let frame=0;frame<50;frame++)stepNight(scene,[],delta);
  assert.equal(boss.hp,1);
});

test('prologue checkpoints upgrade to sewers without unlocking the finale',()=>{
  const scene=newNight(2,{district:2,complete:true,ally:'rat'});
  assert.equal(scene.district,3);assert.equal(scene.ally,'rat');assert.equal(scene.free,false);
});

test('sewer leads into the new bridge, with old upper-truss checkpoints still playable',()=>{
  const scene=newNight(1,{district:3,ally:'rat'});
  place(scene.players[0],15,0);stepNight(scene,[],.08);assert.ok(scene.players[0].z>0);
  useAt(scene,6,-3);useAt(scene,12,3);useAt(scene,23,-3);
  place(scene.players[0],15,0);stepNight(scene,[],.08);assert.equal(scene.players[0].z,0);
  scene.time=2;useAt(scene,34,3);useAt(scene,45,0);
  for(let turn=0;turn<3;turn++){
    scene.hydro.clock=2.5;scene.hydro.turn=turn;scene.hydro.spent=false;
    useAt(scene,turn%2?50:48,turn%2?2.5:-2.5);
  }
  assert.equal(useAt(scene,61),true);assert.equal(scene.district,4);
  assert.equal(scene.bridge.stage,0);assert.equal(nightCanExit(scene),false);
  Object.assign(scene,newNight(1,{district:4,ally:'rat',passageFor:4,stamps:1}));
  assert.equal(scene.stamps,1);finishPassage(scene);assert.equal(scene.district,5);
  useAt(scene,7);place(scene.players[0],9.8,0);
  for(let frame=0;frame<140;frame++)stepNight(scene,[{right:true,jump:[0,34].includes(frame)}],delta);
  assert.ok(scene.players[0].x>=16&&scene.players[0].y>=0);
  place(scene.players[0],18.8,0);
  for(let frame=0;frame<113;frame++)stepNight(scene,[{right:true,jump:[0,34].includes(frame)}],delta);
  assert.ok(scene.players[0].x>=24&&scene.players[0].y>=0);
  useAt(scene,26);winRival(scene);assert.equal(useAt(scene,32),true);finishPassage(scene);assert.equal(scene.district,6);
});

test('bridge recovery keeps the route and only starts the encounter after both cats cross',()=>{
  const scene=newNight(2,{district:4,bridge:{stage:2,route:'air'}}),[first,second]=scene.players;
  place(first,17,0);first.y=-5.1;first.dashTime=.2;
  stepNight(scene,[],delta);
  assert.equal(first.x,BRIDGE.dock);assert.equal(first.dashTime,0);
  place(first,BRIDGE.landing,0);stepNight(scene,[],delta);
  assert.equal(scene.bridge.stage,2);
  place(second,BRIDGE.landing,0);stepNight(scene,[],delta);
  assert.equal(scene.bridge.stage,3);
  const invalid=newNight(1,{district:4,bridge:{stage:4,route:'unknown'}});
  assert.equal(invalid.bridge.stage,0);assert.equal(nightCanExit(invalid),false);
});

for(const route of ['ferry','air'])for(const count of [1,2])test(`bridge ${route} completes with ${count} players`,()=>{
  let scene=newNight(count,{district:4,ally:'rat',secrets:[1]});
  const tick=(frames,moves=()=>Array(count).fill({}))=>{
    for(let frame=0;frame<frames;frame++)stepNight(scene,moves(frame),delta);
  };
  const together=action=>()=>Array(count).fill(action);
  useAt(scene,BRIDGE.builder);
  assert.equal(scene.bridge.stage,1);
  useAt(scene,route==='ferry'?BRIDGE.ferrySwitch:BRIDGE.airSwitch);
  assert.equal(scene.bridge.route,route);
  scene=newNight(count,nightCheckpoint(scene));
  assert.equal(scene.bridge.stage,2);
  if(route==='ferry'){
    tick(48,together({right:true}));tick(380);
    assert.ok(scene.players.every(cat=>cat.x>19&&cat.grounded));
    tick(66,together({right:true}));
  }else{
    if(count===2)tick(11,()=>[{}, {right:true}]);
    tick(95,frame=>together({right:true,jump:frame===0})());tick(40);
    assert.ok(scene.players.every(cat=>cat.grounded&&cat.y===.7));
    tick(75,frame=>together({right:true,jump:frame===0})());
    assert.ok(scene.players.every(cat=>cat.grounded&&cat.y===1.35));
    tick(45,frame=>together({right:true,jump:frame===0,dash:frame===12})());tick(83);
  }
  assert.equal(scene.bridge.stage,3);
  scene=newNight(count,nightCheckpoint(scene));
  assert.equal(scene.players[0].x,BRIDGE.landing);
  assert.equal(scene.bridge.seals,2);
  place(scene.players[0],30,0);
  if(count===2)place(scene.players[1],BRIDGE.brake,0);
  tick(48,frame=>[{shoot:frame===0}]);assert.equal(scene.bridge.seals,2);
  tick(96,frame=>[{jump:frame===76}]);assert.equal(scene.players[0].hurt,0);
  if(count===2){
    tick(58,()=>[{}, {holdUse:true}]);
    assert.ok(scene.bridge.clock<2.1&&bridgeOpen(scene.bridge));
  }else tick(117);
  tick(40,frame=>[{shoot:frame===0},{holdUse:true}]);assert.equal(scene.bridge.seals,1);
  tick(40,()=>[{shoot:true}]);assert.equal(scene.bridge.seals,1);
  while(scene.bridge.spent)tick(1);
  place(scene.players[0],30,0);
  tick(260,frame=>[{jump:frame===124}]);
  tick(40,()=>[{shoot:true}]);
  assert.equal(scene.bridge.stage,4);assert.ok(nightCanExit(scene));
  scene=newNight(count,nightCheckpoint(scene));
  assert.ok(nightCanExit(scene));
  if(count===2){useAt(scene,BRIDGE.exit.x,0);assert.equal(scene.district,4);}
  for(const cat of scene.players)place(cat,BRIDGE.exit.x,0);
  tick(1,()=>[{use:true}]);
  assert.equal(scene.district,5);assert.equal(scene.ally,'rat');assert.deepEqual(scene.secrets,[1]);
});

test('museum requires three sources and retries the current question',()=>{
  const scene=newNight(1,{district:6});
  useAt(scene,20);assert.equal(scene.modal,null);
  useAt(scene,5,-3);useAt(scene,10,3);useAt(scene,15,-3);useAt(scene,20);
  assert.equal(scene.modal,'museum');assert.equal(nightChoose(scene,0),false);
  assert.match(nightHint(scene),/Поезд пуст/);assert.equal(scene.theory,0);
  for(const entry of NIGHT_MYSTERY)nightChoose(scene,entry.correct);
  assert.equal(scene.modal,null);assert.equal(useAt(scene,24),true);finishPassage(scene);assert.equal(scene.district,7);
});

for(const [ally,depth] of [['rat',-3],['pigeon',3]])test(`factory ${ally} crossing reaches the shared pump`,()=>{
  const scene=newNight(1,{district:7,ally});
  assert.ok(!nightPlatforms(scene).some(platform=>platform.ally));
  useAt(scene,6);assert.ok(nightPlatforms(scene).some(platform=>platform.ally===ally));
  place(scene.players[0],10.8,depth);
  for(let frame=0;frame<300;frame++)stepNight(scene,[{right:true,jump:ally==='pigeon'&&[0,54,143,224].includes(frame)}],delta);
  assert.ok(scene.players[0].x>=22&&scene.players[0].y>=0);
  useAt(scene,25,3);useAt(scene,29,-3);winRival(scene);assert.equal(useAt(scene,32),true);finishPassage(scene);assert.equal(scene.district,8);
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
  useAt(scene,23);finishPassage(scene);assert.equal(scene.modal,'ending');assert.equal(nightChoose(scene,ending),true);
  assert.equal(scene.district,0);assert.ok(scene.free);assert.match(nightHint(scene),ending==='dawn'?/рассвете/:/вернули/);
  const restored=newNight(1,nightCheckpoint(scene));assert.equal(restored.ending,ending);assert.equal(restored.ally,ally);
  restored.modal='map';assert.equal(nightChoose(restored,8),true);assert.ok(restored.free);assert.equal(restored.boss,null);
  const cache=NIGHT_CACHES[8];assert.equal(useAt(restored,cache.x,cache.z),true);
  assert.equal(useAt(restored,cache.x,cache.z),false);
  assert.deepEqual(newNight(1,nightCheckpoint(restored)).secrets,[0,1,8]);
});

test('market runner can hold the lever first and call for the light',()=>{
  const scene=newNight(2);
  place(scene.players[0],6,-3);
  stepNight(scene,[{use:true}],delta);
  place(scene.players[1],NIGHT_MARKET.latch.x,NIGHT_MARKET.latch.z);
  stepNight(scene,[{},{holdUse:true}],delta);
  assert.match(nightHint(scene),/Рычаг у меня/);
  place(scene.players[0],NIGHT_MARKET.lamp.x,NIGHT_MARKET.lamp.z);
  stepNight(scene,[{holdUse:true},{holdUse:true}],delta);
  assert.equal(scene.progress,2);
});

test('quay moth telegraphs a dive and only knocks players back on the crate route',()=>{
  const scene=newNight(2);
  scene.progress=4;scene.time=3.2;
  place(scene.players[0],32.6,2.1);scene.players[0].y=.55;
  place(scene.players[1],32.6,-3);
  stepNight(scene,[],delta);
  assert.equal(scene.players[0].x,28);
  assert.equal(scene.players[1].x,32.6);
  assert.equal(scene.progress,4);
});


function finishMarketFight(scene){
  const fight=scene.market.devourer;
  const [bait,operator=bait]=scene.players;
  for(const [i,[x,z]] of [[49,0],[51,-1.4],[49,0]].entries()){
    place(bait,x,z);stepNight(scene,[],delta);
    assert.equal(fight.phase,'inhale');
    place(bait,46,0);place(operator,47.5,2.8);
    for(let tick=0;tick<270;tick++)stepNight(scene,[],delta);
    assert.equal(fight.phase,'dazed');
    stepNight(scene,scene.players.map(cat=>({use:cat===operator})),delta);
    assert.equal(fight.freed,i+1);
    for(let tick=0;tick<150;tick++)stepNight(scene,[],delta);
  }
  assert.equal(scene.progress,7);
}

test('lantern charge locks aim, bumps a stationary cat and leaves the round retryable',()=>{
  const scene=newNight(1,{marketStage:6}),cat=scene.players[0];
  place(cat,49,0);
  for(let tick=0;tick<300;tick++)stepNight(scene,[],delta);
  assert.equal(scene.market.devourer.freed,0);
  assert.equal(cat.x,47);
  assert.equal(nightCheckpoint(scene).marketStage,6);
  for(let tick=0;tick<180;tick++)stepNight(scene,[],delta);
  finishMarketFight(scene);
  assert.equal(newNight(1,nightCheckpoint(scene)).progress,7);
});


test('metro catch requires the moving last car and the co-op signal; a missed loop is retryable',()=>{
  const scene=newNight(2,{district:1}),m=scene.metro;
  place(scene.players[0],25,0);m.rear=25;
  stepNight(scene,[{use:true},{}],delta);assert.equal(m.stage,0);
  m.rear=34;stepNight(scene,[{use:true},{holdUse:true}],delta);assert.equal(m.stage,0);
  m.rear=36;stepNight(scene,[],delta);assert.equal(m.retry,true);assert.equal(scene.players[0].x,2);
  m.rear=25;place(scene.players[0],25,0);
  stepNight(scene,[{use:true},{holdUse:true}],delta);
  assert.equal(m.stage,1);assert.equal(nightCheckpoint(scene).metroStage,1);
});

for(const count of [1,2])test('metro battery and attack windows for '+count+' player(s)',()=>{
  const scene=newNight(count,{district:1,metroStage:1}),m=scene.metro,p=scene.players[0];
  m.clock=1.6;place(p,26,0);stepNight(scene,[],delta);assert.equal(p.hearts,2);
  m.clock=1.45;m.turn=1;m.target=26;p.hurt=0;place(p,28,0);
  stepNight(scene,[],delta);assert.equal(p.hearts,2);
  place(p,29,0);m.clock=2.5;
  if(count===2){stepNight(scene,[{attack:true}],delta);assert.equal(m.hp,3);}
  for(let i=0;i<3;i++){
    m.clock=2.5;m.discharged=false;
    stepNight(scene,[{attack:true},{holdUse:true}],delta);
    assert.equal(m.hp,2-i);
  }
  const restored=newNight(count,nightCheckpoint(scene));assert.equal(restored.metro.stage,2);
  restored.players.forEach(cat=>place(cat,30,0));
  assert.equal(stepNight(restored,[{use:true}],delta),true);finishPassage(restored);assert.equal(restored.district,2);
});


test('pump pressure and crocodile co-op interlock require the correct windows and both wheels',()=>{
  const s=newNight(2,{district:3,pumpStage:1}),[a,b]=s.players;
  place(a,23,-3);place(b,12,3);
  stepNight(s,[{use:true},{}],delta);assert.equal(s.progress,1);
  stepNight(s,[{use:true},{holdUse:true}],delta);assert.equal(s.progress,3);
  s.time=.3;useAt(s,34,3);assert.equal(s.progress,3);
  s.time=2;useAt(s,34,3);useAt(s,45,0);assert.equal(s.progress,5);
  s.hydro.clock=3;stepNight(s,[{holdUse:true}],delta);assert.equal(s.hydro.hp,3);
  stepNight(s,[{holdUse:true},{holdUse:true}],delta);assert.equal(s.hydro.hp,2);
  stepNight(s,[{holdUse:true},{holdUse:true}],delta);assert.equal(s.hydro.hp,2);
  const save=nightCheckpoint(s);assert.equal(newNight(2,save).progress,5);
});

test('late echoes, protection and the start of a fight survive reload for two players',()=>{
  const scene=newNight(2,{district:5});
  for(const [index,point] of nightEchoes(scene).entries()){
    const cat=scene.players[index%2];
    place(cat,point.x,point.z);
    cat.y=point.y-.55;
    assert.equal(stepNight(scene,[],delta),true);
  }
  assert.deepEqual(scene.echoes,[0,1,2]);
  assert.ok(scene.players.every(cat=>cat.ward));
  useAt(scene,7);useAt(scene,26);
  const resumed=newNight(2,nightCheckpoint(scene));
  assert.equal(resumed.boss.kind,'kiteguard');
  assert.equal(nightEchoes(resumed).length,0);
  resumed.boss.clock=1.22;
  place(resumed.players[1],31,0);
  stepNight(resumed,[],delta);
  assert.equal(resumed.players[0].hearts,3);
  assert.deepEqual(newNight(2,nightCheckpoint(resumed)).players.map(p=>p.ward),[false,true]);
});

test('factory crossfire and crown double strike share targets with the renderer',()=>{
  for(const district of [7,8]){
    const late={district,progress:district===7?3:0,fight:2};
    const scene=newNight(1,{district,late});
    const zones=nightThreats(scene.boss);
    assert.equal(zones.length,2);
    const second=zones[1];
    place(scene.players[0],district===7?25:second.x,second.z);
    scene.boss.clock=1.22;
    stepNight(scene,[],delta);
    assert.equal(scene.players[0].hearts,2);
    assert.equal(newNight(1,nightCheckpoint(scene)).boss.phase,2);
  }
});

test('all twelve echoes unlock the additional farewell in either ending',()=>{
  const echoes=Array.from({length:12},(_,i)=>i);
  for(const ending of ['restore','dawn']){
    const scene=newNight(1,{district:8,ending,echoes:[...echoes,4,-1,12]});
    assert.deepEqual(scene.echoes,echoes);
    assert.match(nightHint(scene),/Заря выходит/);
    assert.deepEqual(nightEchoes(newNightTrial(1,5)),[]);
  }
});

test('courier deadline resets both players and the prism needs uninterrupted focus',()=>{
  const courier=newNight(2,{district:2,passageFor:2});
  place(courier.players[0],7.68,3);
  stepNight(courier,[],delta);
  assert.equal(courier.stamps,1);
  place(courier.players[0],10,0);
  for(let i=0;i<490;i++)stepNight(courier,[],delta);
  assert.equal(courier.stamps,0);
  const optics=newNight(1,{district:6,passageFor:6});
  place(optics.players[0],6.4,-3);
  for(let i=0;i<90;i++)stepNight(optics,[],delta);
  stepNight(optics,[{right:true}],delta);
  for(let i=0;i<60;i++)stepNight(optics,[],delta);
  assert.equal(optics.stamps,0);
});
