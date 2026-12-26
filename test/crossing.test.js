import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ARENA_FLAG,CROSSING_FLAG,defaultSave,FLOOR,LEVELS} from '../src/data.js';
import {SIGNAL_GATE} from '../src/districts.js';
import {createGame,step} from '../src/engine.js';

for(const index of LEVELS.keys())test('Lantern route by normal input: '+LEVELS[index].name,()=>{
  const game=createGame(defaultSave(),1,index,false,'crossing');
  const [cat]=game.players;
  const tick=input=>step(game,[input],1/120);
  function move(x,jump=true){
    for(let frame=0;frame<240;frame++){
      const dx=x-cat.x;
      if(Math.abs(dx)<5&&cat.grounded)return;
      tick({right:dx>4,left:dx< -4,jump:jump&&(frame===0||frame===33)});
    }
    assert.fail(`To ${x} from ${cat.x},${cat.y}`);
  }
  move(2990,false);
  for(const [i,point] of game.layout.signals.entries()){
    const prop=game.layout.props[i];
    if(i===1){
      move(prop.x-(prop.kind==='crate'?82:0));
      for(let f=0;f<210&&!game.lit.has(i);f++){
        tick({right:['crate','ladder','rope'].includes(prop.kind),attack:true,use:f%40===0});
      }
      if(cat.grip!=null)tick({use:true});
    }else move(point.x);
    if(!game.lit.has(i)&&cat.y>point.y+41){
      for(let f=0;f<180&&!game.lit.has(i);f++){
        tick({use:f%40===0,attack:true,right:['ladder','rope'].includes(prop.kind)});
      }
      if(cat.grip!=null)tick({use:true});
    }
    if(!game.lit.has(i)){
      const action=game.layout.crossing.upper;
      tick({dash:action==='dash',attack:action==='attack',special:action==='special',jump:action==='rise'||action==='land'});
      if(['still','land'].includes(action))for(let frame=0;frame<100;frame++)tick({});
    }
    assert.ok(game.lit.has(i),`Signal ${i} at ${cat.x},${cat.y}`);
    if(i<2){
      if(index===2||index===5)move(point.x+85,false);
      move(index===3?point.x+190:point.x+265);
    }
  }
  move(4480);
  move(4710);
  assert.equal(game.checkpoint,ARENA_FLAG);
});

test('Lantern pairs are shared, survive falls and block early entry',()=>{
  const game=createGame(defaultSave(),2,0,false,'crossing');
  const [first,second]=game.players;
  const [one,two,three]=game.layout.signals;
  first.x=second.x=one.x;
  second.y=one.y;
  step(game,[],1/60);
  assert.equal(game.events.filter(e=>e.type==='lantern').length,1);
  first.x=SIGNAL_GATE-22;
  Object.assign(second,three);
  step(game,[{dash:true}],1/60);
  assert.ok(first.x<SIGNAL_GATE);
  second.y=680;
  step(game,[],1/60);
  assert.equal(second.x,CROSSING_FLAG);
  assert.deepEqual([...game.lit],[0,2]);
  second.x=two.x-79;
  for(let i=0;i<60;i++)step(game,[{},{right:true}],1/60);
  for(let i=0;i<30;i++)step(game,[{right:true}],1/60);
  assert.equal(game.checkpoint,ARENA_FLAG);
});

test('Partners can split between a balcony and a breakable box',()=>{
  const game=createGame(defaultSave(),2,2,false,'crossing');
  const [upper,lower]=game.players;
  const [one,,two]=game.layout.signals;
  Object.assign(upper,one);
  lower.x=two.x-40;
  step(game,[{special:true},{attack:true}],1/60);
  assert.equal(game.lit.size,0);
  for(let i=0;i<22;i++)step(game,[{attack:true},{attack:true}],1/60);
  assert.deepEqual([...game.lit],[0,2]);
});

test('A crate supports a cat and moves once per tick with two pushers',()=>{
  const game=createGame(defaultSave(),2,0,false,'crossing');
  const crate=game.layout.props[1];
  const [cat,friend]=game.players;
  Object.assign(cat,{x:crate.x,y:FLOOR-49,vy:130,grounded:false});
  step(game,[],1/60);
  assert.equal(cat.y,FLOOR-48);
  assert.ok(cat.grounded);
  cat.y=FLOOR;
  cat.x=friend.x=crate.x-39;
  step(game,[{right:true},{right:true}],1/60);
  assert.equal(crate.x,crate.start+105/60);
  assert.ok(!game.lit.has(1));
});

test('A rope supports a stationary cat, swings and releases on jump',()=>{
  const game=createGame(defaultSave(),1,4,false,'crossing');
  const [cat]=game.players;
  const rope=game.layout.props[1];
  cat.x=rope.x;
  step(game,[{use:true}],1/60);
  for(let f=0;f<60;f++)step(game,[],1/60);
  assert.equal(cat.grip,1);
  assert.equal(cat.y,rope.gripY+45);
  assert.ok(!game.lit.has(1));
  for(let f=0;f<40;f++)step(game,[{right:true}],1/60);
  assert.ok(game.lit.has(1));
  assert.ok(cat.x>rope.x+80);
  step(game,[{jump:true}],1/60);
  assert.equal(cat.grip,null);
  assert.ok(cat.vy<0);
});

test('A ladder supports stopping, descending and releasing with use',()=>{
  const game=createGame(defaultSave(),1,5,false,'crossing');
  const [cat]=game.players;
  cat.x=game.layout.props[1].x;
  step(game,[{use:true}],1/60);
  for(let f=0;f<30;f++)step(game,[{right:true}],1/60);
  const height=cat.y;
  step(game,[],1/60);
  assert.equal(cat.y,height);
  step(game,[{left:true}],1/60);
  assert.ok(cat.y>height);
  step(game,[{use:true}],1/60);
  assert.equal(cat.grip,null);
  assert.ok(!game.lit.has(1));
});

test('The museum requires continuous stillness on a balcony',()=>{
  const game=createGame(defaultSave(),1,6,false,'crossing');
  Object.assign(game.players[0],game.layout.signals[0]);
  const wait=()=>{for(let frame=0;frame<18;frame++)step(game,[],1/60);};
  wait();
  step(game,[{right:true}],1/60);
  wait();
  assert.equal(game.lit.size,0);
  wait();
  assert.ok(game.lit.has(0));
});

test('ordinary input picks up a crate, stacks it, then throws it into a patrol',()=>{
  const game=createGame(defaultSave(),1,0,false,'crossing');
  const [cat]=game.players;
  const tick=input=>step(game,[input],1/120);
  for(let f=0;f<16;f++)tick({right:true});
  tick({use:true});
  const crate=cat.cargo;
  assert.equal(crate.owner,0);
  for(let f=0;f<30;f++)tick({});
  tick({use:true});
  for(let f=0;f<30;f++)tick({});
  assert.equal(crate.y,FLOOR-48);
  assert.ok(game.layout.cargo.some(base=>base.x===crate.x&&base.y===FLOOR));
  tick({use:true});
  assert.equal(cat.cargo,crate);
  const enemy=game.enemies.find(item=>item.kind==='walker');
  enemy.home=enemy.x=cat.x+210;
  tick({attack:true});
  assert.equal(cat.cargo,null);
  assert.ok(crate.vx>0);
  for(let f=0;f<100;f++)tick({});
  assert.equal(enemy.hp,0);
  assert.equal(crate.y,FLOOR);
});

test('both players can take different crates and a fallen crate returns to the path',()=>{
  const game=createGame(defaultSave(),2,0,false,'crossing');
  step(game,[{use:true},{use:true}],1/60);
  const [one,two]=game.players;
  assert.ok(one.cargo&&two.cargo&&one.cargo!==two.cargo);
  const crate=one.cargo;
  one.x=3130;
  step(game,[{attack:true},{}],1/60);
  for(let i=0;i<80;i++)step(game,[],1/60);
  assert.equal(crate.x,crate.start);
  assert.equal(crate.y,FLOOR);
  assert.equal(two.cargo.owner,1);
});

test('valve counts three distinct actions and announces the next destination',()=>{
  const game=createGame(defaultSave(),1,0,false,'crossing');
  const wheel=game.layout.props[2];
  game.players[0].x=wheel.x;
  for(let i=1;i<=3;i++){
    step(game,[{use:true}],1/60);
    assert.equal(wheel.turns,i);
    assert.equal(wheel.turnedAt,game.time);
    for(let frame=0;frame<16;frame++)step(game,[],1/60);
  }
  assert.deepEqual([...game.lit],[2]);
  assert.match(game.events.find(event=>event.type==='lantern').text,/№1 ←/);
});
