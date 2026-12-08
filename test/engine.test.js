import {districtLayout,hazardPhase,secretLayout} from '../src/districts.js';
import {caseMarker,endingText,validTheory} from '../src/story.js';
import {assignPads,mapPad,readPads} from '../src/gamepad.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ARENA_FLAG,defaultSave,END,FLOOR,LEVELS,loadSave,persist,SKINS} from '../src/data.js';
import {createGame,crumbleState,platformY,step} from '../src/engine.js';
const delta=1/120;
function run(game,seconds,inputs=[]){for(let tick=0;tick<Math.round(seconds/delta);tick++)step(game,inputs,delta);}
function at(player,x,y=FLOOR){Object.assign(player,{x,y,vx:0,vy:0,grounded:y===FLOOR,jumps:0,inv:2});}

test('platform landing, double jump, sprint and pickups',()=>{
  const game=createGame(defaultSave()),[cat]=game.players;
  run(game,.35,[{right:true}]);assert.ok(game.snacks>=1);
  step(game,[{jump:true}],delta);run(game,.15,[{right:true}]);assert.ok(cat.y<FLOOR);
  step(game,[{jump:true}],delta);assert.equal(cat.jumps,2);step(game,[{jump:true}],delta);assert.equal(cat.jumps,2);
  const before=cat.x;step(game,[{dash:true}],delta);run(game,.15);assert.ok(cat.x-before>92);
  run(game,1);assert.ok(cat.grounded);assert.ok(cat.y<=FLOOR);
});
test('the note and correct action reveal the park passage; the chest unlocks the skin',()=>{
  const game=createGame(defaultSave());const [cat]=game.players;
  at(cat,game.layout.door);step(game,[{use:true}],delta);assert.equal(game.room,null);assert.deepEqual(game.save.huntOpened,[]);
  run(game,.25);at(cat,game.hunt.note.x);step(game,[{use:true}],delta);assert.deepEqual(game.save.huntNotes,[0]);
  game.save.huntSolved.push(0);run(game,.25);at(cat,game.layout.door);step(game,[{use:true}],delta);assert.deepEqual(game.save.huntOpened,[]);
  step(game,[{attack:true}],delta);assert.deepEqual(game.save.huntOpened,[0]);assert.equal(game.room,null);
  run(game,.25);at(cat,game.layout.door);step(game,[{use:true}],delta);assert.ok(game.room);
  at(game.players[0],478,341);step(game,[{use:true}],delta);assert.deepEqual(game.save.secrets,[0]);assert.ok(game.save.unlocked.includes(2));
  run(game,.25);at(game.players[0],87);step(game,[{use:true}],delta);assert.equal(game.room,null);assert.equal(game.players[0],cat);
});
test('solo action opens the gate; co-op requires distinct players and supports revival',()=>{
  const solo=createGame(defaultSave());at(solo.players[0],solo.layout.plates[0]);step(solo,[{use:true}],delta);assert.ok(solo.gate);
  const game=createGame(defaultSave(),2),[first,second]=game.players;
  at(first,game.layout.plates[0]);step(game,[],delta);assert.equal(game.gate,false);
  at(second,game.layout.plates[1]);step(game,[],delta);assert.ok(game.gate);
  at(second,first.x+35);second.hp=0;second.down=5;step(game,[{use:true},{}],delta);assert.equal(second.hp,5);
});
test('co-op boost and checkpoint survive a fall',()=>{
  const game=createGame(defaultSave(),2),[first,second]=game.players;
  at(first,1420);at(second,1460);step(game,[{use:true},{}],delta);assert.ok(second.vy<-500);assert.equal(game.checkpoint,1410);
  at(first,990,660);step(game,[],delta);assert.equal(first.x,1410);
});
for(const [index,level] of LEVELS.entries()){
  if(!level.boss)continue;
  test(`${level.boss}: warns, takes damage and clears`,()=>{
    const save=defaultSave(),game=createGame(save,1,index,false,'arena'),[cat]=game.players,boss=game.boss;
    at(cat,ARENA_FLAG+180);step(game,[],delta);assert.ok(boss.active);
    run(game,index===8?4.6:1.9);assert.ok(game.events.some(event=>event.type==='warn'));
    assert.ok(!boss.open);const guardedHp=boss.hp;
    at(cat,boss.x-65);step(game,[{attack:true}],delta);assert.equal(boss.hp,guardedHp);
    for(let count=0;count<120&&!boss.dead;count++){
      at(cat,boss.x-65);cat.face=1;run(game,.37,[{attack:true,special:true}]);
      if(index===8&&boss.phase===2&&!boss.dead)assert.equal(save.win,false);
    }
    assert.ok(boss.dead);assert.ok(save.bosses.includes(index));
    if(index===8){assert.equal(boss.phase,2);assert.ok(game.events.some(event=>event.type==='phase'));assert.ok(save.unlocked.includes(9));assert.ok(save.win);}
    else{at(cat,END);step(game,[{use:true}],delta);assert.ok(game.exit);}
  });
}
test('free exploration, skin-gated secrets, save round trip',()=>{
  const save=defaultSave();const game=createGame(save,2,8,true);
  assert.equal(game.boss,null);assert.ok(game.gate);assert.equal(SKINS.length,10);
  save.huntSolved.push(8);at(game.players[1],game.layout.door);step(game,[{},{special:true}],delta);assert.deepEqual(save.huntOpened,[]);
  save.skins[0]=9;run(game,1.15);at(game.players[1],game.layout.door);step(game,[{},{special:true}],delta);step(game,[{},{use:true}],delta);assert.ok(game.room);
  const store=new Map();const storage={setItem:(key,value)=>store.set(key,value),getItem:key=>store.get(key)};
  assert.ok(persist(storage,save));assert.deepEqual(loadSave(storage),save);assert.deepEqual(loadSave(null),defaultSave());
});
test('circuit gate requires both persistent team relays and old saves start before it',()=>{
  for(const count of [1,2])for(let index=0;index<LEVELS.length;index++){
    const game=createGame(defaultSave(),count,index,false,true),[first,second=first]=game.players;
    assert.equal(game.checkpoint,1410);assert.equal(game.relays.size,0);
    at(first,2790);run(game,.3,[{right:true}]);assert.equal(first.x,2790);
    at(first,2110);step(game,[{use:true}],delta);assert.equal(game.relays.size,1);
    run(game,.3);at(second,2770);step(game,count===2?[{},{use:true}]:[{use:true}],delta);assert.equal(game.relays.size,2);
    at(first,ARENA_FLAG);step(game,[],delta);assert.equal(game.checkpoint,ARENA_FLAG);
    assert.equal(createGame(game.save,count,index,false,'arena').relays.size,2);
  }
});
test('unstable ledges fall after warning and reform for both players',()=>{
  const game=createGame(defaultSave(),2,0,false,true),[cat]=game.players,ledge=game.layout.platforms.find(surface=>surface.crumble);
  at(cat,ledge.x+30,ledge.y);step(game,[],delta);assert.equal(crumbleState(game,ledge),'shaking');
  run(game,.6);assert.equal(crumbleState(game,ledge),'gone');assert.ok(cat.y>ledge.y);
  run(game,2.4);assert.equal(crumbleState(game,ledge),'solid');
});
test('all nine new routes can be crossed from the middle flag with ordinary input',()=>{
  for(let index=0;index<LEVELS.length;index++){
    const game=createGame(defaultSave(),1,index,false,true),[cat]=game.players;
    function move(target,jumpAt=Infinity){
      let firstJump=-Infinity;
      for(let frame=0;frame<1000;frame++){
        const distance=target-cat.x;
        if(Math.abs(distance)<5&&cat.grounded)return;
        const fromBank=cat.x>=jumpAt&&cat.grounded&&frame-firstJump>100;
        if(fromBank)firstJump=frame;
        step(game,[{right:distance>5,left:distance< -5,jump:fromBank||frame===firstJump+25}],delta);
      }
      assert.fail(`Route ${index+1} cannot reach ${target}`);
    }
    move(2110,1665);step(game,[{use:true}],delta);
    move(2495,2120);move(2770,2500);step(game,[{use:true}],delta);
    move(2910);assert.equal(game.checkpoint,ARENA_FLAG);assert.equal(game.relays.size,2);
  }
});
test('spring resets the jump budget and airborne dash requires a landing to recharge',()=>{
  const game=createGame(defaultSave(),1,2,false,true),[cat]=game.players;
  at(cat,game.layout.springs[0]);step(game,[],delta);assert.ok(cat.vy<-700);
  run(game,.12);
  step(game,[{dash:true}],delta);assert.equal(cat.airDash,true);assert.equal(cat.vy,0);
  run(game,.39);assert.ok(!cat.grounded);assert.equal(cat.dash,0);
  step(game,[{dash:true}],delta);assert.equal(cat.dash,0);
  at(cat,1580);step(game,[],delta);assert.equal(cat.airDash,false);
});

test('all checkpoint spawn positions are outside hazards',()=>{
  for(const index of LEVELS.keys()){
    const game=createGame(defaultSave(),2,index,false,true);
    for(const player of game.players)assert.ok(game.layout.hazards.every(hazard=>player.x<hazard.x||player.x>hazard.x+hazard.w));
    run(game,2);assert.ok(game.players.every(player=>player.hp===5));
  }
});


test('museum evidence and a valid deduction are required for the factory exit',()=>{
  const save=defaultSave(),game=createGame(save,1,6,false,true),[cat]=game.players;
  at(cat,caseMarker(6));step(game,[{use:true}],delta);assert.deepEqual(save.evidence,[6]);
  at(cat,END);run(game,.3);step(game,[{use:true}],delta);assert.equal(game.exit,false);assert.ok(game.events.some(event=>event.type==='deduction'));
  assert.equal(validTheory(0),false);assert.equal(validTheory(2),false);save.deduced=validTheory(1);
  run(game,.3);step(game,[{use:true}],delta);assert.ok(game.exit);assert.notEqual(endingText('restore'),endingText('dawn'));
});

test('Xbox standard layout recognizes the left stick, face buttons, Menu and View',()=>{
  const pad={connected:true,axes:[-.65,.6],buttons:Array.from({length:16},(_,index)=>({pressed:[0,1,2,3,5,8,9].includes(index)}))};
  assert.deepEqual(readPads({getGamepads:()=>[null,{connected:false},pad]}),[pad]);
  assert.deepEqual(mapPad(pad),{left:true,right:false,jump:true,use:true,attack:true,special:true,dash:true,pause:true,journal:true,up:false,down:true});
  assert.equal(mapPad({axes:[.1]}).right,false);
});

test('Xbox controller slots stay stable across disconnects and replacements',()=>{
  const first={index:1},second={index:3},replacement={index:0};
  assert.deepEqual(assignPads([first,second],[null,null]),[first,second]);
  assert.deepEqual(assignPads([second],[1,3]),[null,second]);
  assert.deepEqual(assignPads([replacement,second],[null,3]),[replacement,second]);
  assert.deepEqual(assignPads([first,second],[null,3]),[first,second]);
  assert.deepEqual(assignPads([replacement,first,second],[1,3]),[first,second]);
});


test('districts have different routes and every door, switch and checkpoint has a surface',()=>{
  const layouts=LEVELS.map((_,index)=>districtLayout(index));
  assert.equal(new Set(layouts.map(layout=>layout.mechanic)).size,9);
  assert.equal(new Set(layouts.map(layout=>JSON.stringify(layout.platforms))).size,9);
  assert.equal(new Set(layouts.map(layout=>layout.door)).size,9);
  for(const layout of layouts){
    const supported=(x,y)=>layout.platforms.some(surface=>surface.y===y&&x>=surface.x&&x<=surface.x+surface.w);
    assert.ok(supported(layout.door,FLOOR));assert.ok(supported(1410,FLOOR));
    assert.ok(layout.switches.every(point=>supported(point.x,point.y)));
  }
});

test('train signals warn before damage; museum scanners are escapable by jumping',()=>{
  for(const chapter of [1,6]){
    const game=createGame(defaultSave(),1,chapter);const [cat]=game.players,[hazard]=game.layout.hazards;
    const midpoint=hazard.x+hazard.w*.5;
    assert.equal(hazardPhase(hazard,hazard.period*.66-hazard.offset),'warning');
    game.time=hazard.period*.64-hazard.offset;at(cat,midpoint);cat.inv=0;run(game,.15);assert.equal(cat.hp,5);
    game.time=hazard.period*.88-hazard.offset;at(cat,midpoint);cat.inv=0;step(game,[],delta);assert.equal(cat.hp,4);
    at(cat,midpoint,FLOOR-72);cat.inv=0;step(game,[],delta);assert.equal(cat.hp,4);
  }
});

test('updraft, current, and lift change how you cross a district',()=>{
  const sewer=createGame(defaultSave(),1,3),[swimmer]=sewer.players;at(swimmer,250);run(sewer,.25);assert.ok(swimmer.x>270);
  const roof=createGame(defaultSave(),1,5),[jumper]=roof.players;at(jumper,416);run(roof,.22);assert.ok(jumper.y<402);
  const bridge=createGame(defaultSave(),1,4),[rider]=bridge.players,lift=bridge.layout.platforms.find(surface=>surface.lift);
  const startY=platformY(lift,0);at(rider,lift.x+60,startY);rider.ride=lift;run(bridge,.4);
  assert.notEqual(rider.y,startY);assert.equal(rider.ride,lift);
});

test('mixed-up signs reset just the code; factory switches latch independently',()=>{
  for(const chapter of [2,7]){
    const game=createGame(defaultSave(),2,chapter),[first,second]=game.players;
    const press=(id,index)=>{const point=game.layout.switches[index];at(game.players[id],point.x,point.y);run(game,.26);at(game.players[id],point.x,point.y);step(game,id?[{},{use:true}]:[{use:true},{}],delta);};
    press(0,0);assert.equal(game.gate,false);
    if(chapter===2){assert.deepEqual(game.switchProgress,[]);press(0,1);assert.deepEqual(game.switchProgress,[1]);press(1,0);press(0,2);}else{assert.deepEqual(game.switchProgress,[0]);press(1,1);}
    assert.ok(game.gate);assert.equal(first.hp,5);assert.equal(second.hp,5);
  }
});

for(const [chapter,level] of LEVELS.entries())test(`secret reward is earned: ${level.name}`,()=>{
  const save=defaultSave();if(level.requires!==undefined)save.skins[0]=level.requires;
  const game=createGame(save,1,chapter,true),[outside]=game.players;
  at(outside,game.hunt.note.x);step(game,[{use:true}],delta);assert.deepEqual(save.huntNotes,[chapter]);
  save.huntSolved.push(chapter);run(game,.25);at(outside,game.layout.door);step(game,[{[game.hunt.action]:true}],delta);assert.deepEqual(save.huntOpened,[chapter]);
  run(game,.25);at(outside,game.layout.door);step(game,[{use:true}],delta);
  const room=game.room,layout=secretLayout(chapter),[explorer]=game.players;
  assert.ok(room);at(explorer,layout.chest.x,layout.chest.y);step(game,[{use:true}],delta);
  if(layout.kind!=='climb')assert.equal(room.got,false);
  const indices=layout.order||layout.nodes.map((_,index)=>index);
  for(const index of indices){const point=layout.nodes[index];run(game,.33);at(explorer,point.x,point.y);step(game,[layout.kind==='collect'?{}:layout.kind==='break'?{attack:true}:{use:true}],delta);}
  run(game,.33);at(explorer,layout.chest.x,layout.chest.y);step(game,[{use:true}],delta);
  assert.ok(room.got);assert.deepEqual(save.secrets,[chapter]);
});

test('bridge cache requires both players to weigh down their own platforms',()=>{
  const game=createGame(defaultSave(),2,4,true);game.save.huntOpened.push(4);at(game.players[0],game.layout.door);step(game,[{use:true}],delta);
  at(game.players[0],305);step(game,[{use:true}],delta);assert.equal(game.room.ready,false);
  at(game.players[1],534);step(game,[],delta);assert.equal(game.room.ready,true);
});




test('district radio beacons share progress and heal the team once',()=>{
  for(let index=0;index<LEVELS.length;index++){
    const game=createGame(defaultSave(),2,index);
    const beacons=game.layout.snacks.filter(item=>item.beacon);
    assert.equal(beacons.length,3);
    game.players[0].hp=2;
    beacons.forEach((item,i)=>{
      at(game.players[i%2],item.x,item.y+26);
      step(game,[],delta);
    });
    step(game,[],delta);
    assert.equal(game.beacons,3);
    assert.deepEqual(game.players.map(cat=>cat.hp),[3,5]);
    assert.equal(game.events.filter(event=>event.type==='broadcast'&&event.text).length,1);
  }
});
