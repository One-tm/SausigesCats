import {MAP_WIDTH,MAP_HEIGHT,scannerPhase} from './operations.js';
import {arcadeTarget} from './arcade.js';
import {paintSurface} from './surfaces.js';
import {drawPaw} from './paw.js';
import {canParry,parrying,pawMotion} from './combat.js';
import {caseMarker} from './story.js';
import {paintBackdrop,paintCostume} from './art.js';
import {activeGear,ARENA_ENTRY,CROSSING_FLAG,ARENA_FLAG,COURT_SKINS,END,FLOOR,GEAR,MID_FLAG,SKINS} from './data.js';
import {BRANCH_DOOR,CIRCUIT_GATE,SIGNAL_ACTIONS,SIGNAL_GATE,hazardPhase,lidRaised} from './districts.js';
import {crumbleState,occupied,platformX,platformY} from './engine.js';
import {verticalPulse} from './vertical.js';
import {basketRim} from './combat.js';
import {paintArenaBoss} from './boss-art.js';

function oval(ctx,x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
function polygon(ctx,color,...points){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(points[0],points[1]);for(let index=2;index<points.length;index+=2)ctx.lineTo(points[index],points[index+1]);ctx.closePath();ctx.fill();}
function stroke(ctx,color,width,...points){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(points[0],points[1]);for(let index=2;index<points.length;index+=2)ctx.lineTo(points[index],points[index+1]);ctx.stroke();}
function label(ctx,text,x,y,color='#fff4d5',size=15){ctx.font=`800 ${size}px Trebuchet MS,sans-serif`;ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(text,x,y);}
function box(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function enamel(ctx,x,y,w,h,r,fill,edge){
  ctx.beginPath();
  ctx.roundRect(x,y,w,h,r);
  ctx.fillStyle=fill;
  ctx.fill();
  if(edge){
    ctx.strokeStyle=edge;
    ctx.lineWidth=2;
    ctx.stroke();
  }
}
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

export function cat(ctx,x,y,scale=1,skin=0,face=1,movement=0,custom=null,stride=0,airborne=false,shot=0){
  if(!custom&&paintCostume(ctx,x,y,74*scale,skin,face,movement,stride,null,shot))return;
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
  if(moving){stroke(ctx,'#ffd18188',3,ARENA_FLAG+239,y-56,ARENA_FLAG+481,y-56);label(ctx,'↔',x,y-61,'#ffdb83',18);}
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
    stroke(ctx,'#f4b783',3,ARENA_FLAG+59,FLOOR-1,END-8,FLOOR-1);
    for(const line of [90,250,360,470,630].map(dx=>ARENA_FLAG+dx))stroke(ctx,'#f4b783',3,line-11,FLOOR+9,line+11,FLOOR+9);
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
function tunnelBeast(ctx,enemy){
  const crab=enemy.kind==='crab', beat=Math.sin(enemy.clock*13);
  const shell=gradient(ctx,0,-29,0,9,'#ffb451','#a72d44');
  ctx.scale(crab?1.58:1,crab?1.58:1);
  if(enemy.windup){
    lightWash(ctx,0,-5,40,'#ff8454');
    label(ctx,'!',0,-38,'#ffe686',24);
    ctx.translate(0,3);ctx.scale(1.09,.8);
  }
  for(const d of [-1,1]){
    ctx.save();ctx.scale(d,1);
    for(let i=0;i<3;i++)stroke(ctx,'#ef6a49',3,10,-4,18+i*4,-5+i*3,20+i*4,11+beat*d*2);
    if(crab){
      ctx.translate(24,-14+beat*d*3);ctx.rotate(enemy.windup?-.6:.3);
      oval(ctx,0,0,9,10,shell);
      polygon(ctx,'#ff9b4f',-8,0,-7,-17,1,-7,8,-14,8,2);
    }
    ctx.restore();
  }
  oval(ctx,0,-3,20,14,'#482337');oval(ctx,0,-5,19,14,shell);
  oval(ctx,0,1,13,6,'#ffcd88');
  for(const d of [-1,1]){
    oval(ctx,d*9,-14,7,8,'#70263a');oval(ctx,d*9,-14,5,6,'#fff6bb');
    oval(ctx,d*9+(enemy.face||1)*2,-14,2.7,4,'#291d31');
    stroke(ctx,'#441d2e',3,d*3,-18,d*14,-23);
  }
  if(crab)for(let i=0;i<6;i++)oval(ctx,i*7-17,-31,2.8,2.8,i<enemy.hp?'#ff8b67':'#47304a');
}
function drawChampion(ctx,enemy){
  const {variant,windup,clock}=enemy;
  const ink='#36203c',coat=['#7bdfba','#fa7ca2','#ffd564'][variant];
  ctx.save();
  ctx.translate(0,12);
  const bounce=windup?.12*Math.sin(clock*20):.04*Math.sin(clock*8);
  ctx.scale(1+bounce,1-bounce);
  for(const side of [-1,1]){
    oval(ctx,side*14,-5,12,6,ink);
    oval(ctx,side*14,-6,10,4,'#ff8159');
    const lift=Math.sin(clock*8)*side*6;
    oval(ctx,side*30,-23+lift,10,11,ink);
    oval(ctx,side*30,-25+lift,8,8,'#fff3da');
  }
  oval(ctx,0,-29,30,27,ink);
  oval(ctx,0,-30,27,24,coat);
  if(variant===0){
    oval(ctx,0,-49,21,7,'#fff0c8');
    oval(ctx,1,-57,7,7,'#ee394f');
    stroke(ctx,'#2d8456',3,2,-62,7,-68);
  }else if(variant===1){
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5+clock*3;
      oval(ctx,22*Math.cos(a),-30+19*Math.sin(a),3,2,i%2?'#fff5bf':'#7efcff');
    }
    oval(ctx,0,-23,7,6,ink);
  }else{
    for(const x of [-15,0,15])oval(ctx,x,-50+Math.abs(x)*.25,12,11,'#fffae5');
    polygon(ctx,'#5dbe73',-24,-26,0,-9,24,-26,16,-7,-13,-7);
  }
  for(const side of [-1,1]){
    oval(ctx,side*10,-35,9,10,'#fff');
    oval(ctx,side*10+(enemy.face||1)*3,-34,4,6,ink);
    oval(ctx,side*18,-24,5,3,'#ff947b');
  }
  if(variant!==1)stroke(ctx,ink,3,-7,-23,0,-19,7,-23);
  ctx.restore();
  box(ctx,-29,-76,58,8,ink);
  box(ctx,-27,-74,54*enemy.hp/enemy.maxHp,4,coat);
  label(ctx,windup?'!':enemy.name,0,-81,'#fff3a7',windup?19:13);
}
function patrolDraw(ctx,game,offset,span){
  for(const enemy of game.enemies){
    if(!enemy.hp||enemy.x<offset-50||enemy.x>offset+span+50)continue;
    ctx.save();ctx.translate(enemy.x,enemy.y-12);ctx.globalAlpha=enemy.flash?.58:1;
    if(enemy.kind==='champion')drawChampion(ctx,enemy);
    else if(enemy.kind==='hopper'||enemy.kind==='crab')tunnelBeast(ctx,enemy);
    else if(enemy.kind==='moth'){
      const flap=8+Math.sin(enemy.clock*19)*6;
      for(const side of [-1,1]){
        oval(ctx,side*15,-8,13,flap,'#4e467e');
        oval(ctx,side*17,-9,9,flap*.8,'#97d8ec');
        oval(ctx,side*19,-9,4,flap*.44,'#ffd688');
        stroke(ctx,'#c7cdef',2,0,-7,side*9,-20);
      }
      oval(ctx,0,-3,10,14,'#302440');
      oval(ctx,0,6,7,6,'#ffc554');
      for(const side of [-1,1])oval(ctx,side*4,-7,2,3,'#ecffff');
      if(enemy.clock>1.65)lightWash(ctx,0,6,39,'#ffc554');
    }else if(enemy.kind==='flier'){
      const wing=Math.sin(enemy.clock*20)*12;
      polygon(ctx,'#806996',-4,-2,-26,-16+wing,-20,4,-6,9);
      polygon(ctx,'#806996',4,-2,26,-16+wing,20,4,6,9);
      oval(ctx,0,0,14,12,'#42364d');oval(ctx,-4,-1,3,4,'#ffdf95');oval(ctx,4,-1,3,4,'#ffdf95');
    }else if(enemy.kind==='sentry'){
      enamel(ctx,-17,-22,34,30,11,gradient(ctx,-8,-22,6,9,'#94c2d4','#27384b'),'#101c30');
      enamel(ctx,-12,-15,24,12,6,'#122434','#405474');
      oval(ctx,Math.sin(enemy.clock*4)*6,-9,5,5,enemy.clock>2.25?'#fff1ae':'#ff785f');
      oval(ctx,-10,8,6,4,'#131d29');oval(ctx,10,8,6,4,'#131d29');
      if(enemy.clock>2.25)lightWash(ctx,0,-8,32,'#ffac72');
    }else{
      const stride=Math.sin(enemy.clock*12)*5;
      oval(ctx,-9+stride,9,7,4,'#282337');oval(ctx,9-stride,9,7,4,'#282337');
      ctx.translate(0,-Math.abs(stride)*.36);
      for(const side of [-1,1]){
        oval(ctx,side*13,-11,9,9,'#36283f');
        oval(ctx,side*13,-12,7,7,gradient(ctx,0,-18,0,-7,'#ffe3c3','#de7882'));
      }
      oval(ctx,0,-1,19,14,'#35253f');
      oval(ctx,0,-2,17,12,gradient(ctx,0,-14,0,10,'#b097ae','#604569'));
      for(const side of [-1,1]){
        oval(ctx,side*7,-4,6,7,'#fff5dc');
        oval(ctx,side*7+Math.sin(enemy.clock*2)*2,-4,3.7,5,'#301e3b');
        oval(ctx,side*7-1,-6,1.4,1.6,'#fff');
        oval(ctx,side*4,4,7,5,'#f8ceb1');
      }
      oval(ctx,0,1,4,3,'#3c2237');
      oval(ctx,-1,0,1.8,1,'#ffb9b3');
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
function arcadeAtmosphere(ctx,game,width,offset,top,height){
  const stage=game.arcade,time=game.time;
  const tint=['#ffba57','#ff875d','#6eeaff','#a0e3ff','#ceff6c','#ffbe7b','#4affdf','#ff8045','#ff60db','#ffddaa','#ac88ff'][stage];
  lightWash(ctx,width*.62-offset*.035,top+height*.31,width*.48,tint);
  if(stage===1){
    for(let i=0;i<5;i++){
      const x=(time*180+offset*.12)%(width+1700)-i*327;
      metroCar(ctx,x,top+height*.29,322,102,time,i===0);
    }
  }
  if(stage===5){
    ctx.save();ctx.translate(width*.6-offset*.05,top+height*.34);
    oval(ctx,0,0,90,90,'#3f18348a');
    for(let i=0;i<60;i++){
      ctx.rotate(Math.PI/30);
      stroke(ctx,'#ffdea4aa',i%5?1:3,0,-80,0,i%5?-75:-66);
    }
    ctx.rotate(time*.15);
    stroke(ctx,'#ffe9b3',5,0,-59,0,0,39,12);
    ctx.restore();
  }
  if(stage===9||stage===2){
    ctx.save();ctx.translate(width*.52-offset*.05,top+height*.21+Math.sin(time)*12);
    if(stage===9){
      for(const x of [-23,23])stroke(ctx,'#593549',2,x,24,x*.65,43);
      enamel(ctx,-25,40,50,16,6,'#874129','#ffcb75');
      oval(ctx,0,0,80,32,gradient(ctx,0,-32,0,32,'#fff2a1','#c64042'));
      for(const x of [-36,0,36])oval(ctx,x,0,11,30,'#ffebbb83');
      stroke(ctx,'#ffedab',3,-75,0,75,0);
    }else{
      ctx.rotate(.3);
      polygon(ctx,'#ffbb48',0,-38,30,-5,0,40,-30,-5);
      polygon(ctx,'#ea4564',0,-38,30,-5,0,40);
      for(let i=0;i<6;i++)oval(ctx,Math.sin(i+time*3)*i*3,42+i*9,4,2,'#ffefa9');
    }
    ctx.restore();
  }
  for(let i=0;i<34;i++){
    const x=((i*173-offset*.23+time*15)%width+width)%width;
    const y=top+(i*91+time*(stage===3?39:12))%height;
    if(stage===10)stroke(ctx,'#ffd9ff77',2,x,y,x+22,y-13);
    oval(ctx,x,y,1+i%3,1+i%3,stage===3?'#ffffffe0':tint+'a0');
  }
  if(stage===4||stage===6){
    const sea=stage===4?'#a1eb56':'#4df5dd';
    box(ctx,0,490,width,height,gradient(ctx,0,490,0,580,sea,'#134679'));
    for(let i=0;i<45;i++)oval(ctx,(i*73+time*24)%width,494+i%9*7,16,1.3,'#ffffff8c');
  }
}
function arcadeStar(ctx,x,y,time){
  lightWash(ctx,x,y,67,'#ffcd48');
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(Math.sin(time*3)*.14);
  const jewel=new Path2D('M-4 -21 Q0 -30 4 -21 L10 -10 L22 -8 Q30 -7 24 -1 L15 8 L17 20 Q18 28 11 24 L0 18 L-11 24 Q-18 28 -17 20 L-15 8 L-24 -1 Q-30 -7 -22 -8 L-10 -10 Z');
  ctx.translate(0,4);ctx.fillStyle='#be5320';ctx.fill(jewel);
  ctx.translate(0,-4);
  ctx.fillStyle=gradient(ctx,0,-22,5,21,'#fffba9','#ff9d16');
  ctx.strokeStyle='#fff5a8';ctx.lineWidth=2;ctx.fill(jewel);ctx.stroke(jewel);
  for(const side of [-1,1]){
    oval(ctx,side*6,1,2.4,4,'#602a32');
    oval(ctx,side*6-1,-1,1,1,'#fff');
  }
  stroke(ctx,'#9b412b',1.6,-3,7,0,9,3,7);
  ctx.restore();
}
function arcadeCloud(ctx,game,plank){
  const state=crumbleState(game,plank);
  if(state==='gone')return;
  ctx.save();
  ctx.translate(plank.x+52,plank.y);
  if(state==='shaking')ctx.translate(Math.sin(game.time*68)*3,0);
  const fill=gradient(ctx,0,-6,0,29,'#fffefa','#77cdf8');
  for(const [x,y,r] of [[-36,12,16],[32,11,20],[-13,10,23],[9,9,24]]){
    oval(ctx,x,y+3,r+1,r*.7,'#507bc3');
    oval(ctx,x,y,r,r*.7,fill);
    oval(ctx,x-4,y-r*.38,r*.45,2,'#ffffffc0');
  }
  if(!plank.taken){
    ctx.translate(0,-29+Math.sin(game.time*4)*4);
    ctx.scale(.68,.68);
    arcadeStar(ctx,0,0,game.time);
  }
  ctx.restore();
}

function arcadeFace(ctx,time){
  for(const side of [-1,1]){
    oval(ctx,side*13,5,4,2.6,'#ff746d');
    oval(ctx,side*8,0,3.3,5,'#40213a');
    oval(ctx,side*8-1,-2,1.3,1.6,'white');
  }
  stroke(ctx,'#67233c',2,-3,5,0,7+Math.sin(time*5),3,5);
}

export function paintArcadeTask(ctx,kind,time,age=0){
  ctx.save();
  const wave=Math.sin(time*4);
  if(kind==='fruit'){
    ctx.rotate(.17*wave);
    oval(ctx,0,2,27,25,'#943820');
    const skin=ctx.createRadialGradient(-10,-11,2,0,0,27);
    skin.addColorStop(0,'#fff586');
    skin.addColorStop(.58,'#ffaf11');
    skin.addColorStop(1,'#ef5512');
    oval(ctx,0,0,26,24,skin);
    oval(ctx,-13,-12,6,3,'#fffcc9');
    stroke(ctx,'#513c26',4,0,-21,4,-32);
    ctx.fillStyle=gradient(ctx,0,-35,0,-18,'#c7ff4a','#13864e');
    ctx.fill(new Path2D('M1 -23 Q10 -40 29 -31 Q19 -14 1 -23'));
    stroke(ctx,'#31804b',1.5,2,-23,21,-30);
    arcadeFace(ctx,time);
  }else if(kind==='rescue'){
    ctx.translate(0,wave*3);
    if(!age)oval(ctx,0,0,33,33,gradient(ctx,-12,-29,14,30,'#7effffd9','#977cf47a'));
    for(const side of [-1,1]){
      oval(ctx,side*10,-13,7,14,'#f8f2ff');
      oval(ctx,side*10,-14,3,9,'#ff9da1');
      oval(ctx,side*18,10+wave*5,6,5,'#ffecf6');
    }
    oval(ctx,0,4,20,16,gradient(ctx,0,-10,0,19,'#fffdee','#ffa3ce'));
    arcadeFace(ctx,time);
    if(!age){
      ctx.beginPath();ctx.arc(0,0,32,0,Math.PI*2);
      ctx.strokeStyle='#cdffff';ctx.lineWidth=2;ctx.stroke();
      ctx.beginPath();ctx.arc(0,0,27,3.5,4.2);
      ctx.strokeStyle='white';ctx.lineWidth=4;ctx.stroke();
      oval(ctx,19,-18,3,4,'white');
    }
  }else if(kind==='rocket'){
    if(age)polygon(ctx,'#ffdf55',-8,20,0,60+wave*9,8,20);
    polygon(ctx,'#ff4460',-24,28,-19,7,0,-7,19,7,24,28,0,16);
    enamel(ctx,-13,-19,26,42,7,gradient(ctx,-13,0,13,0,'#ffffff','#6fb2da'),'#472653');
    polygon(ctx,'#ff4151',-19,-13,0,-36,19,-13);
    polygon(ctx,'#ff9b67',-15,-15,0,-33,-4,-15);
    oval(ctx,0,2,10,10,'#443562');
    oval(ctx,0,2,7,7,gradient(ctx,0,-5,0,9,'#bcffff','#1684db'));
    oval(ctx,-2,-1,3,2,'#fff');
  }else{
    enamel(ctx,-34,-10,68,31,9,gradient(ctx,-34,0,34,0,'#fc6272','#912979'),'#371c59');
    for(let i=-30;i<30;i+=20)stroke(ctx,'#ffcf52',3,i,-6,i+10,16,i+20,-6);
    oval(ctx,0,-8,36,11,'#ff9f31');
    oval(ctx,0,-12,36,11,'#fff8cd');
    oval(ctx,0,-12,26,7,'#fdb259');
    stroke(ctx,'#fff',4,-9,-37+wave*4,0,-29+wave*4,9,-37+wave*4);
  }
  ctx.restore();
}

function arcadeMission(ctx,node,time,completed){
  const age=completed==null?0:time-completed;
  if(age>1.3)return;
  const target=arcadeTarget(node,time);
  ctx.save();
  ctx.translate(target.x,target.y);
  if(node.kind!=='fruit')ctx.translate(0,node.kind==='drum'?-20:node.kind==='rocket'?-30:-42);
  if(age){
    ctx.globalAlpha=Math.min(1,(1.3-age)*2);
    if(node.kind==='rocket')ctx.translate(0,-Math.min(140,650*age*age));
    if(node.kind==='rescue')ctx.translate(Math.sin(age*7)*22,-age*118);
    for(let i=0;i<24;i++){
      const radius=age*(54+i%4*22);
      const x=Math.sin(i*2.4)*radius,y=Math.cos(i*2.4)*radius+age*age*54;
      stroke(ctx,['#fff38b','#f78eff','#70fff5'][i%3],3,x,y,x+Math.sin(i)*6,y+6);
    }
    if(node.kind!=='rescue'&&(node.kind!=='rocket'||age>.46)){ctx.restore();return;}
  }
  lightWash(ctx,0,0,76,node.kind==='rescue'?'#78faff':'#ffd255');
  paintArcadeTask(ctx,node.kind,time,age);
  ctx.restore();
}

function islandDetails(ctx,game,plank){
  const stage=game.arcade,w=plank.w,t=game.time;
  if(stage===0||stage===6||stage===4){
    for(let i=8;i<w-10;i+=37){
      ctx.save();
      ctx.translate(i,5);
      ctx.rotate(.12*Math.sin(i+t*2));
      for(let j=-1;j<=1;j++){
        ctx.save();ctx.rotate(j*.92);
        const length=11+7*Math.sin(plank.x+i+j);
        ctx.fillStyle=gradient(ctx,0,-length,0,3,'#daff70','#12714f');
        ctx.beginPath();ctx.moveTo(0,0);
        ctx.quadraticCurveTo(-10,-length*.8,1,-length);
        ctx.quadraticCurveTo(10,-length*.6,0,0);ctx.fill();
        ctx.restore();
      }
      if(i%2){
        ctx.translate(4,-11);
        for(let j=0;j<5;j++){
          ctx.rotate(Math.PI*.4);
          oval(ctx,0,-4,3.2,4.2,stage===6?'#ff7b99':'#fffad4');
        }
        oval(ctx,0,0,3,3,'#ffb318');
      }
      ctx.restore();
    }
  }else if(stage===3||stage===9){
    for(let i=8;i<w-10;i+=15){
      const h=35+Math.sin(i+plank.x)*14;
      polygon(ctx,gradient(ctx,i-7,0,i+6,0,'#318bd0','#cbffff'),i-7,19,i+7,19,i+2,h+16);
      stroke(ctx,'#defaff',1,i+5,23,i+2,h+8);
    }
  }else if(stage===5||stage===1){
    for(const x of [30,w-30]){
      ctx.save();ctx.translate(x,32);ctx.rotate(t*1.6);
      for(let i=0;i<10;i++){
        ctx.rotate(Math.PI/5);
        box(ctx,-3,-19,6,9,'#b77139');
      }
      oval(ctx,0,0,15,15,gradient(ctx,0,-15,0,15,'#ffcf6a','#914930'));
      oval(ctx,0,0,10,10,'#442738');
      oval(ctx,0,0,6,6,'#ffc471');
      ctx.restore();
    }
  }else{
    for(let x=14;x<w-12;x+=27){
      const y=43+Math.sin(x+t*3)*4;
      stroke(ctx,'#291d4a',2,x,24,x,y);
      const color=x%2?'#ff80d7':'#62faff';
      lightWash(ctx,x,y,23,color);
      oval(ctx,x,y,5,7,color);
      oval(ctx,x-1,y-2,2,2,'white');
    }
  }
}

function arcadeIsland(ctx,game,x,y,plank){
  const w=plank.w,tint=game.level.trim;
  const garden=game.arcade===0||game.arcade===6;
  const moving=plank.motion||plank.lift;
  ctx.save();ctx.translate(x,y);
  oval(ctx,w/2,36,w*.47,15,'#0c102955');
  islandDetails(ctx,game,plank);
  if(garden){
    for(let i=20;i<w-14;i+=24){
      const length=20+Math.sin(i*3+plank.x)*7;
      oval(ctx,i,28,19,length,gradient(ctx,0,5,0,56,'#ac6540','#41273b'));
      oval(ctx,i,27,13,length*.68,gradient(ctx,0,15,0,57,'#9e5639','#552939'));
    }
  }
  enamel(ctx,3,5,w-6,32,15,gradient(ctx,0,5,0,37,'#647589','#131733'),'#15162c');
  enamel(ctx,7,11,w-14,15,7,gradient(ctx,0,11,0,26,game.level.land,'#18243f'));
  if(garden){
    for(let i=10;i<w-6;i+=14){
      const drop=8+Math.sin(i*8)*5;
      oval(ctx,i,11,10,drop,gradient(ctx,0,7,0,22,'#87d753','#136354'));
      if(i%42===10){
        const swing=Math.sin(game.time*2+i)*3;
        stroke(ctx,'#247546',2,i,12,i+swing,36+drop);
        oval(ctx,i+swing-3,32+drop,5,8,'#52b85b');
        oval(ctx,i+swing+4,26+drop,5,7,'#8bd553');
      }
    }
  }else{
    for(let i=18;i<w-8;i+=24){
      oval(ctx,i,20,5,5,'#081126');
      oval(ctx,i,19,3,3,tint);
    }
  }
  enamel(ctx,-2,-3,w+4,14,7,gradient(ctx,0,-3,0,11,'#ffffd9',garden?'#62bf32':tint),'#243049');
  stroke(ctx,'#fff7dd',2,5,-1,w-5,-1);
  if(moving){
    for(const i of [25,w-25]){
      lightWash(ctx,i,38,33,'#70ffff');
      oval(ctx,i,36,12,4,'#bcfffe');
    }
    label(ctx,plank.lift?'↕':'↔',w/2,28,'#fff',21);
  }
  ctx.restore();
}
function scenery(ctx,game,width,offset,top,height){
  const {level,room,time,index}=game;
  box(ctx,0,top,width,height,gradient(ctx,0,top,0,top+height,level.sky,level.haze));
  const underground=room?.layout.down;
  if(!underground)paintBackdrop(ctx,index,width,offset,room,top,height);
  if(game.arcade!=null)arcadeAtmosphere(ctx,game,width,offset,top,height);
  if(index===1&&!room){
    const track=FLOOR-95;
    stroke(ctx,'#1b2433',9,0,track,width,track);
    stroke(ctx,'#a9bacc',2,0,track-3,width,track-3);
    const front=(time*162-offset*.36+670)%(width+2030);
    for(let i=0;i<5;i++){
      const x=front-i*339;
      if(x<-338||x>width)continue;
      metroCar(ctx,x,track-113,332,110,time,i===0);
      if(i<4)box(ctx,x-8,track-84,10,57,'#29323d');
    }
  }
  const shade=ctx.createLinearGradient(0,top,0,top+height);
  shade.addColorStop(0,room&&game.arcade==null?'#11132975':'#10132916');
  shade.addColorStop(.56,room&&game.arcade==null?'#171c358a':'#14192f25');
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
function metroCar(ctx,x,y,width,height,time,cab){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(height/54,height/54);
  const w=width*54/height;
  const steel=gradient(ctx,0,0,0,45,'#e1ece6','#688083');
  const shade='#17243a';
  const stripe='#ffb04d';
  const windowTint=gradient(ctx,0,9,0,25,'#ffe6a3','#e6854e');
  enamel(ctx,7,40,w-14,9,4,shade);
  for(const axle of [w*.2,w*.8]){
    for(const dx of [-5,5]){
      oval(ctx,axle+dx,49,5,5,shade);
      oval(ctx,axle+dx,49,3,3,'#78929e');
      oval(ctx,axle+dx+Math.sin(time*16)*1.6,49-Math.cos(time*16)*1.6,1,1,'#e4d7b4');
    }
    enamel(ctx,axle-9,43,18,4,2,'#374f5c');
  }
  enamel(ctx,1,1,w-2,42,[9,10,5,5],steel,shade);
  enamel(ctx,2,7,w-4,23,5,'#13434e');
  enamel(ctx,3,30,w-6,4,2,stripe);
  for(const row of [36,39])stroke(ctx,'#425d6c',1,5,row,w-6,row);
  stroke(ctx,'#fff6cb',1.5,9,3,w-12,3);
  const space=w-(cab?24:8);
  const bays=Math.max(1,Math.floor(space/29));
  const pitch=space/bays;
  for(let i=0;i<bays;i++){
    const center=4+pitch*(i+.5);
    if(bays>1&&i%3===1){
      enamel(ctx,center-11,6,22,36,3,'#98aeb4',shade);
      stroke(ctx,shade,1,center,7,center,42);
      for(const side of [-1,1]){
        enamel(ctx,center+side*5-3.5,10,7,14,2,windowTint,shade);
        stroke(ctx,'#f8f2d4',1,center+side*3,27,center+side*3,31);
      }
    }else{
      enamel(ctx,center-pitch*.4,10,pitch*.8,15,3,windowTint,shade);
      stroke(ctx,'#6f5648',1.2,center,10,center,25);
      stroke(ctx,'#fff8cdac',2,center+2,20,center+7,13);
      stroke(ctx,'#fff8cd',1,center-pitch*.3,12,center-2,12);
      for(let slit=-2;slit<=2;slit++)stroke(ctx,shade,1,center+slit*3,4,center+slit*3,6);
    }
  }
  if(cab){
    enamel(ctx,w-19,7,17,33,5,shade);
    enamel(ctx,w-16,11,12,14,3,gradient(ctx,0,10,0,24,'#c7e9ed','#366572'));
    stroke(ctx,'#fffbea',1,w-14,19,w-9,13);
    lightWash(ctx,w-7,33,24,'#ffc45c');
    oval(ctx,w-7,33,3,3,'#fff4bf');
  }
  oval(ctx,5,32,2,2,'#ff6646');
  ctx.restore();
}

function districtLedge(ctx,index,x,y,width,time){
  const end=x+width,mid=x+width/2;
  switch(index){
    case 1:
      metroCar(ctx,x,y,width,36,time,false);
      break;
    case 2:
      enamel(ctx,x,y,width,22,10,gradient(ctx,0,y,0,y+22,'#683578','#251636'),'#ff88e2');
      for(let pos=x+10;pos<end-7;pos+=13){
        const color=Math.sin(pos-time*10)>0?'#64fdff':'#fa62c9';
        stroke(ctx,color,2.4,pos-3,y+6,pos+2,y+11,pos-3,y+15);
      }
      break;
    case 3:
      enamel(ctx,x,y,width,23,9,gradient(ctx,0,y,0,y+23,'#9ccfba','#1a3944'),'#132d3d');
      stroke(ctx,'#d7f0dc',2,x+4,y+4,end-4,y+4);
      for(const pos of [x+6,end-14]){
        enamel(ctx,pos,y,8,26,4,'#2d4450');
        enamel(ctx,pos+1,y+1,4,22,2,'#899695');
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
      enamel(ctx,x,y,width,24,10,gradient(ctx,0,y,0,y+24,'#6f91b9','#344861'),'#18253b');
      stroke(ctx,'#b3ebff',3,x+6,y,end-6,y);
      for(let pos=x+12;pos<end-9;pos+=23){
        oval(ctx,pos,y+13,10,10,'#152339');
        for(let i=0;i<3;i++){
          const angle=time*7+i*Math.PI*2/3;
          stroke(ctx,'#7295ae',3,pos,y+13,pos+7*Math.cos(angle),y+13+7*Math.sin(angle));
        }
      }
      break;
    case 6:
      enamel(ctx,x,y,width,11,5,gradient(ctx,0,y,0,y+11,'#e1fff6','#419fa9'));
      for(let pos=x+6;pos<end-9;pos+=25)stroke(ctx,'#ffffff8e',2,pos,y+9,pos+7,y+1);
      for(const pos of [x+9,end-9]){
        polygon(ctx,'#6a452e',pos-9,y+10,pos+9,y+10,pos,y+34);
        polygon(ctx,'#fdd695',pos-6,y+11,pos+4,y+11,pos,y+29);
      }
      break;
    case 7:
      enamel(ctx,x,y,width,9,4,'#332834');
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
  if(game.arcade!=null){
    if(plank.cloud)arcadeCloud(ctx,game,plank);
    else arcadeIsland(ctx,game,x,y,plank);
    return;
  }
  const crumble=crumbleState(game,plank);
  if(crumble==='gone'){
    stroke(ctx,'#dfa67d68',1,x,y,end,y);return;
  }
  ctx.save();
  if(crumble==='shaking')ctx.translate(Math.sin(game.time*80)*2,0);
  const accent=game.room?.layout.tint||(plank.fragile?'#ee99f2':game.level.trim),floor=plank.y===FLOOR,depth=floor?110:24;
  if(!floor&&(game.room||game.index===4||game.index===7)){
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x,y,plank.w,depth,9);
    ctx.clip();
    paintSurface(ctx,game.index,x,y,plank.w,depth,offset-12,offset+span+12);
    ctx.fillStyle=gradient(ctx,0,y+6,0,y+depth,'#fffbd71c','#0a122d99');
    ctx.fill();
    ctx.restore();
    stroke(ctx,accent,4,x+5,y,end-5,y);
    stroke(ctx,'#fff3c0',1,x+6,y-1,end-6,y-1);
  }
  if(!floor&&!game.room){
    if(game.index===0)lilyPad(ctx,x,y,plank.w,plank.crumble);
    else districtLedge(ctx,game.index,x,y,plank.w,game.time);
  }else if(floor){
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
    metroCar(ctx,item.x+2,FLOOR-54,item.w-4,54,time,true);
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
    for(const x of [42,940]){
      box(ctx,x-21,top,42,height,gradient(ctx,x-21,0,x+21,0,'#366570','#081823'));
      stroke(ctx,'#74adac66',3,x-12,top,x-12,bottom);
      for(let y=Math.floor(top/160)*160;y<bottom;y+=160){
        enamel(ctx,x-26,y,52,15,5,gradient(ctx,x-25,y,x+25,y,'#629698','#152b38'),'#091b24');
        for(const dx of [-16,14])oval(ctx,x+dx,y+7,3,3,'#9cc0ad');
      }
    }
    for(let y=Math.floor(top/360)*360+141;y<bottom+85;y+=360){
      const x=layout.cage?545:397;
      oval(ctx,x,y,76,76,'#0c2129');
      oval(ctx,x,y,69,69,'#27505b');
      oval(ctx,x,y,62,62,'#081921');
      ctx.save();ctx.translate(x,y);ctx.rotate(time*.74);
      for(let blade=0;blade<6;blade++){
        ctx.rotate(Math.PI/3);
        oval(ctx,31,9,26,10,gradient(ctx,18,0,49,10,'#132b38','#37616b'));
      }
      oval(ctx,0,0,15,15,'#527783');ctx.restore();
      for(let dx=-40;dx<=40;dx+=20)stroke(ctx,'#142933',4,x+dx,y-54,x+dx,y+54);
    }
    for(let i=0;i<22;i++){
      const x=80+i*39,y=top+((time*127+i*157-top)%height+height)%height;
      stroke(ctx,'#b4faff41',1.5,x,y,x,y+7);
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
function rescuedOtter(ctx,otter,time){
  ctx.save();ctx.translate(otter.x,otter.y);ctx.scale(otter.face,1);
  const fur=gradient(ctx,-10,-42,8,-6,'#ffc681','#8b432d');
  stroke(ctx,'#924931',8,-5,-10,-20,-6,-29,-12+Math.sin(time*5)*4);
  oval(ctx,0,-13,11,14,fur);oval(ctx,2,-11,7,10,'#ffe3b6');
  for(const d of [-1,1]){
    oval(ctx,d*7,-2,6,3,'#743d2b');
    oval(ctx,d*12,-37,6,6,'#aa6341');
  }
  oval(ctx,0,-29,17,14,fur);oval(ctx,3,-24,11,7,'#fff0c8');
  oval(ctx,4,-28,4,3,'#352438');
  for(const d of [-1,1]){
    oval(ctx,d*8+2,-32,3.3,4,'#372333');oval(ctx,d*8+3,-34,1,1,'white');
    stroke(ctx,'#ffe2b4',1,d*9,-25,d*21,-27);
  }
  stroke(ctx,'#6effdf',4,-9,-18,3,-16,10,-19);
  if(!otter.free){
    for(let x=-28;x<=28;x+=14)stroke(ctx,'#8097a8',3,x,0,x,-57);
    for(const y of [-57,-3])enamel(ctx,-34,y,68,6,3,'#a5bac6','#203452');
    enamel(ctx,-7,-21,14,14,4,'#ffc44f','#562e31');
    ctx.scale(otter.face,1);
    label(ctx,'Лапка!',0,-68,'#ffe88b',16);
  }
  ctx.restore();
}
function drawVerticalObjects(ctx,game,layout){
  const room=game.room;
  if(room.otter)rescuedOtter(ctx,room.otter,game.time);
  for(const hazard of layout.hazards){
    const phase=verticalPulse(hazard,game.time),color=phase==='safe'?'#80ad9f':phase==='warning'?'#ffd593':'#ff9970';
    stroke(ctx,color,2,hazard.x,hazard.y-2,hazard.x+hazard.w,hazard.y-2);
    if(phase!=='safe')for(let x=hazard.x+9;x<hazard.x+hazard.w;x+=16){
      const height=(phase==='active'?45:19)*(1+Math.sin(game.time*11+x)*.2);
      stroke(ctx,color+'a0',2,x,hazard.y-4,x+4,hazard.y-height);
    }
  }
  if(!layout.cage||room.flag)marker(ctx,layout.flag,room.flag,'#a6dfa6');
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
function crossingHint(ctx,x,y,text,color){
  ctx.font='800 15px Trebuchet MS,sans-serif';
  const width=ctx.measureText(text).width+18;
  ctx.beginPath();
  ctx.roundRect(x-width/2,y-13,width,25,7);
  ctx.fillStyle='#111b32f5';ctx.fill();
  ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.stroke();
  label(ctx,text,x,y+5,color);
}
function drawFreight(ctx,prop,lit,color){
  const {x,y,kind,target,turns,start}=prop;
  if(kind==='box'&&lit)return;
  if(kind==='rock'){
    enamel(ctx,target-34,FLOOR-10,68,13,6,'#151c31');
    enamel(ctx,target-26,FLOOR-7,52,5,3,color);
    if(!lit)label(ctx,'▼',target,FLOOR-17,color,17);
  }
  ctx.save();ctx.translate(x,y-24);
  oval(ctx,0,24,29,5,'#141c3399');
  if(kind==='rock'){
    ctx.rotate((x-start)/24);
    oval(ctx,0,0,25,25,'#1e2134');
    const stone=ctx.createRadialGradient(-10,-13,2,-7,-8,32);
    stone.addColorStop(0,'#d7e5ef');
    stone.addColorStop(.52,'#909cb6');
    stone.addColorStop(1,'#434663');
    oval(ctx,0,0,23,23,stone);
    oval(ctx,-10,-15,4,2,'#eff7ff');
    oval(ctx,-15,-11,2,2,'#eff7ff');
    oval(ctx,-4,13,6,3,'#656885');
    stroke(ctx,'#383d56',2,14,-15,6,-6,9,0,3,7);
    oval(ctx,-9,0,4,3,'#636d87');
  }else if(kind==='crate'){
    if(prop.vx){
      for(let i=0;i<3;i++)stroke(ctx,'#ffec9eaa',3,-17*Math.sign(prop.vx),i*12-12,-(45+i*11)*Math.sign(prop.vx),i*12-12);
      ctx.rotate((x-start)/37);
    }
    enamel(ctx,-23,-23,46,46,6,gradient(ctx,0,-22,0,22,'#ffcb71','#ab502b'),'#392734');
    stroke(ctx,'#fff6b8',2,-17,-21,14,-21);
    enamel(ctx,-17,-17,34,34,4,'#71391e');
    for(let i=-16;i<16;i+=8)enamel(ctx,i,-16,7,32,3,gradient(ctx,i,-16,i+7,16,'#ba6b3b','#963c1e'));
    for(const side of [-1,1]){
      stroke(ctx,'#783c22',7,-16,16*side,16,-16*side);
      stroke(ctx,'#ffba61',5,-16,16*side,16,-16*side);
      for(const row of [-19,19]){
        oval(ctx,side*19,row,2.4,2.4,'#483340');
        oval(ctx,side*19,row-1,1.3,1.3,'#e0e6df');
      }
    }
  }else{
    enamel(ctx,-22,-21,44,44,5,gradient(ctx,0,-15,0,22,'#f8bc79','#c07a43'),'#54352e');
    enamel(ctx,-24,-23,48,12,4,gradient(ctx,0,-22,0,-12,'#ffefb5','#eea960'),'#73402e');
    enamel(ctx,-6,-22,12,21,2,'#eee0ae');
    enamel(ctx,-11,1,22,17,3,'#fff2c3');
    label(ctx,'↑↑',0,14,'#75412c',14);
    if(turns)stroke(ctx,'#482835',3,6,-24,-3,-9,3,-4,-7,8,-2,12,-9,23);
  }
  ctx.restore();
}
function drawValve(ctx,{x,y,turns,turnedAt,doneAt},color,time){
  const spin=turnedAt==null?0:Math.max(0,1-(time-turnedAt)/.32);
  if(doneAt!=null){
    for(let i=0;i<20;i++){
      const t=((time-doneAt)*1.3+i/20)%1;
      const side=i%2?1:-1;
      oval(ctx,x+side*(18+61*t),y-23-170*t+190*t*t,4-t,6-t*2,i%3?'#7ceaff':'#e2ffff');
    }
  }
  box(ctx,x-10,y-35,20,35,gradient(ctx,x-10,0,x+10,0,'#a8c9ca','#29445a'));
  box(ctx,x-20,y-7,40,7,'#21364e');
  for(let i=0;i<3;i++){
    const active=i<turns;
    const cx=x+(i-1)*23;
    oval(ctx,cx,y-83,9,9,'#162437');
    if(active)lightWash(ctx,cx,y-83,15,'#68ffbf');
    oval(ctx,cx,y-83,6,6,active?'#7affbe':'#50607b');
    oval(ctx,cx-2,y-85,2,2,'#eeffff');
  }
  ctx.save();ctx.translate(x,y-34);ctx.rotate((turns-spin*spin)*Math.PI*2/3);
  oval(ctx,0,0,28,28,'#261e33');oval(ctx,0,0,25,25,'#db4842');oval(ctx,0,0,18,18,'#2d3747');
  for(let i=0;i<4;i++){
    stroke(ctx,'#f26342',6,0,0,0,-21);
    stroke(ctx,'#ffa368',2,-1,-10,-1,-21);
    ctx.rotate(Math.PI/2);
  }
  oval(ctx,0,0,10,10,'#4b2737');oval(ctx,0,0,7,7,color);
  oval(ctx,0,-23,5,5,'#fff2ce');
  ctx.restore();
}
function drawRig(ctx,prop,top,color){
  const {kind,x,y,gripX,gripY}=prop;
  if(kind==='ladder'){
    for(let rung=y-14;rung>top;rung-=20){
      stroke(ctx,'#382b33',8,x-19,rung,x+19,rung);
      stroke(ctx,'#ffcf7e',4,x-19,rung-1,x+19,rung-1);
    }
    for(const rail of [x-19,x+19]){
      stroke(ctx,'#352837',10,rail,top-5,rail,y-4);
      stroke(ctx,'#ba652f',6,rail,top-5,rail,y-4);
      stroke(ctx,'#ffc471',2,rail-2,top-5,rail-2,y-4);
      for(const end of [top,y-6])oval(ctx,rail,end,4,4,color);
    }
  }else{
    ctx.save();ctx.translate(x,125);
    ctx.rotate(Math.atan2(x-gripX,gripY-125));
    const length=Math.hypot(gripX-x,gripY-125);
    stroke(ctx,'#422338',10,0,0,0,length);
    stroke(ctx,'#f2a953',6,0,0,0,length);
    for(let i=8;i<length-4;i+=9)stroke(ctx,'#ffe79d',2,-2,i+3,2,i);
    oval(ctx,0,0,13,13,'#152640');oval(ctx,0,0,8,8,color);
    stroke(ctx,'#19243a',12,-18,length,18,length);
    stroke(ctx,color,7,-18,length,18,length);
    ctx.restore();
  }
}
function drawSignalPair(ctx,game,point,index){
  const {x,y}=point;
  const prop=game.layout.props[index];
  const lit=game.lit.has(index);
  const color=lit?'#94ffcf':'#ffce70';
  const held=game.players.some(cat=>cat.grip===index);
  const hints={
    crate:'Толкайте →',rock:'Лапкой →',box:'Лапка '+prop.turns+'/2',wheel:'Действие '+prop.turns+'/3',
    ladder:held?'Вправо ↑':'Действие →',rope:held?'Вправо и прыжок':'Действие →'
  };
  if(prop.kind==='crate'){
    enamel(ctx,prop.target-34,FLOOR-10,68,13,6,'#151c31');
    enamel(ctx,prop.target-26,FLOOR-7,52,5,3,color);
    if(!lit)label(ctx,'▼',prop.target,FLOOR-17,color,17);
  }else if(prop.kind==='ladder'||prop.kind==='rope')drawRig(ctx,prop,y,color);
  else if(prop.kind==='wheel')drawValve(ctx,prop,color,game.time);
  else drawFreight(ctx,prop,lit,color);
  const action=lit?(prop.kind==='wheel'?'Открыто ✓':'✓'):hints[prop.kind];
  crossingHint(ctx,x,FLOOR-116,(index+1)+' · '+action,color);
  if(index===1)return;
  const center=y-32;
  lightWash(ctx,x,center,48,color);
  enamel(ctx,x-6,center+13,12,19,4,gradient(ctx,x-6,0,x+6,0,'#a78d6a','#19263c'));
  enamel(ctx,x-14,y-6,28,6,3,'#152339');
  oval(ctx,x,center-2,23,23,'#1b243e');
  oval(ctx,x,center-2,21,21,color);
  oval(ctx,x,center-2,18,18,gradient(ctx,0,center-20,0,center+13,lit?'#398d84':'#7e5141','#14243d'));
  oval(ctx,x-6,center-14,6,2,'#fffad4aa');
  label(ctx,lit?'✓':index+1,x,center+6,color,21);
  if(!lit)crossingHint(ctx,x,center-42,SIGNAL_ACTIONS[game.layout.crossing.upper],color);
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
function treasureChest(ctx,room,time){
  const {x,y}=room.layout.chest;
  const ready=room.ready&&!room.got&&!room.champion?.hp;
  ctx.save();
  ctx.translate(x,y);
  if(room.layout.kind==='scales'){
    enamel(ctx,-43,-7,86,10,5,'#4e8d9f','#162439');
    crossingHint(ctx,0,-68,(room.weight??0)+' кг',ready?'#9cffe0':'#ffd691');
  }
  oval(ctx,0,1,37,6,'#1014278c');
  if(ready){
    lightWash(ctx,0,-24,84,'#ffb329');
    for(let i=0;i<5;i++){
      const phase=(time*.7+i/5)%1;
      label(ctx,'✦',Math.cos(i*4)*34,-18-58*phase,'#fff3a6',5+Math.sin(phase*Math.PI)*10);
    }
  }
  const gold=room.got?'#aca1a3':'#ffce60';
  const rim=gradient(ctx,0,-42,0,-2,gold,'#a85629');
  enamel(ctx,-28,-26,56,25,7,gradient(ctx,0,-22,0,-2,'#be512f','#632339'),'#2a182c');
  stroke(ctx,'#541d2d',2,-26,-10,26,-10);
  for(const side of [-1,1]){
    enamel(ctx,side*19-3,-24,6,23,2,rim);
    oval(ctx,side*19,-6,1.5,1.5,'#502435');
  }
  const seam=room.got?-36:-23;
  enamel(ctx,-30,seam-19,60,21,[17,17,3,3],gradient(ctx,0,seam-19,0,seam,'#ff9960','#8c2935'),'#33172b');
  for(const side of [-1,1])enamel(ctx,side*19-3,seam-18,6,19,3,gold);
  stroke(ctx,'#fff2ae',2,-13,seam-16,8,seam-16);
  enamel(ctx,-31,seam-3,62,7,3,gold,'#542735');
  if(room.got){
    oval(ctx,0,-23,27,6,'#311733');
    label(ctx,'✦',0,-14,'#99ffe6',21);
  }else{
    oval(ctx,0,-21,11,11,'#52202b');
    oval(ctx,0,-22,9,9,ready?'#8affdf':gold);
    if(ready)label(ctx,'✦',0,-16,'#135765',17);
    else{
      oval(ctx,0,-24,3,3,'#392239');
      stroke(ctx,'#392239',3,0,-23,0,-18);
    }
  }
  ctx.restore();
}

function soupPot(ctx,done,raised,time){
  const lidY=raised?-53+Math.sin(time*15)*3:-28;
  oval(ctx,0,-1,28,5,'#130d2980');
  for(const side of [-1,1]){
    stroke(ctx,'#351f32',8,side*20,-21,side*31,-24);
    stroke(ctx,'#f8bc6c',4,side*21,-22,side*30,-25);
  }
  enamel(ctx,-23,-29,46,28,[4,4,14,14],gradient(ctx,-19,-25,16,-2,done?'#80efc8':'#ffae54',done?'#297e7b':'#9e3030'),'#442034');
  stroke(ctx,'#ffe9ae',3,-18,-21,-17,-14,-14,-10);
  oval(ctx,0,-27,24,6,'#713936');
  oval(ctx,0,-27,20,4,'#ffce58');
  if(raised){
    lightWash(ctx,0,-29,46,'#ffac34');
    for(let i=-1;i<=1;i++){
      const phase=(time*2+i*.33+1)%1;
      oval(ctx,12*i+Math.sin(phase*6)*3,-29-phase*22,3+phase*3,4+phase*3,'#fff6dcbe');
    }
  }
  ctx.save();
  ctx.translate(0,lidY);
  if(raised)ctx.rotate(.16*Math.sin(time*17));
  oval(ctx,0,0,25,7,'#442034');
  oval(ctx,0,-2,23,6,gradient(ctx,0,-8,0,2,'#fff3bf','#c78245'));
  oval(ctx,0,-9,6,4,'#62273a');
  oval(ctx,-2,-10,2,1,'#ffcb94');
  ctx.restore();
  if(raised)crossingHint(ctx,0,lidY-28,'Лапкой!','#fff0ad');
  if(done)for(let i=0;i<3;i++){
    const steam=(time+i/3)%1;
    oval(ctx,Math.sin(steam*5)*5,-40-steam*24,3+steam*5,4+steam*4,'#fff6dc70');
  }
}

function secretObject(ctx,game,point,index){
  const {layout,progress,ready}=game.room;
  const {kind,tint,task}=layout;
  const selected=progress.includes(index);
  const done=selected||ready;
  const t=game.time;
  if(kind==='vault'&&done&&task!=='radio')return;
  ctx.save();
  ctx.translate(point.x,point.y);
  if(task==='delivery'){
    const carrier=game.players[game.room.carrier];
    if(carrier)ctx.translate(carrier.x-point.x,carrier.y-point.y-66);
    ctx.translate(0,-29+Math.sin(t*5)*4);
    ctx.rotate(-.25);
    lightWash(ctx,0,0,45,'#ffd164');
    enamel(ctx,-25,-14,50,28,5,'#ffde74','#683723');
    stroke(ctx,'#7f421e',2,13,-12,13,12);
    label(ctx,'★',-6,7,'#be4d36',19);
  }else if(task==='key'){
    ctx.translate(0,-27+Math.sin(t*5)*5);
    lightWash(ctx,0,0,56,'#ffbe42');
    ctx.rotate(-.44);
    oval(ctx,-13,0,13,13,'#ffcb59');
    oval(ctx,-13,0,7,7,'#412341');
    stroke(ctx,'#ffd352',7,-3,0,22,0,22,9);
    stroke(ctx,'#ffd352',6,11,0,11,7);
  }else if(task==='drops'){
    ctx.translate(0,-23+Math.sin(t*6+index)*5);
    lightWash(ctx,0,0,41,'#77caff');
    polygon(ctx,'#4fc4ff',-13,-3,0,-25,13,-3);
    oval(ctx,0,0,13,14,'#4fc4ff');
    oval(ctx,-4,-4,4,6,'#edffff');
  }else if(task==='glass'){
    ctx.translate(0,-28);
    lightWash(ctx,0,0,44,'#72eeff');
    polygon(ctx,'#c7ffff',-20,-34,18,-42,22,27,-22,27);
    polygon(ctx,'#459eca',-17,-30,14,-38,18,24,-18,24);
    stroke(ctx,'#baefff',3,-15,-9,12,-32);
    label(ctx,'»',0,10,'#fff6b8',32);
  }else if(task==='radio'){
    const lamp=done?'#62ffc4':'#ffae5e';
    enamel(ctx,-21,-9,42,10,5,'#35486c','#192336');
    stroke(ctx,'#98aacc',8,0,-9,0,-32);
    oval(ctx,0,-34,18,18,'#24324e');
    oval(ctx,0,-34,14,14,lamp);
    lightWash(ctx,0,-34,35,lamp);
    if(done){
      for(let i=0;i<3;i++){
        ctx.beginPath();ctx.arc(0,-34,23+(t*22+13*i)%40,-2.36,-.78);
        ctx.strokeStyle=lamp;ctx.lineWidth=2;ctx.stroke();
      }
    }else label(ctx,'ϟ',0,-27,'#392b56',22);
  }else if(kind==='kitchen'){
    soupPot(ctx,done,!done&&lidRaised(t,index),t);
  }else if(kind==='scales'){
    const carrier=game.players.find(player=>player.bag===index);
    if(carrier){
      ctx.translate(carrier.x-point.x,carrier.y-point.y-83);
    }else if(selected){
      ctx.translate(layout.chest.x-point.x-59,layout.chest.y-point.y-34*progress.indexOf(index));
    }else oval(ctx,0,0,29,5,'#0e122766');
    stroke(ctx,'#d7b783',5,-9,-33,-9,-40,9,-40,9,-33);
    enamel(ctx,-25,-33,50,32,8,gradient(ctx,0,-33,0,0,selected?'#57d9c4':'#d28858',selected?'#166771':'#7d3540'),'#2d1f37');
    for(const side of [-1,1]){
      enamel(ctx,side*18-2,-33,4,32,2,'#edbb6b');
      oval(ctx,side*18,-8,1.5,1.5,'#784931');
    }
    enamel(ctx,-16,-26,32,19,5,'#38243d');
    label(ctx,point.mark,0,-12,'#fff1c8',13);
  }else if(kind==='plates'){
    const pressed=done||occupied(game,point.x);
    enamel(ctx,-32,-9,64,10,5,'#4e3950','#261834');
    enamel(ctx,-26,pressed?-10:-17,52,10,5,pressed?'#83ffd3':'#ffbd50','#38273c');
    if(pressed)lightWash(ctx,0,-12,32,'#7affce');
    else label(ctx,'▼',0,-24,'#ffe19f',18);
  }else if(kind==='collect'){
    if(!done)firefly(ctx,0,-23,t+index);
  }else if(kind==='comets'){
    if(!done){
      ctx.translate(0,-23+Math.sin(t*5+index)*3);
      lightWash(ctx,0,0,54,'#77c3ff');
      for(let i=-1;i<=1;i++)stroke(ctx,'#94f7ffcc',3,-7,7*i,-34+6*i,7*i+8);
      label(ctx,'✦',0,12,'#fff1a7',39);
      label(ctx,'✦',0,7,'#fff',21);
    }
  }else if(kind==='break'){
    ctx.translate(0,-23);
    oval(ctx,0,0,25,25,'#232338');
    ctx.rotate(done?t*3:Math.sin(t*12)*.07);
    for(let i=0;i<8;i++){
      stroke(ctx,done?'#73dabb':'#f59954',8,0,-13,0,-20);
      ctx.rotate(Math.PI/4);
    }
    oval(ctx,0,0,17,17,gradient(ctx,0,-17,0,17,done?'#aaffe2':'#ffe892',done?'#288579':'#c6603b'));
    oval(ctx,0,0,10,10,'#392940');
    if(!done){
      stroke(ctx,'#fe8064',3,-4,-4,4,4);
      stroke(ctx,'#fe8064',3,4,-4,-4,4);
      if(game.room.cracked?.includes(index))stroke(ctx,'#331b36',3,-9,-18,-3,-9,-9,-6,-1,6,-6,16);
    }
  }else{
    const mirror=kind==='mirror',art=kind==='forgery';
    const color=done?'#84f6c6':art?'#ffc361':tint;
    enamel(ctx,-15,-7,30,7,3,'#936249','#352540');
    if(!done)lightWash(ctx,0,-29,46,color);
    if(mirror){
      oval(ctx,0,-32,23,31,'#412650');
      oval(ctx,0,-32,21,29,'#ffc066');
      oval(ctx,0,-32,18,26,gradient(ctx,-16,-52,17,-16,'#beeeff','#4e317e'));
      stroke(ctx,'#fffbef99',3,-13,-37,-3,-50);
    }else{
      const width=art?54:44;
      enamel(ctx,-width/2,-50,width,44,art?8:18,color,'#251935');
      enamel(ctx,-width/2+4,-46,width-8,36,art?6:14,gradient(ctx,0,-45,0,-11,'#543760','#151731'));
    }
    if(done&&mirror)stroke(ctx,'#472d68',3,-11,-51,2,-33,-7,-24,9,-12);
    else label(ctx,point.mark,0,mirror?-23:-21,done?'#adffdf':'#fff3cd',art?17:23);
  }
  ctx.restore();
}
function geometry(ctx,game,offset,span,top,height){
  const {level,room}=game,layout=room?.layout||game.layout,accent=room?.layout.tint||level.trim;
  if(layout.kind==='arcade'){
    for(const plank of layout.platforms)terrain(ctx,game,plank,offset,span);
    for(const zone of layout.zones){
      for(let x=zone.x+14;x<zone.x+zone.w;x+=28)label(ctx,zone.force>0?'»':'«',x,zone.y+22,'#fff881',22);
    }
    const {flag,finish}=layout;
    stroke(ctx,'#fffce2',4,flag.x,flag.y,flag.x,flag.y-78);
    polygon(ctx,room.flag?'#4effb9':'#ff5169',flag.x,flag.y-78,flag.x+49,flag.y-63,flag.x,flag.y-48);
    for(const [i,node] of layout.nodes.entries()){
      arcadeMission(ctx,node,game.time,room.completedAt[i]);
    }
    arch(ctx,finish.x,finish.y,game.beacons===3?'#a1f9c5':'#e5a487','→');
    return;
  }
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
    layout.nodes.forEach((point,index)=>secretObject(ctx,game,point,index));
    treasureChest(ctx,room,game.time);
    return;
  }
  if(!game.arenaTrial&&!game.verticalTrial){
    const {pizza,skyPrize}=layout;
    if(!pizza.got){
      ctx.save();ctx.translate(pizza.x,pizza.y+Math.sin(game.time*4)*3);
      lightWash(ctx,0,0,39,'#ffd060');
      polygon(ctx,'#ffbb40',-19,-12,18,-12,2,17);
      stroke(ctx,'#ad5032',8,-18,-12,0,-15,18,-12);
      stroke(ctx,'#ffcb71',5,-18,-14,0,-17,18,-14);
      for(const [x,y] of [[-8,-7],[6,-6],[1,4]])oval(ctx,x,y,4,4,'#d33f2a');
      label(ctx,'↑ 10 с',0,-27,'#fff5b3',14);ctx.restore();
    }
    if(!skyPrize.got&&game.players.some(cat=>cat.giant)){
      lightWash(ctx,skyPrize.x,skyPrize.y,47,'#ffe481');
      snack(ctx,skyPrize.x,skyPrize.y,game.time);
      label(ctx,'×10',skyPrize.x,skyPrize.y-18,'#fff6b8',18);
    }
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
  for(const flag of [MID_FLAG,CROSSING_FLAG,ARENA_FLAG]){
    stroke(ctx,'#eee5c8',3,flag,FLOOR,flag,FLOOR-59);polygon(ctx,game.checkpoint>=flag?'#9cf3ba':'#f0b278',flag,FLOOR-59,flag+34,FLOOR-52,flag,FLOOR-39);
  }
  for(const x of layout.springs){
    enamel(ctx,x-21,FLOOR-6,42,7,3,'#193b42','#131e32');
    const capY=FLOOR-16+Math.sin(game.time*6)*2;
    for(const dx of [-11,11]){
      stroke(ctx,'#ffb656',3,x+dx-4,FLOOR-5,x+dx+4,FLOOR-9,x+dx-4,capY+3,x+dx+4,capY);
    }
    enamel(ctx,x-22,capY-4,44,9,5,gradient(ctx,0,capY-4,0,capY+5,'#ceffcf','#2baf88'),'#153743');
    label(ctx,'↑',x,capY-9,'#afffe2',20);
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
    layout.signals.forEach((point,i)=>{
      if(point.x>offset-260&&point.x<offset+span+260)drawSignalPair(ctx,game,point,i);
    });
    for(const crate of layout.cargo){
      if(crate.x<offset-80||crate.x>offset+span+80)continue;
      drawFreight(ctx,crate,false,'#f5c27e');
      if(crate.owner!=null)crossingHint(ctx,crate.x,crate.y-73,'Лапка → бросок','#a7fff5');
    }
    if(game.lit.size<layout.signals.length){
      for(let y=190;y<FLOOR;y+=24)polygon(ctx,'#ffb56a',SIGNAL_GATE,y,SIGNAL_GATE+8,y+10,SIGNAL_GATE,y+20,SIGNAL_GATE-8,y+10);
      label(ctx,'← Цели '+game.lit.size+'/'+layout.signals.length,SIGNAL_GATE,178,'#ffe6a3',18);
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
export function outfitDraw(ctx,gear,face,skin,scale=1,movement=0,stride=0){
  if(skin>1&&(gear.weapon==='bolt'||gear.weapon==='fan')){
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
  if(gear.hat||gear.glasses||gear.tie||gear.shoes){
    paintCostume(ctx,0,0,74*scale,skin,face,movement,stride,gear);
  }
}
function playerPose(ctx,game,player){
  if(player.hp&&(!game.room||game.room.layout.guards)){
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
  const attack=pawMotion(player);
  const carrying=!game.room&&!game.boss?.dead&&game.boss?.ball?.owner===player.id;
  const squash=player.land*.85+(dash?.17:0)-(airborne&&!dash?.095:0);
  const rise=running?Math.abs(gait)*5:0;
  const lean=player.face*(dash?.30:running?.14:airborne?(player.vy<0?-.12:.12):0);
  ctx.save();ctx.translate(player.x+player.face*attack*9,player.y-rise);ctx.rotate(lean+player.face*attack*.17);ctx.scale(1+squash,1-squash);
  const breath=running?player.stride:game.time*2.7+player.id;
  const court=!game.room&&game.boss?.pattern==='basket'&&game.boss.active&&!game.boss.dead&&player.x>=ARENA_ENTRY;
  cat(ctx,0,0,.93,court?COURT_SKINS[player.id]:game.save.skins[player.id],player.face,breath,null,gait,airborne,player.shot);
  outfitDraw(ctx,activeGear(game.save,player.id),player.face,court?COURT_SKINS[player.id]:game.save.skins[player.id],.93,breath,gait);
  if(carrying)orangeBall(ctx,player.face*23,-34,player.stride*.3);
  ctx.restore();
  if(!carrying)drawPaw(ctx,player,SKINS[court?COURT_SKINS[player.id]:game.save.skins[player.id]]);
  if(!game.room&&player.grip!=null){
    const prop=game.layout.props[player.grip];
    const rope=prop.kind==='rope';
    const fur=SKINS[game.save.skins[player.id]][1];
    for(const side of [-1,1]){
      const handX=rope?prop.gripX+side*17*Math.cos(prop.angle):prop.x+side*19;
      const handY=rope?prop.gripY-side*17*Math.sin(prop.angle):player.y-33+side*9*Math.sin(player.stride);
      oval(ctx,handX,handY,6,6,'#251d32');
      oval(ctx,handX,handY,4.5,4.5,fur);
      oval(ctx,handX-1,handY-2,2,1,'#fffae6');
    }
  }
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
    let y=Math.max(top+13,player.y-(player.giant?149:89));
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

function stationDraw(ctx,game,width,height){
  const b=game.room.board,cell=48,w=cell*MAP_WIDTH,h=cell*MAP_HEIGHT;
  const scale=Math.min(width/(w+20),height/(h+94));
  const accent=game.level.trim;
  ctx.save();
  box(ctx,0,0,width,height,gradient(ctx,0,0,width,height,'#0c1027','#142a43'));
  ctx.translate((width-w*scale)/2,(height-h*scale)/2+18*scale);
  ctx.scale(scale,scale);
  const x=at=>at%MAP_WIDTH*cell+24,y=at=>Math.floor(at/MAP_WIDTH)*cell+24;
  const wall=gradient(ctx,0,0,w,h,'#416283','#243453');
  for(let at=0;at<MAP_WIDTH*MAP_HEIGHT;at++){
    const left=x(at)-24,top=y(at)-24;
    if(b.floor.has(at)){
      box(ctx,left,top,47,47,b.mode==='ice'?'#457b9f':'#172a41');
      oval(ctx,left+24,top+24,2,2,'#416987');
    }else{
      enamel(ctx,left,top,47,48,6,'#081225');
      enamel(ctx,left,top-5,47,44,6,wall,'#101c30');
      stroke(ctx,'#7396b7',1,left+6,top-3,left+39,top-3);
      if(at%5===1){
        for(let i=0;i<4;i++)stroke(ctx,'#192940',3,left+12,top+8+i*6,left+34,top+8+i*6);
      }else if(at%7===0)stroke(ctx,accent,3,left+16,top+31,left+31,top+31);
    }
  }
  function marker(at,text,color){
    lightWash(ctx,x(at),y(at),44,color);
    enamel(ctx,x(at)-18,y(at)-18,36,36,10,'#0c172d',color);
    label(ctx,text,x(at),y(at)+8,color,23);
  }
  marker(b.base,'⌂','#52ffd6');
  for(const [i,at] of b.sites.entries()){
    if(at<0)continue;
    if(b.mode==='signal'){
      if(i<3)marker(at,i<b.done?'✓':String(i+1),i===b.done?'#ffcd56':i<b.done?'#74ffda':'#9ab6dd');
      else marker(at,i===3?'А':'Б',b.done===3?'#7affd8':'#8197b8');
    }
    if(b.mode==='power')marker(at,String(i+1),b.mask&(1<<i)?'#73ffae':'#ff747e');
    if(i<4&&b.mode==='cargo')marker(at,'ϟ','#ffe067');
    if(i<4&&b.mode==='stealth')marker(at,'▣','#7afaff');
    if(b.mode==='ice')marker(at,'◆','#a8ffff');
    if(b.mode==='boxes')marker(at,'×','#62ffbc');
  }
  for(const at of b.boxes??[]){
    const color=b.sites.includes(at)?'#67ffc8':'#ffb25b';
    enamel(ctx,x(at)-19,y(at)-19,38,38,5,'#704233',color);
    for(const d of [-1,1])stroke(ctx,color,4,x(at)-13,y(at)-13*d,x(at)+13,y(at)+13*d);
  }
  for(const at of b.lasers??[]){
    const phase=scannerPhase(b,at);
    const color=phase<1.55?'#ff4669':phase>3?'#ffd43b':'#61ffc2';
    const px=x(at),py=y(at);
    ctx.save();ctx.translate(px,py);
    if(at%MAP_WIDTH%2)ctx.rotate(Math.PI/2);
    for(const side of [-1,1])enamel(ctx,-11,side*20-3,22,6,3,color);
    if(phase<1.55){
      lightWash(ctx,0,0,35,color);
      stroke(ctx,color,6,0,-18,0,18);
      stroke(ctx,'#ffded8',2,0,-18,0,18);
    }else if(phase>3)label(ctx,'!',0,7,color,19);
    ctx.restore();
  }
  if(b.mode==='escape'&&!b.agents.some(a=>a.carry))marker(b.core,'◆','#ffda58');
  for(const [id,agent] of b.agents.entries()){
    const together=b.agents.some(a=>a!==agent&&a.at===agent.at);
    const px=x(agent.at)+(together?(id?10:-10):0),py=y(agent.at);
    oval(ctx,px,py+14,19,6,'#040c1c');
    cat(ctx,px,py+16,together?.42:.55,game.save.skins[id],agent.face,agent.wait*27);
    if(agent.carry||b.agents.length>1){
      label(ctx,agent.carry?'◆':(id+1)+'P',px,py-19,agent.carry?'#ffda58':'white',15);
    }
  }
  ctx.restore();
}

export function render(ctx,game,width,height){
  if(game.room?.board)return stationDraw(ctx,game,width,height);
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
      bossDraw(ctx,game);
      for(const [id,item] of Object.entries(GEAR))if(!item.cache&&item.level===game.index&&!game.save.gearFound.includes(id)&&item.x>=offset-30&&item.x<=offset+span+30){
        const y=(item.y??FLOOR)-31+Math.sin(game.time*4)*4;
        oval(ctx,item.x,y,17,17,'#243249');label(ctx,item.icon,item.x,y+6,item.color,19);
      }
    }
    if(!game.room||game.room.layout.guards){
      patrolDraw(ctx,game,offset,span);
      for(const shot of game.shots)projectileDraw(ctx,shot);
    }
    for(const other of game.players){
      ctx.save();
      ctx.globalAlpha=other.hp?other.inv>0?.69:1:.44;
      oval(ctx,other.x,other.y+3,32,8,'#050b2166');
      oval(ctx,other.x,other.y+1,21,4,'#050a18a8');
      if(other.dash>.09||game.save.skins[other.id]===8&&other.vx){
        for(let index=0;index<5;index++)oval(ctx,other.x-other.face*(28+index*8),other.y-14-index*3,7-index,4,['#ff7899','#ffd77b','#8af0b5','#7bdfff','#bd95ff'][index]);
      }
      if(other.giant){
        const growth=1+.5*Math.min(1,(10-other.giant)*6,other.giant*5);
        label(ctx,'↑ '+Math.ceil(other.giant)+' с',other.x,other.y-128,'#ffea8d',16);
        ctx.translate(other.x,other.y);ctx.scale(growth,growth);ctx.translate(-other.x,-other.y);
      }
      playerPose(ctx,game,other);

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






