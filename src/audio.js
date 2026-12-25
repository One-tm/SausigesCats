const musicStyles={
  pop:{bpm:120,roots:[36,43,45,41,36,43,45,41],thirds:[4,4,3,4],
    kick:[0,4,8,12],snare:[4,12],hat:[2,6,10,14],bass:[0,3,6,8,11,14],
    chords:[2,6,10,14],melody:[[[0,7,2],[3,12,2],[6,14,2],[8,16,3],[12,14,2],[14,12,2]],[[0,7,3],[4,4,2],[7,7,2],[10,12,2],[13,7,3]]]},
  eerie:{bpm:78,roots:[38,38,39,33,38,38,44,33],
    kick:[0,10],snare:[],hat:[7,15],bass:[0],chords:[0],
    melody:[[[2,12,3],[7,13,2],[12,18,3]],[[3,15,4],[11,13,4]]]},
  heavy:{bpm:100,roots:[40,40,43,38,40,40,41,38],
    kick:[0,3,7,8,11,14],snare:[4,12],hat:[0,2,4,6,8,10,12,14],bass:[0,3,6,8,11,14],chords:[],
    melody:[[[0,0,2],[3,0,1],[6,3,2],[8,0,2],[11,0,1],[14,5,2]],[[0,0,3],[4,7,2],[7,5,1],[8,3,2],[12,0,3]]]},
  hard:{bpm:156,roots:[41,41,39,42,41,41,44,39],
    kick:[0,3,6,8,10,11,14],snare:[4,12],hat:[0,2,4,6,8,9,10,11,12,14],bass:[0,2,3,6,8,10,11,14],chords:[],
    melody:[[[0,0,2],[3,0,1],[6,1,2],[8,12,2],[10,0,1],[11,0,1],[14,6,2]],[[0,0,2],[2,1,1],[4,6,2],[7,5,1],[8,0,3],[12,1,2],[14,0,2]]]}
};

export function musicTrack(game){
  if(!game)return 'menu';
  if(game.complete)return 'victory';
  if(game.room)return 'secret';
  const boss=game.boss;
  if(boss?.active&&!boss.dead){
    if(boss.phase===2)return 'phase';
    if(game.index===8&&boss.intro>0)return 'eerie';
    return 'heavy';
  }
  if(game.index===7)return 'heavy';
  if([1,3,6].includes(game.index)||game.index===8&&!game.free)return 'eerie';
  return 'pop';
}

const musicTracks={menu:'pop',pop:'pop',secret:'eerie',eerie:'eerie',heavy:'heavy',phase:'hard',victory:'pop'};
const midiHz=midi=>440*2**((midi-69)/12);
const effects={inhale:[38,41,45],bellLow:[48,55],bellHigh:[76,83],signal:[74,81,86],broadcast:[74,81,86,90,93],jump:[57,67],meow:[73,79,67],coin:[79,86],pickup:[67,74,81],paw:[51,38],hit:[52,64],magic:[48,64,76],dash:[69,52],hurt:[50,42],secret:[64,68,76],found:[67,72,76,84],gate:[55,60,67],checkpoint:[67,72],warn:[44,46],cleared:[60,64,67,72],phase:[45,52,57,69],victory:[67,72,76,79,84]};
export class GameAudio{
  constructor(save){this.save=save;this.track='menu';this.beat=0;this.next=0;}
  async init(){try{if(!this.ctx){this.ctx=new AudioContext();this.music=this.ctx.createGain();this.music.gain.value=0;this.sfx=this.ctx.createGain();this.music.connect(this.ctx.destination);this.sfx.connect(this.ctx.destination);this.update();}if(this.ctx.state==='suspended')await this.ctx.resume();}catch{}}
  setNarration(active){
    if(this.narrating===active)return;
    this.narrating=active;
    this.update();
  }
  balanceDialogue(clip){
    clip.onplaying=()=>{
      if(!clip.paused&&clip.volume>0){
        this.dialogue=clip;
        this.update();
      }
    };
    clip.onpause=clip.onended=clip.onerror=clip.onemptied=()=>{
      if(this.dialogue===clip){
        this.dialogue=null;
        this.update();
      }
    };
  }
  update(){
    if(!this.ctx)return;
    const gain=this.music.gain;
    const speaking=this.dialogue||this.narrating;
    const level=this.save.muted?0:this.save.music*(speaking ? .09 : .26);
    gain.cancelScheduledValues(this.ctx.currentTime);
    gain.setTargetAtTime(level,this.ctx.currentTime,this.save.muted ? .005 : speaking ? .04 : .18);
    this.sfx.gain.value=this.save.muted?0:this.save.sfx*.30;
  }
  set(track){
    if(this.track===track)return;
    this.track=track;this.beat=0;this.next=this.ctx?.currentTime||0;
    if(this.scoreGain){
      const oldGain=this.scoreGain;
      oldGain.gain.cancelScheduledValues(this.next);
      oldGain.gain.setTargetAtTime(0,this.next,.026);
      setTimeout(()=>oldGain.disconnect(),240);
      this.scoreGain=null;
    }
  }
  note(midi,start,duration,volume,type,dest,end=midi,{attack=.018,cutoff,detune=0}={}){
    if(!this.ctx)return;
    const osc=this.ctx.createOscillator(),env=this.ctx.createGain();
    osc.type=type;osc.detune.value=detune;osc.frequency.setValueAtTime(midiHz(midi),start);
    if(end!==midi)osc.frequency.exponentialRampToValueAtTime(midiHz(end),start+duration);
    env.gain.setValueAtTime(.0001,start);
    env.gain.exponentialRampToValueAtTime(volume,start+attack);
    env.gain.exponentialRampToValueAtTime(.0001,start+duration);
    if(cutoff){const filter=this.ctx.createBiquadFilter();filter.frequency.value=cutoff;osc.connect(filter);filter.connect(env);}
    else osc.connect(env);
    env.connect(dest);osc.start(start);osc.stop(start+duration+.02);
  }
  play(kind){
    if(this.ctx?.state!=='running')return;
    const start=this.ctx.currentTime;
    if(kind==='bolt'||kind==='surge'){
      this.noise(start,.12,.19,2800,this.sfx);
      this.note(kind==='bolt'?94:49,start,.22,.21,'triangle',this.sfx,kind==='bolt'?39:84);
    }else if(kind==='fan'||kind==='moonLeap'){
      const pitch=kind==='fan'?88:76;
      for(let i=0;i<3;i++)this.note(pitch+i*3,start+i*.038,.27,.15,'sine',this.sfx,pitch+i*3+5);
    }else if(kind==='parry'){
      this.noise(start,.09,.22,3000,this.sfx);
      for(const pitch of [78,88,97])this.note(pitch,start,.38,.17,'sine',this.sfx,pitch-1,{attack:.004});
    }else if(kind==='guardBreak'){
      this.noise(start,.17,.32,1150,this.sfx);
      this.note(76,start,.32,.26,'triangle',this.sfx,31);
    }else if(kind==='shield'||kind==='guard'){
      this.note(62,start,.19,.35,'triangle',this.sfx,36);
      this.note(79,start+.035,.68,.19,'sine',this.sfx);
      this.note(79,start+.05,.65,.14,'sine',this.sfx,79,{detune:11});
    }else if(kind==='haste'){
      for(const offset of [0,.08,.14]){
        this.noise(start+offset,.08,.12,3500,this.sfx);
        this.note(53,start+offset,.19,.18,'triangle',this.sfx,92);
      }
    }else if(kind==='chorus'){
      // The three radio pulses return as spoons tapping cups across the city.
      for(const delay of [0,.16,.32]){
        this.noise(start+delay,.04,.18,3900,this.sfx);
        this.note(84,start+delay,.32,.22,'sine',this.sfx,84,{attack:.003});
        this.note(98,start+delay,.12,.08,'sine',this.sfx);
      }
      for(const pitch of [60,67,76,84]){
        this.note(pitch,start+.51,2.1,.15,'triangle',this.sfx,pitch,{attack:.22});
        this.note(pitch,start+.55,2,.12,'sine',this.sfx,pitch,{detune:8,attack:.26});
      }
    }else if(effects[kind]){
      effects[kind].forEach((note,index)=>this.note(note,start+index*.064,kind==='meow'?.145:.13,.21,kind==='paw'?'triangle':'sine',this.sfx,kind==='meow'?note-4:note));
    }
  }
  transmission(index){
    if(this.ctx?.state!=='running')return;
    const start=this.ctx.currentTime;
    this.noise(start,.16,.18,1700,this.sfx);
    // The same three pulses drift down as the city loses power.
    for(let i=0;i<3;i++){
      const time=start+.06+i*.16;
      this.note(84-index,time,.105,.25,'sine',this.sfx,83-index);
      this.note(84-index,time+.08,.12,.065,'triangle',this.sfx);
    }
    // A short sound from the caller's surroundings follows the radio signal.
    const answer=start+.54;
    switch(index){
      case 0: // A spoon striking a cup
        this.note(89,answer,.48,.19,'sine',this.sfx,89,{attack:.003});
        this.note(104,answer,.12,.07,'sine',this.sfx);
        break;
      case 1: // Train wheels crossing rail joints
        for(const offset of [0,.08,.35,.43]){
          this.noise(answer+offset,.09,.14,1100,this.sfx);
          this.note(48,answer+offset,.14,.24,'triangle',this.sfx,31);
        }
        break;
      case 2: // Screens losing sync
        for(let i=0;i<6;i++)this.note(78-i*5,answer+i*.045,.05,.08,'square',this.sfx,75-i*5);
        this.noise(answer+.25,.18,.21,2500,this.sfx);
        break;
      case 3: // Water drops with a tunnel echo
        for(const offset of [0,.21,.42])this.note(58,answer+offset,.14,.29/(1+offset*7),'sine',this.sfx,88);
        break;
      case 4: // A cable ringing in the wind
        this.note(46,answer,1.12,.19,'triangle',this.sfx,44,{attack:.11});
        this.note(65,answer,.89,.13,'sine',this.sfx,63,{attack:.08});
        break;
      case 5: // A ghostly swell
        for(const detune of [-13,13])this.note(68,answer,.98,.13,'sine',this.sfx,80,{detune,attack:.41});
        break;
      case 6: // The archive projector clicking into gear
        for(let i=0;i<6;i++)this.noise(answer+i*.085,.035,i%2?.09:.18,1700,this.sfx);
        break;
      case 7: // A bouncing basketball
        for(const offset of [0,.32,.52,.65])this.note(53,answer+offset,.14,.38-offset*.3,'sine',this.sfx,29,{attack:.004});
        break;
      case 8: // The clock stops mid-tick
        this.noise(answer,.05,.24,3100,this.sfx);
        this.note(70,answer,.09,.18,'triangle',this.sfx,54);
        this.note(44,answer+.5,1.1,.32,'triangle',this.sfx,22);
        break;
    }
  }
  stopVoice(){
    if(!this.voiceGain)return;
    const bus=this.voiceGain;
    this.voiceGain=null;
    bus.gain.setTargetAtTime(0,this.ctx.currentTime,.012);
    setTimeout(()=>bus.disconnect(),80);
  }
  cartoonVoice(text){
    if(!text||!this.ctx||this.ctx.state!=='running')return false;
    this.stopVoice();
    const raccoon=text.startsWith('Енот:'), quick=text.startsWith('Шустрик:');
    const keeper=text.startsWith('Хранитель:');
    const base=keeper?103:text.startsWith('Мая:')?345:raccoon?144:quick?285:230;
    const phrase=keeper?[[0,.38,.95],[.42,.44,.72]]:raccoon?[[0,.23,.94],[.30,.46,.86]]:quick?[[0,.12,1],[.16,.14,1.18],[.36,.26,1.07]]:[[0,.26,1],[.32,.33,1.12]];
    const bus=this.ctx.createGain();bus.connect(this.sfx);this.voiceGain=bus;
    for(const [offset,length,accent] of phrase){
      const t=this.ctx.currentTime+.012+offset;
      const throat=this.ctx.createOscillator(),mouth=this.ctx.createBiquadFilter(),env=this.ctx.createGain();
      throat.type='sawtooth';
      throat.frequency.setValueAtTime(base*accent*.86,t);
      throat.frequency.exponentialRampToValueAtTime(base*accent*1.3,t+length*.34);
      throat.frequency.exponentialRampToValueAtTime(base*accent*(text.includes('?')?1.16:.72),t+length);
      mouth.type='bandpass';mouth.Q.value=2.4;
      mouth.frequency.setValueAtTime(base*2.5,t);
      mouth.frequency.exponentialRampToValueAtTime(base*6.4,t+length*.45);
      mouth.frequency.exponentialRampToValueAtTime(base*2.8,t+length);
      env.gain.setValueAtTime(.001,t);env.gain.exponentialRampToValueAtTime(.55,t+.035);
      env.gain.exponentialRampToValueAtTime(.001,t+length);
      throat.connect(mouth);mouth.connect(env);env.connect(bus);
      throat.onended=()=>{throat.disconnect();mouth.disconnect();env.disconnect();};
      throat.start(t);throat.stop(t+length+.01);
    }
    return true;
  }
  noise(start,duration,volume,cutoff,dest){
    if(!this.noiseBuffer){
      const rate=this.ctx.sampleRate;
      this.noiseBuffer=this.ctx.createBuffer(1,Math.ceil(rate*.2),rate);
      const samples=this.noiseBuffer.getChannelData(0);
      for(let index=0;index<samples.length;index++)samples[index]=Math.random()*2-1;
    }
    const source=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter(),env=this.ctx.createGain();
    source.buffer=this.noiseBuffer;filter.type='highpass';filter.frequency.value=cutoff;
    env.gain.setValueAtTime(volume,start);env.gain.exponentialRampToValueAtTime(.0001,start+duration);
    source.connect(filter);filter.connect(env);env.connect(dest);source.start(start,0,duration);
  }
  arrange(style,music,start,stepTime){
    const bar=Math.floor(this.beat/16)%8,step=this.beat%16,root=music.roots[bar];
    const song=this.scoreGain, pop=style==='pop', eerie=style==='eerie', hard=style==='hard';
    const secret=this.track==='secret', victory=this.track==='victory';
    const breakdown=bar===4&&!victory;
    if(!secret&&!breakdown&&music.kick.includes(step))this.note(46,start,eerie?.18:.125,eerie?.15:.37,'sine',song,27,{attack:.004});
    if(!breakdown&&(music.snare.includes(step)||hard&&bar===7&&step>=13)){
      this.noise(start,.13,hard?.29:.24,1100,song);
      this.note(51,start,.072,.15,'triangle',song,44,{attack:.004});
    }
    if(!breakdown&&music.hat.includes(step))this.noise(start,step===14?.082:.035,eerie?.064:.12,6300,song);
    if(music.bass.includes(step)&&(!breakdown||step===0)){
      const pitch=root+(pop&&step===6?7:0);
      this.note(pitch,start,stepTime*(eerie?14:step===0?2.45:1.55),eerie?.26:.32,pop||eerie?'triangle':'sawtooth',song,pitch,{cutoff:pop?650:280,attack:eerie?.14:.009});
    }
    if(music.chords.includes(step)){
      const intervals=eerie?[0,7,13]:[0,music.thirds[bar%4],7,14];
      for(const interval of intervals){
        const pitch=root+24+interval;
        this.note(pitch,start,stepTime*(eerie?13:2.4),eerie?.065:.095,eerie?'sine':'triangle',song,pitch,{attack:eerie?.35:.015});
      }
    }
    for(const [onset,interval,length] of music.melody[bar%2]){
      if(onset!==step||breakdown&&!eerie&&onset>0)continue;
      const minorThird=pop&&music.thirds[bar%4]===3&&(interval===4||interval===16);
      const pitch=root+(pop?36:24)+interval-(minorThird?1:0)+(victory&&bar>=4?12:0);
      const attack=eerie?.075:.009;
      if(pop||eerie){
        this.note(pitch,start,stepTime*length,.24,eerie?'sine':'triangle',song,pitch,{attack});
        this.note(pitch,start+(eerie?stepTime*3:.012),stepTime*length,eerie?.085:.10,eerie?'sine':'triangle',song,pitch,{attack,detune:eerie?-11:8});
      }else{
        for(const [offset,detune] of [[-12,-8],[-5,7],[0,0]]){
          this.note(pitch+offset,start,stepTime*length*.86,hard?.20:.19,'sawtooth',song,pitch+offset,{attack,cutoff:hard?2400:1200,detune});
        }
      }
    }
  }
  tick(){
    if(this.ctx?.state!=='running')return;
    const now=this.ctx.currentTime,style=musicTracks[this.track],music=musicStyles[style];
    const bpm=this.track==='secret'?86:this.track==='victory'?128:music.bpm,stepTime=15/bpm;
    if(this.next<now)this.next=now;
    if(!this.scoreGain){
      this.scoreGain=this.ctx.createGain();this.scoreGain.connect(this.music);
      this.scoreGain.gain.setValueAtTime(.05,now);
      this.scoreGain.gain.linearRampToValueAtTime(.88,now+.09);
    }
    while(this.next<=now+.075){
      this.arrange(style,music,this.next,stepTime);this.beat++;this.next+=stepTime;
    }
  }
}
