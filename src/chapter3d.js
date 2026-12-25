import {PASSAGES,passageHint,stepPassage} from './passages.js';
import {BRIDGE,isBridge,newBridge,bridgeSpawn,bridgeHint,bridgePlatforms,bridgeJump,moveBridgeFerry,bridgeHit,stepBridge} from './bridge.js';
import {SEWER_POINTS,sewerHint,sewerFlow,stepSewer} from './sewer.js';
import {squareHint,stepSquare} from './square.js';
import {newMetro,placeOnTrain,metroHint,stepMetro} from './metro.js';
import {newDevourer,stepDevourer,devourerHint} from './market-devourer.js';
import {NIGHT_COSTUMES,NIGHT_ECHO_ROUTES,NIGHT_ECHO_STORY,NIGHT_LATER,NIGHT_LATER_STORY,NIGHT_MYSTERY,NIGHT_CACHES,NIGHT_RIVALS,NIGHT_TRIALS,nightEpilogue} from './night-campaign.js';

export const NIGHT_MARKET={crate:{x:6,z:-3},lamp:{x:9,z:-2.7},latch:{x:14,z:2.2},stop:21,low:{x:38,z:-3},high:{x:45,z:3}};

export function lateLine(scene){
  if(scene.passage||scene.free||scene.district<5)return null;
  if(scene.echoUntil>scene.time)return 'echo';
  if(scene.boss?.hp){
    if(scene.district===8)return scene.boss.phase===2?'crown':'king';
    return scene.district===5?'wind':'pump';
  }
  if(scene.district===6&&scene.progress===3)return 'lens';
  if(scene.district===8&&scene.progress===1)return 'dawnGate';
  return scene.progress===0?['roof','archive','factory','king'][scene.district-5]:null;
}

export function nightEchoes(scene){
  if(scene.passage||scene.trial||scene.district<5)return [];
  const result=[];
  NIGHT_ECHO_ROUTES[scene.district].forEach(([x,y,z=0],index)=>{
    const id=(scene.district-5)*3+index;
    if(scene.echoes.includes(id))return;
    if(scene.district===7&&index===1&&scene.ally==='rat'){y=1.3;z=-3;}
    result.push({x,y,z,id});
  });
  return result;
}

function collectEcho(scene){
  for(const echo of nightEchoes(scene)){
    if(!scene.players.some(p=>Math.hypot(p.x-echo.x,p.y+.55-echo.y,p.z-echo.z)<.78))continue;
    scene.echoes.push(echo.id);
    scene.heardSpark=true;
    scene.bursts.push({...echo,life:.55,kind:'spark'});
    if(!nightEchoes(scene).length){
      scene.echoUntil=scene.time+5;
      if(!scene.free)for(const cat of scene.players)cat.ward=true;
    }
    return true;
  }
  return false;
}

export function nightThreats(boss){
  const {target:x,targetZ:z,kind,phase}=boss;
  const primary={x,z,w:boss.radius*2,d:3.5};
  if(kind==='pumpguard'){
    const cross={x,z:0,w:1.8,d:12};
    const jet={x:28,z,w:12,d:1.85};
    return phase===2?[cross,jet]:boss.turn%2?[cross]:[jet];
  }
  if(kind==='king'&&phase===2){
    return [{...primary,w:5.2},{...primary,x:x+(x<boss.x?6:-6)}];
  }
  if(kind==='kiteguard'&&phase===2)return [{...primary,w:8}];
  return [primary];
}

export const NIGHT_DISTRICTS=[
  {name:'Ночной рынок',mode:'depth',length:24,depth:5,spots:[{...NIGHT_MARKET.crate,kind:'crate'}],exit:{x:22,z:0},gaps:[],ledges:[]},
  {name:'Последний поезд',mode:'side',length:32,depth:0,spots:[{x:26,z:0,kind:'rat'}],exit:{x:30,z:0},gaps:[[8,10],[16,18],[22,24]],ledges:[{x:9,y:.55,w:1},{x:17,y:.8,w:1},{x:23,y:.55,w:1}]},
  {name:'Таймс-сквер',mode:'depth',length:29,depth:6,spots:[{x:6,z:-3,kind:'rat'},{x:6,z:3,kind:'pigeon'}],exit:{x:27,z:0},gaps:[[12,19]],ledges:[{x:15.5,z:-3,y:0,w:7,d:2.5,ally:'rat'},{x:12.8,z:3,y:.45,w:1.6,d:2,ally:'pigeon'},{x:15.5,z:3,y:1.1,w:1.45,d:2,ally:'pigeon'},{x:18.2,z:3,y:.55,w:1.6,d:2,ally:'pigeon'}]},
  ...NIGHT_LATER
];

const marketQuay={...NIGHT_DISTRICTS[0],length:58,exit:{x:55,z:0},gaps:[[29,35]],ledges:[
  {x:32,z:-3,y:0,w:6.5,d:1.5},{x:30.5,z:2.3,y:.42,w:1.65,d:2},{x:33.4,z:2,y:.83,w:1.75,d:2}
]};
export function marketMoth(time){
  const beat=time%5;
  return {x:32.6,z:2.1,y:beat<2?2.75:beat<3?2.75-(beat-2)*1.8:beat<4?.95:.95+(beat-4)*1.8,warning:beat>=1&&beat<2};
}
const expanded=PASSAGES.map((part,i)=>{
  if(!part)return null;
  const base=NIGHT_DISTRICTS[i],end=part[2];
  const width=[2.5,3.2,2.8,0,2.1,3.4,2.4,3.5,3.6][i];
  const start=end*.46;
  const ledges=base.depth?[{x:start+width/2,z:part[4]*-1,y:0,w:width+.2,d:1.6}]:[];
  if(i===5||i===8)ledges.push({x:start+width/2,y:i===5?1:1.45,w:1.2});
  return {...base,name:part[0],length:end+2,spots:[],exit:{x:end,z:0},
    gaps:[[start,start+width]],ledges};
});
const pumpHall={...NIGHT_DISTRICTS[3],length:64,spots:[],exit:{x:61,z:0},ledges:[]};
const signalBridge={...NIGHT_DISTRICTS[4],...BRIDGE};
export function nightDistrict(scene){
  if(scene.passage)return expanded[scene.district];
  if(isBridge(scene))return signalBridge;
  if(!scene.free&&scene.district===3)return pumpHall;
  return scene.district===0&&!scene.free?marketQuay:NIGHT_DISTRICTS[scene.district];
}
function enterPassage(scene,stamps=0){
  scene.focus=0;
  scene.delivery=scene.district===2&&stamps===1?4:0;
  scene.passage=true;scene.stamps=stamps;scene.message='';scene.boss=null;scene.shots=[];
  scene.players.forEach((p,i)=>Object.assign(p,{x:1+i*.5,z:0,y:0,vy:0,jumps:0,hurt:0,dashTime:0,dashWait:0,shotWait:0,airDash:false,grounded:true}));
}
export function marketLine(scene){
  if(scene.district!==0||scene.free)return null;
  if(scene.progress===1)return scene.market.leverHeld?'lever':scene.market.beam?(scene.players.length===1?'lamp':'beam'):'crate';
  if(scene.market.wrongBell)return 'wrong';
  return ['arrival',null,'chase','cart','ticket','low','monster','gate'][scene.progress];
}
export const NIGHT_STORY=[
  ['Искра: «На рынке темно, а ящик с нашим ужином светится!» Узнайте, куда уходит свет. Идите за золотой искрой и откройте ящик у дальнего ряда.'],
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
  const players=Array.from({length:count===2?2:1},(_,index)=>({x:2+index*.8,z:NIGHT_DISTRICTS[district].depth?index*.7:0,y:0,vy:0,jumps:0,face:1,stride:0,hurt:0,shotWait:0,hearts:3,dashTime:0,dashWait:0,airDash:false,dashX:0,dashZ:0,grounded:true}));
  const arena=district===0&&!ending&&[6,7].includes(checkpoint.marketStage)?checkpoint.marketStage:0;
  if(arena)players.forEach((cat,i)=>Object.assign(cat,{x:i?47.5:46,z:i?2.8:0}));
  const scene={passage:false,stamps:0,district,players,ally,secrets,ending,free:!!ending,progress:district===2&&ally&&[0,1,2,3,4].includes(checkpoint.squareStage)?checkpoint.squareStage:arena,modal:null,theory:0,message:legacy?'Запись найдена: свет уводили под землю.':'',boss:null,shots:[],bursts:[],time:0,market:{devourer:arena===6?newDevourer():null,dawn:0,leverHeld:false,beam:false,latched:false,cart:NIGHT_MARKET.latch.x},metro:newMetro(district===1&&[1,2].includes(checkpoint.metroStage)?checkpoint.metroStage:0)};
  const echoes=Array.isArray(checkpoint.echoes)?checkpoint.echoes:[];
  scene.echoes=[...new Set(echoes.filter(id=>Number.isInteger(id)&&id>=0&&id<12))];
  scene.echoUntil=0;
  if(!ending&&district>=5&&checkpoint.passageFor!==district){
    const late=checkpoint.late,spots=NIGHT_DISTRICTS[district].spots;
    const max=district===8?1:spots.length;
    if(late?.district===district&&Number.isInteger(late.progress)&&late.progress>=0&&late.progress<=max){
      scene.progress=late.progress;
      const fighting=NIGHT_RIVALS[district]&&[1,2].includes(late.fight)&&scene.progress===(district===8?0:max);
      const spawn=spots[fighting&&district===8?0:scene.progress-1];
      if(spawn)players.forEach((cat,i)=>Object.assign(cat,{x:spawn.x-i*.45,z:spawn.z}));
      if(fighting){
        beginNightFight(scene,NIGHT_RIVALS[district]);
        if(late.fight===2)secondStage(scene.boss);
      }
      if(district===6&&scene.progress===3&&[1,2].includes(late.theory))scene.theory=late.theory;
      if(!nightEchoes(scene).length)players.forEach((cat,i)=>{cat.ward=late.wards?.[i]!==false;});
    }
  }
  scene.hydro={clock:0,hp:3,turn:0,targetZ:0,spent:false};
  if(isBridge(scene)){
    scene.bridge=newBridge(checkpoint.bridge);
    if(scene.bridge.stage)players.forEach((cat,index)=>{cat.x=bridgeSpawn(scene.bridge)-index*.45;});
  }
  if(district===3&&!ending&&Number.isInteger(checkpoint.pumpStage)&&checkpoint.pumpStage>=1&&checkpoint.pumpStage<=6){
    scene.progress=checkpoint.pumpStage;
    const spawn=SEWER_POINTS[Math.min(4,scene.progress-1)];
    players.forEach((p,i)=>Object.assign(p,{x:scene.progress>=5?(i?50:48):spawn.x,z:scene.progress>=5?(i?2.5:-2.5):spawn.z}));
  }
  if(scene.metro.stage)placeOnTrain(scene);
  if(!ending&&checkpoint.passageFor===district&&PASSAGES[district])enterPassage(scene,[1,2].includes(checkpoint.stamps)?checkpoint.stamps:0);
  return scene;
}

export function newNightTrial(count,district){
  const course=NIGHT_TRIALS[district];
  if(!course)return null;
  const scene=newNight(count,{district,ally:course.ally});
  scene.free=true;
  scene.trial={label:course.label,goal:course.target,finished:false,found:0,route:course.route.map(([x,z=0,y=.65])=>({x,z,y,picked:false}))};
  return scene;
}

export function nightCheckpoint(scene){
  const late=scene.district>=5&&!scene.free&&!scene.passage?{
    district:scene.district,progress:scene.progress,theory:scene.theory,
    fight:scene.boss?.hp?scene.boss.phase:0,wards:scene.players.map(cat=>!!cat.ward)
  }:undefined;
  return {echoes:[...scene.echoes],late,...(scene.passage?{passageFor:scene.district,stamps:scene.stamps}:{}),...(isBridge(scene)?{bridge:{stage:scene.bridge.stage,route:scene.bridge.route}}:{}),...(scene.district===3&&!scene.free?{pumpStage:scene.progress}:{}),...(scene.district===2&&!scene.free&&scene.ally?{squareStage:scene.progress}:{}),...(scene.district===1&&!scene.free&&scene.metro.stage?{metroStage:scene.metro.stage}:{}),...(scene.district===0&&!scene.free&&scene.progress>=6?{marketStage:scene.progress}:{}),district:scene.ending?8:scene.district,ally:scene.ally,secrets:scene.secrets,ending:scene.ending};}
export function nightCanExit(scene){if(scene.passage)return scene.stamps===2;if(isBridge(scene))return scene.bridge.stage===4;return scene.trial?scene.trial.found===scene.trial.route.length:scene.free||(!scene.boss?.hp&&(scene.district===0?scene.progress===7:scene.district===1?scene.metro.stage===2:scene.district===2?scene.progress===4:scene.district===3?scene.progress===6:scene.district!==8&&scene.progress===NIGHT_DISTRICTS[scene.district].spots.length));}
export function nightSpokenHint(scene){
  if(scene.passage)return passageHint(scene,false);
  return scene.boss?.hp?scene.boss.tag:nightHint(scene);
}
function nightMarketHint(scene){
  if(scene.progress===0)return NIGHT_STORY[0][0];
  if(scene.progress===1){
    if(scene.players.length===1)return scene.market.beam?'Луч закреплён. Перебегите к рычагу у вагонетки и нажмите «Действие».':'В ящике светлячок, а не ужин! Нажмите «Действие» у фонаря слева, чтобы закрепить луч.';
    if(scene.market.leverHeld)return 'Шустрик: «Рычаг у меня! Искра, дай свет!» Держи «Действие» у рычага, пока Искра включает фонарь.';
    return scene.market.beam?'Искра: «Луч попал в замок! Шустрик, теперь тяни!» Нажмите «Действие» у рычага.':'В ящике светлячок, а не ужин! Искра (1P): держи «Действие» у фонаря. Шустрик (2P): добеги до рычага у вагонетки.';
  }
  if(scene.progress===2)return 'Енот: «Стойте! Так свет с рынка увозят каждую ночь!» Догоните вагонетку по рельсам. Она остановится у арки.';
  if(scene.progress===3)return 'Под мешком в вагонетке что-то светится. Проверьте груз у арки.';
  if(scene.market.wrongBell)return 'Посмотрите на билет. Большой колокол звучит ниже маленького. Нужен большой!';
  if(scene.progress===4)return 'Билет с городской печатью: низкая нота → высокая. За аркой пересеките канал по настилу или двойным прыжком по ящикам. Найдите нужный колокол.';
  if(scene.progress===5)return 'Низкая нота прозвучала. Найдите высокий колокол на другой стороне площади.';
  if(scene.progress===6)return devourerHint(scene.market.devourer);
  return 'Огни зажглись! Идите к часовой башне. Под часами — вход в метро.';
}
export function nightHint(scene){
  if(scene.passage)return passageHint(scene);
  if(isBridge(scene))return bridgeHint(scene);
  if(scene.district===3&&!scene.free)return sewerHint(scene);
  if(scene.trial)return scene.trial.finished?'Финиш! Попробуйте побить свой рекорд.':nightCanExit(scene)?'Все светлячки собраны! Доберитесь до арки финиша.':'Соберите светлячков на маршруте. Рывок работает и в воздухе.';
  if(scene.echoUntil>scene.time&&!scene.boss?.hp&&!scene.modal)return NIGHT_ECHO_STORY[scene.district];
  if(scene.boss?.hp){const boss=scene.boss;return `${boss.name} · ${boss.kind==='king'?`Фаза ${boss.phase} из 2 · `:''}${boss.hp} ♥ · ${boss.flash?'Опасная полоса — уклоняйтесь!':boss.open?'Линза открыта — стреляйте!':'Щит закрыт. '+boss.tag}`;}
  if(scene.message)return scene.message;
  if(scene.free)return nightEpilogue(scene.ending,scene.ally,scene.echoes.length)+(scene.secrets.length>=3?' В парке открылась выставка найденных записок.':'')+' Откройте карту, чтобы посетить другие районы.';
  if(scene.district===2)return squareHint(scene);
  if(scene.district===1)return metroHint(scene);
  if(scene.district===0)return nightMarketHint(scene);
  return NIGHT_STORY[scene.district][scene.district===2?(scene.ally==='rat'?1:scene.ally==='pigeon'?2:0):scene.progress];
}

export function nightChoose(scene,choice){
  if(scene.modal==='museum'){
    const clue=NIGHT_MYSTERY[scene.theory];
    if(choice!==clue.correct){scene.message=clue.nudge;return false;}
    scene.message='';scene.theory++;
    if(scene.theory===NIGHT_MYSTERY.length){scene.modal=null;scene.progress++;}
    return true;
  }else if(scene.modal==='ending'&&['restore','dawn'].includes(choice)){
    Object.assign(scene,newNight(scene.players.length,{...nightCheckpoint(scene),district:8,ending:choice}));return true;
  }else if(scene.modal==='map'&&scene.free&&Number.isInteger(choice)&&NIGHT_DISTRICTS[choice]){
    scene.district=choice;scene.echoUntil=0;scene.modal=null;scene.message='';scene.time=0;scene.shots=[];
    scene.players.forEach((player,index)=>Object.assign(player,{x:2+index*.8,z:NIGHT_DISTRICTS[choice].depth?index*.7:0,y:0,vy:0,jumps:0,grounded:true,airDash:false,dashTime:0}));return true;
  }
  return false;
}

export function nightPlatforms(scene){
  const district=nightDistrict(scene), depth=district.depth||1.7;
  if(!scene.passage&&scene.district===1&&!scene.free&&scene.metro.stage)return [{x:27.5,z:0,y:0,w:9,d:3.4}];
  const edges=[0,...district.gaps.flat(),district.length];
  const ground=edges.filter((_,index)=>index%2===0).map((from,index)=>{const end=edges[index*2+1];return {x:(from+end)/2,z:0,y:0,w:end-from,d:depth*2};});
  const ledges=district.ledges.filter(ledge=>(!ledge.ally||ledge.ally===scene.ally)&&(scene.free||scene.district!==2||ledge.ally!=='rat'||scene.progress>=3)&&(scene.free||!ledge.after||scene.progress>=ledge.after));
  return [...ground,...(isBridge(scene)?bridgePlatforms(scene.bridge):ledges)];
}

const nightNear=(player,spot)=>Math.hypot(player.x-spot.x,player.z-spot.z)<1.65&&Math.abs(player.y)<1.3;
const nightClamp=(value,min,max)=>Math.min(max,Math.max(min,value));
function stepNightMarket(scene,inputs,delta,interacts){
  const {crate,lamp,latch,stop}=NIGHT_MARKET, state=scene.market, solo=scene.players.length===1;
  if(!scene.progress&&interacts(crate)){scene.progress=1;scene.message='';return;}
  if(scene.progress===1){
    const atLamp=nightNear(scene.players[0],lamp);
    if(solo&&atLamp&&inputs[0]?.use){state.latched=true;scene.message='';}
    state.beam=solo?state.latched:atLamp&&Boolean(inputs[0]?.holdUse||inputs[0]?.use);
    const runner=solo?0:1;
    state.leverHeld=nightNear(scene.players[runner],latch)&&Boolean(inputs[runner]?.use||inputs[runner]?.holdUse);
    if(state.beam&&state.leverHeld){scene.progress=2;scene.message='';}
  }else if(scene.progress===2){
    state.cart=Math.min(stop,state.cart+delta*3.4);
    if(state.cart===stop)scene.progress=3;
  }else if(scene.progress===3&&interacts({x:state.cart,z:latch.z})){scene.progress=4;scene.message='';}
  else if(scene.progress===4&&interacts(NIGHT_MARKET.low)){scene.progress=5;state.wrongBell=false;}
  else if(scene.progress===4&&interacts(NIGHT_MARKET.high)){state.wrongBell=true;}
  else if(scene.progress===5&&interacts(NIGHT_MARKET.high)){scene.progress=6;state.devourer=newDevourer();}
  else if(scene.progress===6)stepDevourer(scene,inputs,delta);
}
function beginNightFight(scene,rival){
  const lead=scene.players[0];
  scene.boss={...rival,phase:1,clock:0,target:lead.x,targetZ:lead.z,turn:0,open:false,flash:false,cooldown:0,mark:null,markUntil:0,maxHp:rival.hp};
  scene.players.forEach(player=>{player.hearts=3;});scene.shots=[];
}
function secondStage(boss){
  boss.phase=2;
  if(boss.kind==='king'){
    Object.assign(boss,{hp:5,maxHp:5,clock:0,open:false,target:boss.x});
    boss.tag='Две вспышки! Прыгайте, затем стреляйте по короне.';
  }else{
    boss.hp=Math.min(boss.hp,Math.floor(boss.maxHp/2));
    boss.tag=boss.kind==='pumpguard'?'Прыгайте над пересечением струй.':'Порыв стал шире. Перепрыгните волну!';
  }
}
function hitNightBoss(scene,boss,owner){
  const combo=boss.mark!==null&&boss.mark!==owner&&scene.time<boss.markUntil;
  if(!boss.open||!boss.hp||boss.cooldown&&!combo)return;
  scene.heardHit=true;
  boss.hp=Math.max(0,boss.hp-(combo?2:1));boss.cooldown=.17;
  boss.mark=owner;boss.markUntil=scene.time+.9;
  if(boss.phase===1&&boss.hp===(boss.kind==='king'?0:Math.floor(boss.maxHp/2))){
    secondStage(boss);
    return;
  }
  if(boss.hp)return;
  if(boss.kind==='king')scene.progress=1;
  scene.message=NIGHT_STORY[scene.district][scene.progress];
}
export function stepNight(scene,inputs,delta){
  if(scene.modal||scene.trial?.finished)return false;
  const bridge=isBridge(scene);
  if(bridge)moveBridgeFerry(scene,delta);
  const district=nightDistrict(scene), platforms=nightPlatforms(scene);
  scene.time+=delta;
  scene.bursts=scene.bursts.filter(burst=>{burst.life-=delta;return burst.life>0;});
  const boss=scene.boss,oldPhase=boss?.phase,wasAlive=!!boss?.hp;
  let spentWard=false;
  if(boss?.hp){
    boss.clock+=delta;boss.cooldown=Math.max(0,boss.cooldown-delta);
    const cycle=boss.phase===1?boss.cycle:2.15;
    if(boss.clock>=cycle){boss.clock-=cycle;const target=scene.players[boss.turn++%scene.players.length];boss.target=target.x;boss.targetZ=target.z;}
    boss.flash=boss.clock>=.6&&boss.clock<1.22;
    boss.open=boss.clock>=1.48;
  }
  scene.players.forEach((player,index)=>{
    const input=inputs[index]||{};
    const horizontal=Number(Boolean(input.right))-Number(Boolean(input.left));
    const depth=district.depth?Number(Boolean(input.down))-Number(Boolean(input.up)):0;
    const style=scene.trial?null:NIGHT_COSTUMES[scene.costumes?.[index]]?.style;
    const running=horizontal||depth;
    player.sprint=style==='storm'&&running?Math.min(1,(player.sprint||0)+delta*1.25):0;
    const norm=Math.hypot(horizontal,depth)||1,speed=4.8+1.6*player.sprint;
    player.dashWait=Math.max(0,player.dashWait-delta);
    if(input.dash&&!player.dashWait&&(player.grounded||!player.airDash)){
      player.dashX=(horizontal||depth)?horizontal/norm:player.face;player.dashZ=depth/norm;
      player.dashTime=.22;player.dashWait=.62;player.airDash=true;scene.heardDash=true;
    }
    const rushing=player.dashTime>0;
    if(rushing){
      if(Math.floor((player.dashTime-delta)*32)!==Math.floor(player.dashTime*32))scene.bursts.push({x:player.x,y:player.y+.37,z:player.z,life:.27,kind:'dash',owner:index});
      player.dashTime=Math.max(0,player.dashTime-delta);
      if(player.vy<0)player.vy*=.83;
    }
    const [streamX,current]=sewerFlow(scene,player);
    const wind=!scene.passage&&!scene.free&&scene.district===5&&scene.progress&&player.x>10&&player.x<24&&player.y>0?.85:0;
    const belt=!scene.passage&&!scene.free&&scene.district===7&&scene.ally==='rat'&&scene.progress===1&&player.x>12&&player.x<21&&player.z<-2&&scene.time%8>5?-1.35:0;
    player.x=nightClamp(player.x+((rushing?player.dashX*12.8:horizontal*speed/norm)+wind+belt+streamX)*delta,.35,district.length-.35);
    if(bridge&&scene.bridge.stage<4)player.x=Math.min(BRIDGE.signal-1.1,player.x);
    if(!scene.passage&&scene.district===1&&!scene.free&&scene.metro.stage)player.x=Math.max(23.35,player.x);
    player.z=district.depth?nightClamp(player.z+((rushing?player.dashZ*12.8:depth*speed/norm)+current)*delta,-district.depth+.35,district.depth-.35):0;
    player.stride=running?player.stride+delta*(14+player.sprint*6):0;player.hurt=Math.max(0,player.hurt-delta);
    if(horizontal)player.face=horizontal;
    if(input.jump&&player.jumps<(style==='lynx'?3:2)){
      player.vy=bridgeJump(scene,player);
      player.jumps++;
      if(player.jumps===3){
        scene.heardSpark=true;
        scene.bursts.push({x:player.x,y:player.y,z:player.z,life:.5,kind:'spark'});
      }
    }
    const before=player.y;
    player.vy-=19*delta;player.y+=player.vy*delta;
    const surface=platforms.reduce((top,{x,z=0,y,w,d=3.4})=>Math.abs(player.x-x)<=w/2&&Math.abs(player.z-z)<=d/2&&y<=before+.025?Math.max(top,y):top,-Infinity);
    player.grounded=player.vy<=0&&player.y<=surface;
    if(player.grounded){player.y=surface;player.vy=0;player.jumps=0;player.airDash=false;}
    if(player.y<-5){const safe=platforms.findLast(surface=>surface.y===0&&!surface.ally&&surface.x+surface.w/2<player.x);Object.assign(player,{x:bridge?bridgeSpawn(scene.bridge)-index*.45:safe?safe.x+safe.w/2-.85:2+index*.8,z:0,y:0,vy:0,jumps:0,stride:0,dashTime:0,grounded:true,airDash:false});}
    if(!scene.free&&scene.district===0&&player.x>30&&player.x<35){
      const moth=marketMoth(scene.time);
      if(!player.hurt&&Math.hypot(player.x-moth.x,player.z-moth.z,player.y+.5-moth.y)<.95){
        player.x=28;player.z=2;player.y=.3;player.vy=2;player.hurt=1;
        scene.bursts.push({x:moth.x,z:moth.z,y:moth.y,life:.5,kind:'spark'});
      }
    }
    player.shotWait=Math.max(0,player.shotWait-delta);
    if(input.shoot&&!player.shotWait){
      const aim=boss?.hp&&Math.hypot(boss.x-player.x,boss.z-player.z)<10;
      const offsetX=aim?boss.x-player.x:player.face,offsetZ=aim?boss.z-player.z:0;
      const distance=Math.hypot(offsetX,offsetZ)||1;
      const velocity=style==='storm'?24:14;
      const vx=offsetX/distance*velocity,vz=offsetZ/distance*velocity;
      const shot={x:player.x,y:player.y+.92,z:player.z,vx,vz,owner:index,life:.77,style};
      scene.shots.push(shot);
      if(style==='lynx'){
        // Spread across the floor in depth sections, vertically on side routes.
        for(const side of [-1,1]){
          const spread=district.depth?side*.18:0;
          scene.shots.push({...shot,vx:vx-vz*spread,vz:vz+vx*spread,vy:district.depth?0:side*1.8});
        }
      }
      player.shotWait=style==='lynx'?.35:.26;
      scene.heardShot=true;
    }
    if(boss?.hp&&boss.clock>=1.22&&boss.clock<1.38&&nightThreats(boss).some(zone=>Math.abs(player.x-zone.x)<zone.w/2&&Math.abs(player.z-zone.z)<zone.d/2)&&player.y<.55&&!player.hurt&&!rushing){
      if(player.ward){
        player.ward=false;
        spentWard=true;
        player.hurt=.78;
        scene.heardSpark=true;
        return;
      }
      player.hurt=.78;player.hearts--;player.x=Math.max(.5,player.x-1.6);player.vy=2.8;
      if(player.hearts<=0){player.hearts=3;player.x=Math.max(.8,boss.x-4);player.z=district.depth?2.2:0;player.vy=0;player.y=0;player.hurt=1.5;}
    }
    if(boss?.hp&&input.attack&&Math.hypot(player.x-boss.x,player.z-boss.z)<2.1&&Math.abs(player.y)<1.7)hitNightBoss(scene,boss,index);
  });
  scene.shots=scene.shots.filter(shot=>{
    shot.x+=shot.vx*delta;shot.z+=shot.vz*delta;shot.y+=(shot.vy||0)*delta;shot.life-=delta;
    if(shot.y<0)return false;
    if(bridge&&shot.life>0&&bridgeHit(scene,shot))return false;
    if(boss?.hp&&shot.y<2.6&&Math.hypot(shot.x-boss.x,shot.z-boss.z)<.64){hitNightBoss(scene,boss,shot.owner);return false;}
    return shot.life>0&&shot.x>0&&shot.x<district.length;
  });
  const interacts=spot=>scene.players.some((player,index)=>inputs[index]?.use&&nightNear(player,spot));
  if(scene.trial){
    for(const spark of scene.trial.route)if(!spark.picked&&scene.players.some(player=>Math.hypot(player.x-spark.x,player.z-spark.z,player.y+.48-spark.y)<.79)){
      spark.picked=true;scene.trial.found++;scene.bursts.push({...spark,life:.5,kind:'spark'});scene.heardSpark=true;
    }
    if(nightCanExit(scene)&&scene.players.every(player=>nightNear(player,district.exit))){scene.trial.finished=true;scene.modal='result';return true;}
    return false;
  }
  if(collectEcho(scene)||spentWard||oldPhase!==boss?.phase||wasAlive&&!boss.hp)return true;
  const cache=NIGHT_CACHES[scene.district];
  if(scene.free){
    if(!scene.secrets.includes(scene.district)&&interacts(cache)){scene.secrets.push(scene.district);scene.message=cache.text;return true;}
    if(interacts(district.exit)){scene.modal='map';scene.message='';}
    return false;
  }
  if(scene.passage){
    if(stepPassage(scene,inputs,delta))return true;
    if(scene.stamps===2&&scene.players.every(p=>nightNear(p,district.exit))&&interacts(district.exit)){
      if(scene.district===8){scene.modal='ending';return false;}
      Object.assign(scene,newNight(scene.players.length,{...nightCheckpoint(scene),district:scene.district+1}));return true;
    }
    return false;
  }
  if(bridge){if(stepBridge(scene,inputs,delta))return true;}
  else if(scene.district===3){if(stepSewer(scene,inputs,delta))return true;}
  else if(scene.district===0){
    const progress=scene.progress;stepNightMarket(scene,inputs,delta,interacts);
    if(scene.progress!==progress)return scene.progress>=6;
  }else if(scene.district===1){
    if(stepMetro(scene,inputs,delta)){scene.message='';return true;}
  }else if(scene.district===2){
    const friend=!scene.ally&&district.spots.find(interacts);
    if(friend){scene.ally=friend.kind;scene.message='';return true;}
    if(stepSquare(scene,inputs))return true;
  }else if(scene.district!==2&&!scene.boss?.hp&&district.spots[scene.progress]&&interacts(district.spots[scene.progress])){
    scene.message='';
    if(scene.district===6&&scene.progress===3){scene.modal='museum';return false;}
    if(scene.district===8){
      if(scene.progress===0)beginNightFight(scene,NIGHT_RIVALS[8]);
      else enterPassage(scene);
      return true;
    }
    scene.progress++;
    if(scene.progress===district.spots.length&&NIGHT_RIVALS[scene.district])beginNightFight(scene,NIGHT_RIVALS[scene.district]);
    if(scene.district===7&&scene.progress===1)scene.message=scene.ally==='rat'?'Робокрыса останавливает ленту на пять секунд из восьми. Перейдите у дальней стены, затем найдите рубильник.':'Голуби отмечают обход по ближним подвесным платформам. Перепрыгните к рубильнику.';
    return true;
  }
  if(nightCanExit(scene)&&scene.players.every(player=>nightNear(player,district.exit))&&interacts(district.exit)){
    if(!bridge&&PASSAGES[scene.district]){enterPassage(scene);return true;}
    const square=scene.district===2;
    Object.assign(scene,newNight(scene.players.length,{...nightCheckpoint(scene),district:scene.district+1}));
    if(square)scene.message=scene.ally==='rat'?'Робокрыса передала запись ночной смене. Следы ведут в канализацию: найдите Крокодила.':'Голуби разнесли весть по крышам. Следы ведут в канализацию: найдите Крокодила.';
    return true;
  }
  if(!scene.secrets.includes(scene.district)&&interacts(cache)){
    scene.secrets.push(scene.district);
    if(scene.district!==0&&scene.district!==2)scene.message=cache.text+' Цель: '+(scene.district===1?metroHint(scene):NIGHT_STORY[scene.district][scene.district===2?(scene.ally==='rat'?1:scene.ally==='pigeon'?2:0):scene.progress]);
    return true;
  }
  return false;
}
