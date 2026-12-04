import {NIGHT_LATER,NIGHT_LATER_STORY,NIGHT_MYSTERY,NIGHT_CACHES,nightEpilogue} from './night-campaign.js';

export const NIGHT_DISTRICTS=[
  {name:'Центральный парк',mode:'depth',length:24,depth:5,spots:[{x:6,z:-3,kind:'crate'},{x:13,z:3,kind:'raccoon'}],exit:{x:22,z:0},gaps:[],ledges:[]},
  {name:'Последний поезд',mode:'side',length:32,depth:0,spots:[{x:26,z:0,kind:'rat'}],exit:{x:30,z:0},gaps:[[8,10],[16,18],[22,24]],ledges:[{x:9,y:.55,w:1},{x:17,y:.8,w:1},{x:23,y:.55,w:1}]},
  {name:'Таймс-сквер',mode:'depth',length:29,depth:6,spots:[{x:6,z:-3,kind:'rat'},{x:6,z:3,kind:'pigeon'}],exit:{x:27,z:0},gaps:[[12,19]],ledges:[{x:15.5,z:-3,y:0,w:7,d:2.5,ally:'rat'},{x:12.8,z:3,y:.45,w:1.6,d:2,ally:'pigeon'},{x:15.5,z:3,y:1.1,w:1.45,d:2,ally:'pigeon'},{x:18.2,z:3,y:.55,w:1.6,d:2,ally:'pigeon'}]},
  ...NIGHT_LATER
];

export const NIGHT_STORY=[
  ['На ночном рынке пропали колбаски. Найдите ящик у зелёного фонаря.', 'Под колбасной бумагой — стекло, которое светится само. На ящике городская печать. Спросите Енота-повара.', 'Енот: «Я кормил ночную смену, вот и промолчал о подмене. Ящики увезли в метро». Соберитесь у выхода.'],
  ['Догоните последний поезд: перепрыгивайте провалы и осмотрите вагоны.', 'Робокрыса: «Печать настоящая. Но вагоны пустые. Я сохранила маршрут, пока его не стёрли». Соберитесь у выхода.'],
  ['Робокрыса у дальней стены откроет служебный лифт. Голубь у ближнего края проведёт по вывескам. Поговорите с одним из них.', 'Робокрыса: «Лифт поднят. Идите по настилу у дальней стены и заберите запись у ворот».', 'Голубь: «Я гасил рекламу ради гнёзд. Прыгайте по вывескам у ближнего края к записи у ворот».' ],
  ...NIGHT_LATER_STORY
];

export function newNight(count=1,checkpoint={}){
  const savedDistrict=Number.isInteger(checkpoint.district)&&NIGHT_DISTRICTS[checkpoint.district]?checkpoint.district:0;
  const ending=['restore','dawn'].includes(checkpoint.ending)&&savedDistrict===8?checkpoint.ending:null;
  const legacy=savedDistrict===2&&checkpoint.complete===true;
  const district=ending?0:legacy?3:savedDistrict;
  const ally=['rat','pigeon'].includes(checkpoint.ally)&&savedDistrict>=2?checkpoint.ally:savedDistrict>2?'pigeon':null;
  const secrets=Array.isArray(checkpoint.secrets)?[...new Set(checkpoint.secrets.filter(index=>Number.isInteger(index)&&NIGHT_CACHES[index]))]:[];
  const players=Array.from({length:count===2?2:1},(_,index)=>({x:2+index*.8,z:NIGHT_DISTRICTS[district].depth?index*.7:0,y:0,vy:0,jumps:0,face:1,stride:0,hurt:0}));
  return {district,players,ally,secrets,ending,free:!!ending,progress:0,modal:null,theory:0,message:legacy?'Запись найдена: свет уводили под землю.':'',boss:null,time:0};
}

export function nightCheckpoint(scene){return {district:scene.ending?8:scene.district,ally:scene.ally,secrets:scene.secrets,ending:scene.ending};}
export function nightCanExit(scene){return scene.free||(scene.district===2?!!scene.ally:scene.district!==8&&scene.progress===NIGHT_DISTRICTS[scene.district].spots.length);}
export function nightHint(scene){
  if(scene.message)return scene.message;
  if(scene.free)return nightEpilogue(scene.ending,scene.ally)+(scene.secrets.length>=3?' В парке открылась выставка найденных записок.':'')+' Откройте карту, чтобы посетить другие районы.';
  if(scene.boss?.hp)return `Фаза ${scene.boss.phase} из 2 · Корона: ${scene.boss.hp} · ${scene.boss.flash?'Опасная полоса — прыгайте или отойдите!':scene.boss.open?'Король открыт для удара!':'Следите за вспышкой.'}`;
  return NIGHT_STORY[scene.district][scene.district===2?(scene.ally==='rat'?1:scene.ally==='pigeon'?2:0):scene.progress];
}

export function nightChoose(scene,choice){
  if(scene.modal==='museum'){
    const clue=NIGHT_MYSTERY[scene.theory];
    if(choice!==clue.correct){scene.message=clue.nudge;return false;}
    scene.message='';scene.theory++;
    if(scene.theory===NIGHT_MYSTERY.length){scene.modal=null;scene.progress++;}
  }else if(scene.modal==='ending'&&['restore','dawn'].includes(choice)){
    Object.assign(scene,newNight(scene.players.length,{...nightCheckpoint(scene),district:8,ending:choice}));return true;
  }else if(scene.modal==='map'&&scene.free&&Number.isInteger(choice)&&NIGHT_DISTRICTS[choice]){
    scene.district=choice;scene.modal=null;scene.message='';scene.time=0;
    scene.players.forEach((player,index)=>Object.assign(player,{x:2+index*.8,z:NIGHT_DISTRICTS[choice].depth?index*.7:0,y:0,vy:0,jumps:0}));return true;
  }
  return false;
}

export function nightPlatforms(scene){
  const district=NIGHT_DISTRICTS[scene.district], depth=district.depth||1.7;
  const edges=[0,...district.gaps.flat(),district.length];
  const ground=edges.filter((_,index)=>index%2===0).map((from,index)=>{const end=edges[index*2+1];return {x:(from+end)/2,z:0,y:0,w:end-from,d:depth*2};});
  const ledges=district.ledges.filter(ledge=>(!ledge.ally||ledge.ally===scene.ally)&&(scene.free||!ledge.after||scene.progress>=ledge.after));
  return [...ground,...ledges];
}

const nightNear=(player,spot)=>Math.hypot(player.x-spot.x,player.z-spot.z)<1.65&&Math.abs(player.y)<1.3;
const nightClamp=(value,min,max)=>Math.min(max,Math.max(min,value));
export function stepNight(scene,inputs,delta){
  if(scene.modal)return false;
  const district=NIGHT_DISTRICTS[scene.district], platforms=nightPlatforms(scene);
  scene.time+=delta;
  const boss=scene.boss;
  if(boss?.hp){
    boss.clock+=delta;boss.cooldown=Math.max(0,boss.cooldown-delta);
    const cycle=boss.phase===1?2.65:2.15;
    if(boss.clock>=cycle){boss.clock-=cycle;boss.target=scene.players[boss.turn++%scene.players.length].x;}
    boss.flash=boss.clock>=.6&&boss.clock<1.22;
    boss.open=boss.clock>=1.48;
  }
  scene.players.forEach((player,index)=>{
    const input=inputs[index]||{};
    const horizontal=Number(Boolean(input.right))-Number(Boolean(input.left));
    const depth=district.depth?Number(Boolean(input.down))-Number(Boolean(input.up)):0;
    const norm=Math.hypot(horizontal,depth)||1, speed=4.8;
    const current=!scene.free&&scene.district===3&&scene.progress<2&&player.x>8&&player.x<20?1.1:0;
    const wind=!scene.free&&scene.district===5&&scene.progress&&player.x>10&&player.x<24&&player.y>0?.85:0;
    const belt=!scene.free&&scene.district===7&&scene.ally==='rat'&&scene.progress===1&&player.x>12&&player.x<21&&player.z<-2&&scene.time%8>5?-1.35:0;
    player.x=nightClamp(player.x+(horizontal*speed/norm+wind+belt)*delta,.35,district.length-.35);
    player.z=district.depth?nightClamp(player.z+(depth*speed/norm+current)*delta,-district.depth+.35,district.depth-.35):0;
    player.stride=horizontal||depth?player.stride+delta*14:0;player.hurt=Math.max(0,player.hurt-delta);
    if(horizontal)player.face=horizontal;
    if(input.jump&&player.jumps<2){player.vy=6.7;player.jumps++;}
    const before=player.y;
    player.vy-=19*delta;player.y+=player.vy*delta;
    const surface=platforms.reduce((top,{x,z=0,y,w,d=3.4})=>Math.abs(player.x-x)<=w/2&&Math.abs(player.z-z)<=d/2&&y<=before+.025?Math.max(top,y):top,-Infinity);
    if(player.vy<=0&&player.y<=surface){player.y=surface;player.vy=0;player.jumps=0;}
    if(player.y<-5){const safe=platforms.findLast(surface=>surface.y===0&&!surface.ally&&surface.x+surface.w/2<player.x);Object.assign(player,{x:safe?safe.x+safe.w/2-.85:2+index*.8,z:0,y:0,vy:0,jumps:0,stride:0});}
    if(boss?.hp&&boss.clock>=1.22&&boss.clock<1.38&&Math.abs(player.x-boss.target)<(boss.phase===1?1.7:2.6)&&player.y<.55&&!player.hurt){player.hurt=.75;player.x=Math.max(7,player.x-2);player.vy=2.8;}
    if(boss?.hp&&input.attack&&boss.open&&!boss.cooldown&&Math.abs(player.x-boss.x)<2.1&&Math.abs(player.y)<1.7){
      boss.hp--;boss.cooldown=.24;
      if(boss.hp===0&&boss.phase===1){boss.phase=2;boss.hp=5;boss.clock=0;boss.open=false;boss.target=player.x;}
      else if(boss.hp===0){scene.progress=1;scene.message='';}
    }
  });
  const interacts=spot=>scene.players.some((player,index)=>inputs[index]?.use&&nightNear(player,spot));
  const cache=NIGHT_CACHES[scene.district];
  if(scene.free){
    if(!scene.secrets.includes(scene.district)&&interacts(cache)){scene.secrets.push(scene.district);scene.message=cache.text;return true;}
    if(interacts(district.exit)){scene.modal='map';scene.message='';}
    return false;
  }
  if(scene.district===2&&!scene.ally){
    const friend=district.spots.find(interacts);
    if(friend){scene.ally=friend.kind;scene.message='';return true;}
  }else if(scene.district!==2&&!scene.boss?.hp&&district.spots[scene.progress]&&interacts(district.spots[scene.progress])){
    scene.message='';
    if(scene.district===6&&scene.progress===3){scene.modal='museum';return false;}
    if(scene.district===8){
      if(scene.progress===0)scene.boss={x:17.5,phase:1,hp:3,clock:0,target:scene.players[0].x,turn:0,open:false,flash:false,cooldown:0};
      else scene.modal='ending';
      return false;
    }
    scene.progress++;
    if(scene.district===7&&scene.progress===1)scene.message=scene.ally==='rat'?'Робокрыса останавливает ленту на пять секунд из восьми. Перейдите у дальней стены, затем найдите рубильник.':'Голуби отмечают обход по ближним подвесным платформам. Перепрыгните к рубильнику.';
    return false;
  }
  if(nightCanExit(scene)&&scene.players.every(player=>nightNear(player,district.exit))&&interacts(district.exit)){
    const square=scene.district===2;
    Object.assign(scene,newNight(scene.players.length,{...nightCheckpoint(scene),district:scene.district+1}));
    if(square)scene.message=scene.ally==='rat'?'Робокрыса передала запись ночной смене. Следы ведут в канализацию: найдите Крокодила.':'Голуби разнесли весть по крышам. Следы ведут в канализацию: найдите Крокодила.';
    return true;
  }
  if(!scene.secrets.includes(scene.district)&&interacts(cache)){scene.secrets.push(scene.district);scene.message=cache.text+' Цель: '+NIGHT_STORY[scene.district][scene.district===2?(scene.ally==='rat'?1:scene.ally==='pigeon'?2:0):scene.progress];return true;}
  return false;
}
