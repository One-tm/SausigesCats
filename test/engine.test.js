import {districtLayout,hazardPhase,lidRaised,secretLayout} from '../src/districts.js';
import {SUN_CIRCUITS,darkCircuit,flipLights,MORNING,storyEcho,storyEpilogue,caseMarker,endingText,validTheory} from '../src/story.js';
import {assignPads,mapPad,readPads} from '../src/gamepad.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ARENA_FLAG,COURT_SKINS,defaultSave,END,FLOOR,GEAR,LEVELS,loadSave,persist,SKINS} from '../src/data.js';
import {basketRim} from '../src/combat.js';
import {choosePlan,createGame,crumbleState,enterVertical,platformY,step} from '../src/engine.js';
import {VERTICAL_LEVELS} from '../src/vertical.js';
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
  const {nodes,chest}=game.room.layout;
  for(const [index,pot] of nodes.entries()){
    while(!lidRaised(game.time+delta,index)||game.players[0].hit>0)step(game,[],delta);
    at(game.players[0],pot.x,pot.y);step(game,[{attack:true}],delta);
  }
  at(game.players[0],chest.x,chest.y);step(game,[{use:true}],delta);assert.deepEqual(game.save.secrets,[0]);assert.ok(game.save.unlocked.includes(2));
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
const arenaCases=[
  [0,'pastry',({game,cat,boss})=>{
    while(!boss.dead){
      if(boss.reveal>0){at(cat,boss.x-42);cat.hit=0;step(game,[{attack:true}],delta);continue;}
      const pie=game.shots.find(shot=>shot.kind==='pastry'&&shot.warning<=0);
      if(pie){at(cat,pie.x-45);cat.hit=0;step(game,[{attack:true}],delta);}
      else at(cat,boss.x-155);
      run(game,.18);
      assert.ok(game.time<15,'the pan must take damage from reflected pies');
    }
  }],
  [1,'magnet',({game,cat,boss})=>{
    for(const cell of boss.props){at(cat,cell.x-65,cell.y+34);cat.face=1;cat.special=0;run(game,.13,[{special:true}]);assert.ok(cell.done);}
  }],
  [2,'feather',({game,cat,boss})=>{
    for(let strike=0;strike<3;strike++){at(cat,boss.x,boss.y-58);cat.vy=220;step(game,[],delta);run(game,.2);}
  }],
  [3,'flood',({game,cat,boss})=>{
    for(const valve of boss.props){at(cat,valve.x);step(game,[{use:true}],delta);run(game,.25);assert.ok(valve.done);}
  }],
  [4,'charge',({game,cat,boss})=>{
    assert.ok(boss.charge);run(game,1.3);assert.ok(boss.props[0].done);
    at(cat,3540);run(game,3.8);assert.ok(boss.props[1].done);
  }],
  [5,'wisp',({game,cat,boss})=>{
    at(cat,boss.props[0].x);step(game,[{use:true}],delta);assert.ok(boss.reveal>0);
    for(let strike=0;strike<3;strike++){at(cat,boss.x-50);run(game,.35,[{attack:true}]);}
  }],
  [8,'crownRay',({game,cat,boss})=>{
    for(let strike=0;strike<10&&boss.phase===1;strike++){at(cat,boss.x-58);run(game,.35,[{attack:true}]);}
    assert.equal(boss.phase,2);assert.equal(game.save.win,false);
    run(game,1.7);at(cat,boss.x-50);step(game,[{attack:true}],delta);assert.equal(boss.hp,3);
    for(const rune of boss.props){at(cat,rune.x);step(game,[{use:true}],delta);run(game,.25);assert.ok(rune.done);}
  }]
];
for(const [index,attack,win] of arenaCases){
  test(`${LEVELS[index].boss}: ${attack} and its own victory condition`,()=>{
    const game=createGame(defaultSave(),1,index,false,'arena'),[cat]=game.players,{boss}=game;
    at(cat,3025);run(game,index===8?4.65:1.9);
    assert.ok(attack==='charge'?boss.charge:game.shots.some(shot=>shot.kind===attack));
    if(index!==8){at(cat,boss.x-50);step(game,[{attack:true}],delta);assert.equal(boss.hp,boss.max);}
    win({game,cat,boss});assert.ok(boss.dead);assert.ok(game.save.bosses.includes(index));
    if(index===8)assert.ok(game.save.win&&game.save.unlocked.includes(9));
    else{at(cat,END);run(game,.26);step(game,[{use:true}],delta);assert.ok(game.exit);}
  });
}
test('ordinary enemies patrol every district and can be stomped or shot',()=>{
  for(const index of LEVELS.keys())assert.equal(createGame(defaultSave(),1,index).enemies.length,3);
  const game=createGame(defaultSave()),[cat]=game.players,[walker,flier]=game.enemies;
  at(cat,walker.x,FLOOR-29);cat.vy=150;step(game,[],delta);
  assert.equal(walker.hp,0);assert.ok(cat.vy<0);assert.equal(game.snacks,1);
  at(cat,flier.x-47,flier.y+19);run(game,.10,[{special:true}]);assert.equal(flier.hp,0);
});
test('the park and bridge detours rejoin the second relay',()=>{
  for(const index of [0,4]){
    const game=createGame(defaultSave(),1,index,false,true),[streetCat]=game.players;
    at(streetCat,1600);step(game,[{use:true}],delta);
    const [cat]=game.players;
    const tick=input=>step(game,[input],delta);
    const steer=target=>({right:target-cat.x>2,left:cat.x-target>2});
    function walk(target,limit=260){
      for(let frame=0;frame<limit;frame++){
        const distance=Math.abs(target-cat.x);tick(steer(target));
        if(distance<3&&cat.grounded)break;
      }
    }
    if(game.branch.down){
      walk(285,120);walk(410,120);walk(340);tick({use:true});
      walk(450,66);walk(420);tick({use:true});
      assert.deepEqual(game.room.progress,[0,1]);walk(630);tick({use:true});
    }else{
      for(const [target,bank] of [[315,218],[455,340],[289,420],[446,310],[588,460],[447,575],[607,477]]){
        walk(bank);
        for(let frame=0;frame<104;frame++)tick({...steer(target),jump:frame===0||frame===32});
        tick({use:true});
      }
    }
    assert.equal(game.room,null);assert.ok(game.branchCleared);assert.equal(streetCat.x,2390);
    assert.deepEqual([...game.relays],[0]);assert.equal(game.snacks,5);
  }
});
test('all eight vertical itineraries are playable with ordinary movement and inputs',()=>{
  for(const index of [3,5])for(const first of [0,1])for(const second of [0,1]){
    const game=createGame(defaultSave(),1,index,false,true);
    assert.ok(enterVertical(game));
    for(let section=0;section<4;section++){
      const {layout}=game.room,[cat]=game.players;
      const exit=layout.exits[section===0?first:section===1?second:0];
      const tick=input=>step(game,[input],delta);
      const steer=x=>({right:x-cat.x>2,left:cat.x-x>2});
      const walk=x=>{
        for(let frame=0;frame<450;frame++){
          const gap=Math.abs(cat.x-x);tick(steer(x));if(gap<3&&cat.grounded)break;
        }
      };
      if(layout.down){
        walk(layout.flag.x);walk(Math.max(405,layout.platforms.at(-1).x+26));
      }else{
        for(const [stepIndex,surface] of layout.platforms.entries()){
          if(!stepIndex)continue;
          const goal=stepIndex===3?layout.flag.x:stepIndex===layout.platforms.length-1?Math.max(401,Math.min(450,exit.x)):surface.x+surface.w/2;
          for(let frame=0;frame<145;frame++){
            tick({...steer(goal),jump:frame===0||frame===30});
            if(frame>32&&cat.grounded&&Math.abs(cat.y-surface.y)<35&&Math.abs(cat.x-goal)<7)break;
          }
        }
      }
      assert.ok(game.room.flag,`${layout.id}: checkpoint reachable`);
      walk(exit.x);tick({use:true});
      assert.equal(game.room?.layout.id??null,exit.next,`${layout.id}: selected exit reachable`);
    }
    assert.ok(game.branchCleared);assert.equal(game.players[0].x,2390);assert.deepEqual([...game.relays],[0]);
  }
});
test('six hidden vaults require clues, unlock actions, and the room puzzle',()=>{
  for(const [index,level] of Object.entries(VERTICAL_LEVELS))for(const stage of level.sections.filter(item=>item.secret)){
    const save=defaultSave(),game=createGame(save,2,Number(index),false,true);
    enterVertical(game,{section:stage.id,flag:true});
    const room=game.room,[cat]=game.players,{secret}=room.layout;
    const act=(x,y,input)=>{at(cat,x,y);cat.hit=cat.mo=0;step(game,[input,{}],delta);};
    act(secret.door.x,secret.door.y,{[secret.action]:true});assert.equal(room.opened,false);
    act(secret.clue.x,secret.clue.y,{use:true});assert.deepEqual(save.verticalClues,[secret.id]);
    act(secret.door.x,secret.door.y,{[secret.action]:true});assert.ok(room.opened);
    act(secret.door.x,secret.door.y,{use:true});assert.equal(game.room.layout.kind,'vault');
    const vault=game.room,[first,second]=game.players;
    const interact=(cat,point,input,vy=0)=>{
      at(cat,point.x,point.y);cat.hit=cat.mo=0;cat.vy=vy;step(game,cat.id?[{},input]:[input,{}],delta);
    };
    interact(first,vault.layout.chest,{use:true});assert.deepEqual(save.verticalRelics,[]);
    if(vault.layout.order){
      interact(first,vault.layout.nodes[2],{use:true});assert.equal(vault.progress.length,0);
    }
    for(const [position,node] of (vault.layout.order||[0,1,2]).entries()){
      const task=vault.layout.task;
      interact(position===1?second:first,vault.layout.nodes[node],{[task]:true});
    }
    assert.ok(vault.ready);interact(first,vault.layout.chest,{use:true});
    assert.deepEqual(save.verticalRelics,[secret.id]);assert.equal(game.snacks,20);
    interact(second,vault.layout.chest,{use:true});assert.equal(game.snacks,20);
    interact(first,{x:87,y:FLOOR},{use:true});assert.equal(game.room,room);assert.equal(game.players[0],cat);
  }
});
test('vertical checkpoints resume a chosen section, preserve the team and reject unknown sections',()=>{
  const game=createGame(defaultSave(),2,5,false,true);
  const original=game.players;
  assert.equal(enterVertical(game,{section:'no-such-section'}),false);assert.equal(game.room,null);
  assert.ok(enterVertical(game,{section:'ventilation',flag:true}));
  const {flag}=game.room.layout;
  assert.equal(game.players[0].y,flag.y);assert.equal(game.players[1].x,flag.x+40);
  const [cat]=game.players;cat.x=960;cat.y=game.room.layout.bottom+5;
  step(game,[],delta);assert.equal(cat.x,flag.x);assert.equal(cat.y,flag.y);
  const {start}=game.room.layout;at(cat,start.x,start.y);cat.mo=0;step(game,[{use:true}],delta);
  assert.equal(game.room,null);assert.equal(game.players,original);assert.equal(game.relays.size,0);
});
test('free exploration, skin-gated secrets, save round trip',()=>{
  const save=defaultSave();const game=createGame(save,2,8,true);
  assert.equal(game.boss,null);assert.ok(game.gate);assert.equal(SKINS.length,14);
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
        step(game,[{right:distance>5,left:distance< -5,jump:fromBank||frame===firstJump+25,attack:true,special:true}],delta);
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
  at(cat,game.boss.props[0].x);run(game,1.4);
  at(cat,game.boss.props[1].x);step(game,[{jump:true}],delta);run(game,.81);assert.equal(game.boss.hp,3);
  for(const tile of game.boss.props){
    at(cat,tile.x);step(game,[{jump:true}],delta);run(game,.81);assert.equal(tile.done,true);
  }
  at(cat,END);run(game,.3);step(game,[{use:true}],delta);assert.equal(game.exit,false);assert.ok(game.events.some(event=>event.type==='deduction'));
  assert.equal(validTheory(0),false);assert.equal(validTheory(2),false);save.deduced=validTheory(1);
  run(game,.3);step(game,[{use:true}],delta);assert.ok(game.exit);assert.notEqual(endingText('restore'),endingText('dawn'));
});

for(const count of [1,2])test(`basketball: ${count} players catch, jump and score on three rim heights`,()=>{
  const save=defaultSave(),game=createGame(save,count,7,false,'arena'),{boss}=game;
  for(const player of game.players)at(player,3180);
  const input=(player,action)=>game.players.map(other=>other===player?{[action]:true}:{});
  run(game,3.8);
  for(let round=0;round<3;round++){
    const player=game.players[round%count],press=action=>step(game,input(player,action),delta);
    assert.ok(boss.ball&&boss.ball.owner==null);
    press('use');assert.equal(boss.ball.owner,player.id);run(game,.25);
    if(count===2){
      const partner=game.players[1-player.id];at(partner,3060);step(game,input(partner,'use'),delta);
      assert.equal(boss.ball.owner,player.id);at(partner,3180);
    }
    if(round){
      press('use');assert.equal(boss.ball.owner,player.id);run(game,.25);
      const before=basketRim(boss);press('jump');run(game,.32);
      if(round===2){assert.notEqual(basketRim(boss).x,before.x);press('jump');run(game,.21);}
    }
    press('use');assert.equal(boss.ball.shot.kind,'rim');run(game,2.7);assert.equal(boss.hp,2-round);
  }
  assert.ok(boss.dead);assert.deepEqual(save.unlocked.slice(-2),COURT_SKINS);assert.ok(save.gearFound.includes('ball'));assert.deepEqual(save.skins,[0,1]);
});

test('a paw throw at the basketball boss freezes the moving rim, and losing the carrier serves a new ball',()=>{
  const game=createGame(defaultSave(),2,7,false,'arena'),{boss}=game,[first,second]=game.players;
  at(first,3310);at(second,3310);run(game,3.8);
  boss.hp=1;step(game,[{}, {use:true}],delta);assert.equal(boss.ball.owner,1);
  step(game,[{}, {attack:true}],delta);run(game,.48);assert.equal(boss.hp,1);const rim=basketRim(boss);run(game,2.2);assert.deepEqual(basketRim(boss),rim);
  step(game,[{use:true}],delta);assert.equal(boss.ball.owner,0);at(first,2910);run(game,.65);assert.ok(boss.ball&&boss.ball.owner==null);
  assert.equal(second.hp,5);
});

test('equipment pickups persist, both default powers differ and the ball hits a patrol',()=>{
  const save=defaultSave(),game=createGame(save,2),[first,second]=game.players;
  at(first,GEAR.tie.x);step(game,[],delta);assert.deepEqual(save.gearFound,['tie']);
  step(game,[{special:true},{special:true}],delta);
  assert.equal(game.shots.filter(shot=>shot.friendly).length,3);assert.ok(game.shots.some(shot=>shot.kind==='starSplit'&&shot.vy<0));
  const equipped=createGame(save,1,7),[cat]=equipped.players,[walker]=equipped.enemies;
  at(cat,GEAR.ball.x);step(equipped,[],delta);assert.ok(save.gearFound.includes('ball'));save.gear[0]={tie:'tie',weapon:'ball',charm:'spring'};
  at(cat,walker.x-136);walker.kind='sentry';walker.hp=1;step(equipped,[{special:true}],delta);run(equipped,.44);assert.equal(walker.hp,0);
  step(equipped,[{jump:true}],delta);assert.ok(cat.vy<-590);
  const storage={setItem(key,value){this.value=value;},getItem(){return this.value;}};persist(storage,save);assert.deepEqual(loadSave(storage).gear,save.gear);
});

test('equipment has reachable supports, the disc returns and the comet restores a spent dash',()=>{
  for(const item of Object.values(GEAR)){
    if(item.circuit||item.starter)continue;
    const point=item.cache?secretLayout(item.level).chest:item;
    const layout=item.cache?secretLayout(item.level):districtLayout(item.level);
    assert.ok(layout.platforms.some(surface=>surface.x<point.x&&surface.x+surface.w>point.x&&surface.y===(point.y??FLOOR)),item.name);
  }
  const save=defaultSave();save.gear[0]={weapon:'disc',charm:'comet'};
  const game=createGame(save),[cat]=game.players;
  step(game,[{special:true,jump:true}],delta);const disc=game.shots[0];assert.equal(disc.kind,'gearDisc');assert.ok(disc.vx>0);
  run(game,.17);step(game,[{dash:true}],delta);assert.ok(cat.airDash);run(game,.22);
  step(game,[{jump:true,dash:true}],delta);assert.ok(cat.airDash&&cat.dash>.3);
  run(game,.12);assert.ok(disc.vx<0);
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
  const indices=layout.kind==='scales'?[1,2,1,0]:layout.order||layout.nodes.map((_,index)=>index);
  for(const index of indices){
    const point=layout.nodes[index];run(game,.33);
    if(layout.kind==='kitchen'){
      while(lidRaised(game.time+delta,index))step(game,[],delta);
      at(explorer,point.x,point.y);step(game,[{attack:true}],delta);assert.ok(!room.progress.includes(index));
      while(!lidRaised(game.time+delta,index)||explorer.hit>0)step(game,[],delta);
    }
    at(explorer,point.x,point.y);step(game,[layout.kind==='collect'?{}:['break','kitchen'].includes(layout.kind)?{attack:true}:{use:true}],delta);
    if(layout.kind==='scales'&&room.weight===6)assert.equal(room.ready,false);
  }
  run(game,.33);at(explorer,layout.chest.x,layout.chest.y);step(game,[{use:true}],delta);
  assert.ok(room.got);assert.deepEqual(save.secrets,[chapter]);
  if(room.reward){assert.ok(save.gearFound.includes(room.reward));assert.equal(save.gear[0].weapon,room.reward);}
});

test('cream stops a charging courier and a partner can finish it with one paw',()=>{
  const game=createGame(defaultSave(),2,0,false,true),[first,second]=game.players;
  const courier=game.enemies.find(enemy=>enemy.kind==='courier');
  game.save.gear[0].weapon='siphon';
  at(first,courier.x-60);at(second,courier.x-35);run(game,.13,[{special:true},{}]);
  assert.ok(courier.cream>1);assert.equal(courier.hp,2);
  const clock=courier.clock;run(game,.25);assert.equal(clock,courier.clock);
  step(game,[{},{attack:true}],delta);assert.equal(courier.hp,0);
});

test('a ticket punches two targets once apiece',()=>{
  const game=createGame(defaultSave(),1,1),[cat]=game.players;
  const [first,second]=game.enemies.filter(enemy=>enemy.kind==='sentry');
  second.x=second.home=first.x+110;at(cat,first.x-64);
  game.save.gear[0].weapon='punch';step(game,[{special:true}],delta);run(game,.36);
  assert.deepEqual([first.hp,second.hp],[1,1]);
});

test('returning to a previously cleared baggage car grants the new weapon once and keeps equipped gear',()=>{
  const save=defaultSave();save.secrets.push(1);save.gearFound.push('disc');save.gear[0].weapon='disc';
  const game=createGame(save,1,1,true);
  const use=x=>{const cat=game.players[0];cat.mo=0;at(cat,x);step(game,[{use:true}],delta);};
  use(game.layout.door);assert.equal(game.room.got,false);
  use(245);use(593);use(677);
  assert.deepEqual(save.gearFound,['disc','punch']);assert.equal(save.gear[0].weapon,'disc');
  assert.equal(game.snacks,0);use(87);use(game.layout.door);assert.equal(game.room.got,true);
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
    assert.deepEqual(game.save.stations,[index]);
    assert.deepEqual(game.players.map(cat=>cat.hp),[3,5]);
    assert.equal(game.events.filter(event=>event.type==='broadcast'&&event.text).length,1);
  }
});

test('radio choices persist for both players and return one act later',()=>{
  for(const choice of [0,1]){
    const save=loadSave({getItem:()=>'{"version":1}'});
    for(let index=0;index<9;index++){
      assert.equal(choosePlan(createGame(save,1,index),choice),false);
      const game=createGame(save,2,index,false,true);
      assert.ok(choosePlan(game,choice));
      assert.equal(choosePlan(game,1-choice),false);
      assert.ok(storyEcho(save,index));
      const resumed=createGame(structuredClone(save),2,index,false,'arena');
      for(const player of resumed.players)player.y=700;
      step(resumed,[{special:true},{special:true}],delta);
      for(const player of resumed.players){
        assert.equal(player.inv,choice?1.25:2.5);
        assert.equal(player.special,choice?1.12*.7:1.12);
      }
    }
    save.ending='chorus';
    assert.equal(storyEpilogue(save).length,4);
    const trial=createGame(save,1,7,false,'arena');
    trial.arenaTrial=true;
    step(trial,[{special:true}],delta);
    assert.equal(trial.players[0].special,1.12);
  }
});

test('storm sprint, moon jump and weapons are independent in co-op',()=>{
  const save=defaultSave();
  save.skins=[12,13];
  const game=createGame(save,2,0,true);
  const [storm,lynx]=game.players;
  run(game,.85,[{right:true}]);
  assert.equal(storm.sprint,1);
  assert.equal(storm.vx,340);
  step(game,[{right:true,special:true},{special:true}],delta);
  const bolt=game.shots.find(shot=>shot.kind==='bolt');
  assert.ok(bolt.punched instanceof Set);
  assert.deepEqual(game.shots.filter(shot=>shot.kind==='fan').map(shot=>shot.vy),[-186,0,186]);
  for(let n=0;n<4;n++)step(game,[{jump:true},{jump:true}],delta);
  assert.equal(storm.sprint,0);
  assert.equal(storm.jumps,2);
  assert.equal(lynx.jumps,3);
  assert.equal(game.events.filter(event=>event.type==='moonLeap').length,1);
  save.gear[1].weapon='bolt';
  const replay=createGame(save,2);
  step(replay,[{special:true},{special:true}],delta);
  assert.equal(replay.shots.length,2);
  assert.ok(replay.shots.every(shot=>shot.kind==='bolt'&&!shot.punched));
});

test('the three secret circuits are solvable with the hints and never wrap rows',()=>{
  assert.deepEqual(flipLights(Array(9).fill(false),3,2),[false,true,true,false,false,true,false,false,false]);
  for(const scheme of SUN_CIRCUITS){
    let board=darkCircuit(scheme);
    assert.ok(board.includes(false));
    for(const index of scheme.switches)board=flipLights(board,scheme.size,index);
    assert.ok(board.every(Boolean));
  }
});

test('the last morning airs once across districts and repeat visits in free play',()=>{
  const save=defaultSave();
  for(const index of [3,3,6,8,0,1,2,5,4,7,8]){
    const previous=save.mornings.length;
    const game=createGame(save,index%2+1,index,true);
    for(const snack of game.layout.snacks.filter(item=>item.beacon)){
      at(game.players[0],snack.x,snack.y+26);
      step(game,[],delta);
    }
    assert.ok(game.events.some(event=>event.type==='broadcast'&&event.text===MORNING[index]));
    assert.equal(game.events.some(event=>event.type==='morning'),previous===8&&index===7);
  }
  assert.equal(save.mornings.length,9);
  assert.deepEqual(save.stations,save.mornings);
});

test('three timed parries refill magic and absorb one hit for the defender',()=>{
  const save=defaultSave();
  save.gear[1].charm='dawn';
  const game=createGame(save,2);
  const [cat,partner]=game.players;
  assert.equal(partner.sparks,3);
  const shoot=kind=>game.shots.push({x:cat.x+17,y:cat.y-25,vx:-200,vy:0,kind,life:1});
  for(let i=1;i<=3;i++){
    cat.special=.8;
    shoot('spark');
    step(game,[{attack:true}],delta);
    assert.equal(game.shots.at(-1).kind,'counter');
    assert.equal(cat.special,0);
    assert.equal(cat.sparks,i);
    run(game,.34);
  }
  shoot('flood');
  step(game,[{attack:true}],delta);
  assert.equal(cat.hp,5);
  assert.equal(cat.sparks,0);
  assert.equal(partner.sparks,3);
  assert.equal(game.events.filter(event=>event.type==='guardBreak').length,1);
});

test('a late swing cannot reflect a spark',()=>{
  const game=createGame(defaultSave());
  const cat=game.players[0];
  step(game,[{attack:true}],delta);
  run(game,.14);
  game.shots.push({x:cat.x+15,y:cat.y-26,vx:-200,vy:0,kind:'spark',life:1});
  step(game,[],delta);
  assert.equal(cat.hp,4);
  assert.equal(cat.sparks,0);
});
