const ref=(path)=>{const image=new Image();image.src=path;return image;};
const costumeArt=ref('img/heroes.png');
const districtArt=ref('img/city-lights.png');
const coverUrl=getComputedStyle(document.documentElement).getPropertyValue('--park-cover').trim();
const parkArt=ref(coverUrl.slice(5,-2));
export function whenCostumesReady(callback){
  for(const image of [costumeArt,parkArt]){
    if(!image.complete)image.addEventListener('load',callback,{once:true});
  }
  if(costumeArt.complete&&parkArt.complete)callback();
}

// Trace the ears, cheeks and scarves once in the cover's native coordinates.
const parkHeads=[
  {x:436,y:414,size:274,path:'M437 598 Q437 570 445 550 L439 556 Q440 505 466 490 Q487 405 505 416 L540 444 Q570 430 608 458 L624 463 Q660 432 665 456 L672 476 L696 502 L692 520 Q701 532 696 539 Q723 604 674 645 Q695 671 670 681 L658 716 Q580 620 442 646Z'},
  {x:742,y:575,size:211,path:'M749 640 Q736 568 756 580 L800 600 Q845 580 887 600 Q912 580 913 617 Q945 651 933 681 L953 730 Q882 693 749 715 Q738 672 749 640Z'}
];
function parkHead(skin){
  const head=parkHeads[skin];
  if(!head.canvas){
    const canvas=document.createElement('canvas');
    canvas.width=head.size;
    canvas.height=310;
    const ctx=canvas.getContext('2d');
    ctx.translate(-head.x,-head.y);
    ctx.clip(new Path2D(head.path));
    ctx.drawImage(parkArt,0,0);
    head.canvas=canvas;
  }
  return head.canvas;
}

function packCannon(ctx,skin,shot){
  const glow=skin?'#69fff4':'#ffb949';
  ctx.save();
  ctx.translate(4-Math.max(0,shot-.12)*28,-36);
  ctx.scale(.86,.82);
  ctx.lineJoin='round';
  costumeShape(ctx,'M-27 -9 L-19 -15 H-8 L-4 -9 V8 H-27Z',fabric(ctx,-15,8,'#ce8340','#582f28'),2);
  costumeShape(ctx,'M-23 -5 H22 V5 H-23Z',fabric(ctx,-5,5,'#c4e9ff','#35283e'),2);
  costumeShape(ctx,'M-30 -6 L-25 -10 H-10 L-5 -6 V6 L-10 10 H-25 L-30 6Z',fabric(ctx,-10,10,'#647491','#231b35'),2);
  for(const x of [-18,0,17]){
    ctx.save();
    ctx.translate(x,0);
    if(x===-18){
      costumeShape(ctx,'M-7 0 A7 7 0 1 1 7 0 A7 7 0 1 1 -7 0',glow,2,'#b37640');
      costumeShape(ctx,'M0 -6 L2 -2 L6 0 L2 2 L0 6 L-2 2 L-6 0 L-2 -2Z','#fff');
    }else{
      costumeShape(ctx,'M-3 -7 H6 V7 H-3Z',fabric(ctx,-7,7,'#ffd680','#96502c'),1.8);
      ctx.fillStyle=glow;
      ctx.fillRect(-1,-5,2,10);
    }
    ctx.restore();
  }
  if(shot>.12){
    costumeShape(ctx,'M24 0 L30 -10 L31 -4 L43 0 L31 4 L30 10Z','#fffad6',2,glow);
  }
  ctx.restore();
}

function parkCat(ctx,skin,stride,movement,gear,shot){
  const fur=skin?'#fff5ee':'#ffae54',stripe=skin?'#a29bbb':'#ae4823';
  const shade=skin?'#736488':'#81301b';
  if(!gear){
    ctx.save();
    ctx.translate(-23,-19);
    ctx.rotate(.17*Math.sin(movement));
    costumeShape(ctx,'M4 3 C-26 13 -25 -18 -14 -15 C-7 -12 -20 -6 3 -6Z',fabric(ctx,-14,7,fur,shade),1.2);
    costumeShape(ctx,'M-19 -4 L-12 -6 L-10 -2 L-18 1Z',stripe);
    ctx.restore();
  }
  for(const far of [true,false]){
    if(!far&&!gear){
      costumeShape(ctx,'M-28 -21 Q-28 -39 -3 -41 Q29 -45 24 -21 Q19 -6 -11 -10 Q-26 -9 -28 -21Z',fabric(ctx,-29,-8,fur,shade),1.4);
      costumeShape(ctx,'M-18 -29 L-15 -16 L-10 -29 M-8 -30 L-4 -19 L0 -30',stripe);
    }
    for(const front of [false,true]){
      const step=stride*(front?1:-1)*(far?-1:1);
      ctx.save();
      ctx.translate((front?14:-19)+(far?9:0),-19);
      ctx.rotate(step*.43);
      ctx.translate(0,-Math.max(0,step)*3);
      if(!gear){
        costumeShape(ctx,'M-8 0 Q-6 -9 6 -6 Q9 -4 5 10 Q14 18 5 19 H-5 Q-10 18 -7 11Z',fabric(ctx,-3,19,far?shade:stripe,far?stripe:fur),1);
        costumeShape(ctx,'M-7 4 Q-2 6 5 5 Q0 9 -7 8Z',shade);
        if(!far){
          costumeShape(ctx,'M-6 14 Q0 9 6 13 Q11 17 4 18 H-4 Q-8 18 -6 14Z',fabric(ctx,12,19,'#fff6dc',fur));
          costumeShape(ctx,'M-2 18 Q-3 15 0 15 M3 18 Q2 15 4 15','transparent',.7,shade);
        }
      }else if(gear.shoes){
        ctx.translate(0,19);
        ctx.scale(.3,.3);
        paintSneaker(ctx,60);
      }
      ctx.restore();
    }
  }
  if(gear){
    ctx.scale(.2,.2);
    outfitDetails(ctx,gear,skin?[[83,-308,135,-301],[95,-238],null,null,[65,-342,0]]:[[85,-280,140,-266],[94,-211],null,null,[62,-337,0]]);
  }else{
    const head=parkHead(skin);
    const scarf=skin?'#12515d':'#af2424';
    costumeShape(ctx,'M-12 -37 Q-8 -55 18 -52 Q32 -50 24 -26 L19 -30 L11 -27Z',scarf);
    ctx.save();
    ctx.translate(11,-49);
    ctx.rotate(.035*Math.sin(movement));
    ctx.drawImage(head,-22,-27,48,48*head.height/head.width);
    ctx.restore();
    packCannon(ctx,skin,shot);
  }
}
// Atlas bounds and the horizontal pivot between the paws (tails are asymmetric).
const costumes=[
  [0,0,320,312,225], [350,0,641,312,519], [650,0,982,312,826],
  [985,0,1255,312,1160], [1266,0,1619,312,1506],
  [9,316,311,638,204], [319,316,650,638,517], [655,316,950,638,827],
  [965,316,1284,638,1155], [1295,316,1619,638,1500],
  [0,645,303,971,203], [326,645,615,971,514],
  [620,645,951,971,855], [965,645,1270,971,1170]
];
// Coordinates in heroes.png: eyes, collar, left/right soles and hat brim or brooch.
const costumeAnchors=[
  [[234,108,282,110],[230,168],[177,308,52],[267,306,61],[212,63,-.12]],
  [[540,104,584,104],[550,184],[477,309,56],[562,308,68],[510,54,-.06]],
  [[841,111,886,109],[854,183],[794,309,53],[875,306,60],[803,51,0,true]],
  [[1164,110,1216,112],[1176,180],[1103,309,52],[1198,306,66],[1149,56,.09]],
  [[1514,105,1563,105],[1514,170],[1462,308,54],[1554,307,64],[1490,60,.08]],
  [[221,432,267,433],[231,502],[157,634,55],[253,632,68],[238,377,0,true]],
  [[549,431,597,431],[558,499],[484,634,49],[571,630,58],[520,382,-.07]],
  [[861,434,906,434],[868,500],[798,634,55],[881,630,65],[826,383,-.1]],
  [[1162,432,1209,431],[1170,496],[1109,634,53],[1200,631,63],[1150,381,.08]],
  [[1492,434,1547,435],[1521,508],[1459,635,49],[1534,632,57],[1490,369,0,true]],
  [[214,748,261,749],[208,813],[135,963,65],[251,962,74],[190,706,-.12]],
  [[536,747,582,748],[532,813],[456,963,65],[572,961,74],[509,706,-.12]],
  [[865,750,910,752],[874,827],[792,965,57],[892,962,73],[835,707,.12]],
  [[1175,754,1222,754],[1189,829],[1109,964,54],[1202,961,64],[1157,706,.09]]
];
export function paintCostume(ctx,x,y,height,skin,face=1,movement=0,stride=0,gear=null,shot=0){
  if((skin===0||skin===1)&&parkArt.naturalWidth){
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(face*height/74,height/74*(1-.018*Math.sin(movement)));
    parkCat(ctx,skin,stride,movement,gear,shot);
    ctx.restore();
    return true;
  }
  if(!costumes[skin]||!costumeArt.naturalWidth)return false;
  const [left,top,right,bottom,pivot]=costumes[skin];
  const tall=bottom-top,scale=height/tall,stretch=Math.sin(movement)*.026;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(face*scale*(1+stretch),scale*(1-stretch));
  const cuff=Math.floor(tall*.82);
  if(gear){
    ctx.save();
    ctx.translate(-pivot,-bottom);
    outfitDetails(ctx,gear,costumeAnchors[skin]);
    ctx.restore();
  }else ctx.drawImage(costumeArt,left,top,right-left,cuff,left-pivot,-tall,right-left,cuff);
  const feet=tall-cuff;
  for(const [start,end,step,foot] of [[left,pivot,stride,2],[pivot,right,-stride,3]]){
    if(gear&&!gear.shoes)break;
    ctx.save();
    ctx.translate(0,-feet);
    ctx.transform(1,0,step*.15,1-Math.max(0,step*.28),0,0);
    if(gear){
      const [soleX,soleY,width]=costumeAnchors[skin][foot];
      ctx.translate(soleX-pivot,soleY-top-cuff);
      paintSneaker(ctx,width);
    }else ctx.drawImage(costumeArt,start,top+cuff,end-start,feet,start-pivot,0,end-start,feet);
    ctx.restore();
  }
  ctx.restore();
  return true;
}
function costumeShape(ctx,path,fill,width=0,ink='#2e193f'){
  const shape=new Path2D(path);
  ctx.fillStyle=fill;
  ctx.fill(shape);
  if(width){
    ctx.strokeStyle=ink;
    ctx.lineWidth=width;
    ctx.stroke(shape);
  }
}
function fabric(ctx,top,bottom,light,dark){
  const fill=ctx.createLinearGradient(0,top,0,bottom);
  fill.addColorStop(0,light);
  fill.addColorStop(1,dark);
  return fill;
}
function paintSneaker(ctx,width){
  ctx.scale(width/60,1);
  costumeShape(ctx,'M-31 -5 Q-34 -40 -18 -39 L4 -36 Q6 -29 21 -27 Q35 -24 32 -4 Q4 4 -31 -5Z',fabric(ctx,-40,-7,'#ff815e','#bc1236'),4);
  costumeShape(ctx,'M-32 -11 Q0 -6 33 -12 L33 -3 Q7 3 -32 -2Z','#fff2da',3);
  costumeShape(ctx,'M7 -10 Q13 -29 29 -21 Q32 -17 32 -12Z M-24 -28 L-3 -18 L-24 -21Z','#fff6ef');
  costumeShape(ctx,'M-4 -34 L2 -33 L-3 -25 L-9 -26Z M6 -29 L11 -27 L6 -21 L1 -22Z','#fff9ec');
}
function lunarHat(ctx,[x,y,tilt,brooch]){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(tilt);
  if(brooch){
    costumeShape(ctx,'M-25 0 A25 25 0 1 1 25 0 A25 25 0 1 1 -25 0',fabric(ctx,-22,22,'#bb7fee','#402272'),5,'#ffcb64');
  }else{
    costumeShape(ctx,'M-89 -10 Q-10 -30 88 -10 Q98 -6 87 5 Q15 34 -76 10 Q-104 1 -89 -10Z',fabric(ctx,-17,19,'#ebc8ff','#60309b'),5);
    costumeShape(ctx,'M-60 -3 C-58 -86 56 -85 60 -3 Q7 19 -60 -3Z',fabric(ctx,-65,8,'#daaaff','#482175'),5);
    costumeShape(ctx,'M-58 -24 Q-4 -9 58 -24 L60 -7 Q7 11 -60 -7Z',fabric(ctx,-24,0,'#ffcf64','#f06448'),3);
    costumeShape(ctx,'M-45 -32 Q-39 -53 -13 -54 Q-32 -48 -37 -32Z','#fff2f8');
    ctx.translate(23,-17);
  }
  costumeShape(ctx,'M5 -17 A18 18 0 1 0 16 8 A16 16 0 0 1 5 -17Z','#ffeb87',3,'#864831');
  costumeShape(ctx,'M11 -14 L14 -7 L21 -4 L14 -2 L11 5 L8 -2 L1 -4 L8 -7Z','#fffdeb');
  ctx.restore();
}
function outfitDetails(ctx,gear,[eyes,collar,,,hat]){
  ctx.lineJoin='round';
  if(gear.hat)lunarHat(ctx,hat);
  if(gear.glasses){
    const [x,y,farX,farY]=eyes;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(Math.atan2(farY-y,farX-x));
    ctx.scale((farX-x)/48,1);
    costumeShape(ctx,'M-63 -16 L-21 -10 L-22 -4 L-60 -9Z M19 -7 Q28 -12 39 -5 L39 1 Q27 -6 19 1Z','#ffabd9',3);
    for(const [center,radius] of [[0,23],[48,15]]){
      ctx.beginPath();
      ctx.ellipse(center,0,radius,21,0,0,2*Math.PI);
      ctx.fillStyle=fabric(ctx,-20,20,'#fdadee88','#60dcff41');
      ctx.fill();
      ctx.strokeStyle='#44204c';ctx.lineWidth=9;ctx.stroke();
      ctx.strokeStyle='#ff96da';ctx.lineWidth=4;ctx.stroke();
      ctx.save();
      ctx.translate(center-radius*.33,-8);
      costumeShape(ctx,'M0 -9 L3 -3 L10 0 L3 3 L0 10 L-3 3 L-10 0 L-3 -3Z','#fffced');
      ctx.restore();
    }
    ctx.restore();
  }
  if(gear.tie){
    ctx.save();
    ctx.translate(...collar);
    ctx.rotate(.07);
    for(const side of [-1,1]){
      ctx.save();
      ctx.scale(side,1);
      costumeShape(ctx,'M3 -6 Q42 -41 41 -10 Q49 34 22 17 L3 6Z',fabric(ctx,-20,22,'#a8ffe1','#16967f'),4);
      costumeShape(ctx,'M6 0 L29 -7 L19 0 L30 7Z','#137169');
      ctx.restore();
    }
    costumeShape(ctx,'M-9 -10 Q0 -16 9 -10 Q15 0 9 10 Q0 16 -9 10 Q-14 0 -9 -10Z',fabric(ctx,-9,9,'#dbfff9','#31b6a5'),4);
    ctx.restore();
  }
}
// Both cameras and the radio scene share one full-size painting.
let backdropCache;
function districtPainting(index){
  if(backdropCache?.index===index)return backdropCache.canvas;
  const canvas=document.createElement('canvas');
  canvas.width=2304;
  canvas.height=1296;
  const c=canvas.getContext('2d',{alpha:false});
  const w=districtArt.naturalWidth/3,h=districtArt.naturalHeight/3;
  c.imageSmoothingQuality='high';
  c.drawImage(districtArt,(index%3)*w+2,Math.floor(index/3)*h+2,w-4,h-4,0,0,canvas.width,canvas.height);
  // Recover local contrast after magnification, limiting halos around lamps.
  const frame=c.getImageData(0,0,canvas.width,canvas.height);
  const pixels=frame.data;
  const radius=4;
  const stride=canvas.width*radius;
  const light=new Uint8Array(canvas.width*canvas.height);
  for(let i=0;i<light.length;i++){
    const p=i*4;
    light[i]=(pixels[p]*3+pixels[p+1]*6+pixels[p+2])/10;
  }
  for(let i=stride;i<light.length-stride;i++){
    const x=i%canvas.width;
    if(x<radius||x>=canvas.width-radius)continue;
    const contrast=light[i]-(light[i-radius]+light[i+radius]+light[i-stride]+light[i+stride])*.25;
    const edge=Math.max(-20,Math.min(20,contrast*.82));
    const p=i*4;
    pixels[p]+=edge;
    pixels[p+1]+=edge;
    pixels[p+2]+=edge;
  }
  c.putImageData(frame,0,0);
  paintDistrictDetails(c,index);
  backdropCache={index,canvas};
  return canvas;
}

function paintDistrictDetails(c,index){
  let seed=171+index;
  const random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  c.save();
  c.scale(2,2);
  const line=(x,y,u,v,color,width=1)=>{
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  };
  function glint(x,y,r,color){
    const halo=c.createRadialGradient(x,y,0,x,y,r*5);
    halo.addColorStop(0,color+'c0');halo.addColorStop(1,color+'00');
    c.fillStyle=halo;c.fillRect(x-r*5,y-r*5,r*10,r*10);
    line(x-r*1.6,y,x+r*1.6,y,color,.7);
    line(x,y-r*2,x,y+r*2,'#fffada',.9);
  }
  if(index===0){
    // Trailing stems with paired, two-tone leaves and fine midribs.
    for(let i=0;i<34;i++){
      let x=random()*1152,y=-8;
      const length=3+Math.floor(random()*10);
      for(let j=0;j<length;j++){
        const next=x+Math.sin(j*.55+i)*4;
        line(x,y,next,y+10,'#173b32',1.8);
        x=next;y+=10;
        c.save();c.translate(x,y);c.rotate((j%2?1:-1)*(.4+random()));
        c.scale(.45+random()*.72,1);
        c.fillStyle=j%3?'#154f39':'#227447';
        c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-11,5,-4,14,0,19);
        c.bezierCurveTo(2,12,10,5,0,0);c.fill();
        line(0,1,0,16,'#a5cf6399',.8);
        line(0,9,3,6,'#a5cf6388',.6);
        c.restore();
      }
    }
    for(let i=0;i<55;i++)glint(random()*1152,180+random()*390,random()*2.2,'#ffff94');
  }else if([1,2,4,5].includes(index)){
    const neon=index===2;
    const colors=neon?['#6decff','#ff84ce']:['#ffd674','#ffedba'];
    const sag=[0,58,98,0,112,68][index];
    for(let span=0;span<3;span++){
      const start=span*430-61;
      for(let row=0;row<2;row++){
        c.beginPath();c.moveTo(start,-20);
        c.quadraticCurveTo(start+215,2*sag+row*36,start+430,-20);
        c.lineWidth=row?2:1;c.strokeStyle='#15172acc';c.stroke();
      }
      for(let j=1;j<20;j++){
        const t=j/20,x=start+430*t,y=-20+4*t*(1-t)*(sag+28);
        line(x,y,x,y+7,'#1e2133',2);
        glint(x,y+9,1.8,colors[j%2]);
      }
    }
    if(index===5)for(let i=0;i<95;i++)glint(600+random()*520,random()*260,random(),'#dbebff');
  }else if(index===3){
    for(let i=0;i<340;i++){
      const x=random()*1152,y=443+random()*188;
      line(x,y,x+random()*36,y,'#b3ffea66',.5+random());
    }
    for(const x of [365,621,778]){
      for(let i=0;i<92;i++){
        const y=276+random()*186;
        const px=x+random()*94-47;
        line(px,y,px+random()*3,y+random()*20,'#cdffef55',.5+random());
      }
    }
  }else if(index===7){
    for(let i=0;i<370;i++){
      const x=805+(random()-.5)*760,y=95+random()*440;
      line(x,y,x+random()*4,y-random()*10,'#ffb64c9a',.6+random());
    }
  }else{
    const cx=index===6?561:796,cy=index===6?274:163;
    c.translate(cx,cy);
    const radius=index===6?242:194;
    for(let j=0;j<180;j++){
      c.rotate(Math.PI/90);
      line(0,radius,0,radius+(j%5?4:13),'#ffdf896e',j%5?.7:1.6);
      if(j%15===0)glint(0,radius+17,2.4,'#ffe99d');
    }
    for(let j=0;j<100;j++)glint(random()*1152-cx,random()*440-cy,random()*1.5,'#fff2bc');
  }
  c.restore();
}

export function paintBackdrop(ctx,index,width,offset,room,top,height){
  if(!districtArt.naturalWidth)return false;
  const painting=districtPainting(index);
  const w=painting.width,h=painting.height;
  const inside=room&&room.layout?.kind!=='arcade';
  const scale=Math.max(width/w,height/h)*(inside?1.32:1.1);
  const cropW=width/scale,cropH=height/scale;
  const pan=inside?.7:Math.min(.95,.12+offset/5100);
  ctx.drawImage(painting,(w-cropW)*pan,(h-cropH)*.46,cropW,cropH,0,top,width,height);
  return true;
}
