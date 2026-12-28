import {districtLayout,hazardPhase,lidRaised,secretLayout} from '../src/districts.js';
import {SUN_CIRCUITS,darkCircuit,flipLights,MORNING,storyEcho,storyEpilogue,caseMarker,endingText,validTheory} from '../src/story.js';
import {assignPads,mapPad,readPads} from '../src/gamepad.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ARENA_FLAG,COURT_SKINS,CROSSING_FLAG,defaultSave,END,FLOOR,GEAR,LEVELS,loadSave,persist,resetAdventure,SKINS} from '../src/data.js';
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
function beatChampion(game){
  const {champion,layout}=game.room;
  assert.ok(champion?.name);
  if(!champion.hp)return;
  const cat=game.players[0];
  cat.dash=0;
  at(cat,layout.chest.x);
  cat.mo=0;
  step(game,[{use:true}],delta);
  assert.equal(game.room.got,false);
  for(let i=0;i<12&&champion.hp;i++){
    at(cat,champion.x,champion.y-29);
    cat.vy=220;
    step(game,[],delta);
  }
  assert.equal(champion.hp,0);
  at(cat,layout.chest.x);
  cat.mo=0;
}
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
  beatChampion(game);
  at(game.players[0],chest.x,chest.y);step(game,[{use:true}],delta);assert.deepEqual(game.save.secrets,[0]);assert.ok(game.save.unlocked.includes(2));
  run(game,.25);at(game.players[0],87);step(game,[{use:true}],delta);assert.equal(game.room,null);assert.equal(game.players[0],cat);
});
test('a firefly must reach the lantern with its carrier, a fall lets a partner retry',()=>{
  const game=createGame(defaultSave(),2),[first,second]=game.players;
  const {start,finish}=game.layout.firefly;
  at(first,start.x,start.y);at(second,finish.x,finish.y);step(game,[],delta);
  assert.equal(game.fireflyCarrier,0);assert.equal(game.gate,false);
  at(first,550,660);step(game,[],delta);assert.equal(game.fireflyCarrier,null);
  at(second,start.x,start.y);step(game,[],delta);assert.equal(game.fireflyCarrier,1);
  at(second,finish.x,finish.y);step(game,[],delta);assert.ok(game.gate);
  at(second,first.x+35);second.hp=0;second.down=5;step(game,[{use:true},{}],delta);assert.equal(second.hp,5);
});

test('each district entrance requires platforming and is passable with the standard two jumps',()=>{
  const routes=[
    [180,320,505,695,795,974,1150,1440],
    [320,516,670,962,1090,1310,1440],
    [250,405,565,748,1052,886,1115,1440],
    [290,566,777,967,1175,1440],
    [200,318,484,646,831,1005,1150,1310,1440],
    [160,280,478,620,914,1080,1240,1440],
    [130,255,454,660,901,1078,1232,1440],
    [230,500,680,850,1020,1169,1440],
    [190,338,500,665,846,1008,1215,1440]
  ];
  for(const [index,path] of routes.entries()){
    const game=createGame(defaultSave(),1,index),[cat]=game.players;
    const launch=[320,1090,405,566,318,1240,901,500,338][index];
    assert.ok(path.includes(launch));
    for(const [position,x] of path.entries()){
      for(let frame=0;frame<250;frame++){
        const dx=x-cat.x;
        if(Math.abs(dx)<6&&cat.grounded)break;
        step(game,[{left:dx< -4,right:dx>4,jump:position>0&&(frame===0||frame===30),special:true,attack:true}],delta);
      }
      assert.ok(Math.abs(cat.x-x)<6&&cat.grounded,game.level.name+' → '+x);
      if(x===launch){
        const detour=structuredClone(game);
        for(let frame=0;frame<100;frame++){
          step(detour,[{left:detour.layout.artifact.x<launch-50&&frame<48,jump:frame===0||frame===30}],delta);
        }
        assert.deepEqual(detour.save.artifacts,[index],game.level.name);
      }
      if(game.layout.switches.some(node=>node.x===x))step(game,[{use:true}],delta);
    }
    assert.deepEqual(game.save.artifacts,[],game.level.name);
    assert.ok(game.gate);assert.equal(game.checkpoint,1410);
  }
});
test('artifacts are shared, survive reload and increase the heart cap every third district',()=>{
  const save=loadSave({getItem:()=>'{"version":1}'});
  for(const index of LEVELS.keys()){
    const game=createGame(save,2,index,true),{artifact}=game.layout;
    for(const cat of game.players)at(cat,artifact.x,artifact.y+26);
    step(game,[],delta);
    const expected=5+Math.floor((index+1)/3);
    assert.equal(game.events.filter(event=>event.type==='artifact').length,1);
    assert.ok(game.players.every(cat=>cat.hp===expected&&cat.maxHp===expected));
    const replay=createGame(loadSave({getItem:()=>JSON.stringify(save)}),2,index,true);
    at(replay.players[0],artifact.x,artifact.y+26);
    step(replay,[],delta);
    assert.ok(!replay.events.some(event=>event.type==='artifact'));
    assert.ok(replay.players.every(cat=>cat.maxHp===expected));
  }
  const game=createGame(save,2,0),[first,second]=game.players;
  second.hp=0;second.down=5;
  step(game,[{use:true}],delta);
  assert.equal(second.hp,8);
  first.hp=7;game.beacons=2;
  const beacon=game.layout.snacks.find(item=>item.beacon);
  at(first,beacon.x,beacon.y+26);step(game,[],delta);
  assert.equal(first.hp,8);assert.equal(second.hp,8);
});
test('each snack milestone heals, charges or extends protection for each living player',()=>{
  const game=createGame(defaultSave(),2),[first,second]=game.players;
  game.snacks=9;first.hp=4;
  at(first,126);step(game,[],delta);
  assert.equal(first.hp,5);assert.equal(second.sparks,1);
  game.snacks=19;first.sparks=3;second.hp=0;second.down=5;
  at(first,166);step(game,[],delta);
  assert.ok(first.inv>3.9);assert.equal(second.hp,0);assert.equal(second.sparks,1);
  assert.equal(game.events.filter(event=>event.type==='bonus').length,2);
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
    for(const cell of boss.props){
      for(const done of [false,true]){
        at(cat,cell.x-65,cell.y+34);cat.face=1;cat.special=0;
        run(game,.45,[{special:true}]);assert.equal(cell.done,done);
      }
    }
  }],
  [2,'feather',({game,cat,boss})=>{
    for(let strike=0;strike<boss.max;strike++){
      for(let frame=0;frame<400&&(boss.y<FLOOR-80||boss.attack===boss.lastStomp);frame++)step(game,[],delta);
      at(cat,boss.x,boss.y-58);cat.vy=320;step(game,[],delta);
      assert.equal(boss.hp,boss.max-strike-1);
      at(cat,boss.x,boss.y-58);cat.vy=320;step(game,[],delta);
      assert.equal(boss.hp,boss.max-strike-1);
    }
  }],
  [3,'flood',({game,cat,boss})=>{
    for(const valve of boss.props){at(cat,valve.x);step(game,[{use:true}],delta);run(game,1.45);assert.ok(valve.done);}
  }],
  [4,'charge',({game,cat,boss})=>{
    assert.ok(boss.charge);
    for(const [index,post] of boss.props.entries()){
      at(cat,post.x);run(game,index?2.74:1.3);
      assert.ok(post.done);
    }
  }],
  [5,'wisp',({game,cat,boss})=>{
    run(game,.33);
    for(let round=0;round<3;round++){
      at(cat,boss.props[round%2].x);step(game,[{use:true}],delta);assert.ok(boss.reveal>0);
      for(let strike=0;strike<2;strike++){at(cat,boss.x-50);step(game,[{attack:true}],delta);run(game,.34);}
      assert.equal(boss.hp,4-2*round);
      if(!boss.dead)assert.ok(boss.lamp.done&&!boss.reveal);
    }
  }],
  [8,'crownRay',({game,cat,boss})=>{
    for(let strike=0;strike<14&&boss.phase===1;strike++){at(cat,boss.x-58);run(game,.35,[{attack:true}]);}
    assert.equal(boss.phase,2);assert.equal(game.save.win,false);
    run(game,1.7);at(cat,boss.x-50);step(game,[{attack:true}],delta);assert.equal(boss.hp,3);
    for(const rune of boss.props){at(cat,rune.x);step(game,[{use:true}],delta);run(game,.25);assert.ok(rune.done);}
  }]
];
for(const [index,attack,win] of arenaCases){
  test(`${LEVELS[index].boss}: ${attack} and its own victory condition`,()=>{
    const game=createGame(defaultSave(),1,index,false,'arena'),[cat]=game.players,{boss}=game;
    at(cat,ARENA_FLAG+125);run(game,index===8?4.65:1.9);
    assert.ok(attack==='charge'?boss.charge:game.shots.some(shot=>shot.kind===attack));
    if(index!==8){at(cat,boss.x-50);step(game,[{attack:true}],delta);assert.equal(boss.hp,boss.max);}
    win({game,cat,boss});assert.ok(boss.dead);assert.ok(game.save.bosses.includes(index));
    if(index===8)assert.ok(game.save.win&&game.save.unlocked.includes(9));
    else{at(cat,END);run(game,.26);step(game,[{use:true}],delta);assert.ok(game.exit);}
  });
}
test('ordinary enemies patrol every district and can be stomped or shot',()=>{
  for(const index of LEVELS.keys())assert.equal(createGame(defaultSave(),1,index).enemies.length,5);
  const game=createGame(defaultSave()),[cat]=game.players,[walker,flier]=game.enemies;
  at(cat,walker.x,FLOOR-29);cat.vy=150;step(game,[],delta);
  assert.equal(walker.hp,0);assert.ok(cat.vy<0);assert.equal(game.snacks,1);
  at(cat,flier.x-47,flier.y+19);run(game,.10,[{special:true}]);assert.equal(flier.hp,0);
});
test('the park and bridge detours rejoin the district challenge',()=>{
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
    assert.deepEqual([...game.goals],[0,5].includes(game.index)?[0,1]:[0]);assert.equal(game.snacks,5);
  }
});
test('all eight vertical itineraries are playable with ordinary movement and inputs',()=>{
  for(const index of [3,5])for(const first of [0,1])for(const second of [0,1]){
    const game=createGame(defaultSave(),1,index,false,true);
    assert.ok(enterVertical(game));
    for(let section=0;section<(index===3?6:4);section++){
      const {layout}=game.room,[cat]=game.players;
      const exit=layout.exits[section===0?first:section===1?second:0];
      const tick=input=>step(game,[input],delta);
      const steer=x=>({right:x-cat.x>2,left:cat.x-x>2});
      const walk=x=>{
        for(let frame=0;frame<450;frame++){
          const gap=Math.abs(cat.x-x);
          tick({...steer(x),attack:layout.down&&!layout.cage});
          if(gap<3&&cat.grounded)break;
        }
      };
      if(layout.down){
        walk(layout.flag.x);
        if(layout.cage){
          walk(layout.cage.x-35);
          assert.equal(game.room.otter.free,false);
          tick({attack:true});
          assert.ok(game.room.otter.free);
        }
        walk(Math.max(405,layout.platforms.at(-1).x+26));
        if(game.room.crab){
          const {crab}=game.room;
          for(let frame=0;frame<900&&crab.hp;frame++){
            tick({...steer(crab.x-44),attack:true,special:true});
          }
          assert.equal(crab.hp,0);
        }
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
      walk(exit.x);
      if(game.room.otter)run(game,.35);
      tick({use:true});
      assert.equal(game.room?.layout.id??null,exit.next,`${layout.id}: selected exit reachable`);
    }
    assert.ok(game.branchCleared);assert.equal(game.players[0].x,2390);assert.deepEqual([...game.goals],[0,5].includes(game.index)?[0,1]:[0]);
  }
});
test('new adventures reopen every challenge while continuing keeps completed chests',()=>{
  const secrets=LEVELS.map((_,index)=>index);
  const verticalRelics=Object.values(VERTICAL_LEVELS).flatMap(level=>
    level.sections.filter(stage=>stage.secret).map(stage=>stage.secret.id));
  const legacy={version:1,secrets,verticalRelics,verticalClues:verticalRelics,gearFound:Object.keys(GEAR)};
  const reload=data=>loadSave({getItem:()=>JSON.stringify(data)});
  const save=reload(legacy);
  assert.deepEqual(save.clearedSecrets,secrets);
  assert.deepEqual(save.clearedVaults,verticalRelics);
  resetAdventure(save);
  const fresh=reload(save);
  assert.deepEqual(fresh.secrets,secrets);
  assert.deepEqual(fresh.verticalRelics,verticalRelics);
  assert.deepEqual(fresh.gearFound,legacy.gearFound);
  for(const [index,level] of LEVELS.entries()){
    fresh.skins[0]=level.requires??0;
    const game=createGame(fresh,1,index);
    at(game.players[0],game.layout.door);
    step(game,[{use:true}],delta);
    assert.equal(game.room.got,false);
    assert.equal(game.room.ready,false);
  }
  for(const [index,level] of Object.entries(VERTICAL_LEVELS)){
    for(const stage of level.sections.filter(stage=>stage.secret)){
      const game=createGame(fresh,2,Number(index),false,true);
      enterVertical(game,{section:stage.id,flag:true});
      run(game,.3);
      const {door}=game.room.layout.secret;
      at(game.players[0],door.x,door.y);
      step(game,[{use:true},{}],delta);
      assert.equal(game.room.layout.kind,'vault');
      assert.equal(game.room.got,false);
      assert.equal(game.room.ready,false);
    }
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
    const guards=game.enemies;
    game.shots.push({kind:'spark',x:30,y:100,vx:100,vy:0,life:1});
    act(secret.door.x,secret.door.y,{use:true});assert.equal(game.room.layout.kind,'vault');
    assert.notEqual(game.enemies,guards);
    assert.equal(game.shots.length,0);
    const vault=game.room,[first,second]=game.players;
    const interact=(cat,point,input,vy=0)=>{
      at(cat,point.x,point.y);cat.hit=cat.mo=0;cat.vy=vy;step(game,cat.id?[{},input]:[input,{}],delta);
    };
    interact(second,vault.layout.chest,{use:true});assert.deepEqual(save.verticalRelics,[]);
    const tick=input=>step(game,[input,{}],delta);
    const walk=(x,jump=false)=>{
      for(let f=0;f<800;f++){
        const dx=x-first.x;
        if(Math.abs(dx)<4&&first.grounded&&f>0)return;
        tick({left:dx< -3,right:dx>3,jump:jump&&(f===0||f===30),attack:true,special:true});
      }
      assert.fail('Could not reach '+x+' in '+secret.id);
    };
    const {task,nodes}=vault.layout;
    if(task==='delivery')walk(nodes[0].x,true);
    if(task==='drops')for(const node of nodes)walk(node.origin??node.x,true);
    if(task==='glass'){
      for(const node of nodes){
        walk(node.x-92);
        tick({jump:true,right:true});
        for(let i=0;i<25;i++)tick({right:true});
        tick({dash:true,right:true});
        for(let i=0;i<90;i++)tick({attack:true});
      }
    }
    if(task==='radio'){
      tick({special:true});
      walk(590);
      walk(820,true);
      run(game,1.2);
      tick({right:true,special:true});
    }
    if(task==='key'||task==='defend'){
      for(const enemy of game.enemies){
        for(let f=0;f<800&&enemy.hp;f++){
          tick({left:enemy.x<first.x,right:enemy.x>=first.x,special:true,attack:true});
        }
        assert.equal(enemy.hp,0);
      }
      if(task==='key')walk(nodes[0].x);
    }
    walk(vault.layout.chest.x);
    assert.ok(vault.ready,secret.id+' '+vault.progress);
    beatChampion(game);
    const before=game.snacks;
    tick({use:true});
    assert.deepEqual(save.verticalRelics,[secret.id]);assert.equal(game.snacks,before+20);
    assert.deepEqual(save.clearedVaults,[secret.id]);
    interact(second,vault.layout.chest,{use:true});assert.equal(game.snacks,before+20);
    interact(first,{x:87,y:FLOOR},{use:true});assert.equal(game.room,room);assert.equal(game.players[0],cat);
    assert.equal(game.enemies,guards);
    assert.equal(game.shots[0].kind,'spark');
  }
});
test('vertical rescue checkpoint follows the rescuer and the crab blocks the exit',()=>{
  const game=createGame(defaultSave(),2,3,false,true);
  enterVertical(game,{section:'rescue',flag:false});
  const {cage}=game.room.layout;
  const partner=game.players[1];
  at(partner,cage.x-35,cage.y);
  step(game,[{},{attack:true}],delta);
  assert.ok(game.room.flag&&game.room.otter.free);
  assert.equal(game.room.otter.leader,1);
  const resume=createGame(game.save,2,3,false,true);
  enterVertical(resume,{section:'rescue',flag:true});
  assert.ok(resume.room.otter.free);
  assert.equal(resume.room.otter.x,resume.room.layout.flag.x);
  const final=createGame(game.save,2,3,false,true);
  enterVertical(final,{section:'den',flag:true});
  const exit=final.room.layout.exits[0];
  at(final.players[0],exit.x,exit.y);
  run(final,2.1);
  step(final,[{use:true}],delta);
  assert.equal(final.room.layout.id,'den');
  assert.ok(final.events.some(event=>event.text?.includes('Краб сторожит')));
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
  assert.equal(game.room,null);assert.equal(game.players,original);assert.equal(game.goals.size,0);
});
test('free exploration, skin-gated secrets, save round trip',()=>{
  const save=defaultSave();const game=createGame(save,2,8,true);
  assert.equal(game.boss,null);assert.ok(game.gate);assert.equal(SKINS.length,14);
  save.huntSolved.push(8);at(game.players[1],game.layout.door);step(game,[{},{special:true}],delta);assert.deepEqual(save.huntOpened,[]);
  save.skins[0]=9;run(game,1.15);at(game.players[1],game.layout.door);step(game,[{},{special:true}],delta);step(game,[{},{use:true}],delta);assert.ok(game.room);
  const store=new Map();const storage={setItem:(key,value)=>store.set(key,value),getItem:key=>store.get(key)};
  assert.ok(persist(storage,save));assert.deepEqual(loadSave(storage),save);assert.deepEqual(loadSave(null),defaultSave());
});
test('district challenges have unique rules, shared progress and compatible checkpoints',()=>{
  assert.equal(new Set(LEVELS.map((_,i)=>districtLayout(i).circuit.kind)).size,9);
  for(const count of [1,2])for(const index of LEVELS.keys()){
    const game=createGame(defaultSave(),count,index,false,true),[first]=game.players;
    assert.equal(game.checkpoint,1410);assert.equal(game.goals.size,0);
    at(first,2790);run(game,.3,[{right:true}]);assert.equal(first.x,2790);
    const restored=createGame(game.save,count,index,false,'arena');
    assert.equal(restored.goals.size,game.layout.circuit.targets.length);
  }
  const game=createGame(defaultSave(),2,1,false,true);
  at(game.players[0],1780);step(game,[],delta);
  assert.equal(game.goals.size,1);
  at(game.players[0],1600);run(game,4.1);assert.equal(game.goals.size,0);
  at(game.players[0],1780);at(game.players[1],2690);step(game,[],delta);
  assert.equal(game.goals.size,2);
});
test('unstable ledges fall after warning and reform for both players',()=>{
  const game=createGame(defaultSave(),2,0,false,true),[cat]=game.players,ledge=game.layout.platforms.find(surface=>surface.crumble);
  at(cat,ledge.x+30,ledge.y);step(game,[],delta);assert.equal(crumbleState(game,ledge),'shaking');
  run(game,.6);assert.equal(crumbleState(game,ledge),'gone');assert.ok(cat.y>ledge.y);
  run(game,2.4);assert.equal(crumbleState(game,ledge),'solid');
});
for(const index of LEVELS.keys())test('ordinary input clears '+districtLayout(index).circuit.name,()=>{
  const game=createGame(defaultSave(),1,index,false,true),[cat]=game.players;
  const tick=input=>step(game,[input],delta);
  function move(x,action,limit=230){
    for(let frame=0;frame<limit;frame++){
      const dx=x-cat.x;
      if(Math.abs(dx)<5&&cat.grounded)return;
      tick({right:dx>4,left:dx< -4,...action(frame)});
    }
    assert.fail(`To ${x}: at ${cat.x},${cat.y} goals ${[...game.goals]}`);
  }
  const walk=x=>move(x,()=>({}));
  const leap=(x,second=30)=>move(x,f=>({jump:f===0||f===second}));
  const rush=x=>move(x,f=>({jump:f===0,dash:f===27}));
  const hold=x=>{for(let frame=0;frame<260;frame++)tick({left:cat.x>x,right:cat.x<x-3,attack:true});};
  walk(1660);
  switch(index){
    case 0:
      leap(1799);leap(1984);leap(2174);leap(2350);leap(2602);break;
    case 1:
      walk(1790);rush(2110);rush(2430);rush(2690);break;
    case 2:
      leap(1830);leap(1996);leap(2160);tick({attack:true});
      leap(1996);tick({attack:true});leap(2320);tick({attack:true});leap(2520);break;
    case 3:
      walk(1920);hold(1920);leap(2130);leap(2260);leap(2450);hold(2450);leap(2710);hold(2710);break;
    case 4:
      rush(1910);leap(2130);leap(2340);walk(2450);rush(2620);break;
    case 5:
      for(const x of [1695,2010,2480]){
        if(x===2480){leap(2390);walk(2440);}
        move(x===2010?2180:x===2480?2620:1945,f=>({jump:f===35||f===70,attack:true}));
      }
      break;
    case 6:
      walk(1770);leap(1970);leap(2120);leap(2290);leap(2500);leap(2710);break;
    case 7:
      leap(1840);tick({special:true});leap(2000);run(game,.2);tick({special:true});
      leap(2200);leap(2410);tick({special:true});leap(2590);break;
    case 8:
      leap(1818);tick({attack:true});leap(1980);leap(2180);tick({special:true});leap(2440);rush(2640);break;
  }
  assert.equal(game.goals.size,game.layout.circuit.targets.length,`Completed ${[...game.goals]}`);
  leap(2820);walk(2910);assert.equal(game.checkpoint,CROSSING_FLAG);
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


test('both cats can wait at every crossing checkpoint for six seconds',()=>{
  for(const [index,level] of LEVELS.entries()){
    const game=createGame(defaultSave(),2,index,false,'crossing');
    assert.equal(game.checkpoint,CROSSING_FLAG,level.name);
    run(game,6);
    for(const cat of game.players){
      assert.equal(cat.hp,cat.maxHp,level.name);
      assert.equal(cat.x,CROSSING_FLAG+cat.id*40,level.name);
      assert.equal(cat.y,FLOOR,level.name);
    }
    assert.equal(game.boss.active,false,level.name);
  }
});

test('co-op valves share a pressure cycle, even for simultaneous actions',()=>{
  const game=createGame(defaultSave(),2,3,false,'arena'),{players,boss}=game;
  for(const player of players)at(player,boss.props[player.id].x);
  run(game,1.4);step(game,[{use:true},{use:true}],delta);
  assert.equal(boss.hp,4);
  assert.ok(boss.props[0].done&&!boss.props[1].done);
  const waves=game.shots.filter(shot=>shot.kind==='flood'&&shot.x===boss.props[0].x);
  assert.deepEqual(waves.map(shot=>shot.vx),[-350,350]);
  run(game,1.45);step(game,[{},{use:true}],delta);
  assert.ok(boss.props[1].done);
});

test('team volleys cannot destroy an armored battery in a single burst',()=>{
  const game=createGame(defaultSave(),2,1,false,'arena'),{players,boss}=game;
  const cell=boss.props[0];
  for(const player of players)at(player,cell.x-65);
  run(game,1.4);run(game,.15,[{special:true},{special:true}]);
  assert.equal(boss.hp,5);
  assert.ok(!cell.done&&cell.readyAt>boss.clock);
});

test('museum evidence and a valid deduction are required for the factory exit',()=>{
  const save=defaultSave(),game=createGame(save,1,6,false,true),[cat]=game.players;
  at(cat,caseMarker(6));step(game,[{use:true}],delta);assert.deepEqual(save.evidence,[6]);
  at(cat,game.boss.props[0].x);run(game,1.4);
  at(cat,game.boss.props[1].x);step(game,[{jump:true}],delta);run(game,.81);assert.equal(game.boss.hp,5);
  for(const tile of game.boss.props){
    at(cat,tile.x);step(game,[{jump:true}],delta);run(game,.81);assert.equal(tile.done,true);
  }
  at(cat,END);run(game,.3);step(game,[{use:true}],delta);assert.equal(game.exit,false);assert.ok(game.events.some(event=>event.type==='deduction'));
  assert.equal(validTheory(0),false);assert.equal(validTheory(2),false);save.deduced=validTheory(1);
  run(game,.3);step(game,[{use:true}],delta);assert.ok(game.exit);assert.notEqual(endingText('restore'),endingText('dawn'));
});

for(const count of [1,2])test(`basketball: ${count} players catch, jump and score on three rim heights`,()=>{
  const save=defaultSave(),game=createGame(save,count,7,false,'arena'),{boss}=game;
  for(const player of game.players)at(player,ARENA_FLAG+280);
  const input=(player,action)=>game.players.map(other=>other===player?{[action]:true}:{});
  run(game,3.8);
  for(let round=0;round<3;round++){
    const player=game.players[round%count],press=action=>step(game,input(player,action),delta);
    assert.ok(boss.ball&&boss.ball.owner==null);
    press('use');assert.equal(boss.ball.owner,player.id);run(game,.25);
    if(count===2){
      const partner=game.players[1-player.id];at(partner,ARENA_FLAG+160);step(game,input(partner,'use'),delta);
      assert.equal(boss.ball.owner,player.id);at(partner,ARENA_FLAG+280);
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
  at(first,ARENA_FLAG+410);at(second,ARENA_FLAG+410);run(game,3.8);
  boss.hp=1;step(game,[{}, {use:true}],delta);assert.equal(boss.ball.owner,1);
  step(game,[{}, {attack:true}],delta);run(game,.48);assert.equal(boss.hp,1);const rim=basketRim(boss);run(game,2.2);assert.deepEqual(basketRim(boss),rim);
  step(game,[{use:true}],delta);assert.equal(boss.ball.owner,0);at(first,ARENA_FLAG+10);run(game,.65);assert.ok(boss.ball&&boss.ball.owner==null);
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
  const room=game.room,{layout}=room,[explorer]=game.players;
  assert.ok(game.enemies.length>=2);
  assert.ok(room);at(explorer,layout.chest.x,layout.chest.y);step(game,[{use:true}],delta);
  assert.equal(room.got,false);
  const indices=layout.kind==='scales'?[1,2]:layout.order||layout.nodes.map((_,index)=>index);
  for(const index of indices){
    const point=layout.nodes[index];
    if(layout.kind==='comets')at(explorer,180);
    run(game,.4);
    if(layout.kind==='kitchen'){
      while(lidRaised(game.time+delta,index))step(game,[],delta);
      at(explorer,point.x,point.y);step(game,[{attack:true}],delta);assert.ok(!room.progress.includes(index));
      while(!lidRaised(game.time+delta,index)||explorer.hit>0)step(game,[],delta);
    }
    at(explorer,point.x,point.y);
    const action=layout.actions?.[index]??({break:'attack',kitchen:'attack',comets:'dash'}[layout.kind]??'use');
    step(game,[['collect','plates'].includes(layout.kind)?{}:{[action]:true}],delta);
    if(layout.kind==='break'){
      assert.ok(room.cracked.includes(index)&&!room.progress.includes(index));
      run(game,.4);at(explorer,point.x,point.y);step(game,[{attack:true}],delta);
    }
    if(layout.kind==='scales'){
      assert.equal(explorer.bag,index);
      run(game,.3);at(explorer,layout.chest.x);step(game,[{use:true}],delta);
      assert.equal(room.weight,index===1?2:5);
    }
    if(layout.kind==='forgery'&&index===0)assert.equal(room.ready,false);
  }
  if(['mirror','forgery'].includes(layout.kind)){
    assert.equal(room.ready,false);
    for(const enemy of game.enemies){
      for(let hit=0;hit<8&&enemy.hp;hit++){
        run(game,.4);
        at(explorer,enemy.x-35,enemy.y);
        step(game,[{right:true,attack:true}],delta);
      }
      assert.equal(enemy.hp,0);
    }
  }
  beatChampion(game);
  run(game,.33);at(explorer,layout.chest.x,layout.chest.y);step(game,[{use:true}],delta);
  assert.ok(room.got);assert.deepEqual(save.secrets,[chapter]);
  assert.deepEqual(save.clearedSecrets,[chapter]);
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
  const save=loadSave({getItem:()=>JSON.stringify({version:1,secrets:[1],gearFound:['disc']})});
  save.gear[0].weapon='disc';
  const game=createGame(save,1,1,true);
  const use=x=>{const cat=game.players[0];cat.mo=0;at(cat,x);step(game,[{use:true}],delta);};
  use(game.layout.door);assert.equal(game.room.got,false);
  const {nodes,chest}=game.room.layout;
  use(nodes[0].x);use(chest.x);use(nodes[3].x);use(chest.x);
  beatChampion(game);
  const before=game.snacks;
  use(chest.x);
  assert.deepEqual(save.gearFound,['disc','punch']);assert.equal(save.gear[0].weapon,'disc');
  assert.equal(game.snacks,before);use(87);use(game.layout.door);assert.equal(game.room.got,true);
});

test('bridge cache requires both players to weigh down their own platforms',()=>{
  const game=createGame(defaultSave(),2,4,true);game.save.huntOpened.push(4);at(game.players[0],game.layout.door);step(game,[{use:true}],delta);
  at(game.players[0],305);step(game,[{use:true}],delta);assert.equal(game.room.ready,false);
  at(game.players[1],1060);run(game,.5);assert.equal(game.room.ready,false);
  run(game,.55);assert.equal(game.room.ready,true);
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
  const game=createGame(save,2,1,true);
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

test('each secret room has a distinct mechanic',()=>{
  assert.equal(new Set(LEVELS.map((_,i)=>secretLayout(i).kind)).size,LEVELS.length);
});
