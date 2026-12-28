import {ARENA_ENTRY,ARENA_FLAG,FLOOR} from './data.js';

const arenaCenter=ARENA_FLAG+380;
const arenaNear=(first,second,range)=>Math.abs(first-second)<range;
const patrols=[
  [['walker',1210],['flier',1575],['courier',2440]],
  [['sentry',625],['walker',1018],['sentry',2480]],
  [['flier',680],['sentry',1560],['flier',2450]],
  [['walker',820],['flier',1290],['walker',2415]],
  [['flier',710],['walker',1290],['flier',2440]],
  [['flier',647],['sentry',1120],['flier',2440]],
  [['sentry',522],['walker',1090],['sentry',2050]],
  [['walker',740],['sentry',1180],['walker',2460]],
  [['flier',740],['walker',1290],['sentry',2440]]
];
export function createPatrols(index){
  const crossing=index%2?[['hopper',3255],['moth',4060]]:[['moth',3490],['hopper',4315]];
  return createGuards([...patrols[index],...crossing]);
}
export function createGuards(guards){
  return guards.map(([kind,home,base=FLOOR])=>({
    kind,home,base,x:home,y:base-({flier:103,moth:109}[kind]||0),
    hp:kind==='crab'?6:['sentry','courier'].includes(kind)?2:1,clock:0,flash:0
  }));
}
function combatShot(game,kind,x,y,vx,vy,warning=0,gravity=0){
  game.shots.push({kind,x,y,vx,vy,warning,gravity,life:warning+3,friendly:false});
}
const reflectable=new Set(['spark','bubble','wisp','crownRay','gust']);
export function canParry(shot){
  return !shot.friendly&&reflectable.has(shot.kind);
}
export const PARRY_TIME=.13;
export const PAW_TIME=.32;
export function parrying(player){
  return player.hit>PAW_TIME-PARRY_TIME;
}
// Shared by the fist, the body lean and the leading edge of the hit box.
export function pawMotion(player){
  if(!player.hit)return 0;
  const age=PAW_TIME-player.hit;
  if(age<.09)return Math.sin(age/.09*Math.PI/2);
  if(age<PARRY_TIME)return 1;
  return 1-Math.sin((age-PARRY_TIME)/(PAW_TIME-PARRY_TIME)*Math.PI/2);
}
function pawReaches(player,target,radius){
  const distance=(target.x-player.x)*player.pawFace;
  return distance>=-radius/2&&distance<=30+31*pawMotion(player)+radius;
}
function pawContact(player){
  player.pawLanded=true;
  player.pawImpact=player.hit;
}
const staggerTime=.26;
export function patrolStrike(game,player){
  let closest;
  for(const enemy of game.enemies){
    if(!enemy.hp||!pawReaches(player,enemy,18)||!arenaNear(player.y-28,enemy.y-16,40))continue;
    if(!closest||Math.abs(player.x-enemy.x)<Math.abs(player.x-closest.x))closest=enemy;
  }
  if(!closest)return;
  pawContact(player);
  if(!closest.stagger)closest.restX=closest.x;
  closest.stagger=staggerTime;
  closest.push=player.pawFace*(closest.kind==='sentry'?12:38);
  return closest;
}
function recoilPatrol(enemy,delta){
  enemy.stagger=Math.max(0,enemy.stagger-delta);
  enemy.flash=Math.max(0,enemy.flash-delta);
  const phase=1-enemy.stagger/staggerTime;
  enemy.x=enemy.restX+enemy.push*4*phase*(1-phase);
}
export function counterShot(game,shot){
  if(!canParry(shot))return;
  const player=game.players.find(cat=>cat.hp&&parrying(cat)&&
    arenaNear(cat.x,shot.x,57)&&arenaNear(cat.y-30,shot.y,45));
  if(!player)return;
  const direction=-Math.sign(shot.vx);
  Object.assign(shot,{friendly:true,kind:'counter',vx:direction*655,vy:0,gravity:0,life:1.12});
  player.special=0;
  return player;
}
function championAttack(game,enemy,target,delta){
  const period=enemy.hp===1?2:2.6;
  const beat=enemy.clock;
  enemy.windup=beat<.72;
  if(enemy.windup)enemy.face=Math.sign(target.x-enemy.home)||1;
  const leap=Math.min(1,Math.max(0,(beat-.72)/.85));
  const arc=Math.sin(Math.PI*leap);
  if(enemy.variant===0){
    enemy.y=enemy.base-96*arc;
    enemy.x=enemy.home+enemy.face*90*arc;
    if(beat>=1.57&&beat-delta<1.57){
      for(const side of [-1,1])combatShot(game,'spark',enemy.x,enemy.base-16,side*190,0,.24);
    }
  }else if(enemy.variant===1){
    enemy.x=enemy.home+enemy.face*108*arc;
  }else if(beat>=.72&&beat-delta<.72){
    for(const vy of [-58,0])combatShot(game,'bubble',enemy.x,enemy.y-28,enemy.face*212,vy,.25);
  }
  if(beat>=period)enemy.clock=0;
}
export function updatePatrols(game,delta,hurt){
  for(const enemy of game.enemies){
    if(!enemy.hp)continue;
    if(enemy.stagger>0){recoilPatrol(enemy,delta);continue;}
    if(enemy.cream>0){enemy.cream=Math.max(0,enemy.cream-delta);continue;}
    const target=game.players.find(cat=>cat.hp&&arenaNear(cat.x,enemy.home,370)&&arenaNear(cat.y,enemy.base,260));
    if(!target)continue;
    enemy.clock+=delta;enemy.flash=Math.max(0,enemy.flash-delta);
    if(enemy.kind==='champion')championAttack(game,enemy,target,delta);
    if(enemy.kind==='walker')enemy.x=enemy.home+Math.sin(enemy.clock*2)*33;
    if(enemy.kind==='courier'){
      const beat=enemy.clock%3.2;
      if(beat<1)enemy.face=Math.sign(target.x-enemy.home)||1;
      const distance=beat<1?0:Math.min(1,(beat-1)/.32,(3.2-beat)/1.1);
      enemy.x=enemy.home+(enemy.face||1)*66*distance;
      if(beat>=1.32&&beat<2.1)continue;
    }
    if(enemy.kind==='flier'){
      enemy.x=enemy.home+Math.sin(enemy.clock*2.7)*68;
      enemy.y=enemy.base-60-Math.cos(enemy.clock*3.4)*43;
    }
    if(enemy.kind==='hopper'||enemy.kind==='crab'){
      const crab=enemy.kind==='crab';
      const beat=enemy.clock%(crab?2.8:2.2);
      if(beat<.65)enemy.face=Math.sign(target.x-enemy.home)||1;
      enemy.windup=beat<.65;
      const leap=Math.max(0,Math.min(1,(beat-.65)/.64));
      enemy.y=enemy.base-(crab?75:112)*4*leap*(1-leap);
      enemy.x=enemy.home+(enemy.face||1)*(crab?143:65)*Math.sin(leap*Math.PI);
      if(crab&&beat>=1.29&&beat-delta<1.29){
        for(const side of [-1,1])combatShot(game,'spark',enemy.x,enemy.base-22,side*230,0,.32);
      }
    }
    if(enemy.kind==='moth'){
      enemy.x=enemy.home+Math.sin(enemy.clock*2)*56;
      enemy.y=enemy.base-109+Math.sin(enemy.clock*4)*16;
      if(enemy.clock>=2.15){
        combatShot(game,'spark',enemy.x,enemy.y,(target.x-enemy.x)*.8,94,.42);
        enemy.clock=0;
      }
    }
    if(enemy.kind==='sentry'&&enemy.clock>=2.6){
      combatShot(game,'spark',enemy.x,enemy.base-25,(Math.sign(target.x-enemy.x)||-1)*265,0,.52);enemy.clock=0;
    }
    for(const cat of game.players)if(cat.hp&&arenaNear(cat.x,enemy.x,24)&&arenaNear(cat.y-23,enemy.y-14,26))hurt(game,cat);
  }
}

const arenaPatterns={
  arc:{hp:5,interval:1.82,hint:'Верните пять пирожков лапкой. Берегитесь струй пара!'},
  beam:{hp:6,interval:1.9,hint:'Дважды попадите магией в каждую батарею. Средняя висит над полом.'},
  rain:{hp:5,interval:2.7,hint:'Прыгайте Голубю на спину. Один удар за каждый нырок!'},
  wave:{hp:5,interval:2.05,hint:'Откройте пять заслонок кнопкой «Действие». Перепрыгивайте волны.'},
  slam:{hp:4,interval:2.74,hint:'Заманите Бульдога за четыре подпорки. Перепрыгните разбег.'},
  ghost:{hp:6,interval:1.72,hint:'Зажгите фонарь кнопкой «Действие». После двух ударов смените фонарь.'},
  mosaic:{hp:5,interval:2.56,hint:'Прыгните на мигающую плитку. Уходите от падающих осколков.'},
  basket:{hp:3,hint:'Подберите мяч кнопкой «Действие».'},
  king:{hp:106,interval:1.92,hint:'Уклоняйтесь от лучей и бейте Хранителя лапкой или магией.'}
};
export function createArenaFight(pattern){
  const {hp}=arenaPatterns[pattern];
  const make=(kind,offsets,heights=[])=>offsets.map((offset,index)=>({
    kind,x:ARENA_FLAG+offset,y:heights[index]??FLOOR,done:false
  }));
  const props={
    beam:make('cell',[140,320,590],[FLOOR-28,FLOOR-100,FLOOR-28]),
    wave:make('valve',[110,230,350,470,590]),
    slam:make('post',[270,480,150,600]),
    ghost:make('lamp',[135,580]),
    mosaic:make('tile',[170,560,365,265,465])
  };
  return {pattern,x:pattern==='basket'?ARENA_FLAG+560:arenaCenter,y:FLOOR,hp,max:hp,props:props[pattern]||[],phase:1,clock:0,attack:0,flash:0,intro:0,active:false,dead:false,reveal:0,charge:null,
    ...(pattern==='basket'?{ball:null,serve:.48,hoopClock:0}:{})};
}
export function startCrownRitual(boss){
  boss.phase=2;boss.hp=boss.max=3;boss.intro=1.6;boss.clock=0;boss.attack=0;
  boss.props=[230,430,615].map(offset=>({kind:'rune',x:ARENA_FLAG+offset,y:FLOOR,done:false}));
}
export function arenaHint(boss){
  if(boss.pattern==='arc'&&boss.hp===1)return boss.reveal>0?'Енот застрял в кастрюле! Подбегите и стукните лапкой.':'Отбейте пирожок в крышку, затем атакуйте лапкой!';
  if(boss.pattern==='arc'&&boss.hp<=3)return 'Отбейте пирожок и перепрыгните пар за спиной!';
  if(boss.pattern==='basket'&&boss.ball?.owner!=null)return boss.hp===3?'«Действие» рядом с корзиной — бросок.':boss.hp===2?'Прыгните и нажмите «Действие».':'Двойной прыжок → «Действие» в воздухе.';
  if(boss.pattern==='mosaic')return `${arenaPatterns.mosaic.hint} · ${boss.max-boss.hp}/${boss.max}`;
  if(boss.pattern==='king'&&boss.phase===2)return `Погасите руны кнопкой «Действие» · ${boss.max-boss.hp}/${boss.max}`;
  if(boss.pattern==='ghost'&&boss.reveal>0)return 'Призрак проявился · атакуйте, пока горит фонарь!';
  if(boss.pattern==='ghost'&&boss.lamp?.done)return boss.lamp.x<arenaCenter?'Зажгите правый фонарь! Отбейте огонёк.':'Зажгите левый фонарь! Отбейте огонёк.';
  if(boss.pattern==='beam'&&boss.hp<boss.max)return 'Батареи выдерживают два попадания. Отбейте искры лапкой!';
  if(boss.pattern==='wave'&&boss.pressureUntil>boss.clock)return 'Сброс давления! Перепрыгните волну из открытой заслонки.';
  if(boss.pattern==='wave'&&boss.hp<3)return 'Волна вернётся с края арены. Откройте оставшиеся заслонки.';
  if(boss.pattern==='rain'&&boss.hp<3)return 'Отбейте порыв лапкой и прыгните на спину Голубя.';
  if(boss.pattern==='king'&&boss.hp<=boss.max/2)return 'Лучи с обеих сторон! Отбейте их лапкой в Хранителя.';
  if(boss.pattern==='slam'&&boss.hp===1)return 'Спрячьтесь за последней подпоркой и перепрыгните ударную волну!';
  if(boss.charge)return 'Бульдог разбегается · уйдите с линии!';
  return arenaPatterns[boss.pattern].hint;
}
const basketFlight=.45;
export function basketRim(boss,ahead=0){
  const time=boss.hoopClock+Math.max(0,ahead-boss.reveal);
  return {x:ARENA_FLAG+360+Math.sin(time*2.35)*(boss.hp===1?121:0),y:FLOOR-({3:68,2:131,1:211}[boss.hp]??68)};
}
function updateBasket(game,boss,targets,delta,hit){
  if(!boss.reveal)boss.hoopClock+=delta;
  const ball=boss.ball;
  if(!ball){
    if((boss.serve-=delta)>0||!targets.length)return;
    const target=targets[boss.attack++%targets.length];
    boss.attackTime=game.time;
    const landing=Math.min(ARENA_FLAG+600,Math.max(ARENA_FLAG+100,target.x));
    boss.ball={x:boss.x-28,y:FLOOR-76,vx:(landing-boss.x+28)/1.18,vy:-240};
    if(boss.hp<3&&!boss.reveal){
      combatShot(game,'scannerWave',boss.x,FLOOR-19,-425,0,1.98);
      game.events.push({type:'warn'});
    }
    return;
  }
  if(ball.owner!=null){
    const owner=game.players[ball.owner];
    if(!owner.hp||owner.x<ARENA_ENTRY){boss.ball=null;boss.serve=.55;return;}
    if(boss.hp<3&&!boss.reveal){
      ball.held+=delta;
      if(ball.held>=1.15){
        const side=owner.x<arenaCenter?-1:1;
        combatShot(game,'scannerWave',arenaCenter+side*305,FLOOR-22,-side*405,0,.68);
        if(boss.hp===1)combatShot(game,'scannerWave',arenaCenter-side*305,FLOOR-22,side*405,0,1.44);
        game.events.push({type:'warn'});
        ball.held=0;
      }
    }
    return;
  }
  const gravity=ball.shot?900:515;
  const elapsed=ball.shot?Math.min(delta,ball.shot.time):delta;
  ball.x+=ball.vx*elapsed;ball.y+=(ball.vy+gravity*elapsed/2)*elapsed;ball.vy+=gravity*elapsed;
  if(ball.shot){
    ball.shot.time-=delta;
    if(ball.shot.time>1e-8)return;
    boss.ball=null;boss.serve=.73;
    if(ball.shot.kind==='boss'){
      boss.reveal=9;game.events.push({type:'gate',text:boss.hp===1?'Корзина на время остановилась.':'Кенгуру поймала мяч и подаст его снова.'});
    }else if(Math.abs(ball.x-basketRim(boss).x)<=24){
      hit(game,boss,1);
      if(!boss.dead)game.events.push({type:'coach',voice:boss.hp===2?'basketJump':'basketDouble'});
    }
    return;
  }
  if(ball.y>=FLOOR-13){
    ball.y=FLOOR-13;
    if(ball.vy>115){ball.vy*=-.42;ball.vx*=.35;}
    else ball.vy=ball.vx=0;
  }
  ball.x=Math.max(ARENA_FLAG+70,Math.min(ARENA_FLAG+635,ball.x));
}
function basketThrow(boss,player,kind,destination){
  const x=player.x+player.face*23,y=player.y-34;
  boss.ball={x,y,vx:(destination.x-x)/basketFlight,vy:(destination.y-y)/basketFlight-450*basketFlight,shot:{kind,time:basketFlight}};
}
function arenaAttack(game,boss,target){
  boss.attackTime=game.time;
  const direction=Math.sign(target.x-boss.x)||-1;
  const {x}=boss;
  if(boss.pattern==='arc'){
    combatShot(game,'pastry',x,FLOOR-30,direction*345,0,.61);
    if(boss.attack%2)combatShot(game,'steam',x,FLOOR-16,direction*370,0,1.24);
    else combatShot(game,'steam',x,FLOOR-89,direction*257,0,.89);
    if(boss.hp<=2)combatShot(game,'steam',x,FLOOR-134,direction*310,0,1.04);
    if(boss.hp<=3)combatShot(game,'steam',x+direction*300,FLOOR-18,-direction*295,0,1.53);
  }else if(boss.pattern==='beam'){
    for(const side of [-1,1])combatShot(game,'spark',x,FLOOR-21,side*440,0,.57);
    combatShot(game,'magnet',target.x,175,0,620,.88);
    if(boss.hp<=3){
      const nextCell=boss.props.find(cell=>!cell.done);
      combatShot(game,'magnet',nextCell.x,175,0,620,1.42);
      combatShot(game,'spark',x,FLOOR-100,direction*410,0,1.04);
    }
  }else if(boss.pattern==='rain'){
    const drift=boss.attack%2?1:-1;
    for(const offset of [-92,0,92])combatShot(game,'feather',target.x+offset,174,0,640,.8+drift*offset*.002);
    boss.diveX=Math.max(ARENA_FLAG+110,Math.min(ARENA_FLAG+620,target.x));
    if(boss.hp<=3)combatShot(game,'gust',x,FLOOR-27,direction*445,0,.5);
    if(boss.hp<=2){
      // The second fan falls outside the landing lane, leaving a gap over the bird.
      for(const side of [-1,1])combatShot(game,'feather',boss.diveX+side*67,174,0,590,1.29);
    }
  }else if(boss.pattern==='wave'){
    for(const side of [-1,1])combatShot(game,'flood',x,FLOOR-21,side*410,0,.6);
    combatShot(game,'bubble',x,FLOOR-55,direction*275,-325,.45,560);
    if(boss.hp<=3)combatShot(game,'flood',x+direction*285,FLOOR-21,-direction*395,0,1.44);
    if(boss.hp<=2)combatShot(game,'bubble',x+direction*285,FLOOR-68,-direction*235,-195,1.02,495);
  }else if(boss.pattern==='slam'){
    boss.charge={time:.8,from:x,to:ARENA_FLAG+(direction<0?100:645),direction};
    if(boss.hp<=2)combatShot(game,'scannerWave',x,FLOOR-21,direction*550,0,.45);
    if(boss.hp<=2){
      for(const offset of [0,105])combatShot(game,'runeFall',target.x+direction*offset,175,0,575,1.14+offset*.004);
    }
  }else if(boss.pattern==='ghost'){
    for(const offset of [-36,36])combatShot(game,'wisp',x,FLOOR-84+offset,direction*305,-offset*1.35,.54);
    if(boss.hp<=4)combatShot(game,'wisp',arenaCenter+direction*280,FLOOR-31,-direction*360,0,1.1);
  }else if(boss.pattern==='mosaic'){
    for(const side of [-1,1])combatShot(game,'scannerWave',x,FLOOR-21,side*390,0,.72);
    for(const tile of boss.props){
      if(tile.done)combatShot(game,'runeFall',tile.x,175,0,560,1.18);
    }
    if(boss.hp<=3){
      const next=boss.props.find(tile=>!tile.done);
      const side=next.x>arenaCenter?1:-1;
      combatShot(game,'scannerWave',arenaCenter+side*304,FLOOR-19,-side*370,0,1.45);
    }
  }else if(boss.phase===1){
    combatShot(game,'crownRay',x,FLOOR-(boss.attack%2?34:87),direction*465,0,.65);
    if(boss.hp<=boss.max/2){
      combatShot(game,'crownRay',arenaCenter+direction*285,FLOOR-93,-direction*415,0,1.08);
      combatShot(game,'runeFall',target.x,175,0,540,1.21);
    }
  }else{
    for(const offset of [-105,0,105])combatShot(game,'runeFall',target.x+offset,175,0,615,.86);
    combatShot(game,'crownRay',x,FLOOR-26,direction*425,0,1.52);
  }
  boss.attack++;
  game.events.push({type:'warn'});
}
export function updateArenaFight(game,boss,delta,hit,hurt){
  boss.intro=Math.max(0,boss.intro-delta);boss.flash=Math.max(0,boss.flash-delta);
  boss.reveal=Math.max(0,boss.reveal-delta);
  if(boss.intro>0)return;
  if(boss.pattern==='arc'&&boss.reveal>0)return;
  const cat=game.players.filter(player=>player.hp&&player.x>=ARENA_ENTRY);
  if(boss.pattern==='basket'){updateBasket(game,boss,cat,delta,hit);return;}
  if(!cat.length&&!boss.charge)return;
  boss.clock+=delta;
  const interval=boss.phase===2?2.12:arenaPatterns[boss.pattern].interval;
  const target=cat[boss.attack%cat.length];
  if(target&&boss.clock>=.4+boss.attack*interval)arenaAttack(game,boss,target);
  if(boss.pattern==='rain'){
    const elapsed=boss.clock-(boss.attack-1)*interval;
    const dive=Math.max(0,1-Math.abs(elapsed-1.58)/.96);
    boss.x=arenaCenter+((boss.diveX??arenaCenter)-arenaCenter)*dive;
    boss.y=FLOOR-112+77*dive;
  }
  if(boss.pattern==='ghost'){
    boss.x=arenaCenter+Math.sin(boss.clock*1.6)*137;
    boss.y=FLOOR-26+Math.sin(boss.clock*4)*20;
  }
  if(boss.charge){
    boss.charge.time-=delta;
    if(boss.charge.time>0)return;
    const previous=boss.x,move=boss.charge.direction*870*delta;
    boss.x=boss.charge.direction<0?Math.max(boss.charge.to,boss.x+move):Math.min(boss.charge.to,boss.x+move);
    for(const player of cat)if(arenaNear(player.x,boss.x,45)&&player.y>FLOOR-54)hurt(game,player);
    const post=boss.props.find(prop=>!prop.done&&prop.x>=Math.min(previous,boss.x)&&prop.x<=Math.max(previous,boss.x));
    if(post){
      post.done=true;
      hit(game,boss,1);
      if(!boss.dead)combatShot(game,'scannerWave',post.x,FLOOR-21,-boss.charge.direction*445,0,.59);
    }
    if(post||boss.x===boss.charge.to){boss.x=arenaCenter;boss.charge=null;}
  }
}
export function arenaUse(game,player,hit){
  const boss=game.boss;
  if(!boss?.active||boss.dead||boss.intro>0)return false;
  if(boss.pattern==='basket'&&player.x>=ARENA_ENTRY){
    const ball=boss.ball;
    if(ball?.owner===player.id){
      const rim=basketRim(boss,basketFlight);
      if(!arenaNear(player.x,rim.x,222)){game.events.push({type:'notice',text:'Подойдите к корзине.'});return true;}
      if(boss.hp<3&&player.y-34>rim.y+9){game.events.push({type:'notice',text:arenaHint(boss)});return true;}
      basketThrow(boss,player,'rim',rim);game.events.push({type:'paw'});return true;
    }
    if(ball&&!ball.shot&&ball.owner==null&&arenaNear(ball.x,player.x,59)&&arenaNear(ball.y,player.y-24,51)){
      ball.owner=player.id;ball.held=0;game.events.push({type:'coin'});
      if(boss.hp===3)game.events.push({type:'coach',voice:'basketShoot'});
      return true;
    }
    return false;
  }
  const prop=boss.props.find(node=>!node.done&&arenaNear(node.x,player.x,51)&&arenaNear(node.y,player.y,39));
  if(!prop)return false;
  if(prop.kind==='lamp'){
    if(boss.reveal>0)return true;
    boss.lamp=prop;
    boss.reveal=7;game.events.push({type:'gate',text:'Фонарь проявил Призрака!'});return true;
  }
  if(prop.kind!=='valve'&&prop.kind!=='rune')return false;
  if(prop.kind==='valve'){
    if(boss.pressureUntil>boss.clock)return true;
    if(boss.hp>1){
      boss.pressureUntil=boss.clock+1.38;
      for(const side of [-1,1])combatShot(game,'flood',prop.x,FLOOR-18,side*350,0,.79);
      game.events.push({type:'warn'});
    }
  }
  if(prop.kind==='rune'&&boss.hp>1){
    for(const side of [-1,1])combatShot(game,'crownRay',prop.x,FLOOR-25,side*360,0,.85);
    game.events.push({type:'warn'});
  }
  prop.done=true;hit(game,boss,1);return true;
}
export function arenaStrike(game,player,hit){
  const boss=game.boss;
  if(!boss?.active||boss.dead||boss.intro>0)return;
  if(boss.pattern==='basket'&&boss.ball?.owner===player.id&&arenaNear(player.x,boss.x,255)){
    player.pawLanded=true;
    basketThrow(boss,player,'boss',{x:boss.x,y:boss.y-58});return;
  }
  const pie=game.shots.find(shot=>shot.kind==='pastry'&&!shot.friendly&&shot.warning<=0&&arenaNear(shot.x,player.x,83)&&arenaNear(shot.y,player.y-28,42));
  if(pie){
    pawContact(player);
    pie.friendly=true;pie.kind='returnedPie';pie.vx=(Math.sign(boss.x-pie.x)||1)*610;pie.life=1.4;return pie;
  }
  if(pawReaches(player,boss,42)&&arenaNear(player.y,boss.y,83)){
    const hp=boss.hp;
    arenaBodyHit(game,boss,'paw',hit);
    if(boss.hp!==hp)pawContact(player);
  }
}
export function arenaLanding(game,player,hit){
  const boss=game.boss;
  if(boss?.pattern!=='mosaic'||!boss.active||boss.dead||boss.intro>0||player.y!==FLOOR)return;
  const tile=boss.props.find(prop=>!prop.done);
  if(!tile||!arenaNear(player.x,tile.x,47))return;
  tile.done=true;player.vy=-310;player.grounded=false;player.ride=null;player.jumps=1;
  hit(game,boss,1);
}
function arenaBodyHit(game,boss,kind,hit){
  if(boss.pattern==='arc'){
    if(kind==='returnedPie'&&boss.hp===1){
      boss.reveal=6;
      game.events.push({type:'notice',text:'«Кто выключил свет в моей кастрюле?!» Скорее бейте лапкой!'});
    }else if(kind==='returnedPie'||kind==='paw'&&boss.reveal>0){
      hit(game,boss,1);
      if(boss.hp===1)game.events.push({type:'notice',text:'Енот надел кастрюлю! Отбейте пирожок, чтобы сбить крышку.'});
    }
  }
  if(boss.pattern==='ghost'&&boss.reveal>0&&!boss.flash){
    hit(game,boss,1);
    if(!boss.dead&&boss.hp%2===0){
      boss.reveal=0;
      for(const lamp of boss.props)lamp.done=lamp===boss.lamp;
      const nextLamp=boss.props.find(lamp=>!lamp.done);
      const direction=Math.sign(arenaCenter-nextLamp.x);
      combatShot(game,'wisp',nextLamp.x,FLOOR-24,direction*315,0,.65);
      if(boss.hp===2)combatShot(game,'wisp',nextLamp.x,FLOOR-118,direction*350,0,1.28);
      game.events.push({type:'warn'});
      game.events.push({type:'notice',text:arenaHint(boss)});
    }
  }
  if(boss.pattern==='king'&&boss.phase===1&&!boss.flash&&kind!=='returnedPie')hit(game,boss,kind==='paw'?9:15);
}
export function arenaProjectile(game,shot,hit){
  const boss=game.boss;
  if(!boss?.active||boss.dead||boss.intro>0)return false;
  const cell=boss.props.find(prop=>prop.kind==='cell'&&!prop.done&&arenaNear(prop.x,shot.x,23)&&arenaNear(prop.y,shot.y,24));
  if(cell){
    if(cell.readyAt>boss.clock)return true;
    cell.done=!!cell.readyAt;
    cell.readyAt=boss.clock+.38;
    hit(game,boss,1);
    if(!boss.dead&&cell.done){
      for(const side of [-1,1])combatShot(game,'spark',cell.x,cell.y,side*350,0,.72);
      game.events.push({type:'warn'});
    }
    if(!cell.done)game.events.push({type:'notice',text:'Броня треснула! Ещё один выстрел по этой батарее.'});
    return true;
  }
  if(arenaNear(shot.x,boss.x,shot.kind==='returnedPie'?65:51)&&shot.y<boss.y&&shot.y>boss.y-156){
    if(boss.pattern==='king'||boss.pattern==='ghost'||shot.kind==='returnedPie'){arenaBodyHit(game,boss,shot.kind,hit);return true;}
  }
  return false;
}
export function arenaStomp(game,player,oldY,hit){
  const boss=game.boss;
  if(!boss?.active||boss.dead||boss.intro>0||boss.pattern!=='rain'||boss.y<FLOOR-87||boss.lastStomp===boss.attack)return false;
  const height=boss.y-57;
  if(player.vy<=0||oldY>height||player.y<height||!arenaNear(player.x,boss.x,48))return false;
  player.y=height;boss.lastStomp=boss.attack;hit(game,boss,1);return true;
}
