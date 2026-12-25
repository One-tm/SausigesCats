import {HUNTS,HUNT_ACTION} from './hunts.js';
import {caseMarker,MORNING,RADIO_REPORTS} from './story.js';
import {BRANCH_DOOR,CIRCUIT_GATE,districtLayout,hazardPhase,lidRaised,secretLayout,sideRoute} from './districts.js';
import {activeGear,SKINS,ARENA_FLAG,ARENA_OFFSET,collect,COURT_SKINS,END,FLOOR,GEAR,LEVELS,MID_FLAG} from './data.js';
import {arenaLanding,arenaProjectile,arenaStomp,arenaStrike,arenaUse,counterShot,PAW_TIME,createArenaFight,createPatrols,startCrownRitual,updateArenaFight,updatePatrols} from './combat.js';
import {verticalLayout,verticalPulse,verticalVault} from './vertical.js';

const near=(point,target,distance)=>Math.abs(point-target)<=distance;
const artifactHealth=save=>5+Math.floor(save.artifacts.length/3);
function avatars(count,start,save,gear=[]){
  const maxHp=artifactHealth(save);
  return Array.from({length:count},(_,id)=>({
    id,x:start+id*40,y:FLOOR,vx:0,vy:0,face:1,maxHp,hp:maxHp,sparks:gear[id]?.charm==='dawn'?3:0,
    jumps:0,grounded:true,inv:0,hit:0,special:0,dash:0,airDash:false,land:0,stride:0,sprint:0,down:0,mo:0,shot:0,ride:null,lift:0
  }));
}
export function createGame(save,count=1,index=0,free=false,checkpoint=false){
  const level=LEVELS[index], layout=districtLayout(index);
  const flag=checkpoint==='arena'?ARENA_FLAG:checkpoint?MID_FLAG:82;
  return {save,count,index,free,level,layout,players:avatars(count,flag,save,save.gear),time:0,hunt:HUNTS[index],checkpoint:flag,gate:!!checkpoint||free||!layout.gate,fireflyCarrier:null,switchProgress:[],goals:new Set(flag===ARENA_FLAG?layout.circuit.targets.keys():[]),deadline:0,crumbles:new Map(),branch:sideRoute(index),branchCleared:false,
    boss:!free&&level.boss?createArenaFight(level.pattern):null,enemies:free?[]:createPatrols(index),
    particles:[],popups:[],shots:[],events:[],room:null,beacons:0,snacks:0,complete:false,exit:false};
}
export function choosePlan(game,choice){
  if(game.free||game.verticalTrial||game.arenaTrial||game.checkpoint<MID_FLAG||
    game.save.decisions[game.index]!=null||![0,1].includes(choice))return false;
  game.save.decisions[game.index]=choice;
  return true;
}
function hasPlan(game,choice){
  return !game.free&&!game.arenaTrial&&!game.verticalTrial&&game.save.decisions[game.index]===choice;
}
const emit=(game,type,text)=>game.events.push({type,text});
function burst(game,x,y,color){for(let index=0;index<9;index++)game.particles.push({x,y,vx:Math.cos(index*2.4)*(50+index*12),vy:Math.sin(index*2.4)*120-45,life:.5+index*.025,color});}
function reset(player,x,y=FLOOR){Object.assign(player,{x,y,vx:0,vy:0,sprint:0,hp:player.maxHp,inv:1.6,jumps:0,grounded:true,down:0,ride:null,lift:0,dash:0,airDash:false,land:0});}
function chargeGuard(game,player){
  if(player.sparks===3)return;
  player.sparks++;
  if(player.sparks===3){
    burst(game,player.x,player.y-30,'#ffdc84');
    emit(game,'guard','Щит заряжен! Следующий удар поглотит щит.');
  }
}
function parry(game,player,shot){
  player.special=0;
  burst(game,shot.x,shot.y,'#72ffec');
  emit(game,'parry');
  chargeGuard(game,player);
}
function combatNumber(game,x,y,text,color){
  game.popups.push({x,y,text,color,life:.9});
}
function earnSnacks(game,count,point){
  const bonuses=Math.floor((game.snacks%10+count)/10);
  game.snacks+=count;
  combatNumber(game,point.x,point.y-36,'+'+count*10,'#ffe27c');
  if(!bonuses)return;
  // Secret rooms use temporary avatars. Keep their rewards on the returning team too.
  const teams=[game.players];
  for(let room=game.room;room;room=room.parent)teams.push(room.players);
  for(const team of teams)for(const cat of team){
    if(!cat.hp)continue;
    for(let i=0;i<bonuses;i++){
      if(cat.hp<cat.maxHp)cat.hp++;
      else if(cat.sparks<3)cat.sparks++;
      else cat.inv+=2;
    }
  }
  burst(game,point.x,point.y,'#ffdb7d');
  emit(game,'bonus',`Бонус за колбаски ×${bonuses} · сердце, искра или две секунды защиты!`);
}
function pickArtifact(game,player){
  const {artifact}=game.layout;
  if(game.arenaTrial||game.verticalTrial||game.save.artifacts.includes(game.index)||
     !near(player.x,artifact.x,29)||!near(player.y-26,artifact.y,32))return;
  collect(game.save.artifacts,game.index);
  const count=game.save.artifacts.length;
  const extra=count%3===0;
  if(extra)for(const cat of game.players){
    cat.maxHp=artifactHealth(game.save);
    if(cat.hp)cat.hp++;
  }
  burst(game,artifact.x,artifact.y,artifact.color);
  combatNumber(game,artifact.x,artifact.y-30,extra?'+1 ♥':artifact.icon,artifact.color);
  emit(game,'artifact',`${artifact.name} · артефакты ${count}/${LEVELS.length}${extra?' · +1 сердце к максимуму каждого котика!':''}`);
}
function damage(game,player){
  if(player.inv>0||player.hp<=0||player.dash>.1)return;
  player.inv=hasPlan(game,0)?2.5:1.25;
  if(player.sparks===3){
    player.sparks=0;
    burst(game,player.x,player.y-25,'#ffdc84');
    emit(game,'guardBreak');
    return;
  }
  combatNumber(game,player.x,player.y-87,'−1','#ff8270');
  player.hp--;player.vy=-270;player.grounded=false;
  burst(game,player.x,player.y-25,'#ff8b7a');emit(game,'hurt');
  if(!player.hp){player.down=game.count===1?3:5;emit(game,'notice',game.count>1?'Подойдите и нажмите «Действие», чтобы помочь!':'Возвращаемся к флажку…');}
}
function ping(game,boss,amount){
  if(boss.intro>0||!boss.active||boss.dead)return;
  combatNumber(game,boss.x,boss.y-105,'−'+Math.min(amount,boss.hp),'#fff4c2');
  boss.hp=Math.max(0,boss.hp-amount);boss.flash=.17;burst(game,boss.x,boss.y-58,'#fce29c');emit(game,'hit');
  if(boss.hp>0)return;
  game.shots=game.shots.filter(shot=>shot.friendly);
  if(game.index===8&&boss.phase===1){startCrownRitual(boss);emit(game,'phase','Фаза 2 · Корона пробудилась!');return;}
  boss.dead=true;collect(game.save.bosses,game.index);
  if(boss.pattern==='basket'){
    for(const skin of COURT_SKINS)collect(game.save.unlocked,skin);
    collect(game.save.gearFound,'ball');
  }
  if(game.index===8){game.save.win=true;collect(game.save.unlocked,9);collect(game.save.levels,game.index);game.complete=true;emit(game,'victory',game.level.hint);}
  else {collect(game.save.evidence,game.index);emit(game,'cleared',game.level.hint);}
}
function hitPatrol(game,enemy,amount){
  enemy.hp=Math.max(0,enemy.hp-amount);enemy.flash=.18;
  burst(game,enemy.x,enemy.y-15,enemy.hp?'#fce29c':'#a2ebd5');emit(game,'hit');
  if(!enemy.hp){earnSnacks(game,1,enemy);emit(game,'coin');}
}
function enterRoom(game){
  if(game.level.requires!==undefined&&!game.save.skins.slice(0,game.count).includes(game.level.requires)){emit(game,'notice',`Нужен особый костюм: ${game.level.requires===3?'Робокот 3000':'Тёмный король'}.`);return;}
  const layout=secretLayout(game.index),reward=Object.keys(GEAR).find(id=>GEAR[id].cache&&GEAR[id].level===game.index);
  const got=game.save.secrets.includes(game.index)&&(!reward||game.save.gearFound.includes(reward));
  game.room={players:game.players,layout,reward,got,ready:got||layout.kind==='climb',progress:[]};game.players=avatars(game.count,110,game.save);emit(game,'secret',layout.name);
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
function roomSpawn(game,place){
  game.players=avatars(game.count,place.x,game.save).map(player=>({...player,y:place.y,mo:.25}));
}
function moveVerticalTeam(game,place){
  for(const player of game.players){
    reset(player,place.x+player.id*40,place.y);player.mo=.25;
  }
}
export function enterVertical(game,record){
  const layout=verticalLayout(game.index,record?.section);
  if(!layout)return false;
  if(record)game.players.forEach(player=>reset(player,BRANCH_DOOR+player.id*32));
  game.room={layout,players:game.players,flag:!!record?.flag,progress:[],opened:false};
  roomSpawn(game,game.room.flag?layout.flag:layout.start);
  return true;
}
function completeDetour(game){
  game.branchCleared=true;
  earnSnacks(game,5,game.players[0]);
  game.layout.circuit.targets.forEach((point,index)=>{
    if(point.x<2390)game.goals.add(index);
  });
}
function leaveVertical(game,room,cleared){
  game.players=room.players;game.room=null;
  if(cleared){
    game.players.forEach(player=>reset(player,2390+player.id*35));
    if(!game.branchCleared){completeDetour(game);}
  }
  emit(game,'vertical-exit',cleared?'Обход пройден. Продолжайте справа.':'Вы вернулись к входу.');
}
function touchVertical(game,player,action){
  const room=game.room,{layout}=room;
  if(action==='touch'&&!room.flag&&player.hp&&player.grounded&&nearNode(player,layout.flag,48)){
    room.flag=true;emit(game,'vertical-save','Контрольная точка секции.');return true;
  }
  const secret=layout.secret;
  if(secret&&nearNode(player,secret.door,38)&&game.save.verticalClues.includes(secret.id)){
    if(action==='use'&&(room.opened||game.save.verticalRelics.includes(secret.id))){
      const vault=verticalVault(secret,layout.tint),got=game.save.verticalRelics.includes(secret.id);
      game.room={layout:vault,parent:room,players:game.players,progress:[],ready:got,got};
      roomSpawn(game,{x:110,y:FLOOR});emit(game,'secret',vault.name);return true;
    }
    if(action===secret.action){
      room.opened=true;emit(game,'notice','За панелью открылся проход. Нажмите «Действие».');return true;
    }
  }
  if(action!=='use')return false;
  if(secret&&!game.save.verticalClues.includes(secret.id)&&nearNode(player,secret.clue,31)){
    collect(game.save.verticalClues,secret.id);emit(game,'vertical-clue',secret.text);return true;
  }
  const exit=layout.exits.find(portal=>nearNode(player,portal,48));
  if(exit){
    if(!room.flag){emit(game,'notice','Сначала пройдите через флажок в этой секции.');reset(player,layout.start.x,layout.start.y);return true;}
    if(exit.next){
      room.layout=verticalLayout(game.index,exit.next);room.flag=false;room.opened=false;
      moveVerticalTeam(game,room.layout.start);emit(game,'vertical-save',room.layout.title);
    }else leaveVertical(game,room,true);
    return true;
  }
  if(nearNode(player,layout.start,43)){leaveVertical(game,room,false);return true;}
  return false;
}
function advanceNodes(game,layout,progress,index){
  if(layout.order){
    if(layout.order[progress.length]!==index){progress.length=0;if(layout.order[0]===index)progress.push(index);emit(game,'notice','Порядок сбился. Сверьтесь с подсказкой и попробуйте снова.');return false;}
    progress.push(index);
  }else if(!progress.includes(index))progress.push(index);
  emit(game,'pickup');return progress.length===layout.nodes.length;
}
function touchRoom(game,player,action){
  const room=game.room,{layout}=room;
  if(layout.kind==='vertical')return touchVertical(game,player,action);
  if(layout.kind==='vault'){
    if(action==='use'&&player.x<169){game.players=room.players;game.room=room.parent;return true;}
    if(action==='use'&&nearNode(player,layout.chest,43)){
      if(!room.ready){emit(game,'notice',layout.hint);return true;}
      if(!room.got){room.got=true;collect(game.save.verticalRelics,layout.secret.id);earnSnacks(game,20,layout.chest);emit(game,'vertical-relic',`Находка: ${layout.secret.relic}`);}
      return true;
    }
    if(room.ready||action!==layout.task)return false;
    const node=layout.nodes.findIndex(point=>nearNode(player,point,40));
    if(node<0)return false;
    room.ready=advanceNodes(game,layout,room.progress,node);
    if(room.ready)emit(game,'gate','Сундук открыт. Нажмите «Действие» у сундука.');
    return true;
  }
  if(layout.kind==='route'){
    if(action!=='use')return false;
    const relay=layout.nodes.findIndex(node=>nearNode(player,node,48));
    if(relay>=0){
      if(!room.progress.includes(relay)){room.progress.push(relay);emit(game,'pickup','Контакт замкнут.');}
      return true;
    }
    const exit=nearNode(player,layout.finish,48);
    if(!exit&&!nearNode(player,layout.start,43))return false;
    if(exit&&room.progress.length<layout.nodes.length){
      emit(game,'notice','Шлюз закрыт. Ищите оба контакта в шахте.');
      reset(player,layout.start.x,layout.start.y);return true;
    }
    game.players=room.players;game.room=null;
    if(exit){
      game.players.forEach(cat=>{Object.assign(cat,{x:2390+cat.id*35,y:FLOOR,vy:0,vx:0,ride:null,jumps:0,grounded:true});});
      if(!game.branchCleared){completeDetour(game);emit(game,'gate','Обход пройден. Продолжайте справа.');}
    }
    return true;
  }
  if(action==='use'&&nearNode(player,layout.chest,46)){
    if(!room.ready){emit(game,'notice',layout.hint);return true;}
    if(room.reward&&!room.got){
      collect(game.save.gearFound,room.reward);
      if(!game.save.gear[player.id].weapon)game.save.gear[player.id].weapon=room.reward;
    }
    if(!room.got){
      room.got=true;
      if(!game.save.secrets.includes(game.index))earnSnacks(game,15,layout.chest);
      collect(game.save.secrets,game.index);
      if(game.level.skin!==undefined)collect(game.save.unlocked,game.level.skin);
      const prize=room.reward?GEAR[room.reward].name:game.level.skin!==undefined?'новый скин':'15 колбасок';
      emit(game,'found',`Тайник открыт · ${prize}!`);burst(game,layout.chest.x,layout.chest.y-24,'#ffdc75');
    }
    return true;
  }
  if(room.ready)return false;
  if(layout.kind==='scales'&&action==='use'){
    const bag=layout.nodes.findIndex(node=>nearNode(player,node));
    if(bag<0)return false;
    if(room.progress.includes(bag))room.progress=room.progress.filter(index=>index!==bag);
    else room.progress.push(bag);
    room.weight=room.progress.reduce((sum,index)=>sum+layout.weights[index],0);
    room.ready=room.weight===5;
    emit(game,room.ready?'gate':'notice',room.ready?'Ровно пять! Лифт доставил компостер.':room.weight>5?'Перевес! Даже у бутерброда должен быть билет.':`На весах ${room.weight} кг. Нужно пять.`);
    return true;
  }
  if(layout.kind==='kitchen'&&action==='attack'){
    const pot=layout.nodes.findIndex(node=>nearNode(player,node,48));
    if(pot<0||room.progress.includes(pot))return false;
    if(!lidRaised(game.time,pot)){emit(game,'notice','Тук! Картошка просит ещё минутку. Дождитесь пара.');return true;}
    room.ready=advanceNodes(game,layout,room.progress,pot);
    burst(game,player.x,player.y-28,'#fff1c4');
    emit(game,'notice',room.ready?'Обед спасён! Заберите сливочный сифон из сундука.':'Одна готова! Вторая кастрюля уже свистит.');
    return true;
  }
  const expected={sequence:'use',collect:'touch',break:'attack',plates:'use',comets:'touch',forgery:'use'}[layout.kind];
  const index=layout.nodes.findIndex(node=>nearNode(player,node,action==='attack'?60:38));
  if(index<0)return false;
  if((layout.actions?.[index]??expected)!==action)return false;
  if(layout.kind==='comets'&&(player.grounded||player.dash<=.08))return false;
  if(layout.kind==='forgery'){
    room.ready=layout.fake===index;
    if(!room.ready)emit(game,'notice','Подлинник! Сравните первую и последнюю цифру.');
  }else if(layout.kind==='plates'){if(game.count===1)room.ready=true;}
  else if(advanceNodes(game,layout,room.progress,index))room.ready=true;
  if(room.ready)emit(game,'gate','Замок открыт. Заберите награду!');
  return true;
}
function carryFirefly(game,player){
  const {start,finish}=game.layout.firefly;
  if(game.fireflyCarrier==null&&nearNode(player,start)){
    game.fireflyCarrier=player.id;
    burst(game,start.x,start.y-24,'#ffec81');
    emit(game,'pickup','Светлячок с вами! Поднимитесь к фонарю.');
  }
  if(game.fireflyCarrier===player.id&&nearNode(player,finish)){
    game.fireflyCarrier=null;
    game.gate=true;
    burst(game,finish.x,finish.y-40,'#ffec81');
    emit(game,'gate','Фонарь загорелся! Путь через пруд открыт.');
  }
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
    if(zone.y!==undefined&&(player.y<zone.y-87||player.y>zone.y+22))continue;
    if(zone.lift&&(zone.y!==undefined||player.y>260&&player.y<520)&&player.lift===0){player.vy=Math.min(player.vy,zone.lift);player.jumps=0;player.lift=.8;player.grounded=false;player.ride=null;}
    if(zone.kind==='wind'&&!player.grounded)force+=Math.sin(game.time*1.35)*zone.force;
    if((zone.kind==='water'&&player.y>(zone.y??FLOOR)-60)||(zone.kind==='belt'&&player.y>FLOOR-8))force+=zone.force;
  }
  return force;
}
function resetChallenge(game,message){
  game.deadline=0;
  game.goals.clear();
  emit(game,'notice',message);
}

function checkChallenge(game,player,landed,delta){
  const {kind,targets}=game.layout.circuit;
  const {goals}=game;
  if(game.free||goals.size===targets.length||player.x<1660)return;
  if(kind==='stealth'&&goals.has(0)&&player.y>FLOOR-43&&game.layout.hazards.some(
    beam=>player.x>=beam.x&&player.x<=beam.x+beam.w&&hazardPhase(beam,game.time)==='active')){
    resetChallenge(game,'Тревога! Вернитесь за ключом.');
    return;
  }
  for(const [index,target] of targets.entries()){
    if(goals.has(index))continue;
    const close=nearNode(player,target,35);
    let success=false;
    switch(kind){
      case 'nest':
        success=landed&&close&&player.y===target.y;
        break;
      case 'express':
      case 'stealth':
        success=index===goals.size&&close;
        break;
      case 'neon':
        if(!close||player.hit<=0)continue;
        if(index!==goals.size){
          if(goals.size)resetChallenge(game,'Сбой вывески! Начните с ноты.');
          return;
        }
        success=true;
        break;
      case 'drain':
        if(!close||!player.grounded)continue;
        player.drainTime=(player.drainTime||0)+delta;
        success=player.drainTime>=1;
        break;
      case 'rings':
        success=close&&!player.grounded&&player.dash>.08;
        break;
      case 'flight':
        success=close&&player.vy<0;
        break;
      case 'fuses':
        success=game.shots.some(shot=>shot.friendly&&shot.life>0&&near(shot.x,target.x,27)&&near(shot.y,target.y-26,25));
        break;
      case 'seal':
        success=index===goals.size&&close&&[player.hit>0,player.shot>0,player.dash>.08][index];
        break;
    }
    if(!success)continue;
    goals.add(index);
    if(index===0&&kind==='express')game.deadline=game.time+4;
    if(index===0&&kind==='seal')game.deadline=game.time+7;
    burst(game,target.x,target.y-26,'#a4ffdc');
    if(goals.size===targets.length){
      game.deadline=0;
      emit(game,'gate','Проход к арене открыт!');
    }else emit(game,'pickup');
  }
}

function updatePlayer(game,player,input,delta){
  const room=game.room,boss=game.boss;
  const route=room?.layout.kind==='route'||room?.layout.kind==='vertical'?room.layout:null;
  const spawn=room?.flag?route.flag:route?.start;
  for(const timer of ['inv','hit','special','dash','mo','shot','lift','land'])player[timer]=Math.max(0,player[timer]-delta);
  if(!player.hp){player.down-=delta;if(player.down<=0)reset(player,spawn?.x??(room?110:game.checkpoint),spawn?.y);return;}
  const direction=Number(!!input.right)-Number(!!input.left);
  const gear=activeGear(game.save,player.id);
  const style=SKINS[game.save.skins[player.id]]?.[3];
  if(style!=='storm'||!direction||direction!==player.face)player.sprint=0;
  if(style==='storm'&&direction&&player.grounded){
    const previous=player.sprint;
    player.sprint=Math.min(1,previous+delta/.8);
    if(previous<1&&player.sprint===1){
      emit(game,'surge');
      burst(game,player.x,player.y-15,'#ffe565');
    }
  }
  if(direction)player.face=direction;
  player.vx=player.dash>.08?player.face*690:direction*(262+78*player.sprint);
  if(input.jump&&player.jumps<(style==='lynx'?3:2)){
    if(player.jumps===2){
      burst(game,player.x,player.y,'#caa3ff');
      emit(game,'moonLeap');
    }
    if(player.jumps===1&&gear.charm==='comet'&&player.airDash){player.airDash=false;player.dash=0;}
    player.vy=player.jumps?-500:gear.charm==='spring'?-620:-565;player.jumps++;player.grounded=false;player.ride=null;player.dash=Math.min(player.dash,.08);emit(game,'jump');
  }
  if(input.dash&&player.dash===0&&!player.airDash){player.airDash=!player.grounded;player.dash=.37;player.vx=player.face*690;emit(game,'dash');burst(game,player.x,player.y-20,'#8cedff');}
  if(input.attack&&player.hit===0){
    player.hit=PAW_TIME;emit(game,'paw');
    if(room)touchRoom(game,player,'attack');
    else {
      huntAction(game,player,'attack');
      const pie=arenaStrike(game,player,ping);
      if(pie)parry(game,player,pie);
      const enemy=game.enemies.find(item=>item.hp&&near(player.x+player.face*23,item.x,55)&&near(player.y,item.y,52));
      if(enemy){hitPatrol(game,enemy,enemy.cream>0?2:1);chargeGuard(game,player);}
    }
  }
  if(input.special&&player.special===0){
    player.special=1.12;player.shot=.25;
    emit(game,['bolt','fan'].includes(gear.weapon)?gear.weapon:'magic');
    if(room)touchRoom(game,player,'special');
    else if(!huntAction(game,player,'special')){
      const base={x:player.x+player.face*23,y:player.y-34,vx:player.face*555,vy:0,life:1.08,friendly:true};
      if(gear.weapon==='bolt'){
        player.special=.49;
        const bolt={...base,kind:'bolt',vx:player.face*940,life:.74};
        if(player.sprint===1)bolt.punched=new Set();
        game.shots.push(bolt);
      }else if(gear.weapon==='fan'){
        for(const vy of [-186,0,186])game.shots.push({...base,kind:'fan',vy});
      }else if(gear.weapon==='siphon'){
        player.special=.65;
        game.shots.push({...base,kind:'cream',vx:player.face*350,life:.44});
      }else if(gear.weapon==='punch')game.shots.push({...base,kind:'ticket',vx:player.face*720,life:.85,punched:new Set()});
      else if(gear.weapon==='disc')game.shots.push({...base,kind:'gearDisc',vx:player.face*490,turn:.40});
      else if(gear.weapon==='ball')game.shots.push({...base,kind:'gearBall',vx:player.face*420,vy:-135,gravity:850,bounces:2});
      else {
        game.shots.push({...base,vx:player.face*(player.id?555:620)});
        if(player.id)game.shots.push({...base,kind:'starSplit',vy:-230,life:.65});
      }
    }
    if(hasPlan(game,1))player.special*=.7;
  }
  if(input.use&&player.mo===0){
    player.mo=.23;emit(game,'meow');
    const friend=game.players.find(other=>other!==player&&near(other.x,player.x,64)&&near(other.y,player.y,78));
    if(friend&&!friend.hp){reset(friend,player.x+player.face*29,player.y);emit(game,'secret','Напарник снова на лапах!');}
    else if(room&&!route&&room.layout.kind!=='vault'&&player.x<169){game.players=room.players;game.room=null;return;}
    else if(room&&touchRoom(game,player,'use')){return;}
    else if(!room&&arenaUse(game,player,ping)){}
    else if(!room&&game.branch&&!game.free&&near(player.x,BRANCH_DOOR,40)&&near(player.y,FLOOR,38)){
      const {branch}=game;
      if(enterVertical(game))emit(game,'vertical-save',branch.name);
      else {
        game.room={players:game.players,layout:branch,ready:false,progress:[]};
        roomSpawn(game,branch.start);emit(game,'secret',branch.name);
      }
      return;
    }
    else if(!room&&districtSwitch(game,player)){return;}
    else if(!room&&nearNode(player,game.hunt.note,27)){collect(game.save.huntNotes,game.index);emit(game,'riddle');return;}
    else if(!room&&huntAction(game,player,'use')){return;}
    else if(!room&&!game.free&&near(player.x,caseMarker(game.index),54)&&player.y>FLOOR-100){collect(game.save.evidence,game.index);emit(game,'evidence');}
    else if(!room&&player.x>END-75&&(!boss||boss.dead)&&game.gate&&!game.complete){
      if(!game.free&&!game.arenaTrial&&game.index===6&&!game.save.deduced){collect(game.save.evidence,6);emit(game,'deduction');}
      else game.exit=true;
      return;
    }
    else if(friend&&player.grounded&&friend.hp){friend.vy=-655;friend.jumps=1;friend.grounded=false;friend.ride=null;}
  }
  const force=terrainForce(game,player),oldX=player.x;
  if(player.ride){player.x+=platformX(player.ride,game.time)-platformX(player.ride,game.time-delta);player.y+=platformY(player.ride,game.time)-platformY(player.ride,game.time-delta);}
  const oldY=player.y;
  player.x=Math.min(room?(route?.width??750)-30:END+28,Math.max(26,player.x+(player.vx+force)*delta));
  if(!room&&!game.gate&&oldX<=game.layout.gate&&player.x>game.layout.gate-20)player.x=game.layout.gate-20;
  if(!room&&!game.free&&game.goals.size<game.layout.circuit.targets.length&&oldX<=CIRCUIT_GATE&&player.x>CIRCUIT_GATE-20)player.x=CIRCUIT_GATE-20;
  const wasGrounded=player.grounded;
  if(wasGrounded)player.stride+=Math.abs(player.x-oldX)*.065;
  player.vy=!wasGrounded&&player.dash>.16?0:Math.min(960,player.vy+1510*delta);player.y+=player.vy*delta;player.grounded=false;player.ride=null;
  if(!room){
    const enemy=game.enemies.find(item=>item.hp&&near(player.x,item.x,27)&&oldY<=item.y-28&&player.y>=item.y-28);
    const stomped=arenaStomp(game,player,oldY,ping);
    if(stomped||enemy&&player.vy>0){
      if(!stomped){player.y=enemy.y-28;hitPatrol(game,enemy,2);chargeGuard(game,player);}
      player.vy=-410;player.jumps=0;player.airDash=false;emit(game,'jump');
    }
  }
  const surfaces=room?room.layout.platforms:game.layout.platforms;
  for(const plank of surfaces){
    if(plank.fragile&&boss?.phase===2||crumbleState(game,plank)==='gone')continue;
    const x=platformX(plank,game.time),y=platformY(plank,game.time);
    const landingY=Math.max(y,platformY(plank,game.time-delta));
    if(player.vy>0&&oldY<=landingY+.5&&player.y>=y&&player.x>x-12&&player.x<x+plank.w+12){
      if(!wasGrounded&&player.vy>140){player.land=.16;burst(game,player.x,y,'#b3a58a');}
      player.y=y;player.vy=0;player.jumps=0;player.airDash=false;player.grounded=true;player.ride=plank;
      if(plank.crumble&&!game.crumbles.has(plank))game.crumbles.set(plank,game.time);
      if(!room&&!wasGrounded)arenaLanding(game,player,ping);
      break;
    }
  }
  if(!room&&player.grounded&&player.y===FLOOR&&game.layout.springs.some(x=>near(player.x,x,19))){player.vy=-735;player.grounded=false;player.ride=null;emit(game,'jump');burst(game,player.x,FLOOR,'#9bfbcb');}
  if(player.y>(route?.bottom??650)){
    damage(game,player);
    if(!room&&game.fireflyCarrier===player.id){
      game.fireflyCarrier=null;
      emit(game,'notice','Светлячок вернулся на первую кувшинку.');
    }
    Object.assign(player,{x:spawn?.x??(room?110:game.checkpoint),y:spawn?.y??FLOOR,vx:0,vy:0,jumps:0,dash:0,airDash:false,grounded:true,ride:null});
  }
  if(route?.hazards)for(const hazard of route.hazards){
    if(player.x>hazard.x&&player.x<hazard.x+hazard.w&&player.y>hazard.y-47&&player.y<hazard.y+8&&verticalPulse(hazard,game.time)==='active')damage(game,player);
  }
  if(room){touchRoom(game,player,'touch');return;}
  pickArtifact(game,player);
  if(player.drainTime&&!game.layout.circuit.targets.some((point,i)=>!game.goals.has(i)&&nearNode(player,point,35)&&player.grounded))player.drainTime=0;
  if(game.layout.firefly&&!game.gate)carryFirefly(game,player);
  checkChallenge(game,player,!wasGrounded&&player.grounded,delta);
  for(const [id,item] of Object.entries(GEAR))if(!item.cache&&item.level===game.index&&!game.save.gearFound.includes(id)&&near(player.x,item.x,29)&&near(player.y,item.y??FLOOR,37)){
    collect(game.save.gearFound,id);emit(game,'gear',`Найдено: ${item.name}!`);burst(game,item.x,(item.y??FLOOR)-22,item.color);
  }
  for(const hazard of game.layout.hazards){if(player.x>=hazard.x&&player.x<=hazard.x+hazard.w&&player.y>FLOOR-(hazard.kind==='train'?56:43)&&hazardPhase(hazard,game.time)==='active')damage(game,player);}
  for(const snack of game.layout.snacks){if(!snack.got&&near(player.x,snack.x,25)&&near(player.y-26,snack.y,29)){snack.got=true;earnSnacks(game,1,snack);if(snack.beacon){
      game.beacons++;
      if(game.beacons===3){
        for(const cat of game.players)if(cat.hp>0)cat.hp=Math.min(cat.maxHp,cat.hp+1);
        if(!game.arenaTrial&&!game.verticalTrial)collect(game.save.stations,game.index);
        emit(game,'broadcast',(game.free?MORNING:RADIO_REPORTS)[game.index]);
        if(game.free&&!game.save.mornings.includes(game.index)){
          game.save.mornings.push(game.index);
          if(game.save.mornings.length===MORNING.length)emit(game,'morning');
        }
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
  for(const popup of game.popups){popup.y-=54*delta;popup.life-=delta;}
  if(game.popups.length)game.popups=game.popups.filter(popup=>popup.life>0);
  if(game.deadline&&game.time>=game.deadline)resetChallenge(game,'Время вышло! Вернитесь к началу испытания.');
  for(const [surface,started] of game.crumbles)if(game.time-started>=2.8)game.crumbles.delete(surface);
  const original=game.players,originalLayout=game.room?.layout;
  for(const player of original){updatePlayer(game,player,inputs[player.id]||{},delta);if(game.players!==original||game.room?.layout!==originalLayout)break;}
  if(game.room?.layout.kind==='plates'&&!game.room.ready&&game.count===2&&game.room.layout.nodes.every(node=>occupied(game,node.x))){game.room.ready=true;emit(game,'gate','Противовесы сработали. Заберите награду!');}
  if(!game.room){
    const boss=game.boss;
    if(boss&&!boss.dead){
      if(!boss.active&&game.players.some(player=>player.x>1508+ARENA_OFFSET)){boss.active=true;boss.intro=game.index===8?4:1.3;emit(game,'boss',game.index===8?'Хранитель: «Я зажигал ваши фонари. Потом всем стало всё равно. Посмотрим, как вам понравится город без света!»':`${game.level.boss} преграждает путь!`);}
      if(boss.active)updateArenaFight(game,boss,delta,ping,damage);
    }
    updatePatrols(game,delta,damage);
    for(const shot of game.shots){shot.life-=delta;if(shot.warning>0){shot.warning-=delta;continue;}shot.x+=shot.vx*delta;shot.y+=shot.vy*delta;shot.vy+=(shot.gravity||0)*delta;
      const defender=counterShot(game,shot);
      if(defender)parry(game,defender,shot);
      if(shot.friendly){
        if(shot.turn>0&&(shot.turn-=delta)<=0)shot.vx*=-1;
        if(shot.kind==='gearBall'&&shot.y>=FLOOR-10){shot.y=FLOOR-10;if(shot.bounces-- >0)shot.vy*=-.75;else {shot.life=0;continue;}}
        const enemy=game.enemies.find(item=>item.hp&&!shot.punched?.has(item)&&near(shot.x,item.x,23)&&near(shot.y,item.y-15,25));
        if(enemy){
          if(shot.kind==='cream'){enemy.cream=1.6;burst(game,enemy.x,enemy.y-18,'#fff1c4');}
          else hitPatrol(game,enemy,1);
          if(shot.punched)shot.punched.add(enemy);
          else shot.life=0;
        }
        else if(arenaProjectile(game,shot,ping))shot.life=0;
      }
      else if(shot.y>FLOOR+12){shot.life=0;}else for(const player of game.players){if(player.hp&&near(shot.x,player.x,shot.kind==='slam'?39:28)&&near(shot.y,player.y-24,34)){damage(game,player);shot.life=0;break;}}}
    game.shots=game.shots.filter(shot=>shot.life>0);
  }
  for(const particle of game.particles){particle.x+=particle.vx*delta;particle.y+=particle.vy*delta;particle.vy+=250*delta;particle.life-=delta;}game.particles=game.particles.filter(particle=>particle.life>0);
}







