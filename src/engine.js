import {HUNTS,HUNT_ACTION} from './hunts.js';
import {caseMarker,RADIO_REPORTS} from './story.js';
import {CIRCUIT_GATE,districtLayout,hazardPhase,secretLayout} from './districts.js';
import {ARENA_FLAG,ARENA_OFFSET,collect, END, FLOOR, LEVELS,MID_FLAG} from './data.js';

const near=(point,target,distance)=>Math.abs(point-target)<=distance;
const avatars=(count,start=82)=>Array.from({length:count},(_,id)=>({id,x:start+id*40,y:FLOOR,vx:0,vy:0,face:1,hp:5,jumps:0,grounded:true,inv:0,hit:0,special:0,dash:0,airDash:false,land:0,stride:0,down:0,mo:0,shot:0,ride:null,lift:0}));
export function createGame(save,count=1,index=0,free=false,checkpoint=false){
  const level=LEVELS[index], layout=districtLayout(index);
  const flag=checkpoint==='arena'?ARENA_FLAG:checkpoint?MID_FLAG:82;
  return {save,count,index,free,level,layout,players:avatars(count,flag),time:0,hunt:HUNTS[index],checkpoint:flag,gate:!!checkpoint||free||!layout.gate,soloPlate:0,switchProgress:[],relays:new Set(flag===ARENA_FLAG?[0,1]:[]),crumbles:new Map(),
    boss:!free&&level.boss?{x:1840+ARENA_OFFSET,y:FLOOR,hp:index===8?108:58+index*4,max:index===8?108:58+index*4,phase:1,clock:0,attack:0,round:0,open:false,flash:0,intro:0,active:false,dead:false}:null,
    particles:[],shots:[],events:[],room:null,beacons:0,snacks:0,complete:false,exit:false};
}
const emit=(game,type,text)=>game.events.push({type,text});
function burst(game,x,y,color){for(let index=0;index<9;index++)game.particles.push({x,y,vx:Math.cos(index*2.4)*(50+index*12),vy:Math.sin(index*2.4)*120-45,life:.5+index*.025,color});}
function reset(player,x){Object.assign(player,{x,y:FLOOR,vx:0,vy:0,hp:5,inv:1.6,jumps:0,grounded:true,down:0,ride:null,lift:0,dash:0,airDash:false,land:0});}
function damage(game,player){if(player.inv>0||player.hp<=0||player.dash>.1)return;player.hp--;player.inv=1.25;player.vy=-270;player.grounded=false;burst(game,player.x,player.y-25,'#ff8b7a');emit(game,'hurt');if(!player.hp){player.down=game.count===1?3:5;emit(game,'notice',game.count>1?'Подойдите и нажмите «Действие», чтобы помочь!':'Возвращаемся к флажку…');}}
function ping(game,boss,amount){
  if(boss.intro>0||!boss.active||boss.dead)return;
  if(!boss.open){emit(game,'shield');return;}
  boss.hp=Math.max(0,boss.hp-amount);boss.flash=.17;burst(game,boss.x,boss.y-58,'#fce29c');emit(game,'hit');
  if(boss.hp>0)return;
  game.shots=game.shots.filter(shot=>shot.friendly);
  if(game.index===8&&boss.phase===1){boss.phase=2;boss.hp=144;boss.max=144;boss.intro=2;boss.clock=0;boss.attack=0;boss.round=0;boss.open=false;emit(game,'phase','Фаза 2 · Корона пробудилась!');return;}
  boss.dead=true;collect(game.save.bosses,game.index);
  if(game.index===8){game.save.win=true;collect(game.save.unlocked,9);collect(game.save.levels,game.index);game.complete=true;emit(game,'victory',game.level.hint);}
  else {collect(game.save.evidence,game.index);emit(game,'cleared',game.level.hint);}
}
const bossCombos={arc:['arc','slam'],beam:['beam','wave'],rain:['rain','ghost'],wave:['wave','slam'],slam:['slam','wave'],ghost:['ghost','rain'],king:['wave','beam']};
function bossAttack(game,boss){
  const combo=boss.phase===2?['rain','wave','slam']:bossCombos[game.level.pattern];
  const pattern=combo[(boss.round+boss.attack)%combo.length];
  const targets=game.players.filter(player=>player.hp&&player.x>=ARENA_FLAG-10);
  const target=targets[(boss.round+boss.attack)%targets.length];
  if(!target)return;
  const shoot=(x,y,vx,vy,kind,gravity=0,warning=0)=>game.shots.push({x,y,vx,vy,kind,gravity,warning:warning+.14,life:warning+4.14,friendly:false});
  const direction=Math.sign(target.x-boss.x)||-1;
  if(pattern==='arc'){for(let number=0;number<3;number++)shoot(boss.x,FLOOR-75,direction*(175+number*76),-480+number*67,'arc',620,.34);}
  if(pattern==='beam'){for(const offset of [22,78])shoot(boss.x,FLOOR-offset,direction*410,0,'beam',0,.55);}
  if(pattern==='rain'){for(const offset of [-110,0,116])shoot(target.x+offset,170,0,410,'rain',0,.62);}
  if(pattern==='wave'){for(const side of [-1,1])shoot(boss.x,FLOOR-20,side*(boss.phase===2?365:300),0,'wave',0,.48);}
  if(pattern==='slam'){for(const offset of [0,125*direction])shoot(target.x+offset,180,0,650,'slam',0,.75);}
  if(pattern==='ghost'){shoot(boss.x,FLOOR-56,direction*240,-25,'ghost',0,.32);shoot(boss.x,FLOOR-105,direction*310,70,'ghost',0,.65);}
  emit(game,'warn');
}
function updateBoss(game,boss,delta){
  boss.intro=Math.max(0,boss.intro-delta);boss.flash=Math.max(0,boss.flash-delta);
  if(boss.intro>0)return;
  boss.clock+=delta;
  const fast=boss.phase===2||boss.hp<=boss.max/2;
  const volleys=fast?[.16,1.05,1.9]:[.22,1.4];
  while(boss.attack<volleys.length&&boss.clock>=volleys[boss.attack]){bossAttack(game,boss);boss.attack++;}
  boss.open=boss.clock>=(fast?2.76:2.55);
  const center=1840+ARENA_OFFSET;
  const target=center+Math.sin(boss.round*2.15)*(fast?140:95);
  boss.x+=Math.sign(target-boss.x)*Math.min(Math.abs(target-boss.x),(fast?175:125)*delta);
  boss.y=FLOOR-(game.level.pattern==='rain'||game.level.pattern==='ghost'?24+Math.sin(game.time*3)*16:0);
  if(boss.clock>=5.2){boss.clock=0;boss.attack=0;boss.round++;boss.open=false;}
}
function enterRoom(game){
  if(game.level.requires!==undefined&&!game.save.skins.slice(0,game.count).includes(game.level.requires)){emit(game,'notice',`Нужен особый костюм: ${game.level.requires===3?'Робокот 3000':'Тёмный король'}.`);return;}
  const layout=secretLayout(game.index),got=game.save.secrets.includes(game.index);
  game.room={players:game.players,layout,got,ready:got||layout.kind==='climb',progress:[]};game.players=avatars(game.count,110);emit(game,'secret',layout.name);
}
function huntAction(game,player,action){
  const {hunt,layout,save,index}=game;
  if(!near(player.x,layout.door,44)||!near(player.y,FLOOR,42))return false;
  if(save.huntOpened.includes(index)||save.secrets.includes(index)){
    if(action==='use')enterRoom(game);
    return action==='use';
  }
  if(!save.huntSolved.includes(index))return false;
  if(action!==hunt.action){if(action==='use')emit(game,'notice',`В записке подсказывают другой приём: ${HUNT_ACTION[hunt.action]}.`);return action==='use';}
  if(game.level.requires!==undefined&&!save.skins.slice(0,game.count).includes(game.level.requires)){
    emit(game,'notice',`Механизм откликается на костюм «${game.level.requires===3?'Робокот 3000':'Тёмный король'}».`);return true;
  }
  collect(save.huntOpened,index);emit(game,'passage','В окружении открылся проход. «Действие» — войти.');burst(game,layout.door,FLOOR-38,'#f9d18c');return true;
}
function nearNode(player,node,range=37){return near(player.x,node.x,range)&&near(player.y,node.y,38);}
function advanceNodes(game,layout,progress,index){
  if(layout.order){
    if(layout.order[progress.length]!==index){progress.length=0;if(layout.order[0]===index)progress.push(index);emit(game,'notice','Порядок сбился. Сверьтесь с подсказкой и попробуйте снова.');return false;}
    progress.push(index);
  }else if(!progress.includes(index))progress.push(index);
  emit(game,'pickup');return progress.length===layout.nodes.length;
}
function touchRoom(game,player,action){
  const room=game.room,{layout}=room;
  if(action==='use'&&nearNode(player,layout.chest,46)){
    if(!room.ready){emit(game,'notice',layout.hint);return true;}
    if(!room.got){room.got=true;collect(game.save.secrets,game.index);if(game.level.skin!==undefined)collect(game.save.unlocked,game.level.skin);game.snacks+=15;emit(game,'found',game.level.skin!==undefined?'Тайник открыт · новый скин!':'Тайник открыт · +15 колбасок!');burst(game,layout.chest.x,layout.chest.y-24,'#ffdc75');}
    return true;
  }
  if(room.ready)return false;
  const expected={search:'use',sequence:'use',collect:'touch',break:'attack',plates:'use'}[layout.kind];
  if(expected!==action)return false;
  const index=layout.nodes.findIndex(node=>nearNode(player,node,action==='attack'?60:38));
  if(index<0)return false;
  if(layout.kind==='plates'){if(game.count===1)room.ready=true;}
  else if(advanceNodes(game,layout,room.progress,index))room.ready=true;
  if(room.ready)emit(game,'gate','Замок открыт. Заберите награду!');
  return true;
}
function districtSwitch(game,player){
  if(game.gate)return false;
  const index=game.layout.switches.findIndex(node=>nearNode(player,node));if(index<0)return false;
  if(advanceNodes(game,{nodes:game.layout.switches,order:game.layout.order},game.switchProgress,index)){game.gate=true;emit(game,'gate','Ворота открыты!');}
  return true;
}
function terrainForce(game,player){
  let force=0;
  for(const zone of game.room?.layout.zones||game.layout.zones){
    if(player.x<zone.x||player.x>zone.x+zone.w)continue;
    if(zone.lift&&player.y>260&&player.y<520&&player.lift===0){player.vy=Math.min(player.vy,zone.lift);player.jumps=0;player.lift=.8;player.grounded=false;player.ride=null;}
    if(zone.kind==='wind'&&!player.grounded)force+=Math.sin(game.time*1.35)*zone.force;
    if((zone.kind==='water'&&player.y>410)||(zone.kind==='belt'&&player.y>FLOOR-8))force+=zone.force;
  }
  return force;
}
function updatePlayer(game,player,input,delta){
  const room=game.room,boss=game.boss;
  for(const timer of ['inv','hit','special','dash','mo','shot','lift','land'])player[timer]=Math.max(0,player[timer]-delta);
  if(!player.hp){player.down-=delta;if(player.down<=0)reset(player,room?110:game.checkpoint);return;}
  const direction=Number(!!input.right)-Number(!!input.left);
  if(direction)player.face=direction;
  player.vx=(player.dash>.08?player.face*690:direction*262);
  if(input.jump&&player.jumps<2){player.vy=player.jumps?-500:-565;player.jumps++;player.grounded=false;player.ride=null;player.dash=Math.min(player.dash,.08);emit(game,'jump');}
  if(input.dash&&player.dash===0&&!player.airDash){player.airDash=!player.grounded;player.dash=.37;player.vx=player.face*690;emit(game,'dash');burst(game,player.x,player.y-20,'#8cedff');}
  if(input.attack&&player.hit===0){player.hit=.32;emit(game,'paw');if(room)touchRoom(game,player,'attack');else huntAction(game,player,'attack');if(!room&&boss&&!boss.dead&&near(player.x,boss.x,129)&&player.y>FLOOR-167)ping(game,boss,9);}
  if(input.special&&player.special===0){player.special=1.12;player.shot=.25;emit(game,'magic');if(!room&&!huntAction(game,player,'special'))game.shots.push({x:player.x+player.face*23,y:player.y-34,vx:player.face*555,vy:0,life:1.08,friendly:true});}
  if(input.use&&player.mo===0){
    player.mo=.23;emit(game,'meow');
    const friend=game.players.find(other=>other!==player&&near(other.x,player.x,64)&&near(other.y,player.y,78));
    if(friend&&!friend.hp){reset(friend,player.x+player.face*29);emit(game,'secret','Напарник снова на лапах!');}
    else if(room&&player.x<169){game.players=room.players;game.room=null;return;}
    else if(room&&touchRoom(game,player,'use')){return;}
    else if(!room&&!game.free&&game.relays.size<game.layout.relays.length&&game.layout.relays.some((relay,index)=>{
      if(!nearNode(player,relay,48)||game.relays.has(index))return false;
      game.relays.add(index);emit(game,'gate',game.relays.size===2?'Цепь замкнута. Проход открыт!':'Реле включено. Найдите второе.');return true;
    })){return;}
    else if(!room&&districtSwitch(game,player)){return;}
    else if(!room&&nearNode(player,game.hunt.note,27)){collect(game.save.huntNotes,game.index);emit(game,'riddle');return;}
    else if(!room&&huntAction(game,player,'use')){return;}
    else if(!room&&game.count===1&&game.layout.plates.some(pos=>near(player.x,pos,32))&&player.grounded)game.soloPlate=2;
    else if(!room&&!game.free&&near(player.x,caseMarker(game.index),54)&&player.y>FLOOR-100){collect(game.save.evidence,game.index);emit(game,'evidence');}
    else if(!room&&player.x>END-75&&(!boss||boss.dead)&&game.gate&&!game.complete){
      if(!game.free&&game.index===6&&!game.save.deduced){collect(game.save.evidence,6);emit(game,'deduction');}
      else game.exit=true;
      return;
    }
    else if(friend&&player.grounded&&friend.hp){friend.vy=-655;friend.jumps=1;friend.grounded=false;friend.ride=null;}
  }
  const force=terrainForce(game,player),oldX=player.x;
  if(player.ride){player.x+=platformX(player.ride,game.time)-platformX(player.ride,game.time-delta);player.y+=platformY(player.ride,game.time)-platformY(player.ride,game.time-delta);}
  const oldY=player.y;
  player.x=Math.min(room?720:END+28,Math.max(26,player.x+(player.vx+force)*delta));
  if(!room&&!game.gate&&oldX<=game.layout.gate&&player.x>game.layout.gate-20)player.x=game.layout.gate-20;
  if(!room&&!game.free&&game.relays.size<game.layout.relays.length&&oldX<=CIRCUIT_GATE&&player.x>CIRCUIT_GATE-20)player.x=CIRCUIT_GATE-20;
  const wasGrounded=player.grounded;
  if(wasGrounded)player.stride+=Math.abs(player.x-oldX)*.065;
  player.vy=!wasGrounded&&player.dash>.16?0:Math.min(960,player.vy+1510*delta);player.y+=player.vy*delta;player.grounded=false;player.ride=null;
  const surfaces=room?room.layout.platforms:game.layout.platforms;
  for(const plank of surfaces){
    if(plank.fragile&&boss?.phase===2||crumbleState(game,plank)==='gone')continue;
    const x=platformX(plank,game.time),y=platformY(plank,game.time);
    const landingY=Math.max(y,platformY(plank,game.time-delta));
    if(player.vy>0&&oldY<=landingY+.5&&player.y>=y&&player.x>x-12&&player.x<x+plank.w+12){
      if(!wasGrounded&&player.vy>140){player.land=.16;burst(game,player.x,y,'#b3a58a');}
      player.y=y;player.vy=0;player.jumps=0;player.airDash=false;player.grounded=true;player.ride=plank;
      if(plank.crumble&&!game.crumbles.has(plank))game.crumbles.set(plank,game.time);
      break;
    }
  }
  if(!room&&player.grounded&&player.y===FLOOR&&game.layout.springs.some(x=>near(player.x,x,19))){player.vy=-735;player.grounded=false;player.ride=null;emit(game,'jump');burst(game,player.x,FLOOR,'#9bfbcb');}
  if(player.y>650){damage(game,player);Object.assign(player,{x:room?110:game.checkpoint,y:FLOOR,vx:0,vy:0,jumps:0,dash:0,airDash:false,grounded:true,ride:null});}
  if(room){touchRoom(game,player,'touch');return;}
  for(const hazard of game.layout.hazards){if(player.x>=hazard.x&&player.x<=hazard.x+hazard.w&&player.y>FLOOR-(hazard.kind==='train'?56:43)&&hazardPhase(hazard,game.time)==='active')damage(game,player);}
  for(const snack of game.layout.snacks){if(!snack.got&&near(player.x,snack.x,25)&&near(player.y-26,snack.y,29)){snack.got=true;game.snacks++;if(snack.beacon){
      game.beacons++;
      if(game.beacons===3){
        for(const cat of game.players)if(cat.hp>0)cat.hp=Math.min(5,cat.hp+1);
        emit(game,'broadcast',RADIO_REPORTS[game.index]);
      }else emit(game,'signal',`Маяк ${game.beacons}/3 · зажгите три, чтобы поймать эфир и восстановить сердце.`);
    }else emit(game,'coin');
    burst(game,snack.x,snack.y,'#ffb079');}}
  if(player.x>=ARENA_FLAG&&game.checkpoint<ARENA_FLAG){game.checkpoint=ARENA_FLAG;emit(game,'arena','Новая контрольная точка!');}
  else if(player.x>=MID_FLAG&&game.checkpoint<MID_FLAG){game.checkpoint=MID_FLAG;emit(game,'checkpoint','Контрольная точка!');}
}
export function crumbleState(game,plank){
  const started=game.crumbles.get(plank);
  if(started===undefined)return 'solid';
  return game.time-started<.53?'shaking':'gone';
}
export const platformY=(plank,time)=>plank.y+Math.sin(time*1.2+(plank.x%29)/14)*(plank.lift||0);
export const platformX=(plank,time)=>plank.x+Math.sin(time*1.55)* (plank.motion||0);
export const occupied=(game,plate)=>game.players.some(player=>player.hp&&player.grounded&&near(player.x,plate,24)&&player.y===FLOOR);
export function step(game,inputs,delta){
  game.time+=delta;
  for(const [surface,started] of game.crumbles)if(game.time-started>=2.8)game.crumbles.delete(surface);
  game.soloPlate=Math.max(0,game.soloPlate-delta);
  const original=game.players;
  for(const player of original){updatePlayer(game,player,inputs[player.id]||{},delta);if(game.players!==original)break;}
  if(game.room?.layout.kind==='plates'&&!game.room.ready&&game.count===2&&game.room.layout.nodes.every(node=>occupied(game,node.x))){game.room.ready=true;emit(game,'gate','Противовесы сработали. Заберите награду!');}
  if(!game.room){
    if(!game.gate&&game.layout.mechanic==='plates'&&(game.count===1?game.soloPlate>0:game.layout.plates.every(plate=>occupied(game,plate)))){game.gate=true;emit(game,'gate','Ворота открыты!');}
    const boss=game.boss;
    if(boss&&!boss.dead){
      if(!boss.active&&game.players.some(player=>player.x>1508+ARENA_OFFSET)){boss.active=true;boss.intro=game.index===8?4:1.3;emit(game,'boss',game.index===8?'Хранитель: «Я зажигал ваши фонари. Потом всем стало всё равно. Посмотрим, как вам понравится город без света!»':`${game.level.boss} преграждает путь!`);}
      if(boss.active)updateBoss(game,boss,delta);
    }
    for(const shot of game.shots){shot.life-=delta;if(shot.warning>0){shot.warning-=delta;continue;}shot.x+=shot.vx*delta;shot.y+=shot.vy*delta;shot.vy+=(shot.gravity||0)*delta;
      if(shot.friendly){if(boss&&!boss.dead&&near(shot.x,boss.x,game.index===8?76:53)&&shot.y<boss.y&&shot.y>boss.y-(game.index===8?192:120)){ping(game,boss,15);shot.life=0;}}
      else if(shot.y>FLOOR+12){shot.life=0;}else for(const player of game.players){if(player.hp&&near(shot.x,player.x,shot.kind==='slam'?39:28)&&near(shot.y,player.y-24,34)){damage(game,player);shot.life=0;break;}}}
    game.shots=game.shots.filter(shot=>shot.life>0);
  }
  for(const particle of game.particles){particle.x+=particle.vx*delta;particle.y+=particle.vy*delta;particle.vy+=250*delta;particle.life-=delta;}game.particles=game.particles.filter(particle=>particle.life>0);
}







