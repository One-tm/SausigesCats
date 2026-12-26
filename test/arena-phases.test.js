import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ARENA_FLAG,FLOOR} from '../src/data.js';
import {arenaProjectile,arenaUse,createArenaFight,startCrownRitual,updateArenaFight} from '../src/combat.js';

function fight(pattern){
  const boss=createArenaFight(pattern);
  boss.active=true;
  const player={id:0,x:ARENA_FLAG+180,y:FLOOR,hp:5};
  return {boss,players:[player],shots:[],events:[],time:0};
}

function hit(game,boss,amount){
  boss.hp-=amount;
  boss.dead=boss.hp===0;
}

function advance(game,seconds){
  const step=1/120;
  for(let i=0;i<Math.round(seconds/step);i++){
    game.time+=step;
    updateArenaFight(game,game.boss,step,hit,assert.fail);
  }
}

for(const [pattern,kind,additional] of [
  ['arc','steam',2],['rain','feather',2],['wave','bubble',1],
  ['slam','runeFall',2],['mosaic','scannerWave',1],['king','runeFall',1]
]){
  test(pattern+' adds a telegraphed follow-up at low health',()=>{
    const opening=fight(pattern),late=fight(pattern);
    late.boss.hp=2;
    advance(opening,.5);
    advance(late,.5);
    const count=game=>game.shots.filter(shot=>shot.kind===kind).length;
    assert.equal(count(late)-count(opening),additional);
    assert.ok(late.shots.every(shot=>shot.warning>=.45));
    if(pattern==='rain')assert.ok(late.shots.filter(shot=>shot.warning>1).every(shot=>Math.abs(shot.x-late.boss.diveX)>50));
  });
}

test('breaking a battery releases sparks once, after its armour is gone',()=>{
  const game=fight('beam'),cell=game.boss.props[0];
  arenaProjectile(game,cell,hit);
  assert.equal(game.shots.length,0);
  advance(game,.39);
  arenaProjectile(game,cell,hit);
  arenaProjectile(game,cell,hit);
  assert.deepEqual(game.shots.map(shot=>shot.vx),[-350,350]);
  assert.ok(game.shots.every(shot=>shot.warning>.6&&shot.kind==='spark'));
});

test('the ghost defends the opposite lamp at two heights',()=>{
  const game=fight('ghost'),{boss}=game;
  const [left,right]=boss.props;
  boss.hp=3;
  arenaUse(game,left,hit);
  arenaProjectile(game,{x:boss.x,y:boss.y-35},hit);
  assert.deepEqual(game.shots.map(shot=>shot.y),[FLOOR-24,FLOOR-118]);
  assert.ok(game.shots.every(shot=>shot.x===right.x&&shot.vx<0&&shot.warning>.6));
});

test('the last serve gives time to jump, then pressures a stationary ball carrier',()=>{
  const game=fight('basket'),player=game.players[0],{boss}=game;
  boss.hp=1;
  boss.ball={x:player.x,y:FLOOR-24};
  arenaUse(game,player,hit);
  advance(game,1);
  assert.equal(game.shots.length,0);
  advance(game,.2);
  assert.deepEqual(game.shots.map(shot=>shot.vx),[405,-405]);
  boss.reveal=5;
  advance(game,2);
  assert.equal(game.shots.length,2);
});

test('each unfinished crown phase sends rays out of the extinguished rune',()=>{
  const game=fight('king'),{boss}=game;
  startCrownRitual(boss);
  boss.intro=0;
  for(const rune of boss.props)arenaUse(game,rune,hit);
  assert.equal(boss.dead,true);
  assert.deepEqual(game.shots.map(shot=>shot.x),boss.props.slice(0,2).flatMap(rune=>[rune.x,rune.x]));
  assert.ok(game.shots.every(shot=>shot.kind==='crownRay'&&shot.warning>.8));
});
