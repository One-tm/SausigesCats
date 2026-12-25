// Repeating material swatches in world pixels. Each camera shares the same canvases.
const surfaceKits = [
  ['masonry','#504037','#18283b','#fae491','#58bc81'],
  ['tile','#698684','#29474f','#d1b991','#ebbd69'],
  ['steel','#604657','#2c263d','#c68aa1','#eaa5d4'],
  ['brick','#51625b','#233938','#9e9580','#7fb7a6'],
  ['timber','#80624c','#332d36','#c49b70','#bc9271'],
  ['brick','#77574f','#343745','#ba8f72','#a0acb6'],
  ['marble','#978477','#4b4455','#e6cda7','#d8af67'],
  ['steel','#805949','#39313b','#c89670','#dfac60'],
  ['marble','#675576','#29233d','#ad94bc','#caa0ed']
];
const materialSwatches = new Map();

function surfaceSwatch(index){
  if(materialSwatches.has(index))return materialSwatches.get(index);
  const [kind,body,shadow,light,trim]=surfaceKits[index];
  const tile=document.createElement('canvas');
  const w=192,h=120;tile.width=w*2;tile.height=h*2;
  const c=tile.getContext('2d');c.scale(2,2);
  let seed=index+19;
  const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const face=c.createLinearGradient(0,0,0,h);face.addColorStop(0,body);face.addColorStop(1,shadow);
  c.fillStyle=face;c.fillRect(0,0,w,h);
  const line=(color,width,x,y,x2,y2)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();};
  if(['masonry','tile','brick'].includes(kind)){
    const bw=kind==='tile'?24:48,bh=kind==='masonry'?21:15;
    for(let row=0;row<9;row++)for(let x=-(row%2)*bw/2;x<w;x+=bw){
      const y=8+row*bh;
      c.fillStyle=noise()<.5?'#edf2dc13':'#101a301d';c.fillRect(x+1,y+2,bw-2,bh-3);
      line(shadow,2,x,y,x+bw,y);line(shadow,1.5,x,y,x,y+bh);
      line(light+'83',1,x+2,y+2,x+bw-3,y+2);
      if(kind!=='tile'&&noise()<.65)line(shadow+'ad',.8,x+bw*.6,y+1,x+bw*.7,y+6);
    }
  }else if(kind==='timber'){
    for(let y=9;y<h;y+=16){line(shadow,2,0,y,w,y);line(light+'88',1,0,y+2,w,y+2);}
    for(let i=0;i<95;i++){
      const x=noise()*w,y=10+noise()*h;c.strokeStyle=i%2?shadow+'aa':light+'68';c.lineWidth=.7;
      c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+7,y-2,x+14,y+3,x+25,y);c.stroke();
    }
  }else if(kind==='steel'){
    for(let x=0;x<w;x+=48){
      c.fillStyle=shadow;c.fillRect(x+2,13,40,31);
      for(let y=16;y<42;y+=5){line(body,2,x+5,y,x+38,y);line(light+'70',.8,x+5,y-1,x+38,y-1);}
      line(light+'85',2,x+46,8,x+46,h);
      for(let y=14;y<h;y+=28){c.fillStyle=shadow;c.fillRect(x+43,y,5,5);c.fillStyle=light;c.fillRect(x+44,y,3,2);}
    }
  }else{
    for(let i=0;i<35;i++){const x=noise()*w,y=noise()*h;c.strokeStyle=light+'42';c.lineWidth=.6+noise();c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+8,y-5,x+15,y+6,x+36,y-12);c.stroke();}
    for(let x=0;x<w;x+=48){line(shadow,2,x,0,x,h);line(light+'70',1,x+2,0,x+2,h);}
    for(let x=12;x<w;x+=24){c.save();c.translate(x,19);c.rotate(Math.PI/4);c.strokeStyle=trim;c.strokeRect(-3,-3,6,6);c.restore();}
  }
  for(let i=0;i<1400;i++){c.fillStyle=i%2?'#fff5d810':'#0c12201f';c.fillRect(noise()*w,noise()*h,.5+noise()*2,.7);}
  // Capstones, moss and tactile edging distinguish the landing surface.
  c.fillStyle=light;c.fillRect(0,0,w,4);c.fillStyle=trim;c.fillRect(0,4,w,2);
  for(let x=0;x<w;x+=12){
    c.fillStyle=shadow;c.fillRect(x,0,1,4);
    if(index===0||index===3){c.fillStyle=trim;const k=noise()*11;c.beginPath();c.moveTo(x,2);c.quadraticCurveTo(x+5,17+k,x+11,3);c.fill();}
    if(index===1){c.fillStyle=shadow;c.fillRect(x+4,1,2,2);}
  }
  if(index===0){
    for(let i=0;i<80;i++){
      const x=noise()*w,y=5+noise()*6;
      c.fillStyle=i%3?'#257769':'#4a9860';
      c.beginPath();c.ellipse(x,y,5,4+noise()*7,noise()-.5,0,Math.PI*2);c.fill();
      line(i%4?'#b8da60':'#fbe58c',1.5,x,y-4,x+noise()*6-3,noise()*3);
    }
    for(let x=5;x<w;x+=34){
      c.strokeStyle='#1b3d3c';c.lineWidth=4;
      c.beginPath();c.moveTo(x,7);c.bezierCurveTo(x-6,29,x+21,35,x+14,58);c.stroke();
      line('#217a68',2,x,7,x+7,27);
      for(let leaf=1;leaf<=5;leaf++){
        c.fillStyle=leaf%2?'#51a45a':'#24634d';
        c.beginPath();c.ellipse(x+leaf*2.7,leaf*7+6,3,7,leaf%2?-.7:.75,0,Math.PI*2);c.fill();
      }
    }
  }
  materialSwatches.set(index,tile);return tile;
}
export function paintSurface(ctx,index,x,y,width,depth,left,right){
  const swatch=surfaceSwatch(index),start=Math.max(0,Math.floor((left-x)/192)*192);
  for(let dx=start;dx<width&&x+dx<right;dx+=192){
    const run=Math.min(192,width-dx);
    ctx.drawImage(swatch,0,0,run*2,depth*2,x+dx,y,run,depth);
  }
}
