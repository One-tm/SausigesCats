import assert from 'node:assert/strict';
import test from 'node:test';
import {makeNightVoice,dialogueChannel} from '../src/night-voice.js';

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

test('narration plays dialogue in order, switches local voices and drops interrupted lines',()=>{
  const said=[];
  const voices=['Irina','Pavel'].map(name=>({name,lang:'ru-RU',localService:true}));
  const speaker=makeNightVoice({getVoices:()=>voices,speak:u=>said.push(u),cancel(){}},
    class {constructor(text){this.text=text;}});
  const audio={save:{sfx:.7},balanceDialogue(){},setNarration(){}};
  const media={pause(){},play:async()=>{}};
  const channel=dialogueChannel(audio,media,speaker);
  channel.play(['Мая: Уже 04:17.',{clip:'radio.mp3'},'Шустрик — Слышу!']);
  assert.equal(said[0].text,'Уже четыре семнадцать.');
  assert.equal(said[0].voice.name,'Irina');
  said[0].onend();
  assert.equal(media.src,'radio.mp3');
  media.onended();
  assert.equal(said[1].voice.name,'Pavel');
  assert.equal(said[1].volume,.7);
  channel.play(['Первая строка','Устаревшая строка']);
  const delayed=said.at(-1).onend;
  channel.play(['Новая сцена']);
  delayed();
  assert.equal(said.at(-1).text,'Новая сцена');
  audio.save.muted=true;
  channel.play(['Тишина']);
  assert.equal(said.length,4);
});
