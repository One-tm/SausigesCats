import {caseMarker} from './story.js';
import {paintBackdrop,paintCostume} from './art.js';
import {END,FLOOR,SKINS} from './data.js';
import {hazardPhase} from './districts.js';
import {occupied,platformX,platformY} from './engine.js';

function oval(ctx,x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
function polygon(ctx,color,...points){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(points[0],points[1]);for(let index=2;index<points.length;index+=2)ctx.lineTo(points[index],points[index+1]);ctx.closePath();ctx.fill();}
function stroke(ctx,color,width,...points){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(points[0],points[1]);for(let index=2;index<points.length;index+=2)ctx.lineTo(points[index],points[index+1]);ctx.stroke();}
function label(ctx,text,x,y,color='#fff4d5',size=15){ctx.font=`800 ${size}px Trebuchet MS,sans-serif`;ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(text,x,y);}
function box(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function gradient(ctx,x,y,x2,y2,from,to){const fill=ctx.createLinearGradient(x,y,x2,y2);fill.addColorStop(0,from);fill.addColorStop(1,to);return fill;}

export function cat(ctx,x,y,scale=1,skin=0,face=1,movement=0,custom=null){
  if(!custom&&paintCostume(ctx,x,y,74*scale,skin,face,movement))return;
  const [,fur,accent,kind]=custom||SKINS[skin];
  const dark='#24203d', cream=kind==='king'?'#b0a0d1':'#ffebca';
  ctx.save();ctx.translate(x,y);ctx.scale(scale*face,scale);
  const gait=Math.sin(movement)*4;
  if(kind==='ghost'){ctx.globalAlpha*=.79;ctx.shadowBlur=13;ctx.shadowColor=accent;}
  ctx.strokeStyle=dark;ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(-12,-16);ctx.bezierCurveTo(-39,-11,-48,-31,-35,-39+gait);ctx.stroke();ctx.strokeStyle=fur;ctx.lineWidth=9;ctx.stroke();
  if(['hero','wizard','king','rainbow'].includes(kind))polygon(ctx,kind==='king'?'#7645b0':accent,-10,-31,-35,-12-gait,-23,-5,9,-23);
  if(kind==='space')oval(ctx,-16,-22,10,15,'#4d7290');
  if(kind==='dino')for(let index=0;index<4;index++)polygon(ctx,accent,-22-index*4,-17-index*5,-35-index*4,-20-index*5,-25-index*4,-24-index*5);
  oval(ctx,0,-18,19,18,dark);oval(ctx,0,-19,16,15,gradient(ctx,0,-28,0,-5,fur,'#705479'));oval(ctx,4,-17,10,11,cream);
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
const BOSS_LOOK={arc:['','#a8847d','#f29b72','hero'],beam:['','#97acc2','#ffa665','robot'],rain:['','#b9a6da','#be74ff','king'],wave:['','#65bd88','#458a69','dino'],slam:['','#b48762','#f4bc5e','pirate'],ghost:['','#a3c8f9','#c794fe','ghost']};
function bossDraw(ctx,game){
  const boss=game.boss;if(!boss?.active||boss.dead)return;
  const king=game.index===8,scale=king?(boss.phase===2?2.92:2.55):1.73;
  if(king){const glow=ctx.createRadialGradient(boss.x,boss.y-104,15,boss.x,boss.y-114,176);glow.addColorStop(0,boss.phase===2?'#b356e49e':'#8b63ef65');glow.addColorStop(1,'#aa5dff00');oval(ctx,boss.x,boss.y-100,184,170,glow);}
  ctx.save();if(boss.flash)ctx.globalAlpha=.76;if(king&&boss.intro>2)ctx.globalAlpha=.2;
  const look=BOSS_LOOK[game.level.pattern];
  oval(ctx,boss.x,boss.y+3,55*scale,8,'#0a102966');cat(ctx,boss.x,boss.y,scale,9,-1,game.time*4,king?null:look);
  if(game.level.pattern==='arc'){oval(ctx,boss.x+5,boss.y-100,22,9,'#fff1cf');oval(ctx,boss.x+4,boss.y-108,28,11,'#fff1cf');label(ctx,'♨',boss.x+4,boss.y-99,'#c76f5c',15);}
  if(game.level.pattern==='wave'){oval(ctx,boss.x-31,boss.y-38,29,15,'#4d987b');for(let index=0;index<5;index++)polygon(ctx,'#fff5c9',boss.x-51+index*9,boss.y-38,boss.x-45+index*9,boss.y-38,boss.x-48+index*9,boss.y-32);}
  ctx.restore();if(king&&boss.intro>2){oval(ctx,boss.x-31,boss.y-110,9,5,'#ff88d1');oval(ctx,boss.x+27,boss.y-110,9,5,'#ff88d1');}
  const width=king?220:156,top=king?212:304;
  box(ctx,boss.x-width/2,top,width,9,'#17182c');box(ctx,boss.x-width/2+2,top+2,(width-4)*boss.hp/boss.max,5,king?'#df88ff':'#fa997c');label(ctx,game.level.boss,boss.x,top-8,'#fff1d4',14);
}
function scenery(ctx,game,width,offset){
  const level=game.level, room=game.room, mode=room?'room':level.prop;
  box(ctx,0,0,width,560,gradient(ctx,0,0,0,520,room?'#183045':level.sky,room?'#664a5c':level.haze));
  if(paintBackdrop(ctx,game.index,width,offset,room)){
    box(ctx,0,0,width,510,gradient(ctx,0,0,0,510,'#080e2052','#101024d9'));
    for(let index=0;index<24;index++){const x=((index*193+game.time*(3+index%5)-offset*.14)%width+width)%width;oval(ctx,x,115+(index*55)%331,1+index%3*.4,1.4,index%2?'#ffd089a8':'#97bcf187');}
    return;
  }
  const moon=width*.73-offset*.06;
  if(!['room','rail','pipes','factory','museum'].includes(mode)){oval(ctx,moon,138,62,62,'#fff1bf14');oval(ctx,moon,138,47,47,'#ffedb4');oval(ctx,moon+14,124,47,47,level.sky);}
  for(let index=0;index<36;index++){const x=((index*191)%919)/919*width,y=68+(index*59)%245;oval(ctx,x,y,index%5===0?2:1,1.3, index%3===0?'#ffe4b39c':'#e7e4ff69');}
  for(let index=-1;index<Math.ceil(width/59)+2;index++){
    const world=index+Math.floor(offset*.21/59), x=index*59-(offset*.21)%59, height=80+Math.abs(world*83%191), y=452-height;
    if(['trees','neon','bridge','roofs','portal'].includes(mode)){
      box(ctx,x,y,48,height,'#191e3baf');box(ctx,x+14,y-12,20,12,'#232743');
      for(let col=0;col<3;col++)for(let row=0;row<6;row++)if(row*24+20<height&&(world+row+col*2)%4!==0)box(ctx,x+6+col*13,y+13+row*24,5,8,['#ffe3a866','#fa83cb88','#75dcf966'][Math.abs(world+col)%3]);
    }
    if(mode==='trees'){stroke(ctx,'#213b3b',13,x+12,458,x+16,318-world%3*12);oval(ctx,x+15,326-world%3*12,37,49,'#264c46');oval(ctx,x+23,318-world%3*12,27,36,'#376257');}
    if(mode==='rail'||mode==='factory'||mode==='museum'||mode==='room'){box(ctx,x+3,156,7,296,'#161c305c');if(world%3===0){box(ctx,x+17,193,44,123,'#141b2f85');box(ctx,x+22,212,32,4,'#ffda866c');}}
    if(mode==='pipes'){stroke(ctx,'#171e34',14,x,246,x+59,246);if(world%3===0)stroke(ctx,'#699fa081',10,x+30,245,x+30,403);}
    if(mode==='bridge'&&world%4===0){stroke(ctx,'#282940',12,x+6,210,x+6,452);stroke(ctx,'#d69a79a0',2,x+6,212,x-110,445,x+122,448,x+6,212);}
    if(mode==='neon'&&world%4===0){box(ctx,x-3,271,63,29,'#2b194c');label(ctx,world%8===0?'МЯУ':'NYC',x+28,292,'#ff9fda',18);}
  }
  box(ctx,0,444,width,116,level.sky+'89');
}
function snack(ctx,x,y,time){ctx.save();ctx.translate(x,y+Math.sin(time*4+x)*3);ctx.rotate(-.38);oval(ctx,0,2,13,8,'#9f413c');oval(ctx,0,0,13,8,'#f78b68');oval(ctx,0,0,9,5,'#ffc08a');for(const [px,py] of [[-5,0],[1,-2],[5,1],[0,2]])oval(ctx,px,py,1.3,1,'#dd645c');ctx.restore();}
function arch(ctx,x,y,color,text){ctx.fillStyle='#141c31';ctx.beginPath();ctx.roundRect(x-27,y-72,54,75,[26,26,5,5]);ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=color;ctx.stroke();label(ctx,text,x,y-27,color,22);}
function lightWash(ctx,x,y,radius,color){
  const fill=ctx.createRadialGradient(x,y,0,x,y,radius);fill.addColorStop(0,color+'75');fill.addColorStop(.28,color+'36');fill.addColorStop(1,color+'00');oval(ctx,x,y,radius,radius,fill);
}
function interiorDepth(ctx,game,offset,span){
  const {room,index,time}=game;
  if(!room&&![1,3,6,7].includes(index))return;
  const accent=room?.layout.tint||game.level.trim, step=room?220:270;
  const ceiling=room?154:index===1?175:index===3?125:142;
  const fade=gradient(ctx,0,70,0,456,game.level.sky,'#0d1825bc');
  box(ctx,offset,0,span,FLOOR,fade);
  for(let anchor=Math.floor((offset-180)/step)*step;anchor<offset+span+step;anchor+=step){
    const x=anchor+25, tall=FLOOR-ceiling-15;
    ctx.beginPath();ctx.roundRect(x,ceiling,step-39,tall,[room?40:65,room?40:65,0,0]);
    ctx.fillStyle=gradient(ctx,x,ceiling,x+step-39,ceiling,'#141f30','#232b43');ctx.fill();ctx.strokeStyle=accent+'5c';ctx.lineWidth=3;ctx.stroke();
    stroke(ctx,'#060d1bb0',7,x+13,451,x+13,ceiling+73);
    stroke(ctx,accent+'70',2,x+16,443,x+16,ceiling+77);
    if(index===1&&!room){
      box(ctx,x+35,ceiling+76,step-112,35,'#142842');stroke(ctx,'#668bb980',1.5,x+35,ceiling+110,x+step-77,ceiling+110);
      label(ctx,'МЕТРО',x+(step-39)/2,ceiling+99,'#b6d9fa',17);
      stroke(ctx,'#374359',3,x,444,x+step,444);stroke(ctx,'#627da260',1,x,447,x+step,447);
    }else if(index===3||room?.layout.tint==='#4abca3'){
      for(let ripple=0;ripple<7;ripple++){const advance=(time*36+ripple*31)%(step-45);stroke(ctx,accent+'4c',1.5,x+advance,433+ripple%4*6,x+advance+20,431+ripple%4*6);}
    }else if(index===6){
      polygon(ctx,accent+'38',x+step*.38,ceiling+77,x+step*.56,ceiling+124,x+step*.44,ceiling+179,x+step*.28,ceiling+145);
      stroke(ctx,accent+'72',1.5,x+step*.28,ceiling+145,x+step*.38,ceiling+77,x+step*.56,ceiling+124,x+step*.44,ceiling+179,x+step*.28,ceiling+145);
    }else if(room){
      lightWash(ctx,x+step*.45,ceiling+108,82,accent);
      label(ctx,room.layout.kind==='break'?'⚙':room.layout.kind==='collect'?'✧':room.layout.kind==='sequence'?'◇':'✦',x+step*.45,ceiling+115,accent+'9a',32);
    }
  }
}
// Distant landmarks move independently of the playable platforms in each camera.
function nightLandmarks(ctx,game,offset,span){
  if(game.room)return;
  const {index,time,beacons}=game, tint=game.level.trim;
  ctx.save();
  ctx.translate(offset*.74,0);
  const left=offset*.26;
  if([1,3,6,7].includes(index)){
    if(index===1){
      const train=left+span+160-(time*115)%(span+1000);
      for(let car=0;car<4;car++){
        const x=train+car*155;
        box(ctx,x,323,151,49,gradient(ctx,x,323,x,372,'#547487','#192b40'));
        box(ctx,x,355,151,3,'#edb578');
        for(let w=0;w<6;w++)box(ctx,x+6+w*24,329,17,17,w%3?'#e8bc85':'#7eabbd');
      }
    }else{
      for(let x=Math.floor(left/360)*360+180;x<left+span+65;x+=360){
        ctx.save();ctx.translate(x,283);lightWash(ctx,0,0,95,tint);
        const radius=index===6?44:58;
        oval(ctx,0,0,radius,radius,'#101d32');ctx.strokeStyle=tint+'9a';ctx.lineWidth=3;ctx.stroke();
        if(index!==6)ctx.rotate(time*(index===7?.45:-.22));
        for(let spoke=0;spoke<8;spoke++){
          ctx.rotate(Math.PI/4);
          polygon(ctx,spoke%2?tint+'82':tint+'48',2,-3,11,-radius+8,-5,-radius+6,-3,-9);
        }
        oval(ctx,0,0,7,7,'#ffdb9a');ctx.restore();
      }
    }
  }else{
    const tower=span*.68+38;
    const lit=game.free||beacons===3, lamp=lit?'#ffd887':'#a6dce0';
    const roof=index===8?92:143;
    // A beam swings from the lantern room above the stepped masonry.
    const sweep=Math.sin(time*.35)*.29, y=roof+13;
    ctx.save();ctx.translate(tower,y);ctx.rotate(sweep);
    polygon(ctx,gradient(ctx,0,0,300,0,lamp+'45',lamp+'00'),0,-4,300,-61,300,12,0,4);ctx.restore();
    polygon(ctx,'#182039',tower-45,434,tower-32,roof+50,tower-24,roof+44,tower-20,roof+20,tower+20,roof+20,tower+25,roof+44,tower+33,roof+50,tower+47,434);
    box(ctx,tower-15,roof,30,22,'#132137');
    for(let pane=-1;pane<=1;pane++)box(ctx,tower+pane*9-3,roof+5,6,12,lamp);
    polygon(ctx,'#172139',tower-22,roof,tower,roof-30,tower+22,roof);
    lightWash(ctx,tower,y,lit?96:52,lamp);
    oval(ctx,tower,roof+63,19,19,'#b9aba1');oval(ctx,tower,roof+63,16,16,'#28344a');
    stroke(ctx,lamp,2,tower-8,roof+58,tower,roof+63,tower+2,roof+50);
    for(let row=0;row<7;row++)for(let col=-1;col<=1;col++){
      box(ctx,tower+col*13-2,roof+96+row*19,5,10,col+1<beacons||lit?'#ebba77':'#405269');
    }
    for(let x=Math.floor(left/96)*96-96;x<left+span;x+=96){
      const block=Math.abs(x/96), top=385-(block*37)%90;
      box(ctx,x,top,91,445-top,'#19253adc');box(ctx,x+9,top-7,68,7,'#202c42');
      for(let w=0;w<7;w++)for(let row=0;row<3;row++)if((block+w+row)%3)
        box(ctx,x+6+w*12,top+12+row*16,4,6,(block+w)%4<beacons?'#efc588ad':'#657b9480');
    }
  }
  ctx.restore();
}
function districtDepth(ctx,game,offset,span){
  const {level,room,index,time}=game,accent=room?.layout.tint||level.trim;
  const gap=room?250:index===4?200:310;
  for(let anchor=Math.floor((offset-180)/gap)*gap;anchor<offset+span+180;anchor+=gap){
    const x=anchor+118;
    if(index===0||room?.layout.kind==='climb'){
      stroke(ctx,'#0d171e',13,x-4,466,x,334,x-11,283);
      stroke(ctx,'#644738',6,x-2,461,x+2,335,x-9,285);
      stroke(ctx,'#241d25',3,x+3,431,x+5,349,x-1,321);
      polygon(ctx,gradient(ctx,x-23,263,x+17,297,'#ffeeac','#b96a33'),x-21,263,x+15,263,x+9,295,x-16,295);
      box(ctx,x-24,258,42,6,'#171d2e');lightWash(ctx,x-3,280,91,'#ffb75a');
    }else if(index===4){
      stroke(ctx,'#111c2a',12,x-45,467,x+95,172);stroke(ctx,'#857069',3,x-45,466,x+95,172);
      stroke(ctx,'#44475e',3,x,370,x,468);stroke(ctx,'#44475e',3,x+44,278,x+44,468);
      polygon(ctx,'#efaa63',x+44,301,x+44+Math.sin(time*1.35)*43,306,x+44,317);
    }else if([1,3,7].includes(index)){
      stroke(ctx,'#0b1323',17,x,465,x,310,x+83,310,x+83,258);
      stroke(ctx,accent+'72',8,x-2,463,x-2,308,x+81,308,x+81,258);
      for(const pos of [335,402])stroke(ctx,'#111d2f',5,x-10,pos,x+8,pos);
      lightWash(ctx,x+81,257,62,accent);oval(ctx,x+81,257,12,4,accent);
    }else if([2,5].includes(index)){
      box(ctx,x-25,265,53,89,gradient(ctx,x-25,265,x+28,353,'#393450','#12192b'));
      stroke(ctx,accent+'90',2,x-22,350,x-22,268,x+26,268);lightWash(ctx,x+2,302,72,accent);label(ctx,index===2?'МЯУ':'↑',x+2,311,accent,15);
    }else{
      box(ctx,x-13,260,26,201,gradient(ctx,x-13,0,x+13,0,'#17172d','#57516a'));box(ctx,x-20,259,40,8,'#a290a5');
      polygon(ctx,accent+'65',x,293,x+11,318,x,345,x-11,318);lightWash(ctx,x,319,66,accent);
    }
  }
}
function terrain(ctx,game,plank,offset,span){
  const x=platformX(plank,game.time),y=platformY(plank,game.time),end=x+plank.w;
  if(end<offset-20||x>offset+span+20)return;
  const accent=game.room?.layout.tint||(plank.fragile?'#ee99f2':game.level.trim),floor=plank.y===FLOOR,depth=floor?110:24;
  box(ctx,x,y+2,plank.w,depth,gradient(ctx,0,y,0,y+depth,game.level.land,'#090f20'));
  polygon(ctx,gradient(ctx,0,y-11,0,y+4,accent,game.level.land),x-8,y-9,end-8,y-9,end+2,y+2,x,y+2);
  polygon(ctx,'#060c1f6f',end-5,y+3,end+2,y+2,end+2,y+depth,end-5,y+depth-6);
  stroke(ctx,accent+'af',1.5,x+1,y+1,end-2,y+1);
  for(let tile=Math.max(3,18*Math.floor((offset-x)/18));tile<plank.w&&x+tile<offset+span+24;tile+=18){
    const grain=(tile*17)%11;
    stroke(ctx,'#020e205e',1.5,x+tile,y+5,x+tile+3,y+9+grain,x+tile+10,y+10+grain);
    box(ctx,x+tile+6,y+6+grain,5+grain,1,accent+'4f');
    if(floor&&tile%3===0){stroke(ctx,'#060e206c',2,x+tile,y+34,x+tile+31,y+30,x+tile+38,y+51);box(ctx,x+tile,y+52,3,3,accent+'34');}
  }
  if(plank.lift){stroke(ctx,'#596781a0',2,x+plank.w*.48,y+24,x+plank.w*.48,y+56);label(ctx,'↕',x+plank.w*.5,y+19,accent,15);}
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
  for(let stream=0;stream<(rising?8:10);stream++){
    const pos=(time*(rising?61:52)+stream*54)%(rising?195:zone.w);
    const x=rising?zone.x+12+(stream*19)%Math.max(14,zone.w-24):zone.x+(zone.force<0?zone.w-pos:pos);
    const y=rising?FLOOR-pos:zone.kind==='wind'?329+stream%4*20:FLOOR-4-(stream%4)*5;
    stroke(ctx,color+'82',rising?2.8:2,x,y,x+(rising?4:Math.sign(zone.force)*19),y-(rising?24:3));
  }
  if(rising)label(ctx,'↑',zone.x+zone.w*.5,FLOOR-12,color,21);
}
function marker(ctx,point,done,color){
  const y=point.y-26;
  box(ctx,point.x-4,y+10,8,16,'#1e2940');
  oval(ctx,point.x,y,21,18,'#111b32');oval(ctx,point.x,y,17,14,done?'#316b68':color+'45');
  label(ctx,done?'✓':point.mark,point.x,y+5,done?'#a5ffcd':color,19);
}
function sceneProp(ctx,x,y,kind){
  ctx.save();ctx.translate(x,y);
  oval(ctx,3,2,47,10,'#0609156e');
  const wood=gradient(ctx,-32,-53,30,-5,'#aa7854','#302036');
  const metal=gradient(ctx,-38,-64,33,-8,'#718697','#1d253d');
  if(kind==='tree'){
    polygon(ctx,wood,-48,0,-23,-15,-15,-40,-19,-112,-6,-123,15,-117,20,-42,32,-14,45,0,13,-8,2,-2,-11,-7);
    stroke(ctx,'#e0a2678c',2,-12,-12,-7,-43,-10,-92,-3,-111);stroke(ctx,'#342c3d',5,9,-14,7,-66,12,-101);
    for(let branch=0;branch<5;branch++)oval(ctx,-34+branch*17,-119+(branch%2)*12,35,23,branch%2?'#314e46':'#45624e');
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
function geometry(ctx,game,offset,span){
  const {level,room}=game,layout=room?.layout||game.layout,accent=room?.layout.tint||level.trim;
  interiorDepth(ctx,game,offset,span);
  nightLandmarks(ctx,game,offset,span);
  districtDepth(ctx,game,offset,span);
  for(const zone of layout.zones)zoneArt(ctx,zone,game.time);
  for(const plank of layout.platforms)if(!plank.fragile||game.boss?.phase!==2)terrain(ctx,game,plank,offset,span);
  if(room){
    arch(ctx,87,FLOOR,'#a8d2ed','↩');
    layout.nodes.forEach((point,index)=>marker(ctx,point,room.progress.includes(index)||room.ready||layout.kind==='plates'&&occupied(game,point.x),accent));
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
  for(const plate of layout.plates){box(ctx,plate-20,FLOOR-6,40,5,occupied(game,plate)?'#9cf3ba':'#edab69');label(ctx,'◆',plate,FLOOR-15,'#ffedb8',11);}
  layout.switches.forEach((point,index)=>marker(ctx,point,game.switchProgress.includes(index)||game.gate,'#ffda82'));
  if(!game.gate){box(ctx,layout.gate-7,203,14,FLOOR-203,gradient(ctx,layout.gate-7,0,layout.gate+7,0,'#222d41','#88727d'));for(let pos=212;pos<465;pos+=24)box(ctx,layout.gate-7,pos,14,4,'#f2ab687d');label(ctx,'◆',layout.gate,188,'#ffdb91',18);}
  stroke(ctx,'#eee5c8',3,1410,FLOOR,1410,FLOOR-59);polygon(ctx,game.checkpoint===1410?'#9cf3ba':'#f0b278',1410,FLOOR-59,1444,FLOOR-52,1410,FLOOR-39);
  arch(ctx,END,FLOOR,game.boss&&!game.boss.dead?'#8c789f':'#a0ffc9','→');
  for(const [text,x] of [['ВПЕРЁД →',165],['ФЛАЖОК',1410]])label(ctx,text,x,514,'#ffe1a3a7',13);
}
export function render(ctx,game,width,height){
  const stacked=game.count===2&&height>width*.88;
  const paneW=game.count===2&&!stacked?width/2:width,paneH=stacked?height/2:height;
  for(const [idx,player] of game.players.entries()){
    const left=stacked?0:paneW*idx,top=stacked?paneH*idx:0;
    const scale=Math.min(paneH/555,paneW/(game.count===2?375:435)), span=paneW/scale, vertical=paneH/scale;
    const offset=Math.max(0,Math.min((game.room?750:END+105)-span,player.x-span*.46)), dy=(vertical-535)*.63;
    ctx.save();ctx.beginPath();ctx.rect(left,top,paneW,paneH);ctx.clip();box(ctx,left,top,paneW,paneH,game.level.sky);ctx.translate(left,top);ctx.scale(scale,scale);ctx.translate(0,dy);scenery(ctx,game,span,offset);ctx.translate(-offset,0);
    geometry(ctx,game,offset,span);if(!game.room)bossDraw(ctx,game);
    if(!game.room)for(const shot of game.shots){if(shot.warning>0){if(['slam','rain'].includes(shot.kind)){box(ctx,shot.x-13,208,26,262,'#f39ac337');label(ctx,'!',shot.x,200,'#ffb1c9',22);}else oval(ctx,shot.x,shot.y,21,15,'#ffbf856d');continue;}const color=shot.friendly?'#a7f7fa':shot.kind==='arc'?'#ffbe83':'#f594e9';oval(ctx,shot.x,shot.y,shot.kind==='wave'?26:14,shot.kind==='slam'?24:12,color+'54');oval(ctx,shot.x,shot.y,shot.kind==='wave'?19:8,8,color);}
    for(const other of game.players){ctx.save();ctx.globalAlpha=other.hp?other.inv>0?.69:1:.44;oval(ctx,other.x,other.y+3,32,8,'#050b2166');oval(ctx,other.x,other.y+1,21,4,'#050a18a8');if(other.dash>.09||game.save.skins[other.id]===8&&other.vx)for(let index=0;index<5;index++)oval(ctx,other.x-other.face*(28+index*8),other.y-14-index*3,7-index,4,['#ff7899','#ffd77b','#8af0b5','#7bdfff','#bd95ff'][index]);cat(ctx,other.x,other.y,.93,game.save.skins[other.id],other.face,other.vx&&other.grounded?game.time*16:0);if(other.hit>.16){ctx.strokeStyle='#ffe9a8';ctx.lineWidth=4;ctx.beginPath();ctx.arc(other.x+other.face*26,other.y-23,25,other.face===1?-1:2,other.face===1?1:4);ctx.stroke();}ctx.restore();if(game.count===2)label(ctx,other.hp?`${other.id+1}P`:'♡',other.x,other.y-70,other.id?'#a9edff':'#ffdb82',14);}
    for(const particle of game.particles){ctx.globalAlpha=Math.min(1,particle.life*2);oval(ctx,particle.x,particle.y,3,3,particle.color);}ctx.globalAlpha=1;ctx.restore();
  }
  if(game.count===2){box(ctx,stacked?0:width/2-1,stacked?height/2-1:0,stacked?width:2,stacked?2:height,'#ffe1a8');}
}






