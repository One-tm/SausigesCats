export const SEWER_LINES={
  drainEntry:{actor:'Крокодил',line:'Кто открыл шлюзы? Моя мастерская сейчас уплывёт! Найдите насос с медным колесом!',clip:'audio/sewer/drainEntry.mp3'},
  priming:{actor:'Крокодил',line:'Один насос воду не вытянет. Дайте напор на входе и откройте дальний клапан!',clip:'audio/sewer/priming.mp3'},
  gauge:{actor:'Крокодил',line:'Стрелку видите? На зелёном сбрасывайте давление!',clip:'audio/sewer/gauge.mp3'},
  wake:{actor:'Крокодил',line:'Костюм заклинило! Если хвост поднимется, прыгайте!',clip:'audio/sewer/wake.mp3'},
  jet:{actor:'Крокодил',line:'Из пасти сейчас хлынет вода! В сторону!',clip:'audio/sewer/jet.mp3'},
  release:{actor:'Крокодил',line:'Спасибо! Шестерни отпустило. На мосту найдите трубу с такой же меткой!',clip:'audio/sewer/release.mp3'}
};
export const SEWER_POINTS=[{x:6,z:-3},{x:12,z:3},{x:23,z:-3},{x:34,z:3},{x:45,z:0}];
export const DRAINS=[{x:48,z:-2.5},{x:50,z:2.5}];
export function sewerLine(s){
  if(s.free||s.district!==3)return null;
  if(s.progress===5)return s.hydro.turn%2?'jet':'wake';
  return ['drainEntry','priming','priming','gauge','wake',null,'release'][s.progress];
}
export function sewerHint(s){
  const h=s.hydro,coop=s.players.length===2;
  if(s.progress===5){
    const count='Пломбы '+(3-h.hp)+'/3. ';
    if(h.spent)return count+'Клапан сработал. Следите за хвостом и пастью!';
    if(h.clock>=2.25)return count+(coop?'Оба котика: удерживайте «Действие» у разных колёс!':'Сбросьте давление действием у '+(h.turn%2?'ближнего жёлтого':'дальнего бирюзового')+' колеса!');
    return count+(h.turn%2?'Пасть набирает воду. Уйдите с отмеченной полосы!':'Хвост поднят. Прыгайте через расходящийся водяной круг!');
  }
  return ['Поговорите с механиком у дальней трубы.',coop?'Шустрик держит «Действие» у медного колеса. Искра открывает дальний клапан за потоком.':'Закрепите медное колесо у ближней стены действием.',
    'Течение толкает вбок. Перейдите к бирюзовому клапану у дальней стены и нажмите «Действие».',
    'Пройдите против течения к манометру у ближней стены. Сбросьте давление действием, когда стрелка войдёт в зелёный сектор.',
    'Войдите в машинный зал. Нажмите «Действие» у механика.',null,'Шлюз открыт. Идите к выходу на мост.'][s.progress];
}
export const pressureLow=t=>t%3.6>=1.6;
const at=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)<1.65&&p.y<1.4;
export function sewerFlow(s,p){
  if(s.free||s.district!==3||p.y>.38||Math.abs(p.z)>3.6||SEWER_POINTS.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<1.4))return [0,0];
  if(p.x>8&&p.x<22&&s.progress<3)return [0,1.25];
  if(p.x>28&&p.x<38&&s.progress===3)return [pressureLow(s.time)?-.6:-2.35,0];
  return [0,0];
}
export function stepSewer(s,inputs,dt){
  const h=s.hydro,ps=s.players,coop=ps.length===2;
  const use=q=>ps.some((p,i)=>inputs[i]?.use&&at(p,q));
  const held=(i,q)=>at(ps[i],q)&&(inputs[i]?.use||inputs[i]?.holdUse);
  if(s.progress<5){
    const before=s.progress;
    if(before===0&&use(SEWER_POINTS[0]))s.progress=1;
    if(before===1&&(!coop?use(SEWER_POINTS[1]):held(1,SEWER_POINTS[1])&&inputs[0]?.use&&at(ps[0],SEWER_POINTS[2])))s.progress=coop?3:2;
    if(before===2&&use(SEWER_POINTS[2]))s.progress=3;
    if(before===3&&pressureLow(s.time)&&use(SEWER_POINTS[3]))s.progress=4;
    if(before===4&&use(SEWER_POINTS[4])){
      s.progress=5;ps.forEach((p,i)=>Object.assign(p,{x:i?50:48,z:i?2.5:-2.5,y:0,vy:0,hearts:3,hurt:0}));
    }
    if(s.progress!==before){s.message='';s.heardSpark=true;return true;}
  }else if(s.progress===5){
    h.clock+=dt;
    if(h.clock>=6){h.clock-=6;h.turn++;h.spent=false;h.targetZ=ps[0].z;}
    for(const p of ps){
      const r=Math.hypot(p.x-52,p.z);
      const hit=h.turn%2?(h.clock>=1.35&&h.clock<1.85&&Math.abs(p.z-h.targetZ)<.85&&p.x>=44&&p.x<54):
        (h.clock>=1&&h.clock<2.25&&Math.abs(r-(h.clock-1)*6)<.42&&p.y<.5);
      if(hit&&!p.hurt){
        p.hearts--;p.hurt=1.2;s.heardBump=true;
        if(!p.hearts){Object.assign(h,{clock:0,turn:0,hp:3,spent:false,targetZ:0});ps.forEach((cat,i)=>Object.assign(cat,{hearts:3,x:i?50:48,z:i?2.5:-2.5,hurt:1.2}));return false;}
      }
    }
    if(!h.spent&&h.clock>=2.25&&(coop?(held(0,DRAINS[0])&&held(1,DRAINS[1])||held(1,DRAINS[0])&&held(0,DRAINS[1])):use(DRAINS[h.turn%2]))){
      h.spent=true;h.hp--;s.heardHit=true;
      if(!h.hp){s.progress=6;return true;}
    }
  }
  return false;
}
