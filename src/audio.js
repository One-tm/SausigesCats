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
  async init(){try{if(!this.ctx){this.ctx=new AudioContext();this.music=this.ctx.createGain();this.sfx=this.ctx.createGain();this.music.connect(this.ctx.destination);this.sfx.connect(this.ctx.destination);this.update();}if(this.ctx.state==='suspended')await this.ctx.resume();}catch{}}
  update(){if(!this.ctx)return;this.music.gain.value=this.save.muted?0:this.save.music*.26;this.sfx.gain.value=this.save.muted?0:this.save.sfx*.30;}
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
  play(kind){if(!this.ctx||this.ctx.state!=='running'||!effects[kind])return;effects[kind].forEach((note,index)=>this.note(note,this.ctx.currentTime+index*.064,kind==='meow'?.145:.13,.21,kind==='paw'?'triangle':'sine',this.sfx,kind==='meow'?note-4:note));}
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
    const base=raccoon?144:quick?285:230;
    const phrase=raccoon?[[0,.23,.94],[.30,.46,.86]]:quick?[[0,.12,1],[.16,.14,1.18],[.36,.26,1.07]]:[[0,.26,1],[.32,.33,1.12]];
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
