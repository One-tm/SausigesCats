import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultSave} from '../src/data.js';
import {createGame,step} from '../src/engine.js';
import {createGuards,updatePatrols} from '../src/combat.js';

const delta=1/120;

test('secret champions warn before a leap, roll or double shot',()=>{
  for(const variant of [0,1,2]){
    const game=createGame(defaultSave());
    game.enemies=createGuards([['champion',300]]);
    const [boss]=game.enemies;
    Object.assign(boss,{variant,hp:3});
    const advance=frames=>{
      for(let i=0;i<frames;i++)updatePatrols(game,delta,()=>{});
    };
    advance(60);
    assert.ok(boss.windup);
    assert.equal(game.shots.length,0);
    advance(72);
    assert.equal(boss.windup,false);
    if(variant===0){
      assert.ok(boss.y<boss.base-80);
      advance(64);
      assert.deepEqual(game.shots.map(shot=>shot.vx),[-190,190]);
    }else if(variant===1){
      assert.ok(boss.x<boss.home-90);
      assert.equal(boss.y,boss.base);
    }else assert.deepEqual(game.shots.map(shot=>shot.vy),[-58,0]);
  }
});

test('airborne stomp combos award extra snacks until landing',()=>{
  const game=enter(0);
  const [cat]=game.players;
  game.enemies=createGuards([['crab',200]]);
  const stomp=()=>{
    Object.assign(cat,{x:200,y:441,grounded:false,vy:240});
    step(game,[],delta);
  };
  stomp();
  stomp();
  assert.equal(game.snacks,2);
  assert.equal(cat.combo,2);
  Object.assign(cat,{x:110,y:469,vy:240});
  step(game,[],delta);
  assert.equal(cat.combo,0);
  stomp();
  assert.equal(game.snacks,3);
});

function enter(index,count=1){
  const game=createGame(defaultSave(),count,index);
  game.save.huntOpened.push(index);
  game.players[0].x=game.layout.door;
  step(game,[{use:true}],delta);
  assert.ok(game.room);
  return game;
}

test('ordinary movement delivers baggage, corrects overweight and unlocks the ticket punch',()=>{
  const game=enter(1);
  const {room,players:[cat]}=game;
  const {nodes,chest}=room.layout;
  const tick=input=>step(game,[input],delta);
  function walk(point,jumpFrom){
    for(let frame=0;frame<700;frame++){
      const dx=point.x-cat.x;
      if(Math.abs(dx)<3&&cat.grounded)break;
      tick({left:dx< -2,right:dx>2,jump:cat.grounded&&Math.abs(dx)<jumpFrom,
        attack:cat.hit===0,special:cat.special===0});
    }
    assert.ok(Math.abs(cat.x-point.x)<4&&Math.abs(cat.y-point.y)<4,'reached '+point.x);
  }
  function use(){
    for(let i=0;i<32&&cat.mo>0;i++)tick({});
    tick({use:true});
  }
  walk(nodes[3]);use();
  assert.equal(cat.bag,3);
  assert.equal(room.weight,0);
  walk(chest);use();
  assert.equal(room.weight,4);
  walk(nodes[1],150);use();
  assert.equal(cat.bag,1);
  walk(chest);use();
  assert.equal(room.weight,6);
  assert.match(room.objective,/Перевес/);
  use();
  assert.equal(cat.bag,1);
  assert.equal(room.weight,4);
  walk(nodes[0]);use();
  assert.equal(cat.bag,null);
  use();
  assert.equal(cat.bag,0);
  walk(chest);use();
  assert.ok(room.ready);
  assert.equal(room.weight,5);
  use();
  assert.equal(room.got,false);
  for(let frame=0;frame<900&&room.champion.hp;frame++){
    const dx=room.champion.x-cat.x;
    tick({left:dx<0,right:dx>0,attack:true,special:true,jump:cat.grounded&&Math.abs(dx)<100});
  }
  assert.equal(room.champion.hp,0);
  walk(chest);
  use();
  assert.ok(game.save.gearFound.includes('punch'));
});

test('two cats cannot duplicate one bag and can deliver a pair in the same frame',()=>{
  const game=enter(1,2);
  const {room,players}=game;
  for(const cat of players)cat.x=room.layout.nodes[0].x;
  step(game,[{use:true},{use:true}],delta);
  assert.equal(players[0].bag,0);
  assert.equal(players[1].bag,null);
  players[1].x=room.layout.nodes[3].x;
  for(let i=0;i<32;i++)step(game,[],delta);
  step(game,[{},{use:true}],delta);
  for(let i=0;i<32;i++)step(game,[],delta);
  for(const cat of players)cat.x=room.layout.chest.x;
  step(game,[{use:true},{use:true}],delta);
  assert.ok(room.ready);
  assert.equal(room.weight,5);
});

test('leaving a secret restores the street patrols and discards local projectiles',()=>{
  const game=enter(0);
  const {room}=game;
  const [walker]=game.enemies;
  const [cat]=game.players;
  cat.x=walker.x;
  step(game,[],delta);
  assert.equal(cat.hp,cat.maxHp-1);
  cat.x=110;
  step(game,[{special:true}],delta);
  assert.ok(game.shots.length);
  step(game,[{use:true}],delta);
  assert.equal(game.room,null);
  assert.equal(game.players,room.players);
  assert.equal(game.enemies,room.enemies);
  assert.equal(game.shots.length,0);
});

test('a solo runner can retry the counterweight sprint after timeout and double jump the gap',()=>{
  const game=enter(4);
  const [cat]=game.players;
  const [first,second]=game.room.layout.nodes;
  const tick=input=>step(game,[input],delta);
  for(let i=0;i<120&&cat.x<first.x;i++)tick({right:true});
  assert.deepEqual(game.room.progress,[0]);
  for(let i=0;i<36;i++)tick({left:true});
  for(let i=0;i<610;i++)tick({});
  assert.deepEqual(game.room.progress,[]);
  for(let i=0;i<500&&cat.x<second.x;i++){
    tick({right:true,attack:cat.hit===0,special:cat.special===0,
      jump:cat.grounded&&cat.x>465&&cat.x<546||cat.jumps===1&&cat.vy>=0});
  }
  assert.ok(game.room.ready);
});
