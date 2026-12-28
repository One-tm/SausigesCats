import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultSave} from '../src/data.js';
import {createGame,enterArcade,step,platformX,crumbleState} from '../src/engine.js';
import {ARCADE} from '../src/arcade.js';

for(const [index,level] of ARCADE.entries()){
  for(const count of [1,2])test(count+'P arcade traversal: '+level.name,()=>{
    const game=createGame(defaultSave(),count,level.theme);
    enterArcade(game,index);
    const {layout}=game.room;
    const [cat]=game.players;
    assert.equal(layout.nodes.length,3);
    assert.ok(layout.clouds.length>=2);
    for(const [i,plank] of layout.platforms.filter(p=>!p.cloud).entries()){
      const task=layout.nodes.findIndex(n=>n.x===plank.x+plank.w/2);
      for(let f=0;f<450;f++){
        const dx=platformX(plank,game.time)+plank.w/2-cat.x;
        const ready=cat.ride===plank&&Math.abs(dx)<5;
        if(ready&&(task<0||game.room.progress.includes(task)))break;
        const jump=ready&&layout.nodes[task].kind==='drum'||cat.grounded&&cat.ride!==plank&&i>0&&dx<235||cat.jumps===1&&cat.vy>=-60;
        step(game,game.players.map(()=>({right:dx>3,left:dx< -3,jump,attack:true,special:true,use:ready})),1/120);
      }
      assert.ok(cat.ride===plank,'platform '+i+' x='+cat.x+' y='+cat.y);
      if(task>=0)assert.ok(game.room.progress.includes(task),'task '+task);
    }
    assert.ok(game.room.flag);
    assert.equal(game.beacons,3);
    step(game,[{use:true}],1/120);
    assert.ok(game.exit);
  });
}

test('a cloud rewards the team once and disappears after landing',()=>{
  const game=createGame(defaultSave(),2);
  enterArcade(game,0);
  const [cloud]=game.room.layout.clouds;
  for(const cat of game.players){
    Object.assign(cat,{x:cloud.x+45,y:cloud.y-1,vy:200,grounded:false});
  }
  step(game,[{},{}],1/120);
  assert.equal(game.snacks,4);
  assert.equal(game.beacons,0);
  for(let i=0;i<70;i++)step(game,[{},{}],1/120);
  assert.equal(crumbleState(game,cloud),'gone');
});

test('a bubble requires a paw or projectile and can be popped from a distance',()=>{
  const game=createGame(defaultSave(),1,ARCADE[2].theme);
  enterArcade(game,2);
  const [node]=game.room.layout.nodes;
  const [cat]=game.players;
  Object.assign(cat,{x:node.x,y:node.y});
  step(game,[{}],1/120);
  assert.equal(game.beacons,0);
  cat.x-=85;
  step(game,[{special:true}],1/120);
  for(let i=0;i<15;i++)step(game,[{}],1/120);
  assert.equal(game.beacons,1);
});
