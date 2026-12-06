export const SWITCH_POST={x:47.5,z:2.8};
export const LIGHT_POOLS=[{x:49,z:0},{x:51,z:-1.4},{x:49,z:0}];
export const DEN={x:53,z:.8};
export function newDevourer(){
  return {phase:'lure',elapsed:0,freed:0,x:DEN.x,z:DEN.z,aimX:49,aimZ:0};
}
const within=(actor,point,radius)=>Math.hypot(actor.x-point.x,actor.z-point.z)<radius;
export function devourerHint(fight){
  return ({
    lure:'Встаньте в золотой круг и заманите Пожирателя под светильник.',
    inhale:'Он втягивает воздух! След уже намечен. Отбегите в сторону или перепрыгните бросок.',
    charge:'Берегитесь лап!',
    dazed:'Рога застряли! Нажмите «Действие» у рычага с зелёной ручкой. Вдвоём второй котик может ждать у рычага.',
    retreat:'Светлячок свободен! Ищите следующий золотой круг.'
  })[fight.phase];
}
function pose(fight,phase){fight.phase=phase;fight.elapsed=0;}
export function stepDevourer(scene,inputs,dt){
  const f=scene.market.devourer, pool=LIGHT_POOLS[f.freed];
  f.elapsed+=dt;
  if(f.phase==='lure'){
    const bait=scene.players.find(cat=>within(cat,pool,.82));
    if(bait){f.aimX=bait.x;f.aimZ=bait.z;pose(f,'inhale');scene.heardGrowl=true;}
  }else if(f.phase==='inhale'){
    if(f.elapsed>=1.65-f.freed*.15)pose(f,'charge');
  }else if(f.phase==='charge'){
    const t=Math.min(1,f.elapsed/.52);
    f.x=DEN.x+(f.aimX-DEN.x)*t;f.z=DEN.z+(f.aimZ-DEN.z)*t;
    const hit=scene.players.find(cat=>cat.y<.76&&within(cat,f,.8)&&!cat.hurt);
    if(hit){
      Object.assign(hit,{x:47,z:1,y:.25,vy:2,hurt:1});
      scene.heardBump=true;pose(f,'retreat');
    }else if(t===1)pose(f,'dazed');
  }else if(f.phase==='dazed'){
    if(scene.players.some((cat,i)=>inputs[i]?.use&&within(cat,SWITCH_POST,1.55))){
      f.freed++;scene.heardSpark=true;
      scene.bursts.push({x:f.x,z:f.z,y:1.3,life:.5,kind:'spark'});
      if(f.freed===3){scene.progress=7;scene.market.dawn=scene.time;pose(f,'defeated');}
      else pose(f,'retreat');
    }else if(f.elapsed>5)pose(f,'retreat');
  }else if(f.phase==='retreat'){
    f.x+=(DEN.x-f.x)*Math.min(1,dt*5);f.z+=(DEN.z-f.z)*Math.min(1,dt*5);
    if(f.elapsed>=1.15){f.x=DEN.x;f.z=DEN.z;pose(f,'lure');}
  }
}
