import {paintSurface} from './surfaces.js';
import {canParry,parrying} from './combat.js';
import {caseMarker} from './story.js';
import {paintBackdrop,paintCostume} from './art.js';
import {activeGear,ARENA_FLAG,COURT_SKINS,END,FLOOR,GEAR,MID_FLAG,SKINS} from './data.js';
import {BRANCH_DOOR,CIRCUIT_GATE,hazardPhase,lidRaised} from './districts.js';
import {crumbleState,occupied,platformX,platformY} from './engine.js';
import {verticalPulse} from './vertical.js';
import {basketRim} from './combat.js';
import {paintArenaBoss} from './boss-art.js';

function oval(ctx,x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
function polygon(ctx,color,...points){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(points[0],points[1]);for(let index=2;index<points.length;index+=2)ctx.lineTo(points[index],points[index+1]);ctx.closePath();ctx.fill();}
function stroke(ctx,color,width,...points){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(points[0],points[1]);for(let index=2;index<points.length;index+=2)ctx.lineTo(points[index],points[index+1]);ctx.stroke();}
function label(ctx,text,x,y,color='#fff4d5',size=15){ctx.font=`800 ${size}px Trebuchet MS,sans-serif`;ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(text,x,y);}
function box(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function gradient(ctx,x,y,x2,y2,from,to){const fill=ctx.createLinearGradient(x,y,x2,y2);fill.addColorStop(0,from);fill.addColorStop(1,to);return fill;}

function moonBlade(ctx,x,y,size,color){
  ctx.save();ctx.translate(x,y);ctx.scale(size,size);
  ctx.beginPath();ctx.moveTo(-6,-12);
  ctx.bezierCurveTo(14,-7,14,7,-6,12);
  ctx.quadraticCurveTo(6,0,-6,-12);
  ctx.fillStyle=color;ctx.fill();ctx.restore();
}

function elementalCat(ctx,skin,movement,stride,airborne){
  const [,fur,accent,kind]=skin;
  const storm=kind==='storm',ink=storm?'#101933':'#3b214e';
  const light=storm?'#5984d5':'#e0c3ff',white='#fffaee';
  const wave=Math.sin(movement);
  const coat=gradient(ctx,-12,-59,6,-23,light,fur);
  const tailY=-27+wave*5;
  if(storm){
    stroke(ctx,ink,12,-11,-14,-32,-11,-28,tailY,-42,tailY-1);
    stroke(ctx,accent,7,-11,-14,-32,-11,-28,tailY,-42,tailY-1);
    stroke(ctx,white,2,-31,-12,-27,tailY-2,-42,tailY-1);
  }else{
    oval(ctx,-21,-14,11,8,ink);oval(ctx,-21,-15,9,6,light);
    oval(ctx,-27,-16,5,6,fur);
  }
  for(const side of [-1,1]){
    const step=side*stride;
    const x=side*10+step*7,y=airborne?-9+side*3:-5-Math.max(0,step)*6;
    stroke(ctx,ink,13,side*7,-15,x,y);
    oval(ctx,x,y,9,6,ink);oval(ctx,x,y-1,7,4,storm?accent:white);
  }
  oval(ctx,0,-19,18,15,ink);oval(ctx,0,-20,16,13,coat);
  polygon(ctx,white,-9,-26,10,-26,4,-10,0,-13,-4,-10);
  for(const side of [-1,1]){
    const x=side*16-stride*5,y=airborne?-22:-16+stride*side*4;
    oval(ctx,x,y,7,8,ink);oval(ctx,x,y-1,5,6,coat);
    oval(ctx,x,y+2,5,4,white);
  }
  const tip=-24+wave*4;
  polygon(ctx,accent,-11,-30,-44,tip,-34,tip+4,-39,tip+10,-10,-22);
  stroke(ctx,ink,9,-14,-26,0,-22,14,-26);
  stroke(ctx,accent,5,-14,-26,0,-22,14,-26);
  ctx.save();ctx.translate(0,wave*1.25);
  for(const side of [-1,1]){
    ctx.save();ctx.scale(side,1);
    if(!storm)polygon(ctx,ink,16,-59,27,-77,26,-67,31,-71,24,-55);
    polygon(ctx,ink,4,-54,25,-67,24,-43);
    polygon(ctx,light,9,-53,22,-62,21,-45);
    polygon(ctx,storm?accent:'#fa87be',13,-52,20,-59,19,-49);
    if(!storm)polygon(ctx,white,17,-47,34,-42,28,-39,32,-33,17,-31);
    ctx.restore();
  }
  oval(ctx,0,-42,28,20,ink);oval(ctx,0,-43,26,17,coat);
  if(storm){
    polygon(ctx,accent,2,-64,-6,-53,0,-53,-3,-45,10,-57,4,-57,8,-64);
  }else{
    moonBlade(ctx,1,-55,.48,white);
    oval(ctx,-2,-55,1.8,1.8,accent);
  }
  for(const side of [-1,1]){
    const eye=side*12;
    oval(ctx,side*7+2,-34,10,7,white);
    oval(ctx,eye,-43,7.8,9,ink);oval(ctx,eye,-43,6.1,7.6,accent);
    oval(ctx,eye+1,-44,4.6,6.5,ink);oval(ctx,eye+3,-47,2,2,white);
    stroke(ctx,ink,2.4,eye-side*5,-48,eye+side*7,-52);
    for(let i=0;i<2;i++)stroke(ctx,white,1.3,side*18,-36+i*3,side*30,-39+i*6);
  }
  polygon(ctx,ink,-1,-36,6,-36,2,-32);
  stroke(ctx,ink,1.5,-4,-31,0,-30,2,-32,5,-30,9,-31);
  ctx.restore();
}

export function cat(ctx,x,y,scale=1,skin=0,face=1,movement=0,custom=null,stride=0,airborne=false){
  if(!custom&&paintCostume(ctx,x,y,74*scale,skin,face,movement,stride))return;
  const [,fur,accent,kind]=custom||SKINS[skin];
  const dark='#24203d', cream=kind==='king'?'#b0a0d1':'#ffebca';
  ctx.save();ctx.translate(x,y);ctx.scale(scale*face,scale);
  if(kind==='storm'||kind==='lynx'){
    elementalCat(ctx,custom||SKINS[skin],movement,stride,airborne);
    ctx.restore();return;
  }
  const gait=Math.sin(movement)*4;
  if(kind==='ghost'){ctx.globalAlpha*=.79;ctx.shadowBlur=13;ctx.shadowColor=accent;}
  ctx.strokeStyle=dark;ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(-12,-16);ctx.bezierCurveTo(-39,-11,-48,-31,-35,-39+gait);ctx.stroke();ctx.strokeStyle=fur;ctx.lineWidth=9;ctx.stroke();
  if(['hero','wizard','king','rainbow'].includes(kind))polygon(ctx,kind==='king'?'#7645b0':accent,-10,-31,-35,-12-gait,-23,-5,9,-23);
  if(kind==='space')oval(ctx,-16,-22,10,15,'#4d7290');
  if(kind==='dino')for(let index=0;index<4;index++)polygon(ctx,accent,-22-index*4,-17-index*5,-35-index*4,-20-index*5,-25-index*4,-24-index*5);
  oval(ctx,0,-18,19,18,dark);oval(ctx,0,-19,16,15,gradient(ctx,0,-28,0,-5,fur,'#705479'));oval(ctx,4,-17,10,11,cream);
  if(kind==='jersey'){
    polygon(ctx,accent,-17,-29,-7,-32,-3,-26,9,-26,14,-32,20,-28,16,-7,-15,-7);
    stroke(ctx,'#fff2ce',2,-14,-13,-12,-8,14,-8,17,-14);
    ctx.save();ctx.scale(face,1);label(ctx,skin===COURT_SKINS[0]?'1':'2',face*2,-11,'#fff6de',14);ctx.restore();
  }
  if(kind==='hero')label(ctx,'К',4,-14,accent,11);if(kind==='robot')box(ctx,-6,-21,19,7,accent);
  for(const [leg,offset] of [[-11,gait],[11,-gait]]){oval(ctx,leg+offset,-4,10,6,dark);oval(ctx,leg+offset,-5,8,4,fur);}
  polygon(ctx,dark,-23,-39,-25,-66,-5,-55,7,-55,26,-66,27,-38);
  polygon(ctx,fur,-20,-42,-22,-62,-4,-52,8,-52,24,-62,24,-42);
  polygon(ctx,'#f087a8',-18,-50,-20,-59,-9,-52);polygon(ctx,'#f087a8',15,-52,23,-59,22,-48);
  oval(ctx,1,-40,28,20,dark);oval(ctx,1,-42,26,17,gradient(ctx,-4,-57,11,-24,fur,'#9b637b'));
  if(kind==='ninja'||kind==='hero') {oval(ctx,0,-42,24,11,dark);if(kind==='ninja'){stroke(ctx,accent,5,-24,-50,23,-49);polygon(ctx,accent,-20,-51,-37,-48-gait,-29,-42,-19,-48);}}
  if(kind==='dino') {stroke(ctx,accent,5,-24,-44,-19,-57,3,-60,22,-51);polygon(ctx,accent,-12,-55,-10,-68,-2,-58);}
  if(kind==='rainbow'){for(const [idx,color] of ['#f26f82','#ffd676','#91f4bc','#71cdff','#a88eff'].entries())stroke(ctx,color,3,-20+idx*9,-50,-16+idx*9,-53);}
  if(kind==='space'){ctx.strokeStyle=accent;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(1,-42,29,23,0,0,Math.PI*2);ctx.stroke();stroke(ctx,'#e2fbff',2,-19,-55,-10,-59,0,-60);}
  if(kind==='robot'){box(ctx,-22,-48,46,14,'#27435c');stroke(ctx,accent,2,-17,-51,21,-51);}
  oval(ctx,-8,-35,10,8,cream);oval(ctx,11,-35,10,8,cream);
  for(const eye of [-10,12]){oval(ctx,eye,-42,7,9,kind==='robot'?accent:'#fff6e9');oval(ctx,eye+2,-42,4,7,kind==='king'?'#ff7eb3':kind==='ghost'?'#237d91':'#26203e');oval(ctx,eye+3,-45,1.8,2,'#fff');}
  if(kind==='pirate'){stroke(ctx,dark,3,-24,-49,21,-39);oval(ctx,-10,-42,8,8,dark);label(ctx,'✦',-10,-38,accent,10);polygon(ctx,dark,-26,-54,-22,-64,-6,-68,3,-62,15,-67,27,-54);stroke(ctx,accent,2,-25,-54,26,-54);}
  if(kind==='wizard'){polygon(ctx,dark,-27,-51,-13,-57,6,-77,17,-64,15,-56,28,-51);stroke(ctx,accent,4,-23,-52,21,-52);label(ctx,'✦',6,-59,'#fff0a3',12);}
  if(kind==='king'){polygon(ctx,'#9a5e41',-18,-55,-22,-70,-11,-65,0,-79,9,-64,21,-70,18,-55);polygon(ctx,accent,-17,-57,-19,-67,-10,-61,0,-75,9,-61,18,-67,16,-57);oval(ctx,0,-63,3,4,'#be71f9');}
  polygon(ctx,'#bb5573',-3,-36,6,-36,2,-32);stroke(ctx,dark,1.3,-6,-30,0,-29,2,-32,5,-29,10,-30);
  for(const side of [-1,1]){stroke(ctx,cream,1.15,side*18,-36,side*29,-39);stroke(ctx,cream,1.15,side*18,-33,side*29,-32);}
  ctx.restore();
}
function orangeBall(ctx,x,y,angle){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  oval(ctx,0,0,13,13,'#392432');oval(ctx,0,0,11.5,11.5,'#ff994a');
  stroke(ctx,'#793e35',1.8,-11,0,11,0);stroke(ctx,'#793e35',1.8,0,-11,0,11);
  ctx.strokeStyle='#793e35';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,0,7,11,0,0,Math.PI*2);ctx.stroke();
  ctx.restore();
}
function hoopDraw(ctx,boss){
  const {x,y}=basketRim(boss),moving=boss.hp===1&&!boss.reveal;
  if(moving){stroke(ctx,'#ffd18188',3,3139,y-56,3381,y-56);label(ctx,'↔',x,y-61,'#ffdb83',18);}
  stroke(ctx,'#5e657b',7,x+32,y-35,x+32,FLOOR);
  box(ctx,x-38,y-52,76,45,'#372e44');box(ctx,x-35,y-49,70,39,'#b7dfe7');box(ctx,x-15,y-33,30,18,'#51818e');box(ctx,x-12,y-30,24,12,'#b7dfe7');
  for(const side of [-1,1])for(const offset of [2,10,18])stroke(ctx,'#fff2d6',1.6,x+side*offset,y+1,x-side*offset*.5,y+23);
  oval(ctx,x,y,22,6,'#813544');oval(ctx,x,y-1,18,3,'#ff9b67');
  label(ctx,`${boss.max-boss.hp}/${boss.max}`,x,y-35,'#253346',15);
}
function mosaicTiles(ctx,boss,time){
  const next=boss.props.find(prop=>!prop.done);
  for(const prop of boss.props){
    const active=prop===next,paint=active?'#ffe28f':prop.done?'#86f4bc':'#8794b2';
    if(active)lightWash(ctx,prop.x,prop.y-8,43+Math.sin(time*8)*10,paint);
    box(ctx,prop.x-42,prop.y-8,84,8,paint);label(ctx,active?'↓':prop.done?'✓':'◇',prop.x,prop.y-13,paint,23);
  }
}
function bossDraw(ctx,game){
  const boss=game.boss;if(!boss?.active||boss.dead)return;
  const king=game.index===8,scale=king?(boss.phase===2?2.92:2.55):1.73;
  if(king){const glow=ctx.createRadialGradient(boss.x,boss.y-104,15,boss.x,boss.y-114,176);glow.addColorStop(0,boss.phase===2?'#b356e49e':'#8b63ef65');glow.addColorStop(1,'#aa5dff00');oval(ctx,boss.x,boss.y-100,184,170,glow);}
  ctx.save();if(boss.flash)ctx.globalAlpha=.76;if(king&&boss.intro>2)ctx.globalAlpha=.2;
  if(boss.pattern==='ghost'&&!boss.reveal)ctx.globalAlpha=.34;
  oval(ctx,boss.x,boss.y+3,55*scale,8,'#0a102966');
  if(boss.pattern==='basket'){
    stroke(ctx,'#f4b783',3,2959,FLOOR-1,3562,FLOOR-1);
    for(const line of [2990,3150,3260,3370,3530])stroke(ctx,'#f4b783',3,line-11,FLOOR+9,line+11,FLOOR+9);
    hoopDraw(ctx,boss);
  }else if(boss.pattern==='mosaic')mosaicTiles(ctx,boss,game.time);
  let target,nearest=Infinity;
  for(const player of game.players){
    const distance=Math.hypot(player.x-boss.x,player.y-boss.y);
    if(player.hp&&distance<nearest){target=player;nearest=distance;}
  }
  paintArenaBoss(ctx,boss,game.time,target);
  if(boss.pattern==='rain'&&boss.y>=FLOOR-87&&boss.attack!==boss.lastStomp){
    const jumpY=boss.y-57+Math.sin(game.time*11)*4;
    oval(ctx,boss.x,jumpY,14,14,'#122733');
    label(ctx,'↓',boss.x,jumpY+6,'#a8ffd2',20);
  }
  if(boss.pattern==='arc'&&boss.hp===1){
    const height=boss.y-(boss.reveal>0?78:109);
    box(ctx,boss.x-36,height-10,63,22,'#697b87');oval(ctx,boss.x-5,height-10,32,8,'#bcd6d8');
    label(ctx,boss.reveal>0?'Лапкой!':'↶',boss.x,height-24,'#ffe9a8',16);
  }
  if(boss.pattern==='basket'&&boss.ball&&boss.ball.owner==null){const ball=boss.ball;orangeBall(ctx,ball.x,ball.y,ball.vx?game.time*8:0);if(!ball.shot)label(ctx,'↓',ball.x,ball.y-17,'#ffe491',19);}
  ctx.restore();if(king&&boss.intro>2){oval(ctx,boss.x-36,boss.y-111,9,5,'#ff88d1');oval(ctx,boss.x+8,boss.y-111,9,5,'#ff88d1');}
  const width=king?220:184,top=king?212:Math.min(291,boss.y-169);
  if(boss.reveal)lightWash(ctx,boss.x,boss.y-scale*38,scale*43,boss.pattern==='basket'?'#ffde81':'#e5c4ff');
  if(boss.charge?.time>0){
    box(ctx,Math.min(boss.charge.from,boss.charge.to),FLOOR-46,Math.abs(boss.charge.to-boss.charge.from),46,'#ffb07542');
    label(ctx,boss.charge.direction<0?'← !':'! →',boss.x,FLOOR-15,'#ffd3a0',22);
  }
  for(const prop of boss.props){
    if(prop.kind==='tile')continue;
    const color=prop.done?'#667d87':prop.kind==='rune'?'#dca9ff':'#8ce8ce';
    if(prop.kind==='cell'){
      lightWash(ctx,prop.x,prop.y,prop.done?19:45,color);
      box(ctx,prop.x-13,prop.y-18,26,34,'#1b2c3c');box(ctx,prop.x-8,prop.y-13,16,24,color);
      label(ctx,'ϟ',prop.x,prop.y+7,'#102637',18);
      if(prop.readyAt&&!prop.done)stroke(ctx,'#ff815e',2.5,prop.x-12,prop.y-11,prop.x-3,prop.y-2,prop.x-7,prop.y+1,prop.x+10,prop.y+11);
    }else if(prop.kind==='post'){
      box(ctx,prop.x-9,FLOOR-(prop.done?17:68),18,prop.done?17:68,'#885943');
      stroke(ctx,color,2,prop.x-9,FLOOR-17,prop.x+9,FLOOR-17);
      if(!prop.done)label(ctx,'!',prop.x,FLOOR-77,'#ffdb93',21);
    }else{
      if(!prop.done)lightWash(ctx,prop.x,prop.y-21,prop.kind==='lamp'&&boss.reveal?90:36,color);
      marker(ctx,{...prop,mark:{valve:'⊕',lamp:'✦',rune:'◇'}[prop.kind]},prop.done,color);
    }
  }
  const barX=boss.x-width/2;
  box(ctx,barX,top-23,width,33,'#101427e6');
  box(ctx,barX+3,top,width-6,7,'#553542');
  box(ctx,barX+3,top,(width-6)*boss.hp/boss.max,7,'#ff9374');
  label(ctx,game.level.boss,boss.x,top-7,'#fff1d4',13);
  box(ctx,boss.x-37,top+10,74,18,'#101427e6');
  label(ctx,boss.hp+' / '+boss.max,boss.x,top+24,'#fff9dc',14);
}
function patrolDraw(ctx,game,offset,span){
  for(const enemy of game.enemies){
    if(!enemy.hp||enemy.x<offset-50||enemy.x>offset+span+50)continue;
    ctx.save();ctx.translate(enemy.x,enemy.y-12);ctx.globalAlpha=enemy.flash?.58:1;
    if(enemy.kind==='flier'){
      const wing=Math.sin(enemy.clock*20)*12;
      polygon(ctx,'#806996',-4,-2,-26,-16+wing,-20,4,-6,9);
      polygon(ctx,'#806996',4,-2,26,-16+wing,20,4,6,9);
      oval(ctx,0,0,14,12,'#42364d');oval(ctx,-4,-1,3,4,'#ffdf95');oval(ctx,4,-1,3,4,'#ffdf95');
    }else if(enemy.kind==='sentry'){
      box(ctx,-15,-18,30,26,'#274253');box(ctx,-9,-13,18,11,enemy.clock>2.25?'#fff1ae':'#ff9b72');
      oval(ctx,-10,8,6,4,'#131d29');oval(ctx,10,8,6,4,'#131d29');
      if(enemy.clock>2.25)lightWash(ctx,0,-8,32,'#ffac72');
    }else{
      const stride=Math.sin(enemy.clock*12)*5;
      oval(ctx,-9+stride,9,7,4,'#282337');oval(ctx,9-stride,9,7,4,'#282337');
      oval(ctx,0,0,18,11,'#746276');oval(ctx,-10,-9,7,7,'#ad8b93');oval(ctx,10,-9,7,7,'#ad8b93');oval(ctx,0,1,6,3,'#201e31');
      oval(ctx,-6,-2,2,3,'#ffe3bd');oval(ctx,6,-2,2,3,'#ffe3bd');
      if(enemy.kind==='courier'){
        box(ctx,-17,-25,34,10,'#da9a54');stroke(ctx,'#732f30',3,-18,-17,18,-17);
        const beat=enemy.clock%3.2;
        if(beat<1)label(ctx,enemy.face<0?'◀ !':'! ▶',0,-32,'#ffe5aa',14);
        if(beat>=1.32&&beat<2.1)label(ctx,'Где адрес?!',0,-34,'#fff0c5',12);
      }
    }
    if(enemy.cream>0){oval(ctx,0,-13,15,7,'#fff1c4');oval(ctx,5,-18,8,6,'#fff9e8');}
    ctx.restore();
  }
}
function projectileDraw(ctx,shot){
  const {kind,x,y}=shot;
  if(kind==='bolt'||kind==='fan'){
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(shot.vy,shot.vx));
    if(kind==='bolt'){
      lightWash(ctx,0,0,37,'#ffe97c');
      stroke(ctx,'#ffc035',7,-42,4,-16,-5,-19,4,12,-2);
      stroke(ctx,'#ffffde',3,-42,4,-16,-5,-19,4,12,-2);
    }else{
      lightWash(ctx,0,0,29,'#df9bff');
      moonBlade(ctx,-13,0,.68,'#b690ff88');
      moonBlade(ctx,0,0,1.16,'#a95feb');
      moonBlade(ctx,2,0,1,'#ffecff');
    }
    ctx.restore();return;
  }
  if(kind==='ticket'){
    box(ctx,x-14,y-7,28,14,'#a5e5f4');stroke(ctx,'#384a67',2,x-7,y-4,x-7,y+4);
    oval(ctx,x+6,y,3,3,'#334156');return;
  }
  if(kind==='cream'){oval(ctx,x,y,15,8,'#ffe4a8');oval(ctx,x-4,y-4,9,7,'#fff9e8');return;}
  if(kind==='gearBall'){orangeBall(ctx,x,y,x*.04);return;}
  if(kind==='gearDisc'){oval(ctx,x,y,17,7,'#adf5dc');oval(ctx,x,y,9,3,'#467e9e');return;}
  if(shot.warning>0){
    if(['magnet','feather','runeFall'].includes(kind)){
      box(ctx,x-21,205,42,FLOOR-205,'#f39ac337');label(ctx,'!',x,200,'#ffb1c9',22);
    }else{
      oval(ctx,x,y,21,15,'#ffbf857e');
      label(ctx,kind==='pastry'?'↔':'!',x,y+5,'#ffebc5',16);
    }
    return;
  }
  if(kind==='pastry'||kind==='returnedPie'){
    if(shot.friendly)lightWash(ctx,x,y,34,'#a5e8ff');
    oval(ctx,x,y+3,17,8,'#894437');oval(ctx,x,y-1,16,8,'#f2b074');
    for(const offset of [-7,0,7])stroke(ctx,'#ffdea4',1.7,x+offset-3,y,x+offset+2,y-4);
    return;
  }
  if(kind==='flood'){
    polygon(ctx,'#66cdec89',x-31,y+16,x-15,y-4,x-2,y+5,x+12,y-17,x+29,y+16);
    stroke(ctx,'#c1ffec',2,x-25,y+12,x-14,y-4,x-3,y+3,x+11,y-15,x+19,y-5);
    return;
  }
  if(kind==='scannerWave'){
    const face=Math.sign(shot.vx);
    polygon(ctx,'#ed8fa9',x-face*32,y+13,x-face*15,y-9,x+face*13,y-17,x+face*26,y+13);
    stroke(ctx,'#ffe8b9',3,x-face*28,y+10,x+face*13,y-17);return;
  }
  if(kind==='feather'){
    polygon(ctx,'#f5cbef',x-7,y-14,x+7,y-10,x+4,y+11,x,y+18,x-5,y+5);return;
  }
  if(canParry(shot)||kind==='counter'){
    const glow=kind==='counter'?'#7dffed':'#ffce67';
    const tail=-Math.sign(shot.vx);
    lightWash(ctx,x,y,39,glow);
    for(const dy of [-6,0,6])stroke(ctx,glow,2,x+tail*12,y+dy,x+tail*(dy?28:40),y+dy);
    ctx.beginPath();ctx.arc(x,y,17,0,Math.PI*2);ctx.strokeStyle=glow;ctx.lineWidth=2;ctx.stroke();
  }
  const color=shot.friendly?'#a7f7fa':kind==='spark'?'#ffcd81':kind==='bubble'?'#8de6da':'#f594e9';
  oval(ctx,x,y,kind==='crownRay'?26:14,kind==='magnet'?23:12,color+'54');oval(ctx,x,y,kind==='crownRay'?21:8,8,color);
}
function scenery(ctx,game,width,offset,top,height){
  const {level,room,time,index}=game;
  box(ctx,0,top,width,height,gradient(ctx,0,top,0,top+height,level.sky,level.haze));
  const underground=room?.layout.down;
  if(!underground)paintBackdrop(ctx,index,width,offset,room,top,height);
  const shade=ctx.createLinearGradient(0,top,0,top+height);
  shade.addColorStop(0,room?'#11132975':'#10132916');
  shade.addColorStop(.56,room?'#171c358a':'#14192f25');
  shade.addColorStop(1,'#0e172bd9');box(ctx,0,top,width,height,shade);
  // Two depths of drifting motes. Autumn leaves tumble; sparks rise from the foundry.
  for(let n=0;n<26;n++){
    const near=n%3===0, depth=near?.38:.14;
    const x=((n*127.7+time*(near?10:3)-offset*depth)%(width+30)+width+30)%(width+30)-15;
    const cycle=(n*61+time*(index===7?-19:near?11:3))%430;
    const y=20+(cycle+430)%430;
    if(index===0&&near){
      ctx.save();ctx.translate(x+Math.sin(time+n)*5,y);ctx.rotate(time*.7+n);
      oval(ctx,0,0,4,1.8,'#d49558bf');ctx.restore();
    }else oval(ctx,x,y,near?1.8:1,near?1.3:.8,index===7?'#ffc177c9':'#f7e4be81');
  }
}
function snack(ctx,x,y,time){ctx.save();ctx.translate(x,y+Math.sin(time*4+x)*3);ctx.rotate(-.38);oval(ctx,0,2,13,8,'#9f413c');oval(ctx,0,0,13,8,'#f78b68');oval(ctx,0,0,9,5,'#ffc08a');for(const [px,py] of [[-5,0],[1,-2],[5,1],[0,2]])oval(ctx,px,py,1.3,1,'#dd645c');ctx.restore();}
function arch(ctx,x,y,color,text){
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle=gradient(ctx,-29,0,30,0,'#353b4a','#73737b');
  ctx.beginPath();ctx.roundRect(-30,-78,60,80,[30,30,2,2]);ctx.fill();
  ctx.lineWidth=2;ctx.strokeStyle='#cfbfa38c';ctx.stroke();
  ctx.fillStyle=gradient(ctx,0,-68,0,0,'#151b30','#354757');
  ctx.beginPath();ctx.roundRect(-22,-69,44,70,[22,22,0,0]);ctx.fill();
  for(let n=0;n<=8;n++){
    const angle=Math.PI+n*Math.PI/8;
    stroke(ctx,'#242b3b',1.4,Math.cos(angle)*23,-48+Math.sin(angle)*23,Math.cos(angle)*30,-48+Math.sin(angle)*30);
  }
  for(const side of [-1,1]){
    box(ctx,side*26-5,-48,10,5,'#bea88b');box(ctx,side*26-6,-6,12,7,'#918681');
    stroke(ctx,'#b6a998',1,side*26,-40,side*26,-10);
  }
  lightWash(ctx,0,-34,35,color);label(ctx,text,0,-25,color,22);ctx.restore();
}
function lightWash(ctx,x,y,radius,color){
  const fill=ctx.createRadialGradient(x,y,0,x,y,radius);fill.addColorStop(0,color+'75');fill.addColorStop(.28,color+'36');fill.addColorStop(1,color+'00');oval(ctx,x,y,radius,radius,fill);
}
// Midground practical lights share the beacon count across the two cameras.
function streetLights(ctx,game,offset,span){
  const {index,beacons,room}=game;
  const hanging=room||[1,3,6,7,8].includes(index),step=hanging?470:550;
  const left=offset*.62;
  ctx.save();ctx.translate(offset-left,0);
  for(let n=Math.floor((left-220)/step);n*step<left+span;n++){
    const x=n*step+174, y=hanging?97+(Math.abs(n)%3)*22:292;
    const powered=game.free||((n%3+3)%3)<beacons;
    const metal='#182734',rim='#a58c69';
    if(hanging){
      stroke(ctx,metal,3,x+1,-100,x,y-17);
      for(let link=y-26;link>0;link-=12)oval(ctx,x+1,link,2,3,'#706455');
    }else{
      polygon(ctx,metal,x-20,470,x-16,460,x-12,454,x-8,454,x-6,y+34,x-2,y+34,x,454,x+5,454,x+9,470);
      stroke(ctx,rim,1.4,x-11,452,x-5,y+36);
      stroke(ctx,metal,6,x-4,y+37,x-4,y+21,x,y+14);
    }
    const lamp=powered?'#ffe1a2':'#e1ad74';
    lightWash(ctx,x,y,powered?88:48,lamp);
    polygon(ctx,metal,x-17,y-12,x-10,y-17,x-3,y-20,x,y-24,x+4,y-19,x+15,y-13,x+17,y-10);
    polygon(ctx,'#493d37',x-14,y-10,x+14,y-10,x+8,y+13,x,y+18,x-8,y+13);
    polygon(ctx,gradient(ctx,0,y-11,0,y+17,'#fff4c5',lamp),x-10,y-9,x+10,y-9,x+5,y+11,x-5,y+11);
    stroke(ctx,metal,1.8,x,y-9,x,y+13);stroke(ctx,rim,1,x-13,y-11,x+13,y-11);
    oval(ctx,x,y+17,4,3,metal);
  }
  ctx.restore();
}
function pond(ctx,offset,span,time){
  const y=FLOOR+18;
  box(ctx,offset,y,span,100,gradient(ctx,0,y,0,y+65,'#247c8c','#0c233f'));
  stroke(ctx,'#74f3df',1.8,offset,y,offset+span,y);
  for(let n=Math.floor(offset/65);n*65<offset+span;n++){
    const x=n*65;
    for(let i=0;i<8;i++){
      const rx=x+Math.sin(time*1.6+i+n)*8;
      const ry=y+5+i*7+Math.sin(time+i+n)*2;
      const length=8+19*Math.sin(i*17+n)**2;
      stroke(ctx,n%4===0?'#ffe8958a':'#69dfdc61',1.7,rx,ry,rx+length,ry);
    }
    if(n%3===0){
      for(let reed=0;reed<6;reed++){
        const height=12+Math.sin(n+reed)**2*29;
        const tip=x+reed*6+Math.sin(time+reed)*4;
        stroke(ctx,'#144444',2,x+18,y+12,tip,y-height);
        if(reed%2)oval(ctx,tip,y-height,2.4,7,'#e79558');
      }
    }
  }
}
function lilyPad(ctx,x,y,width,crumble){
  const center=x+width/2,edge=x+width;
  const tip=crumble?'#ffcd68':'#cdff9c';
  const underside=gradient(ctx,0,y,0,y+23,'#2f8063','#112f36');
  ctx.fillStyle=underside;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(edge,y);
  ctx.quadraticCurveTo(edge,y+21,center,y+25);
  ctx.quadraticCurveTo(x,y+21,x,y);ctx.fill();
  oval(ctx,center,y+3,width/2,10,gradient(ctx,0,y-7,0,y+12,crumble?'#f5ba53':'#86e75e','#227a60'));
  for(let k=1;k<=5;k++){
    const dx=(k-3)*width*.15;
    stroke(ctx,'#d0ff915e',1,center,y+2,center+dx,y+11-Math.abs(k-3));
  }
  stroke(ctx,tip,2.5,x+3,y,edge-3,y);
  if(!crumble){
    const blossom=x+width*.2;
    for(let side=-2;side<=2;side++){
      ctx.save();ctx.translate(blossom,y);ctx.rotate(side*.56);
      oval(ctx,0,-6,3.8,8,side%2?'#ff8cb0':'#ffdfce');ctx.restore();
    }
    oval(ctx,blossom,y-3,4,3,'#ffcb5e');
  }
}
function firefly(ctx,x,y,time){
  const bob=y+Math.sin(time*4)*4;
  const wings=4+3*Math.sin(time*31);
  lightWash(ctx,x,bob,60,'#ffdd46');
  for(const side of [-1,1]){
    ctx.save();ctx.translate(x,bob);ctx.rotate(side*.7);
    oval(ctx,0,-12,wings,10,'#b4fff7ed');
    oval(ctx,0,-15,1,6,'#fff');ctx.restore();
  }
  oval(ctx,x,bob,10,11,'#664119');
  oval(ctx,x,bob+2,8,8,'#ffca28');oval(ctx,x-1,bob+2,5,5,'#ffffb3');
  oval(ctx,x,bob-7,7,5,'#352438');
  for(const side of [-1,1])oval(ctx,x+side*3,bob-7,1.3,1.8,'#fff');
}
function pondLantern(ctx,game){
  const {start,finish}=game.layout.firefly;
  const {x,y}=finish;
  const powered=game.gate;
  const rim=powered?'#fff39a':'#fcb651';
  const inner=powered?'#fff6b8':'#152941';
  lightWash(ctx,x,y-34,powered?118:51,powered?'#ffdb53':'#ffbe48');
  polygon(ctx,'#251d35',x-24,y-49,x-17,y-55,x,y-69,x+17,y-55,x+24,y-49,x+19,y-46,x+14,y-7,x+20,y,x-20,y,x-14,y-7,x-19,y-46);
  stroke(ctx,rim,2,x-22,y-49,x,y-63,x+22,y-49);
  polygon(ctx,inner,x-15,y-46,x+15,y-46,x+11,y-10,x-11,y-10);
  stroke(ctx,rim,2,x-16,y-46,x+16,y-46,x+12,y-9,x-12,y-9,x-16,y-46);
  if(powered){
    lightWash(ctx,x,y-28,46,'#ffdc62');
    label(ctx,'✓',x,y-21,'#775622',20);
  }else{
    label(ctx,'✦',x,y-21,rim,19);
    const carrier=game.players.find(cat=>cat.id===game.fireflyCarrier);
    if(!carrier)firefly(ctx,start.x,start.y-35,game.time);
    else firefly(ctx,carrier.x-carrier.face*36,carrier.y-66,game.time);
  }
}
function districtLedge(ctx,index,x,y,width,time){
  const end=x+width,mid=x+width/2;
  switch(index){
    case 1:
      box(ctx,x,y,width,25,gradient(ctx,0,y,0,y+25,'#ddd8bd','#6c7580'));
      box(ctx,x,y+18,width,4,'#c03739');
      for(let pos=x+8;pos<end-21;pos+=25){
        box(ctx,pos,y+4,19,12,'#243545');
        box(ctx,pos+2,y+5,15,9,'#a8e3f2');
        stroke(ctx,'#fffae3',1,pos+4,y+11,pos+10,y+6);
      }
      break;
    case 2:
      box(ctx,x,y,width,22,'#251636');
      for(const row of [y+2,y+20])stroke(ctx,'#ff88e2',2,x+2,row,end-2,row);
      for(let pos=x+10;pos<end-7;pos+=13){
        const color=Math.sin(pos-time*10)>0?'#64fdff':'#fa62c9';
        stroke(ctx,color,2.4,pos-3,y+6,pos+2,y+11,pos-3,y+15);
      }
      break;
    case 3:
      box(ctx,x,y,width,23,gradient(ctx,0,y,0,y+23,'#9ccfba','#1a3944'));
      stroke(ctx,'#d7f0dc',2,x,y+4,end,y+4);
      for(const pos of [x+6,end-14]){
        box(ctx,pos,y,8,26,'#2d4450');
        box(ctx,pos+1,y+1,4,22,'#899695');
      }
      break;
    case 4:
      for(const pos of [x+7,end-7]){
        stroke(ctx,'#423649',4,pos,y-69,pos,y+24);
        stroke(ctx,'#c09b62',1,pos+1,y-69,pos+1,y);
        for(let i=0;i<3;i++)stroke(ctx,'#f2cd88',2,pos-4,y+i*4,pos+4,y+2+i*4);
        const flutter=Math.sin(time*1.35);
        polygon(ctx,'#f68642',pos,y-68,pos+flutter*32,y-62,pos,y-54);
      }
      break;
    case 5:
      box(ctx,x,y,width,24,'#344861');
      stroke(ctx,'#b3ebff',3,x,y,end,y);
      for(let pos=x+12;pos<end-9;pos+=23){
        oval(ctx,pos,y+13,10,10,'#152339');
        for(let i=0;i<3;i++){
          const angle=time*7+i*Math.PI*2/3;
          stroke(ctx,'#7295ae',3,pos,y+13,pos+7*Math.cos(angle),y+13+7*Math.sin(angle));
        }
      }
      break;
    case 6:
      box(ctx,x,y,width,11,gradient(ctx,0,y,0,y+11,'#e1fff6','#419fa9'));
      for(let pos=x+6;pos<end-9;pos+=25)stroke(ctx,'#ffffff8e',2,pos,y+9,pos+7,y+1);
      for(const pos of [x+9,end-9]){
        polygon(ctx,'#6a452e',pos-9,y+10,pos+9,y+10,pos,y+34);
        polygon(ctx,'#fdd695',pos-6,y+11,pos+4,y+11,pos,y+29);
      }
      break;
    case 7:
      box(ctx,x,y,width,9,'#332834');
      for(let pos=x+2;pos<end-10;pos+=16){
        polygon(ctx,'#ffac3a',pos,y+8,pos+5,y,pos+12,y,pos+7,y+8);
      }
      for(const pos of [x+9,end-9])oval(ctx,pos,y+17,4,4,'#e3ce9c');
      break;
    case 8:
      polygon(ctx,'#49296f',x,y,end,y,end-14,y+23,mid,y+42,x+17,y+27);
      polygon(ctx,'#8a55aa',x,y,mid,y+6,x+17,y+27);
      polygon(ctx,'#c090fc',mid,y+6,end,y,mid,y+42);
      polygon(ctx,'#743495',mid,y+6,end-14,y+23,mid,y+42);
      stroke(ctx,'#f5d2ff',3,x,y,end,y);
      break;
  }
}
function terrain(ctx,game,plank,offset,span){
  const x=platformX(plank,game.time),y=platformY(plank,game.time),end=x+plank.w;
  if(end<offset-20||x>offset+span+20)return;
  const crumble=crumbleState(game,plank);
  if(crumble==='gone'){
    stroke(ctx,'#dfa67d68',1,x,y,end,y);return;
  }
  ctx.save();
  if(crumble==='shaking')ctx.translate(Math.sin(game.time*80)*2,0);
  const accent=game.room?.layout.tint||(plank.fragile?'#ee99f2':game.level.trim),floor=plank.y===FLOOR,depth=floor?110:24;
  if(!floor&&!game.room){
    if(game.index===0)lilyPad(ctx,x,y,plank.w,plank.crumble);
    else{
      if(game.index===4||game.index===7)paintSurface(ctx,game.index,x,y,plank.w,depth,offset-12,offset+span+12);
      districtLedge(ctx,game.index,x,y,plank.w,game.time);
    }
  }else{
    paintSurface(ctx,game.index,x,y,plank.w,depth,offset-12,offset+span+12);
    polygon(ctx,gradient(ctx,0,y-5,0,y,accent,game.level.land),x+3,y-5,end-3,y-5,end,y,x,y);
  }
  if(!floor&&game.room){
    if(game.index===0||game.index===3){
      for(let k=0;k<plank.w-6;k+=17){
        const v=Math.abs(Math.sin(plank.x+k*17)),len=5+v*17;
        ctx.strokeStyle=game.index===0?'#566443':'#4e7767';ctx.lineWidth=1.8;
        ctx.beginPath();ctx.moveTo(x+k+2,y+1);ctx.bezierCurveTo(x+k+11,y+8,x+k+2,y+len,x+k+6,y+len+4);ctx.stroke();
        oval(ctx,x+k+6,y+len,3,1.7,'#859764');
      }
    }else if([1,2,4,5,7].includes(game.index)){
      const length=plank.w-8,bays=Math.max(1,Math.round(length/31));
      for(let bay=0;bay<bays;bay++){
        const l=x+4+bay*length/bays,r=l+length/bays;
        stroke(ctx,'#202834',4,l,y+depth,r,y+depth+10);
        stroke(ctx,'#8c8075',1,l,y+depth,r,y+depth+10);
      }
      stroke(ctx,'#333542',3,x+4,y+depth+11,end-4,y+depth+11);
    }else{
      for(const support of [x+7,end-20]){
        polygon(ctx,game.level.land,support,y+depth,support+14,y+depth,support+3,y+depth+11);
        stroke(ctx,accent+'8f',1,support+2,y+depth+8,support+11,y+depth+1);
      }
    }
  }
  if(plank.lift){stroke(ctx,'#596781a0',2,x+plank.w*.48,y+24,x+plank.w*.48,y+56);label(ctx,'↕',x+plank.w*.5,y+19,accent,15);}
  if(plank.crumble)for(let dx=19;dx<plank.w-10;dx+=34)stroke(ctx,crumble==='shaking'?'#ffb986':'#302036',2,x+dx,y-3,x+dx-5,y+6,x+dx+3,y+11,x+dx,y+20);
  ctx.restore();
}
function forecast(ctx,item,time){
  const phase=hazardPhase(item,time),active=phase==='active',train=item.kind==='train',color=phase==='safe'?'#80d9ad':active?'#ff856d':'#ffcb70';
  stroke(ctx,color,active?5:2,item.x,FLOOR-1,item.x+item.w,FLOOR-1);
  if(phase!=='safe'){
    box(ctx,item.x,FLOOR-(train?55:44),item.w,train?55:44,gradient(ctx,0,FLOOR-58,0,FLOOR,color+'12',color+(active?'a5':'50')));
    for(let stripe=item.x+9;stripe<item.x+item.w;stripe+=21)stroke(ctx,color+'9a',2,stripe,FLOOR-5,stripe+7,FLOOR-26);
  }
  if(train&&active){
    const trainY=FLOOR-51,trainX=item.x+2;
    box(ctx,trainX,trainY,item.w-4,44,gradient(ctx,0,trainY,0,FLOOR,'#70849b','#253650'));
    box(ctx,trainX,trainY+21,item.w-4,5,'#e4a154');
    for(let windowX=trainX+12;windowX<trainX+item.w-22;windowX+=35){box(ctx,windowX,trainY+8,20,11,'#9bdffcb0');stroke(ctx,'#f2f8ff88',1,windowX+2,trainY+10,windowX+7,trainY+10);}
    lightWash(ctx,item.x+item.w-8,trainY+29,22,'#ffbc73');oval(ctx,item.x+item.w-8,trainY+29,5,3,'#fff0b4');
  }
  label(ctx,phase==='safe'?'○':phase==='warning'?'!':train?'▣':'≋',item.x+item.w*.5,FLOOR-61,color,20);
}
function zoneArt(ctx,zone,time){
  const rising=zone.kind==='air'||zone.kind==='steam';
  const color=zone.kind==='belt'?'#ffba78':rising?'#a5ecff':'#71d5ee';
  const force=zone.kind==='wind'?zone.force*Math.sin(time*1.35):zone.force;
  for(let stream=0;stream<(rising?8:10);stream++){
    const travel=zone.kind==='wind'?zone.w+(1-Math.cos(time*1.35))*zone.force/1.35:time*(rising?61:52);
    const pos=(travel+stream*54)%(rising?195:zone.w);
    const x=rising?zone.x+12+(stream*19)%Math.max(14,zone.w-24):zone.x+(zone.force<0?zone.w-pos:pos);
    const y=rising?FLOOR-pos:zone.kind==='wind'?329+stream%4*20:FLOOR-4-(stream%4)*5;
    stroke(ctx,color+'82',rising?2.8:2,x,y,x+(rising?4:Math.sign(force)*19),y-(rising?24:3));
  }
  if(rising)label(ctx,'↑',zone.x+zone.w*.5,FLOOR-12,color,21);
}
function verticalScenery(ctx,layout,offset,span,top,height,time){
  const dark=layout.down?'#0c242c':'#1c2a43',bright=layout.tint;
  const left=offset-25,right=offset+span+25,bottom=top+height;
  if(layout.down){
    box(ctx,left,top,right-left,height,gradient(ctx,left,0,right,0,'#071318','#193e48'));
    for(let row=Math.floor(top/90)*90;row<bottom;row+=90){
      for(let x=Math.floor(left/104)*104-104;x<right;x+=104){
        const stagger=(Math.round(row/90)%2)*50;
        box(ctx,x+stagger+1,row+2,101,86,Math.abs((x+row)%7)<3?'#1d3641':'#142d37');
        stroke(ctx,'#1d4550',1,x+stagger+4,row+4,x+stagger+100,row+4);
      }
      stroke(ctx,'#071c27',13,42,row+66,135,row+46,851,row+46,964,row+65);
      if(Math.round(row/90)%3===0){
        const lamp=180+Math.abs(row*13%560);lightWash(ctx,lamp,row+38,103,'#5bd3bd');box(ctx,lamp-8,row+31,16,10,'#b3ead3');
      }
    }
  }else{
    for(const x of [36,211,760,944]){
      box(ctx,x,top,27,height,gradient(ctx,x,0,x+27,0,'#091625','#53637e'));
    }
    for(let y=Math.floor(top/112)*112;y<bottom;y+=112){
      stroke(ctx,'#2d405b',7,48,y,225,y+111,774,y+111,951,y);
      stroke(ctx,'#7f8eab89',1.5,49,y-3,225,y+109,774,y+109,951,y-3);
      for(const x of [66,230,775]){
        box(ctx,x,y+14,124,80,'#111d36bf');box(ctx,x+6,y+20,112,68,'#30445b89');
        if((Math.floor(y/112)+x)%3===0)box(ctx,x+10,y+25,105,55,'#c3a46d6e');
        stroke(ctx,'#172541ab',2,x+64,y+20,x+64,y+85);
      }
    }
  }
  for(const zone of layout.zones){
    const color=zone.kind==='water'?'#8de6da':bright;
    for(let index=0;index<7;index++){
      const progress=(time*.7+index/7)%1;
      const x=zone.kind==='air'?zone.x+(index+.5)*zone.w/7:zone.x+zone.w*(zone.force<0?1-progress:progress);
      const y=zone.y-(zone.kind==='air'?progress*77:12+index%3*13);
      stroke(ctx,color+'a2',1.5,x,y,x+(zone.kind==='air'?0:Math.sign(zone.force)*17),y-(zone.kind==='air'?12:0));
    }
  }
}
function drawVerticalObjects(ctx,game,layout){
  const room=game.room;
  for(const hazard of layout.hazards){
    const phase=verticalPulse(hazard,game.time),color=phase==='safe'?'#80ad9f':phase==='warning'?'#ffd593':'#ff9970';
    stroke(ctx,color,2,hazard.x,hazard.y-2,hazard.x+hazard.w,hazard.y-2);
    if(phase!=='safe')for(let x=hazard.x+9;x<hazard.x+hazard.w;x+=16){
      const height=(phase==='active'?45:19)*(1+Math.sin(game.time*11+x)*.2);
      stroke(ctx,color+'a0',2,x,hazard.y-4,x+4,hazard.y-height);
    }
  }
  marker(ctx,layout.flag,room.flag,'#a6dfa6');
  for(const portal of layout.exits){
    arch(ctx,portal.x,portal.y,room.flag?'#b9edbd':'#b99076','↗');
    box(ctx,portal.x-82,portal.y-101,164,22,'#111c31e8');label(ctx,portal.label,portal.x,portal.y-86,'#fff0cf',12);
  }
  arch(ctx,layout.start.x,layout.start.y,'#90aec4','↩');
  const secret=layout.secret;
  if(!secret)return;
  const {x,y}=secret.clue;
  if(!game.save.verticalClues.includes(secret.id))polygon(ctx,'#c9b498',x-11,y-7,x+7,y-14,x+12,y-8,x+4,y-3);
  if(room.opened||game.save.verticalRelics.includes(secret.id))arch(ctx,secret.door.x,secret.door.y,'#c1a6dd','◇');
  else{
    const {x,y}=secret.door;
    box(ctx,x-21,y-52,42,51,layout.down?'#263942':'#29384e');
    stroke(ctx,'#a49d92a8',1,x-21,y-51,x+21,y-51,x+21,y-2);
    stroke(ctx,'#a49d9277',1.5,x-8,y-43,x-4,y-37);stroke(ctx,'#a49d9277',1.5,x-2,y-43,x+2,y-37);
  }
}
function marker(ctx,point,done,color){
  const y=point.y-26;
  box(ctx,point.x-4,y+10,8,16,'#1e2940');
  oval(ctx,point.x,y,21,18,'#111b32');oval(ctx,point.x,y,17,14,done?'#316b68':color+'45');
  label(ctx,done?'✓':point.mark,point.x,y+5,done?'#a5ffcd':color,19);
}
let paintedCrown;
function autumnCrown(){
  if(paintedCrown)return paintedCrown;
  paintedCrown=document.createElement('canvas');paintedCrown.width=356;paintedCrown.height=220;
  const c=paintedCrown.getContext('2d');c.scale(2,2);c.translate(89,108);
  let seed=391;
  const random=()=>{seed=Math.imul(seed,48271)>>>0;return seed/4294967296;};
  const leaves=['#674144','#7d4940','#a15b3b','#bf7742','#db9955'];
  function twig(x,y,angle,len,depth){
    const endX=x+Math.cos(angle)*len,endY=y+Math.sin(angle)*len;
    stroke(c,'#49383a',depth*1.5+.7,x,y,endX,endY);
    if(depth<2)for(let i=0;i<22;i++){
      const dx=(random()-.5)*25,dy=(random()-.5)*15;
      oval(c,endX+dx,endY+dy,1.8+random()*3,1.4+random()*2,leaves[Math.floor(random()*3+(dy<0?2:0))]);
    }
    if(depth){twig(endX,endY,angle-.32-random()*.43,len*.72,depth-1);twig(endX,endY,angle+.31+random()*.44,len*.71,depth-1);}
  }
  for(let limb=0;limb<6;limb++)twig(0,0,-2.68+limb*.44,27+random()*10,4);
  return paintedCrown;
}
function sceneProp(ctx,x,y,kind){
  ctx.save();ctx.translate(x,y);
  oval(ctx,3,2,47,10,'#0609156e');
  const wood=gradient(ctx,-32,-53,30,-5,'#aa7854','#302036');
  const metal=gradient(ctx,-38,-64,33,-8,'#718697','#1d253d');
  if(kind==='tree'){
    polygon(ctx,wood,-48,0,-23,-15,-15,-40,-19,-112,-6,-123,15,-117,20,-42,32,-14,45,0,13,-8,2,-2,-11,-7);
    stroke(ctx,'#e0a2678c',2,-12,-12,-7,-43,-10,-92,-3,-111);stroke(ctx,'#342c3d',5,9,-14,7,-66,12,-101);
    ctx.drawImage(autumnCrown(),-89,-190,178,110);
    lightWash(ctx,23,-60,58,'#ffb45c');
  }else if(kind==='bench'){
    stroke(ctx,metal,5,-29,-21,-31,0);stroke(ctx,metal,5,28,-21,31,0);
    box(ctx,-39,-44,78,13,wood);box(ctx,-39,-29,78,11,wood);stroke(ctx,'#d39b6d',2,-34,-43,35,-43);
  }else if(kind==='neon'||kind==='poster'||kind==='mirror'){
    box(ctx,-28,-72,56,71,metal);
    box(ctx,-23,-66,46,57,kind==='mirror'?gradient(ctx,-24,-66,23,-9,'#323056','#9eaad0'):'#292341');
    if(kind==='neon'){lightWash(ctx,0,-41,55,'#f77abc');label(ctx,'МЯУ',0,-32,'#ffaffa',15);}
    else if(kind==='poster'){stroke(ctx,'#d1a26d',3,-13,-50,13,-50);stroke(ctx,'#a88687',2,-13,-40,10,-40);}
    else stroke(ctx,'#e3e3ff70',3,-18,-21,16,-56);
  }else if(kind==='valve'||kind==='pipe'||kind==='gear'){
    stroke(ctx,'#0e1a2c',19,-32,-10,0,-10,0,-62,32,-62);stroke(ctx,metal,13,-32,-10,0,-10,0,-62,32,-62);
    if(kind!=='pipe'){
      const color=kind==='gear'?'#d9aa73':'#dd8b76';oval(ctx,0,-42,23,22,color);oval(ctx,0,-42,16,15,'#272b40');
      for(let spoke=0;spoke<8;spoke++){const angle=spoke*Math.PI/4;stroke(ctx,color,4,0,-42,Math.cos(angle)*23,-42+Math.sin(angle)*23);}
    }
  }else if(kind==='dish'||kind==='anchor'){
    polygon(ctx,metal,-27,-1,-18,-17,-8,-21,-8,-48,9,-48,9,-19,23,-12,28,0);
    if(kind==='dish'){ctx.save();ctx.translate(0,-51);ctx.rotate(-.43);oval(ctx,0,0,34,13,metal);stroke(ctx,'#d1dff2',2,-27,-4,17,-8,28,-3);ctx.restore();}
    else{oval(ctx,0,-31,17,15,'#22334b');for(let coil=0;coil<4;coil++)stroke(ctx,'#a9947d',2,-16,-43+coil*7,16,-43+coil*7);}
  }else{
    const cabinet=kind==='cabinet', height=cabinet?68:34;
    box(ctx,-25,-height,50,height,cabinet?metal:wood);polygon(ctx,'#9b8a8c',-28,-height,-20,-height-8,20,-height-8,28,-height);
    stroke(ctx,'#c6b1a879',1.5,-21,-height+3,-21,-5,19,-5);
    if(cabinet){oval(ctx,-9,-50,4,4,'#f19172');oval(ctx,8,-50,4,4,'#8adbb6');}
    if(kind==='plinth')label(ctx,'◆',0,-15,'#d6b893',15);
  }
  ctx.restore();
}
function hiddenScenery(ctx,game,offset,span){
  const {x,y,kind}=game.hunt.note, entry=game.layout.door;
  if(x>offset-50&&x<offset+span+50){
    sceneProp(ctx,x,y,kind);
    polygon(ctx,'#dbc5a0',x+8,y-18,x+21,y-20,x+25,y-9,x+9,y-7);
    stroke(ctx,'#8a6c76',1,x+12,y-14,x+21,y-15,x+19,y-11,x+13,y-10);
  }
  if(entry<offset-60||entry>offset+span+60)return;
  if(game.save.huntOpened.includes(game.index)||game.save.secrets.includes(game.index)){
    lightWash(ctx,entry,FLOOR-38,65,'#efaa6b');arch(ctx,entry,FLOOR,'#eec78d','↘');
  }else sceneProp(ctx,entry,FLOOR,game.hunt.entryProp);
}
function geometry(ctx,game,offset,span,top,height){
  const {level,room}=game,layout=room?.layout||game.layout,accent=room?.layout.tint||level.trim;
  if(layout.kind==='vertical')verticalScenery(ctx,layout,offset,span,top,height,game.time);
  else if(layout.kind==='route'){
    for(let y=-380;y<1170;y+=119){
      if(layout.down){
        paintSurface(ctx,game.index,45,y,668,119,offset,offset+span);
        box(ctx,45,y,668,119,'#071e28a8');
        box(ctx,offset,y,Math.max(0,22-offset),119,'#0a1a22');
        box(ctx,737,y,Math.max(0,offset+span-737),119,'#0a1a22');
        stroke(ctx,'#273b3c',10,55,y+93,170,y+25,550,y+25,700,y+93);
        stroke(ctx,accent+'67',1,55,y+88,170,y+20,550,y+20,700,y+88);
      }
      box(ctx,22,y,23,119,'#162331d9');box(ctx,713,y,24,119,'#182633d9');
      stroke(ctx,accent+'82',3,45,y,84,y+35);stroke(ctx,accent+'82',3,712,y,678,y+35);
      label(ctx,layout.down?'↓':'↑',360,y+12,accent+'a0',18);
    }
  }else if(!room&&layout.firefly)pond(ctx,offset,span,game.time);
  else streetLights(ctx,game,offset,span);
  if(layout.kind!=='vertical')for(const zone of layout.zones)zoneArt(ctx,zone,game.time);
  for(const plank of layout.platforms)if((!plank.fragile||game.boss?.phase!==2)&&plank.y>top-140&&plank.y<top+height+80)terrain(ctx,game,plank,offset,span);
  if(room){
    if(layout.kind==='vertical'){drawVerticalObjects(ctx,game,layout);return;}
    if(layout.kind==='route'){
      arch(ctx,layout.start.x,layout.start.y,'#9ccedd','↩');
      for(const [index,relay] of layout.nodes.entries())marker(ctx,relay,room.progress.includes(index),accent);
      const ready=room.progress.length===layout.nodes.length;
      arch(ctx,layout.finish.x,layout.finish.y,ready?'#a1f9c5':'#e5a487','↗');return;
    }
    arch(ctx,87,FLOOR,'#a8d2ed','↩');
    layout.nodes.forEach((point,index)=>{
      if(layout.kind==='scales'){
        const selected=room.progress.includes(index);
        const y=point.y-(selected?8:0);
        box(ctx,point.x-21,y-30,42,26,selected?'#568e92':'#8c674c');
        stroke(ctx,'#ebd3a6',3,point.x-7,y-31,point.x-7,y-36,point.x+7,y-36,point.x+7,y-31);
        label(ctx,point.mark,point.x,y-11,'#fff2cb',14);
        if(selected)label(ctx,'✓',point.x,y-40,'#b4ffe1',15);
        return;
      }
      if(layout.kind!=='kitchen'){marker(ctx,point,room.progress.includes(index)||room.ready||layout.kind==='plates'&&occupied(game,point.x),accent);return;}
      const done=room.progress.includes(index)||room.ready;
      const raised=!done&&lidRaised(game.time,index);
      const lidY=point.y-(raised?43:23);
      box(ctx,point.x-21,point.y-23,42,18,done?'#5eac99':'#bc794e');
      oval(ctx,point.x,point.y-5,21,5,done?'#458270':'#925730');
      if(raised){label(ctx,'♨',point.x,point.y-23,'#fff1cd',19);}
      oval(ctx,point.x,lidY,24,5,'#f3c08a');oval(ctx,point.x,lidY-5,5,4,'#73504e');
      label(ctx,done?'✓':raised?'Лапкой!':'…',point.x,lidY-13,'#fff0c6',13);
    });
    const {x,y}=layout.chest;
    if(room.ready&&!room.got)lightWash(ctx,x,y-23,61,'#ffc571');
    box(ctx,x-23,y-29,46,28,gradient(ctx,x-23,y-29,x+19,y-1,room.got?'#574f66':'#9e633b','#231d36'));
    stroke(ctx,room.ready?'#ffe594':'#9c9db0',3,x-23,y-17,x+23,y-17);label(ctx,room.got?'✓':room.ready?'✦':'▪',x,y-5,'#ffe594',17);
    return;
  }
  for(const item of layout.hazards)forecast(ctx,item,game.time);
  for(const item of layout.snacks)if(!item.got){
    if(item.beacon){
      ctx.save();ctx.translate(item.x,item.y);
      const pulse=(game.time*.7)%1;
      ctx.strokeStyle='#8cfff1';ctx.globalAlpha=1-pulse;
      ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,19+10*pulse,0,Math.PI*2);ctx.stroke();
      ctx.globalAlpha=.9;ctx.rotate(Math.PI/4);ctx.fillStyle='#163f51';ctx.fillRect(-14,-14,28,28);ctx.strokeRect(-14,-14,28,28);ctx.restore();
    }
    snack(ctx,item.x,item.y,game.time);
  }
  if(!game.free){const pos=caseMarker(game.index);marker(ctx,{x:pos,y:FLOOR,mark:'▤'},game.save.evidence.includes(game.index),'#a0e9fc');}
  hiddenScenery(ctx,game,offset,span);
  if(layout.firefly)pondLantern(ctx,game);
  layout.switches.forEach((point,index)=>marker(ctx,point,game.switchProgress.includes(index)||game.gate,'#ffda82'));
  if(!game.gate){box(ctx,layout.gate-7,203,14,FLOOR-203,gradient(ctx,layout.gate-7,0,layout.gate+7,0,'#222d41','#88727d'));for(let pos=212;pos<465;pos+=24)box(ctx,layout.gate-7,pos,14,4,'#f2ab687d');label(ctx,'◆',layout.gate,188,'#ffdb91',18);}
  for(const flag of [MID_FLAG,ARENA_FLAG]){
    stroke(ctx,'#eee5c8',3,flag,FLOOR,flag,FLOOR-59);polygon(ctx,game.checkpoint>=flag?'#9cf3ba':'#f0b278',flag,FLOOR-59,flag+34,FLOOR-52,flag,FLOOR-39);
  }
  for(const x of layout.springs){
    box(ctx,x-21,FLOOR-9,42,9,'#193b42');stroke(ctx,'#99f1cb',3,x-19,FLOOR-10,x+19,FLOOR-10);label(ctx,'↑',x,FLOOR-16,'#afffe2',20);
  }
  if(!game.free){
    const {targets,kind}=layout.circuit;
    for(const [index,target] of targets.entries()){
      const {x,y}=target;
      const done=game.goals.has(index);
      const color=done?'#95ffcd':level.trim;
      if(kind==='nest'){
        oval(ctx,x,y-4,35,10,'#794633');
        for(let i=-2;i<=2;i++)stroke(ctx,'#efb062',3,x+i*11-6,y-12,x+i*11+6,y);
        if(!done)for(const offset of [-11,0,11])oval(ctx,x+offset,y-15,6,9,'#b5f7ea');
        else label(ctx,'✓',x,y-22,color,22);
      }else if(['rings','flight','fuses'].includes(kind)){
        ctx.beginPath();
        ctx.ellipse(x,y-26,kind==='rings'?19:28,kind==='rings'?48:28,0,0,Math.PI*2);
        ctx.strokeStyle=color;
        ctx.lineWidth=3;
        ctx.stroke();
        label(ctx,done?'✓':target.mark,x,y-18,color,25);
      }else marker(ctx,target,done,color);
    }
    if(game.goals.size<targets.length){
      box(ctx,CIRCUIT_GATE-9,235,18,FLOOR-235,'#192b3a');
      for(let y=245;y<FLOOR;y+=17)stroke(ctx,'#e59e75',3,CIRCUIT_GATE-7,y,CIRCUIT_GATE+7,y-6);
      label(ctx,game.goals.size+" / "+targets.length,CIRCUIT_GATE,224,'#ffb27b',17);
    }
  }
  if(game.branch&&!game.free)arch(ctx,BRANCH_DOOR,FLOOR,game.branch.tint,game.branch.down?'↓':'↑');
  arch(ctx,END,FLOOR,game.boss&&!game.boss.dead?'#8c789f':'#a0ffc9','→');
  for(const [text,x] of [['ВПЕРЁД →',165],['ФЛАЖОК',1410]])label(ctx,text,x,514,'#ffe1a3a7',13);
}
export function outfitDraw(ctx,gear,face){
  if(gear.weapon==='bolt'||gear.weapon==='fan'){
    ctx.save();ctx.scale(face,1);ctx.translate(23,-17);
    if(gear.weapon==='bolt'){
      stroke(ctx,'#24244c',8,-5,5,9,-9);
      polygon(ctx,'#ffe15b',8,-16,1,-4,8,-6,5,4,19,-12,11,-9,16,-18);
      oval(ctx,0,0,3,3,'#ecffff');
    }else{
      for(const angle of [-.6,0,.6]){
        ctx.save();ctx.rotate(angle);
        stroke(ctx,'#67418b',4,0,0,11,-5);
        moonBlade(ctx,10,-5,.56,'#eed5ff');ctx.restore();
      }
      oval(ctx,0,0,4,4,'#ffe399');
    }
    ctx.restore();
  }
  if(gear.charm==='dawn'){
    lightWash(ctx,0,-18,16,GEAR.dawn.color);
    label(ctx,'☀',0,-12,GEAR.dawn.color,18);
  }
  if(gear.hat){oval(ctx,face*5,-62,26,5,GEAR.hat.color);polygon(ctx,'#805bb4',-15,-62,-8,-76,11,-77,17,-62);label(ctx,'☾',0,-65,'#fff2c0',12);}
  if(gear.glasses){
    for(const offset of [-11,12]){oval(ctx,offset,-44,10,8,'#2c284e');oval(ctx,offset,-44,8,6,GEAR.glasses.color);label(ctx,'✦',offset,-40,'#fff5ce',11);}
    stroke(ctx,'#2c284e',2,-3,-44,4,-44);
  }
  if(gear.tie){polygon(ctx,GEAR.tie.color,-11,-26,1,-22,13,-26,13,-17,1,-21,-11,-17);oval(ctx,1,-21,3,3,'#a8ffe9');}
  if(gear.shoes)for(const offset of [-10,12]){oval(ctx,offset,-3,10,5,'#c44958');stroke(ctx,'#ffefe0',2,offset-6,0,offset+6,0);}
}
function playerPose(ctx,game,player){
  if(player.hp&&!game.room){
    const x=player.x,y=player.y-33;
    if(player.sparks===3||parrying(player)){
      const hue=player.sparks===3?'#ffdc84':'#7dffed';
      oval(ctx,x,y,45,45,hue+'26');
      ctx.strokeStyle=hue;ctx.lineWidth=2;
      for(let index=0;index<3;index++){
        const angle=game.time*2+index*Math.PI*2/3;
        ctx.beginPath();ctx.arc(x,y,45,angle,angle+1.85);ctx.stroke();
      }
    }
    for(let i=0;i<player.sparks;i++){
      const dx=x+(i-(player.sparks-1)/2)*13;
      oval(ctx,dx,y+43,6,6,'#261e3e');
      label(ctx,'✦',dx,y+47,'#ffdc84',12);
    }
  }
  const running=player.grounded&&Math.abs(player.vx)>1;
  const gait=running?Math.sin(player.stride):0;
  const dash=player.dash>.08, airborne=!player.grounded;
  const kind=SKINS[game.save.skins[player.id]][3];
  if(player.hp&&kind==='storm'&&player.sprint>0){
    ctx.save();ctx.translate(player.x,player.y);ctx.scale(player.face,1);
    ctx.globalAlpha*=player.sprint;
    const end=-32-57*player.sprint;
    for(const dy of [-34,-12]){
      const arc=dy+5*Math.sin(game.time*36+dy);
      stroke(ctx,'#ffd748',4,-12,dy,-43,arc,-36,arc-6,end,dy);
      stroke(ctx,'#fffada',1.5,-12,dy,-43,arc,-36,arc-6,end,dy);
    }
    ctx.restore();
  }
  if(player.hp&&kind==='lynx'&&airborne&&player.jumps>=2){
    ctx.save();ctx.translate(player.x,player.y+3);ctx.rotate(Math.PI/2);
    const count=player.jumps===3?5:3;
    for(let i=0;i<count;i++){
      const phase=game.time*5+i*Math.PI*2/count;
      moonBlade(ctx,Math.sin(phase)*5,Math.cos(phase)*28,.49,'#ffddff');
    }
    if(player.jumps===3)lightWash(ctx,0,0,32,'#d7a2ff');
    ctx.restore();
  }
  const attack=Math.max(0,(player.hit-.13)/.19);
  const carrying=!game.room&&!game.boss?.dead&&game.boss?.ball?.owner===player.id;
  const squash=player.land*.85+(dash?.17:0)-(airborne&&!dash?.095:0);
  const rise=running?Math.abs(gait)*5:0;
  const lean=player.face*(dash?.30:running?.14:airborne?(player.vy<0?-.12:.12):0);
  ctx.save();ctx.translate(player.x+player.face*attack*9,player.y-rise);ctx.rotate(lean+player.face*attack*.17);ctx.scale(1+squash,1-squash);
  const breath=running?player.stride:game.time*2.7+player.id;
  const court=!game.room&&game.boss?.pattern==='basket'&&game.boss.active&&!game.boss.dead&&player.x>=2955;
  cat(ctx,0,0,.93,court?COURT_SKINS[player.id]:game.save.skins[player.id],player.face,breath,null,gait,airborne);
  outfitDraw(ctx,activeGear(game.save,player.id),player.face);
  if(carrying)orangeBall(ctx,player.face*23,-34,player.stride*.3);
  ctx.restore();
}
function artifactDraw(ctx,game){
  const item=game.layout.artifact;
  if(!item||game.arenaTrial||game.verticalTrial||game.save.artifacts.includes(game.index))return;
  const {x,y,color,icon}=item;
  const sides=[6,8,5,7,8,6,9,5,7][game.index];
  ctx.save();
  ctx.translate(x,y+Math.sin(game.time*3)*4);
  lightWash(ctx,0,0,52,color);
  const rim=gradient(ctx,0,-23,0,23,'#fff9c7','#c17b2f');
  ctx.beginPath();
  for(let i=0;i<sides;i++){
    const angle=i*Math.PI*2/sides;
    ctx.lineTo(22*Math.sin(angle),-23*Math.cos(angle));
  }
  ctx.closePath();
  ctx.fillStyle=gradient(ctx,-12,-12,12,16,color,'#233052');
  ctx.fill();ctx.strokeStyle=rim;ctx.lineWidth=2.5;ctx.stroke();
  oval(ctx,0,0,15,15,'#151e35');
  label(ctx,icon,0,7,color,20);
  for(let i=0;i<3;i++){
    const angle=game.time*1.6+i*Math.PI*2/3;
    const radius=27+Math.sin(angle*3)*3;
    const sx=Math.sin(angle)*radius,sy=Math.cos(angle)*radius;
    const size=2.5+Math.cos(angle)*1.5;
    polygon(ctx,'#fffac9',sx,sy-size*1.7,sx+1,sy-1,sx+size,sy,sx+1,sy+1,
      sx,sy+size*1.7,sx-1,sy+1,sx-size,sy,sx-1,sy-1);
  }
  ctx.restore();
}

function playerHealth(ctx,game,offset,span,top){
  let previous;
  for(const player of game.players){
    if(player.x<offset||player.x>offset+span)continue;
    const maximum=player.maxHp||5;
    const idWidth=game.count===2?21:0;
    const width=idWidth+(player.hp?maximum*12:42)+10;
    const x=Math.max(offset+width/2,Math.min(player.x,offset+span-width/2));
    let y=Math.max(top+13,player.y-89);
    if(previous&&Math.abs(previous.x-x)<(previous.width+width)/2&&Math.abs(previous.y-y)<21){
      y=previous.y<top+37?previous.y+22:previous.y-22;
    }
    previous={x,y,width};
    ctx.save();ctx.translate(x-width/2,y);
    ctx.fillStyle='#10172aee';ctx.beginPath();ctx.roundRect(0,-9,width,18,8);ctx.fill();
    if(idWidth)label(ctx,(player.id+1)+'P',13,4,player.id?'#a9edff':'#ffdb82',12);
    if(!player.hp){
      label(ctx,'↻ '+Math.ceil(player.down)+' с',idWidth+26,4,'#ffe7aa',12);
    }else{
      for(let i=0;i<maximum;i++){
        const px=idWidth+11+i*12;
        const filled=i<player.hp;
        ctx.beginPath();ctx.moveTo(px,5);
        ctx.bezierCurveTo(px-11,-3,px-3,-8,px,-4);
        ctx.bezierCurveTo(px+3,-8,px+11,-3,px,5);
        ctx.fillStyle=filled?'#ff5368':'#56556b';ctx.fill();
        if(filled)oval(ctx,px-2.8,-2.9,1.3,1,'#ffb9ab');
      }
    }
    ctx.restore();
  }
}

export function render(ctx,game,width,height){
  const stacked=game.count===2&&height>width*.88;
  const paneW=game.count===2&&!stacked?width/2:width,paneH=stacked?height/2:height;
  for(const [idx,player] of game.players.entries()){
    const left=stacked?0:paneW*idx,top=stacked?paneH*idx:0;
    const scale=Math.min(paneH/555,paneW/(game.count===2?375:435)), span=paneW/scale, vertical=paneH/scale;
    const route=game.room?.layout.kind==='route'||game.room?.layout.kind==='vertical';
    const worldWidth=game.room?.layout.width??(game.room?750:END+105);
    const offset=route&&span>worldWidth?(worldWidth-span)/2:Math.max(0,Math.min(worldWidth-span,player.x-span*.46));
    const dy=route?vertical*.63-player.y:(vertical-535)*.63;
    ctx.save();ctx.beginPath();ctx.rect(left,top,paneW,paneH);ctx.clip();box(ctx,left,top,paneW,paneH,game.level.sky);ctx.translate(left,top);ctx.scale(scale,scale);ctx.translate(0,dy);scenery(ctx,game,span,offset,-dy,vertical);ctx.translate(-offset,0);
    geometry(ctx,game,offset,span,-dy,vertical);if(!game.room){
      artifactDraw(ctx,game);
      patrolDraw(ctx,game,offset,span);bossDraw(ctx,game);
      for(const [id,item] of Object.entries(GEAR))if(!item.cache&&item.level===game.index&&!game.save.gearFound.includes(id)&&item.x>=offset-30&&item.x<=offset+span+30){
        const y=(item.y??FLOOR)-31+Math.sin(game.time*4)*4;
        oval(ctx,item.x,y,17,17,'#243249');label(ctx,item.icon,item.x,y+6,item.color,19);
      }
    }
    if(!game.room)for(const shot of game.shots)projectileDraw(ctx,shot);
    for(const other of game.players){
      ctx.save();
      ctx.globalAlpha=other.hp?other.inv>0?.69:1:.44;
      oval(ctx,other.x,other.y+3,32,8,'#050b2166');
      oval(ctx,other.x,other.y+1,21,4,'#050a18a8');
      if(other.dash>.09||game.save.skins[other.id]===8&&other.vx){
        for(let index=0;index<5;index++)oval(ctx,other.x-other.face*(28+index*8),other.y-14-index*3,7-index,4,['#ff7899','#ffd77b','#8af0b5','#7bdfff','#bd95ff'][index]);
      }
      playerPose(ctx,game,other);
      if(other.hit>.16){
        ctx.strokeStyle='#ffe9a8';ctx.lineWidth=4;ctx.beginPath();
        ctx.arc(other.x+other.face*26,other.y-23,25,other.face===1?-1:2,other.face===1?1:4);
        ctx.stroke();
      }
      ctx.restore();
    }
    playerHealth(ctx,game,offset,span,-dy);
    for(const particle of game.particles){ctx.globalAlpha=Math.min(1,particle.life*2);oval(ctx,particle.x,particle.y,3,3,particle.color);}
    for(const popup of game.popups){
      ctx.globalAlpha=Math.min(1,popup.life*4);
      ctx.font='900 21px Trebuchet MS,sans-serif';
      ctx.textAlign='center';ctx.lineJoin='round';
      ctx.strokeStyle='#171329';ctx.lineWidth=4;
      ctx.strokeText(popup.text,popup.x,popup.y);
      ctx.fillStyle=popup.color;
      ctx.fillText(popup.text,popup.x,popup.y);
    }
    ctx.restore();
  }
  if(game.count===2){box(ctx,stacked?0:width/2-1,stacked?height/2-1:0,stacked?width:2,stacked?2:height,'#ffe1a8');}
}






