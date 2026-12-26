import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultSave,LEVELS} from '../src/data.js';
import {createGame,step} from '../src/engine.js';

const dt=1/120;

test('all districts have a reachable pizza perch and a prize for a giant double jump',()=>{
  for(const [index,level] of LEVELS.entries()){
    const game=createGame(defaultSave(),1,index,false,true);
    const {pizza,skyPrize}=game.layout;
    const [cat]=game.players;
    for(let i=0;i<130;i++){
      step(game,[{right:cat.x<pizza.x,jump:i===0||i===43}],dt);
      if(pizza.got&&cat.grounded)break;
    }
    assert.ok(cat.giant>0&&cat.grounded,level.name);
    const snacks=game.snacks;
    for(let i=0;i<145&&!skyPrize.got;i++){
      step(game,[{right:cat.x<skyPrize.x,jump:i===0||i===52}],dt);
    }
    assert.ok(skyPrize.got,level.name);
    assert.equal(game.snacks,snacks+10);
    step(game,[],dt);
    assert.equal(game.snacks,snacks+10);
  }
});

test('pizza is personal, lasts ten seconds and only a giant can take the prize',()=>{
  const game=createGame(defaultSave(),2,0,false,true);
  const [first,second]=game.players;
  const {pizza,skyPrize}=game.layout;
  Object.assign(second,{x:pizza.x,y:pizza.y+28});
  Object.assign(first,{x:skyPrize.x,y:skyPrize.y+42});
  step(game,[],dt);
  assert.equal(first.giant,0);
  assert.equal(second.giant,10);
  assert.equal(skyPrize.got,false);
  for(let i=0;i<1199;i++)step(game,[],dt);
  assert.ok(second.giant>0);
  step(game,[],dt);
  assert.equal(second.giant,0);
  assert.equal(pizza.got,true);
  for(let i=0;i<30;i++)step(game,[{},{right:true}],dt);
  assert.equal(pizza.got,false);
});

test('a shield protects the giant, damage ends the effect',()=>{
  const game=createGame(defaultSave(),1,0,false,true);
  const [cat]=game.players;
  const {pizza}=game.layout;
  Object.assign(cat,{x:pizza.x,y:pizza.y+28,sparks:3});
  const shoot=()=>game.shots.push({kind:'spark',x:cat.x,y:cat.y-24,vx:0,vy:0,life:1});
  shoot();
  step(game,[],dt);
  assert.equal(cat.sparks,0);
  assert.equal(cat.giant,10);
  for(let i=0;i<160;i++)step(game,[],dt);
  shoot();
  step(game,[],dt);
  assert.equal(cat.hp,cat.maxHp-1);
  assert.equal(cat.giant,0);
});
