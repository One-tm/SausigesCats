import assert from 'node:assert/strict';
import {test} from 'node:test';
import {GameAudio,musicTrack} from '../src/audio.js';

test('music follows the district, encounter, and ending',()=>{
  assert.equal(musicTrack(null),'menu');
  assert.deepEqual(Array.from({length:9},(_,index)=>musicTrack({index})),
    ['pop','eerie','pop','eerie','pop','pop','eerie','heavy','eerie']);
  assert.equal(musicTrack({index:8,free:true}),'pop');
  const game={index:8,boss:{active:true,dead:false,phase:1,intro:1}};
  assert.equal(musicTrack(game),'eerie');
  game.boss.intro=0;
  assert.equal(musicTrack(game),'heavy');
  game.boss.phase=2;
  assert.equal(musicTrack(game),'phase');
  game.boss.dead=true;
  assert.equal(musicTrack(game),'eerie');
  assert.equal(musicTrack({...game,room:{}}),'secret');
  assert.equal(musicTrack({...game,complete:true}),'victory');
});

test('each arrangement loops after eight bars and has its own tempo and palette',()=>{
  const profiles=[];
  for(const [track,bpm] of Object.entries({menu:120,pop:120,eerie:78,secret:86,heavy:100,phase:156,victory:128})){
    const audio=new GameAudio({});
    audio.set(track);
    audio.ctx={state:'running',currentTime:0};
    audio.scoreGain={};
    const phrase=[];
    for(let beat=0;beat<=128;beat++){
      const start=audio.next,events=[];
      audio.ctx.currentTime=start;
      audio.note=(pitch,time,duration,volume,wave)=>events.push([pitch,wave,Math.round((time-start)*1000),duration,volume]);
      audio.noise=(time,duration,volume,cutoff)=>events.push([cutoff,duration,volume]);
      audio.tick();
      phrase.push(events);
      assert.equal(audio.beat,beat+1);
      assert.ok(Math.abs(audio.next-(beat+1)*15/bpm)<1e-9);
    }
    assert.deepEqual(phrase[128],phrase[0]);
    assert.notDeepEqual(phrase.slice(0,16),phrase.slice(64,80));
    if(['pop','eerie','heavy','phase'].includes(track))profiles.push(JSON.stringify(phrase.slice(0,16)));
  }
  assert.equal(new Set(profiles).size,4);
});
