import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultSave} from '../src/data.js';
import {createGame,enterArcade,step} from '../src/engine.js';
import {ARCADE} from '../src/arcade.js';
import {MAP_WIDTH as W,scannerPhase} from '../src/operations.js';

const keys=new Map([[1,'right'],[-1,'left'],[W,'use'],[-W,'jump']]);
function route(board,target){
  const paths=new Map([[board.agents[0].at,[]]]);
  for(const [at,path] of paths){
    if(at===target)return path;
    for(const d of keys.keys()){
      let next=at+d;
      if(!board.floor.has(next)||board.boxes?.includes(next))continue;
      if(board.mode==='ice')while(board.floor.has(next+d))next+=d;
      if(!paths.has(next))paths.set(next,[...path,d]);
    }
  }
  assert.fail('unreachable '+target);
}

function walk(game,target){
  const b=game.room.board;
  for(const d of route(b,target)){
    const next=b.agents[0].at+d;
    if(b.lasers?.includes(next)){
      while(scannerPhase(b,next)<1.6||scannerPhase(b,next)>3)step(game,[{}],1/120);
    }
    step(game,[{[keys.get(d)]:true}],1/120);
    while(game.room.board===b&&b.agents[0].slide)step(game,[{}],1/120);
    if(game.room.board!==b)return;
    step(game,[{}],1/120);
  }
}

for(const [index,level] of ARCADE.entries()){
  for(const count of [1,2])test('operation '+index+' · '+count+'P',()=>{
    const game=createGame(defaultSave(),count,level.theme);
    enterArcade(game,index,true);
    const signal=game.room.board;
    for(const site of signal.sites.slice(0,3))walk(game,site);
    walk(game,signal.sites[count+2]);
    step(game,[{attack:true}],1/120);
    const b=game.room.board;
    assert.equal(b.mode,count===1?'power':'stealth');
    if(count===1){
      let solution;
      for(let bits=0;bits<32;bits++){
        const mask=b.mask^bits^(bits>>1)^((bits<<1)&31);
        if(mask===31){solution=bits;break;}
      }
      assert.ok(solution);
      for(let i=0;i<5;i++)if(solution&(1<<i)){
        walk(game,b.sites[i]);
        step(game,[{attack:true}],1/120);
        step(game,[{}],1/120);
      }
    }else{
      for(const site of b.sites.slice(0,4))if(b.sites.includes(site))walk(game,site);
    }
    assert.equal(game.room.layout.kind,'arcade');
    // The full platform traversal is covered in arcade.test.js.
    for(let i=0;i<32;i++)step(game,[{},{}],1/120);
    Object.assign(game.players[0],game.room.layout.finish);
    game.room.progress.push(0,1,2);
    step(game,[{use:true}],1/120);
    const reactor=game.room.board;
    if(reactor.mode==='cargo'){
      for(let delivery=0;delivery<4;delivery++){
        walk(game,reactor.sites.slice(0,4).find(at=>at>=0));
        walk(game,reactor.base);
        assert.equal(reactor.done,delivery+1);
      }
    }else if(reactor.mode==='ice'){
      for(const site of [...reactor.sites])if(reactor.sites.includes(site)){
        step(game,[{attack:true}],1/120);
        walk(game,site);
      }
    }else{
      for(const [i,d] of [W,-W,-W].entries()){
        walk(game,reactor.boxes[i]-d);
        while(Math.floor(reactor.boxes[i]/W)!==[8,2,5][i]){
          const before=reactor.boxes[i];
          step(game,[{[keys.get(d)]:true}],1/120);
          step(game,[{}],1/120);
          assert.notEqual(reactor.boxes[i],before);
        }
        walk(game,reactor.boxes[i]+1);
        step(game,[{left:true}],1/120);
      }
    }
    const escape=game.room.board;
    assert.equal(escape.mode,'escape');
    walk(game,escape.core);
    walk(game,escape.base);
    assert.ok(game.exit);
  });
}

test('both operators can move independently and split signal collection',()=>{
  const game=createGame(defaultSave(),2);
  enterArcade(game,0,true);
  const {board}=game.room;
  const [first,second]=board.agents;
  walk(game,board.sites[0]);
  assert.equal(first.at,board.sites[0]);
  assert.equal(second.at,board.base);
  for(const d of route({...board,agents:[second]},board.sites[1])){
    step(game,[{},{[keys.get(d)]:true}],1/120);
    step(game,[{},{}],1/120);
  }
  assert.equal(board.done,2);
  assert.equal(first.at,board.sites[0]);
});
