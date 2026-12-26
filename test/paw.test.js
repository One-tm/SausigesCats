import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultSave} from '../src/data.js';
import {createGame,step} from '../src/engine.js';
import {createGuards,pawMotion} from '../src/combat.js';

const dt=1/120;
function ticks(game,count){
  for(let i=0;i<count;i++)step(game,[],dt);
}
function target(x){
  return createGuards([['sentry',x]])[0];
}

test('a paw extends, connects once, knocks back the sentry and recovers',()=>{
  const game=createGame(defaultSave());
  const [cat]=game.players;
  const sentry=target(cat.x+71);
  game.enemies=[sentry];
  step(game,[{attack:true}],dt);
  assert.equal(sentry.hp,2);
  ticks(game,12);
  assert.equal(pawMotion(cat),1);
  assert.equal(sentry.hp,1);
  assert.ok(sentry.x>sentry.home);
  assert.equal(cat.sparks,1);
  ticks(game,28);
  assert.equal(pawMotion(cat),0);
  assert.equal(sentry.hp,1);
  assert.equal(sentry.x,sentry.home);
  const firstSwing=cat.uppercut;
  step(game,[{attack:true}],dt);
  ticks(game,12);
  assert.notEqual(cat.uppercut,firstSwing);
  assert.equal(sentry.hp,0);
});

test('the paw keeps its starting direction and cannot hit during recovery',()=>{
  const game=createGame(defaultSave());
  const [cat]=game.players;
  const behind=target(cat.x-30),distant=target(cat.x+86);
  game.enemies=[behind,distant];
  step(game,[{attack:true}],dt);
  step(game,[{left:true}],dt);
  ticks(game,17);
  assert.equal(behind.hp,2);
  assert.equal(distant.hp,2);
  distant.home=distant.x=cat.x+32;
  ticks(game,20);
  assert.equal(distant.hp,2);
  assert.equal(cat.sparks,0);
});

test('partners can land independent hits on one patrol',()=>{
  const game=createGame(defaultSave(),2);
  game.layout.snacks=[];
  const [first,second]=game.players;
  second.x=first.x+74;
  second.face=-1;
  const sentry=target(first.x+37);
  game.enemies=[sentry];
  step(game,[{attack:true},{attack:true}],dt);
  assert.equal(sentry.hp,0);
  assert.equal(first.sparks,1);
  assert.equal(second.sparks,1);
  assert.equal(game.snacks,1);
});
