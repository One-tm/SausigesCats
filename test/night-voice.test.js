import assert from 'node:assert/strict';
import test from 'node:test';
import {makeNightVoice} from '../src/night-voice.js';

test('Russian speech never selects a network voice and supports silence and replay',()=>{
  let voices=[{lang:'ru-RU',localService:false},{lang:'en-US',localService:true}];
  const spoken=[];
  const speech={getVoices:()=>voices,cancel:()=>{},speak:utterance=>spoken.push(utterance)};
  class Utterance{constructor(text){this.text=text;}}
  const narrator=makeNightVoice(speech,Utterance);
  assert.equal(narrator.available(),false);assert.equal(narrator.say('1P: держи луч'),false);
  const local={lang:'ru-RU',localService:true};voices=[...voices,local];
  assert.equal(narrator.available(),true);assert.equal(narrator.say('1P: держи луч'),true);
  assert.equal(spoken[0].text,'первый игрок: держи луч');assert.equal(spoken[0].voice,local);
  assert.equal(narrator.say('1P: держи луч'),false);assert.equal(narrator.say('1P: держи луч',{repeat:true}),true);
  narrator.stop();assert.equal(narrator.say('1P: держи луч'),true);
});
