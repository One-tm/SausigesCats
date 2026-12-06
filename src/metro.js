export const METRO_LINES={
  whistle:{actor:'Робокрыса',line:'Последний поезд отправляется! Кто там бежит за моим вагоном?',clip:'audio/metro/whistle.mp3'},
  missed:{actor:'Робокрыса',line:'Опоздали! Но в депо есть кольцо. Попробуйте ещё раз!',clip:'audio/metro/missed.mp3'},
  spark:{actor:'Робокрыса',line:'Хвост под напряжением! Берегите лапы!',clip:'audio/metro/spark.mp3'},
  magnet:{actor:'Робокрыса',line:'А теперь мой любимый фокус. Магнит, лови!',clip:'audio/metro/magnet.mp3'},
  ledger:{actor:'Робокрыса',line:'Стоп! В накладной груз, а вагон пустой. Вот запись. Ищите того, кто поставил печать!',clip:'audio/metro/ledger.mp3'}
};
export function newMetro(stage=0){
  return {stage,rear:13,started:false,braking:false,retry:false,hp:stage===2?0:3,turn:0,clock:0,target:26,discharged:false,relay:false};
}
export function metroLine(scene){
  if(scene.district!==1||scene.free)return null;
  const m=scene.metro;
  if(m.stage===0)return m.retry?'missed':'whistle';
  if(m.stage===2)return 'ledger';
  return m.turn%2?'magnet':'spark';
}
export function metroHint(scene){
  const m=scene.metro,coop=scene.players.length===2;
  if(m.stage===0)return (m.retry?'Поезд вернулся с кольца. ':'')+(coop?'Шустрик: держи «Действие» у сигнала на старте. Искра: догони вагон и нажми «Действие» у жёлтой скобы за третьим провалом.':'Перепрыгните три провала. Догоните жёлтую скобу хвостового вагона и нажмите «Действие».');
  if(m.stage===2)return 'Запись получена. Подойдите к выходу на Таймс-сквер и нажмите «Действие».';
  if(m.clock>=2.25&&!m.discharged)return coop?'Шустрик: держи «Действие» у зелёного реле. Искра: стреляй в грудную батарею!':'Батарея открыта! Стреляйте или ударьте лапкой.';
  if(m.discharged)return 'Одна секция батареи погасла. Следите за ушами и хвостом!';
  return m.turn%2?'Магнит запомнил место котика. Отойдите с полосы, пока груз наверху!':'Хвост набирает заряд. Перепрыгните бегущую по полу искру!';
}
export function placeOnTrain(scene){
  scene.players.forEach((cat,i)=>Object.assign(cat,{x:i?24.5:26,z:0,y:0,vy:0,jumps:0,hearts:3,hurt:0,dashTime:0,grounded:true}));
  scene.shots=[];
}
export function stepMetro(scene,inputs,dt){
  const m=scene.metro,[lead,partner]=scene.players;
  if(m.stage===0){
    m.braking=!!partner&&Math.abs(partner.x-3)<1.7&&!!(inputs[1]?.holdUse||inputs[1]?.use);
    if(inputs[0]?.right||inputs[0]?.dash)m.started=true;
    if(m.started)m.rear+=dt*(m.braking&&m.rear>23?1.55:2.65);
    if(lead.x>=24&&Math.abs(lead.x-m.rear)<1.9&&lead.y>-.15&&lead.y<2.6&&inputs[0]?.use&&(!partner||m.braking)){
      m.stage=1;placeOnTrain(scene);return true;
    }
    if(m.rear>35){
      Object.assign(m,newMetro(),{retry:true});
      scene.players.forEach((p,i)=>Object.assign(p,{x:2+i*.8,y:0,vy:0,jumps:0,dashTime:0}));
    }
  }else if(m.stage===1){
    m.clock+=dt;
    if(m.clock>=4.8){m.clock-=4.8;m.turn++;m.target=lead.x;m.discharged=false;}
    m.relay=!partner||(Math.abs(partner.x-24.5)<1.55&&!!(inputs[1]?.holdUse||inputs[1]?.use));
    const wave=29.5-(m.clock-1.1)*6.5;
    for(const cat of scene.players){
      const hit=m.turn%2?(m.clock>=1.4&&m.clock<1.7&&Math.abs(cat.x-m.target)<1.1):(m.clock>=1.1&&m.clock<2.25&&Math.abs(cat.x-wave)<.58&&cat.y<.52);
      if(hit&&!cat.hurt){
        cat.hurt=1.1;cat.hearts--;scene.heardBump=true;
        if(!cat.hearts){Object.assign(m,newMetro(1));placeOnTrain(scene);return false;}
      }
    }
    const landed=scene.shots.find(s=>s.owner===0&&Math.abs(s.x-29.5)<.7&&s.y<2.5);
    if(landed)scene.shots=scene.shots.filter(s=>s!==landed);
    if(m.clock>=2.25&&!m.discharged&&m.relay&&(landed||inputs[0]?.attack&&Math.abs(lead.x-29.5)<1.8)){
      m.hp--;m.discharged=true;scene.heardHit=true;
      if(!m.hp){m.stage=2;scene.shots=[];return true;}
    }
  }
  return false;
}
