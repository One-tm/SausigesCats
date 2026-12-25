const maleSpeaker=/^(Шустрик|Хранитель|Лев|Семён|Енот|Федя|Крокодил|Бульдог|Голубь|Король|Повар|Смальт|Механик|Сторож|Сварщик)/i;

function speechLine(text){
  const role=text.match(/^([А-ЯЁ][а-яёА-ЯЁ, -]{1,32})(?:\s+—|:)\s+(.+)$/u);
  const actor=role?.[1]||'';
  const dialogue=maleSpeaker.test(actor)||/^(Мая|Искра|Робокрыса|Заря|Рита|Кенгуру|Дежурная)/.test(actor);
  const words=(dialogue?role[2]:text)
    .replace(/04:17/g,'четыре семнадцать').replace(/04:18/g,'четыре восемнадцать')
    .replace(/\b1P\b/g,'первый игрок').replace(/\b2P\b/g,'второй игрок')
    .replace(/(\d+)\/(\d+)/g,'$1 из $2').replace(/3D/g,'три дэ')
    .replace(/→/g,', затем ').replace(/[«»]/g,'').replace(/[·|]/g,'. ')
    .replace(/[◈▤★♥]/g,'').replace(/\s+/g,' ').trim();
  return {actor,words};
}

export function makeNightVoice(speech,Utterance){
  let spoken='',active=null;
  const localRussian=()=>speech?.getVoices().filter(v=>v.localService&&/^ru(?:-|_|$)/i.test(v.lang))||[];
  function stop(){
    if(active){
      active.onend=active.onerror=null;
      active=null;
      speech.cancel();
    }
    spoken='';
  }
  function say(text,{repeat=false,volume=1,done,actor}={}){
    if(!text||(!repeat&&spoken===text)||!Utterance||!volume)return false;
    const voices=localRussian();
    if(!voices.length)return false;
    const line=speechLine(text);
    const role=actor||line.actor;
    const male=maleSpeaker.test(role);
    const preferred=male?/Pavel|Павел|Dmitry|Дмитрий/i:/Irina|Ирина|Svetlana|Светлана/i;
    const enhanced=voices.filter(v=>/neural|natural|premium|enhanced|улучшенн/i.test(v.name));
    const voice=enhanced.find(v=>preferred.test(v.name))||enhanced[0]||
      voices.find(v=>preferred.test(v.name))||voices[0];
    stop();
    const utterance=new Utterance(line.words);
    utterance.voice=voice;
    utterance.lang=voice.lang;
    utterance.volume=volume;
    const pace=role==='Шустрик'?1.05:role==='Хранитель' ? .93 : 1;
    const emphasis=line.words.endsWith('!') ? .04 : line.words.endsWith('…') ? -.05 : 0;
    utterance.rate=pace+emphasis;
    utterance.pitch=1;
    utterance.onend=utterance.onerror=()=>{
      if(active!==utterance)return;
      active=null;
      done?.();
    };
    spoken=text;
    active=utterance;
    speech.speak(utterance);
    return true;
  }
  return {available:()=>Boolean(Utterance&&localRussian().length),stop,say};
}

// Each scene owns a single audio channel. Changing scenes invalidates late media callbacks.
export function dialogueChannel(audio,media,narrator){
  let revision=0;
  audio.balanceDialogue(media);
  const release=media.onended;
  function stop(){
    revision++;
    media.onended=null;
    media.pause();
    narrator.stop();
    audio.setNarration(false);
  }
  function play(lines){
    stop();
    const current=revision;
    const queue=lines.filter(Boolean);
    function next(){
      if(current!==revision)return;
      const item=queue.shift();
      if(!item||audio.save.muted||!audio.save.sfx){
        audio.setNarration(false);
        return;
      }
      const read=()=>{
        if(current!==revision)return;
        if(!narrator.say(item.text||item,{actor:item.actor,volume:audio.save.sfx,repeat:true,done:next}))next();
        else audio.setNarration(true);
      };
      if(!item.clip){read();return;}
      audio.setNarration(false);
      media.volume=audio.save.sfx;
      media.src=item.clip;
      media.onended=()=>{release?.();next();};
      media.play().catch(()=>{
        if(current!==revision)return;
        if(item.text)read();
        else next();
      });
    }
    next();
  }
  return {stop,play};
}
