import {PAW_TIME,PARRY_TIME,pawMotion} from './combat.js';

const pawOutline='#311d39';

function pawOval(ctx,x,y,rx,ry,fill,border=0){
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  ctx.fillStyle=fill;
  ctx.fill();
  if(border){
    ctx.strokeStyle=pawOutline;
    ctx.lineWidth=border;
    ctx.stroke();
  }
}

function impactStar(ctx,age,color){
  if(age>=.16)return;
  ctx.save();
  ctx.translate(12,0);
  ctx.globalAlpha*=1-age/.16;
  ctx.rotate(age*1.6);
  ctx.beginPath();
  for(let i=0;i<20;i++){
    const radius=(i%2?13:i%4?23:33)*(1+age*2);
    ctx.lineTo(Math.cos(i*Math.PI/10)*radius,Math.sin(i*Math.PI/10)*radius);
  }
  ctx.closePath();
  ctx.strokeStyle=color;
  ctx.lineWidth=4;
  ctx.stroke();
  ctx.fillStyle='#fffee3';
  ctx.fill();
  ctx.restore();
}

export function drawPaw(ctx,player,skin){
  if(!player.hp||!player.hit||player.grip!=null)return;
  const age=PAW_TIME-player.hit;
  const extension=pawMotion(player);
  const sweep=player.uppercut?-1:1;
  const x=17+31*extension;
  const y=-25+sweep*extension*(Math.min(1,age/PARRY_TIME)*26-19);
  const light=player.id?'#71fff1':'#ffd661';
  ctx.save();
  ctx.translate(player.x,player.y);
  ctx.scale(player.pawFace,1);
  ctx.globalAlpha*=Math.min(1,player.hit/.09);
  ctx.lineCap='round';
  if(extension>.1){
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(extension,sweep*extension);
    ctx.globalAlpha*=extension;
    for(let i=0;i<3;i++){
      ctx.beginPath();
      ctx.moveTo(-33,-39+i*8);
      ctx.quadraticCurveTo(10+i*5,-31+i*5,13+i*5,6);
      ctx.quadraticCurveTo(6+i*5,-24+i*5,-33,-39+i*8);
      ctx.fillStyle=i===1?'#fffce5':light;
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(6,-26);
  ctx.quadraticCurveTo(19,-23+sweep*6,x,y);
  ctx.lineWidth=14;
  ctx.strokeStyle=pawOutline;
  ctx.stroke();
  ctx.lineWidth=9;
  ctx.strokeStyle=skin[1];
  ctx.stroke();
  ctx.translate(x,y);
  if(player.pawImpact)impactStar(ctx,player.pawImpact-player.hit,light);
  ctx.rotate(-sweep*extension*.45);
  const size=.64+.5*extension;
  ctx.scale(size,size);
  pawOval(ctx,-8,2,6,10,skin[2],2);
  pawOval(ctx,0,1,11,11,skin[1],2.5);
  for(const [dx,dy] of [[-5,-8],[2,-10],[8,-6],[10,1]]){
    pawOval(ctx,dx,dy,4.7,5.2,'#fff2dc',1.8);
    pawOval(ctx,dx,dy,2.4,2.9,'#ff9695');
  }
  pawOval(ctx,1,3,5.8,4.6,'#ffd9c6');
  pawOval(ctx,1,3,4.8,3.8,'#ee707e');
  ctx.restore();
}
