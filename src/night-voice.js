export function makeNightVoice(speech,Utterance){
  let spoken='';
  const localRussian=()=>speech?.getVoices().find(voice=>voice.localService&&/^ru(?:-|_|$)/i.test(voice.lang));
  return {
    available:()=>Boolean(Utterance&&localRussian()),
    stop(){speech?.cancel();spoken='';},
    say(text,{repeat=false}={}){
      if(!text||(!repeat&&spoken===text)||!Utterance)return false;
      const voice=localRussian();if(!voice)return false;
      const line=text.match(/^(Искра|Шустрик|Енот): «([^»]+)»(.*)$/);
      const spokenText=line?line[2]+' '+line[3].trim():text;
      const utterance=new Utterance(spokenText.replace(/\b1P\b/g,'первый игрок').replace(/\b2P\b/g,'второй игрок'));
      utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=line?.[1]==='Шустрик'?1.04:.96;
      utterance.pitch=({Искра:1.12,Шустрик:1.04,Енот:.85})[line?.[1]]??1;
      speech.cancel();speech.speak(utterance);spoken=text;return true;
    }
  };
}
