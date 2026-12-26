const bossMaterials={
  fur:['#e8bd95','#ad7555','#49313a'], gray:['#c0aba7','#767580','#32262d'], cream:['#ffe9c3','#b7a297','#5a4855'],
  leather:['#a8674a','#684035','#352634'], cloth:['#a9d8e6','#3c729b','#182b4f'], dark:['#6a577f','#3a2f51','#181323'],
  steel:['#dbebed','#76849a','#2e3449'], stone:['#e3bf91','#947467','#443947'], bronze:['#ffd786','#b18152','#664352'],
  green:['#adc78b','#547755','#263f3e'], pale:['#edede4','#94b9d1','#495c84'], lilac:['#c6a9ec','#796091','#3b305c'],
  red:['#e99072','#a95146','#562b34']
};
const bossPaths=new Map();
function bossPath(data){
  if(!bossPaths.has(data))bossPaths.set(data,new Path2D(data));
  return bossPaths.get(data);
}
function bossSurface(ctx,data,material,left,top,right,bottom,texture=0){
  const [light,mid,dark]=bossMaterials[material], path=bossPath(data);
  const fill=ctx.createLinearGradient(left,top,right,bottom);
  fill.addColorStop(0,light);fill.addColorStop(.42,mid);fill.addColorStop(1,dark);
  ctx.fillStyle=fill;ctx.fill(path);ctx.lineJoin='round';ctx.strokeStyle=dark;ctx.lineWidth=1.5;ctx.stroke(path);
  if(texture){
    ctx.save();ctx.clip(path);ctx.fillStyle=light;ctx.globalAlpha*=.25;
    for(let index=0;index<texture;index++){
      const x=Math.min(left,right)+((index*79)%101)/101*Math.abs(right-left);
      const y=top+((index*37)%109)/109*(bottom-top);
      ctx.fillRect(x,y,1+index%4,.65+index%3*.55);
    }
    ctx.restore();
  }
}
function bossDetail(ctx,data,color,width=1.6){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke(bossPath(data));
}
function bossOrb(ctx,x,y,radius,color,light='#fff9ce'){
  const fill=ctx.createRadialGradient(x-radius*.3,y-radius*.4,0,x,y,radius);
  fill.addColorStop(0,light);fill.addColorStop(.42,color);fill.addColorStop(1,'#271d32');
  ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
}
const bossSilhouettes={
  arc(ctx,time){
    bossSurface(ctx,'M20 -28 Q62 -18 88 -51 Q99 -53 98 -39 Q77 3 28 -4 Z','gray',24,-50,98,-2,25);
    bossDetail(ctx,'M43 -13 Q36 -19 44 -26 M63 -23 Q58 -28 61 -33 M80 -35 Q74 -40 76 -42','#322633',6);
    bossSurface(ctx,'M-23 -66 Q10 -75 32 -55 Q50 -40 37 -9 Q22 3 -32 -3 Q-45 -15 -34 -44 Z','cream',-31,-65,38,-2,29);
    bossDetail(ctx,'M-9 -61 Q5 -40 7 -6 M-31 -32 Q-21 -23 -12 -32 M15 -36 L20 -37 M16 -25 L21 -26 M16 -14 L21 -15','#71505b',2);
    bossSurface(ctx,'M-45 -73 Q-53 -90 -44 -100 Q-34 -107 -23 -92 Q-3 -102 12 -94 Q32 -108 35 -93 L27 -75 Q30 -52 8 -49 Q-9 -42 -30 -54 Q-54 -55 -55 -64 Z','gray',-44,-102,28,-48,42);
    bossSurface(ctx,'M-49 -74 Q-30 -84 -17 -76 Q-1 -85 23 -78 Q17 -56 -10 -60 L-18 -64 Q-37 -56 -49 -74 Z','dark',-48,-80,23,-59);
    bossSurface(ctx,'M-56 -64 L-28 -73 Q-14 -71 -17 -60 Q-23 -50 -46 -54 Z','cream',-56,-74,-19,-54);
    bossOrb(ctx,-35,-73,4,'#c38f5b');bossOrb(ctx,1,-73,4,'#c38f5b');bossOrb(ctx,-54,-64,6,'#544352');
    bossSurface(ctx,'M-40 -95 L-44 -106 Q-54 -125 -35 -127 Q-25 -145 -7 -134 Q11 -143 19 -127 Q37 -123 25 -109 L23 -97 Q-9 -101 -40 -95 Z','cream',-47,-137,25,-95);
    bossDetail(ctx,'M-39 -103 Q-7 -111 24 -106','#875f62',2);
    ctx.save();ctx.translate(-34,-37);ctx.rotate(-.08+Math.sin(time*5)*.11);
    bossSurface(ctx,'M2 -9 Q-11 -7 -32 -15 Q-46 -17 -55 -7 Q-31 6 -4 5 Z','gray',-53,-17,2,7,17);
    bossDetail(ctx,'M-45 -4 Q-25 3 -10 -4 M-52 -3 L-73 -24','#b88761',3);ctx.restore();
  },
  beam(ctx,time){
    bossSurface(ctx,'M19 -24 Q66 -30 80 -10 Q85 0 102 -4 Q107 1 101 5 Q76 12 63 -7 Q52 -16 29 -12 Z','bronze',23,-25,105,6);
    for(const x of [-21,22]){ctx.save();ctx.translate(x,0);bossSurface(ctx,'M-20 -39 L17 -38 L23 -13 L15 -2 L-22 -2 L-30 -11 Z','steel',-27,-40,24,0);bossOrb(ctx,-8,-14,10,'#7f879f');bossOrb(ctx,12,-14,10,'#7f879f');ctx.restore();}
    bossSurface(ctx,'M-23 -71 Q-4 -87 28 -70 L45 -48 L27 -20 L-25 -20 L-48 -40 Z','steel',-37,-74,42,-20,42);
    bossDetail(ctx,'M-39 -40 L-15 -57 L26 -56 L42 -43 M-21 -25 L22 -25 M25 -58 L33 -44 L30 -33','#3e4056',3);
    bossSurface(ctx,'M-43 -91 Q-44 -115 -32 -121 Q-22 -122 -16 -101 L12 -105 Q13 -129 26 -126 Q41 -122 31 -98 L38 -74 L11 -60 L-31 -65 L-64 -77 Z','steel',-49,-121,34,-64,35);
    bossSurface(ctx,'M-50 -86 L-23 -93 L21 -91 L27 -82 L14 -72 L-34 -74 Z','dark',-50,-93,27,-73);
    bossOrb(ctx,-29,-83,5,'#ee694b');bossOrb(ctx,10,-82,5,'#ee694b');bossOrb(ctx,-61,-78,5,'#e99866');
    bossDetail(ctx,'M-19 -47 L-14 -42 L-7 -52 L-1 -37 L5 -45 L19 -45',Math.sin(time*9)>.3?'#ffe9a7':'#9ae8df',3);
  },
  rain(ctx,time){
    const flap=Math.sin(time*9)*.29;
    ctx.save();ctx.rotate(flap);bossSurface(ctx,'M5 -48 Q37 -98 84 -107 Q98 -100 82 -82 L100 -84 Q92 -65 70 -61 L88 -61 Q75 -43 42 -35 L17 -21 Z','pale',12,-106,96,-22,35);bossDetail(ctx,'M21 -44 Q59 -81 82 -91 M35 -41 Q60 -61 83 -72 M48 -39 L70 -52','#574c75',2);ctx.restore();
    bossSurface(ctx,'M17 -35 L66 -34 L81 -17 L74 -10 L36 -18 L8 -14 Z','dark',20,-36,78,-10);
    bossSurface(ctx,'M-37 -68 Q-47 -96 -25 -104 Q-3 -108 4 -80 Q44 -66 43 -43 Q44 -14 5 -10 Q-37 -6 -46 -42 Z','pale',-41,-103,40,-9,45);
    bossSurface(ctx,'M-39 -59 Q-18 -79 -4 -69 L14 -35 Q0 -11 -28 -22 Q-44 -40 -39 -59 Z','lilac',-38,-73,12,-23);
    bossSurface(ctx,'M-48 -87 L-69 -75 L-46 -72 L-32 -81 Z','bronze',-67,-86,-34,-72);
    bossOrb(ctx,-30,-90,5,'#cf7440');bossDetail(ctx,'M-22 -11 L-27 -1 L-38 -1 M8 -11 L5 0 L-7 0','#a06554',3);
    bossSurface(ctx,'M-40 -103 L-47 -122 L-30 -116 L-21 -133 L-10 -118 L3 -123 L0 -104 Z','bronze',-44,-131,4,-105);
  },
  wave(ctx,time){
    bossSurface(ctx,'M23 -39 Q74 -51 109 -79 Q104 -46 79 -27 Q58 -7 18 -13 Z','green',30,-78,107,-13,36);
    bossSurface(ctx,'M-42 -53 Q-17 -74 22 -61 Q60 -53 63 -29 Q57 -4 11 -7 L-48 -14 Z','green',-42,-66,64,-6,57);
    for(const x of [-17,1,19,37,55,72])bossDetail(ctx,`M${x} ${-55+Math.abs(x-10)*.18} l7 -8 l10 5`,'#9baf7b',3);
    bossSurface(ctx,'M-11 -44 Q-12 -14 -42 -7 L-53 -10 L-49 -20 L-28 -47 Z M45 -31 Q48 -13 26 -1 L14 -2 L15 -10 L28 -37 Z','green',-51,-48,49,-2,31);
    const opening=Math.sin(time*4)*2+3;
    ctx.save();ctx.translate(0,opening);bossSurface(ctx,'M-91 -48 Q-67 -43 -27 -50 L-19 -39 Q-49 -26 -87 -35 Z','cream',-92,-48,-19,-32);ctx.restore();
    bossSurface(ctx,'M-96 -55 Q-88 -63 -55 -61 L-42 -75 Q-29 -84 -19 -70 Q0 -64 -10 -48 Q-51 -41 -97 -46 Z','green',-94,-77,-10,-44,50);
    bossOrb(ctx,-35,-69,5,'#dfba55');bossDetail(ctx,'M-88 -54 L-83 -55 M-74 -55 L-69 -56','#3a463a',2);
    bossDetail(ctx,'M-87 -47 l3 5 M-74 -47 l2 6 M-60 -47 l2 5 M-47 -47 l2 6 M-33 -49 l2 5','#fff2c5',2.4);
  },
  slam(ctx,time){
    const gait=Math.sin(time*10)*5;
    bossSurface(ctx,'M22 -62 Q56 -74 67 -49 Q71 -34 51 -24 L30 -14 L-20 -19 Q-32 -54 22 -62 Z','fur',-21,-67,66,-16,48);
    bossSurface(ctx,'M-12 -54 L2 -57 L25 -40 L48 -53 L54 -16 L9 -12 L-25 -33 Z','red',-17,-57,54,-13,25);
    ctx.save();ctx.translate(gait,0);bossSurface(ctx,'M-37 -34 L-15 -31 L-9 -5 Q-17 1 -42 -2 L-46 -10 Z M40 -38 Q62 -46 64 -26 L58 -4 L33 -2 L31 -10 Z','leather',-46,-42,63,-1);ctx.restore();
    bossSurface(ctx,'M-56 -85 Q-35 -101 -12 -94 L8 -84 L4 -58 L-14 -39 Q-38 -34 -61 -52 L-71 -68 Z','fur',-64,-99,5,-38,37);
    bossSurface(ctx,'M-13 -87 Q4 -98 15 -82 L10 -61 Q-2 -56 -11 -67 Z','leather',-12,-90,14,-62);
    bossSurface(ctx,'M-71 -67 Q-60 -77 -43 -70 Q-21 -78 -18 -60 Q-21 -46 -52 -47 Q-69 -50 -71 -67 Z','cream',-71,-75,-18,-47);
    bossOrb(ctx,-67,-66,7,'#705263');bossOrb(ctx,-44,-80,4,'#b57644');bossOrb(ctx,-23,-78,4,'#b57644');
    bossSurface(ctx,'M-65 -88 Q-62 -122 -32 -125 Q-7 -127 5 -102 L10 -92 L-72 -83 L-78 -87 Z','bronze',-73,-124,9,-83,20);
    bossDetail(ctx,'M-43 -111 Q-38 -119 -27 -120 M-70 -89 L6 -98 M-61 -59 Q-57 -54 -48 -58','#785343',2);
    bossDetail(ctx,'M-15 -47 L25 -41 L44 -49','#ffd1a0',3);
  },
  ghost(ctx,time){
    ctx.save();ctx.translate(0,Math.sin(time*4)*6);
    bossSurface(ctx,'M-45 -61 Q-57 -86 -39 -97 L-38 -119 L-18 -104 L7 -108 L29 -125 L31 -99 Q45 -81 25 -68 Q47 -54 40 -27 Q30 -3 73 -4 Q52 11 27 3 Q7 -3 -12 7 Q-3 -9 -25 -17 Q-39 -12 -58 -4 Q-49 -18 -60 -33 Q-66 -49 -45 -61 Z','pale',-54,-123,74,7,51);
    bossSurface(ctx,'M-49 -71 Q-63 -86 -42 -98 Q-17 -111 20 -98 Q37 -90 31 -71 Q20 -53 3 -57 Q-9 -50 -33 -59 Z','lilac',-52,-103,32,-55,34);
    bossDetail(ctx,'M-29 -51 Q-13 -31 -22 -12 M8 -50 Q2 -25 28 -8 M-34 -52 Q-52 -40 -46 -23','#dbeffb',2);
    bossOrb(ctx,-31,-80,6,'#9febdc');bossOrb(ctx,7,-81,6,'#9febdc');bossDetail(ctx,'M-25 -67 L-16 -65 L-7 -68','#e2f6fa',2);
    ctx.restore();
  },
  basket(ctx,time,boss){
    ctx.translate(0,-Math.abs(Math.sin(time*4.2))*(boss.reveal?1:7));
    bossSurface(ctx,'M15 -28 C47 -18 77 -38 99 -51 Q91 -33 74 -23 Q46 -5 16 -14 Z','fur',20,-47,96,-11,48);
    bossSurface(ctx,'M14 -35 C39 -38 49 -20 31 -8 L17 -4 L-7 -5 Q-12 -16 6 -17 Q-3 -27 14 -35 Z','leather',-9,-35,38,-5,19);
    bossSurface(ctx,'M-13 -62 Q-21 -79 -7 -91 L10 -91 Q38 -51 32 -31 Q22 -8 -9 -11 Q-29 -17 -29 -31 Q-24 -48 -13 -62 Z','fur',-25,-91,34,-13,49);
    bossSurface(ctx,'M-12 -73 L-4 -70 L7 -78 Q15 -72 22 -61 L24 -42 Q10 -33 -15 -40 Q-24 -47 -17 -64 Z','cloth',-20,-76,26,-37,38);
    bossDetail(ctx,'M-14 -70 Q-13 -59 -6 -60 Q5 -61 6 -75 M-16 -42 Q4 -36 21 -44','#cfe2d7',2);
    bossSurface(ctx,'M-11 -39 Q10 -52 24 -35 Q38 -14 5 -9 L-14 -4 Q-27 4 -49 -3 Q-58 -9 -45 -13 L-20 -16 Q-32 -27 -11 -39 Z','fur',-52,-43,26,-1,50);
    bossSurface(ctx,'M1 -92 Q-5 -107 1 -128 Q7 -141 11 -134 Q17 -125 15 -101 L18 -96 Q19 -121 31 -130 Q38 -133 38 -124 Q35 -105 24 -92 Z','leather',1,-136,38,-91,27);
    bossDetail(ctx,'M9 -103 Q6 -117 9 -130 M24 -104 Q28 -113 33 -124','#d59a87',3);
    bossSurface(ctx,'M25 -92 Q18 -112 0 -105 Q-16 -104 -23 -89 L-42 -77 Q-47 -70 -34 -66 Q-17 -63 -2 -76 Q19 -76 25 -92 Z','fur',-42,-108,24,-65,61);
    bossSurface(ctx,'M-45 -76 Q-33 -79 -21 -78 Q-18 -75 -22 -70 Q-38 -63 -45 -72 Z','cream',-45,-80,-19,-67);
    bossOrb(ctx,-44,-75,4,'#65464f');bossOrb(ctx,-9,-92,5,'#92543f');bossDetail(ctx,'M-17 -99 Q-11 -105 0 -103 M-39 -70 L-28 -70','#7c4c48',2);
    ctx.save();ctx.translate(-12,-63);ctx.rotate(Math.sin(time*5)*.2);
    bossSurface(ctx,'M10 -4 Q15 4 7 11 Q-6 15 -17 14 L-38 10 Q-45 8 -42 4 Q-38 1 -25 3 L-12 0 Z','fur',-44,-5,13,16,30);
    bossDetail(ctx,'M-39 6 l5 2 M-35 4 l5 2','#81574d');ctx.restore();
  },
  mosaic(ctx,time){
    for(const side of [-1,1]){
      ctx.save();ctx.scale(side,1);ctx.translate(0,Math.sin(time*2.7+side)*2);
      bossSurface(ctx,'M9 -60 L33 -65 L45 -38 L32 -28 L15 -35 Z M17 -33 L36 -34 L42 -9 L48 -3 L44 1 L15 1 L12 -3 Z','stone',12,-66,48,1,42);
      bossSurface(ctx,'M30 -106 L47 -119 L68 -105 L72 -89 L60 -75 L43 -80 L35 -91 Z M46 -77 L62 -74 L69 -49 L59 -36 L42 -41 L40 -50 Z','stone',32,-119,72,-37,67);
      bossSurface(ctx,'M41 -41 L59 -38 L62 -26 L58 -18 L43 -18 L34 -29 Z','bronze',34,-41,62,-18,25);
      bossDetail(ctx,'M42 -96 L52 -105 L65 -101 M48 -67 L57 -63 L56 -54 M23 -23 L28 -19 L26 -8','#e7c796',2);
      ctx.restore();
    }
    bossSurface(ctx,'M-37 -108 L-22 -118 L19 -118 L40 -103 L33 -71 L17 -60 L-15 -60 L-37 -76 Z','stone',-38,-117,39,-60,83);
    bossSurface(ctx,'M-18 -111 L0 -118 L21 -110 L28 -91 L21 -74 L0 -67 L-22 -77 L-29 -94 Z','bronze',-29,-117,28,-68,58);
    bossSurface(ctx,'M-13 -76 L-25 -92 L-11 -102 L0 -112 L12 -100 L24 -91 L14 -78 L0 -72 Z','dark',-25,-112,24,-72);
    bossOrb(ctx,0,-91,11,Math.sin(time*4)>0?'#ffe3a2':'#cf9b61');
    bossSurface(ctx,'M-20 -131 L-13 -147 L12 -149 L23 -134 L16 -115 L0 -109 L-16 -116 Z','stone',-20,-149,23,-111,36);
    bossDetail(ctx,'M-13 -133 l8 2 M4 -131 l8 -3 M-7 -119 L6 -120','#ffe0a2',2.7);
  },
  king(ctx,time,boss){
    const flutter=Math.round(Math.sin(time*3)*6);
    bossSurface(ctx,`M-27 -126 Q3 -166 35 -125 Q56 -82 48 -52 Q${95+flutter} -19 76 1 L-64 1 Q-81 -11 -59 -44 Q-67 -81 -27 -126 Z`,'dark',-62,-143,77,2,110);
    bossSurface(ctx,'M-31 -117 Q-8 -140 39 -110 L50 -79 Q26 -56 5 -59 Q-38 -66 -50 -83 Z','lilac',-48,-132,50,-59,65);
    bossDetail(ctx,'M-24 -63 Q-39 -35 -49 -3 M2 -61 Q-9 -34 -8 -3 M20 -65 Q27 -35 49 -2 M-48 -84 Q-14 -62 5 -66 Q27 -65 48 -82','#9f79bb',2.6);
    bossSurface(ctx,'M-45 -125 L-48 -158 L-21 -145 Q-2 -153 19 -146 L45 -163 L45 -129 Q60 -107 40 -89 Q18 -72 -17 -81 Q-49 -85 -57 -104 Z','gray',-55,-163,47,-77,73);
    bossSurface(ctx,'M-54 -111 Q-44 -121 -17 -118 Q-9 -123 -4 -118 Q28 -119 37 -101 Q25 -87 -8 -87 Q-37 -89 -54 -101 Z','dark',-53,-119,37,-88);
    const magic=boss.phase===2?'#ff8de9':'#d99bff';
    bossOrb(ctx,-36,-111,8,magic);bossOrb(ctx,8,-111,8,magic);bossDetail(ctx,'M-30 -122 L-21 -119 M-4 -120 L10 -125 M-27 -99 L-17 -96 L-7 -99','#cca9cb',2);
    bossSurface(ctx,'M-42 -143 L-48 -178 L-29 -169 L-13 -191 L1 -170 L25 -186 L35 -159 L45 -164 L35 -142 Q-7 -151 -42 -143 Z','bronze',-46,-191,45,-141,42);
    bossDetail(ctx,'M-40 -149 Q-5 -157 38 -147','#fff3b1',2);bossOrb(ctx,-9,-162,8,magic);
    bossOrb(ctx,5,-68,9,magic);
  }
};
const rivalSheet=new Image();
rivalSheet.src='img/rivals.png';
// Atlas rectangle and arena height. Rig coordinates below are pixels within each crop.
const rivalFrames={
  arc:[0,0,414,402,137],
  beam:[418,0,416,401,133],
  rain:[836,0,418,407,143],
  wave:[0,418,418,381,128],
  slam:[422,406,409,397,139],
  ghost:[834,413,420,399,139],
  mosaic:[0,810,418,439,151],
  basket:[422,803,388,451,150],
  king:[811,815,443,439,192]
};
const rivalRigs={
  arc:{eyes:[[162,109]],glow:'#ff4a19',neck:[213,155],jaw:[159,166],hands:[[87,249],[360,247]],tail:[361,105]},
  beam:{eyes:[[83,151,17]],glow:'#ff3117',neck:[146,190],jaw:[70,215],hands:[[62,272],[288,314]],tail:[333,56]},
  rain:{eyes:[[93,65]],glow:'#fd60ff',neck:[136,131],jaw:[73,109],hands:[[18,302],[382,268]]},
  wave:{eyes:[[141,61]],glow:'#95ff39',neck:[193,127],jaw:[59,166],hands:[[47,301],[332,322]]},
  slam:{eyes:[[129,82]],glow:'#ff942b',neck:[167,140],jaw:[108,151],hands:[[44,232],[337,250]]},
  ghost:{eyes:[[108,99],[73,111]],glow:'#62ff8b',neck:[149,152],jaw:[106,154],hands:[[45,210],[230,175]],tail:[361,222]},
  mosaic:{eyes:[[147,99],[125,107]],glow:'#66faff',neck:[181,156],jaw:[131,142],hands:[[51,303],[337,284]]},
  basket:{eyes:[[65,101]],glow:'#ff3b18',neck:[112,146],jaw:[44,142],hands:[[31,248],[293,227]],tail:[346,331]},
  king:{eyes:[[81,97]],glow:'#dc66ff',neck:[151,161],jaw:[79,168],hands:[[55,368],[262,378]],tail:[381,120]}
};

// Each right triangle maps two perpendicular texture axes onto the posed mesh.
function rivalTriangle(ctx,frame,corner,horizontal,vertical){
  const [left,top,w,h]=frame;
  const dx=horizontal.u-corner.u,dy=vertical.v-corner.v;
  ctx.save();
  ctx.translate(corner.x,corner.y);
  ctx.transform((horizontal.x-corner.x)/dx,(horizontal.y-corner.y)/dx,
    (vertical.x-corner.x)/dy,(vertical.y-corner.y)/dy,0,0);
  ctx.translate(-corner.u,-corner.v);
  // Slightly overlap interior edges to avoid light seams at fractional zoom.
  const sx=Math.sign(dx)*.004,sy=Math.sign(dy)*.004;
  ctx.beginPath();
  ctx.moveTo(corner.u-sx,corner.v-sy);
  ctx.lineTo(horizontal.u+sx*2,corner.v-sy);
  ctx.lineTo(corner.u-sx,vertical.v+sy*2);
  ctx.closePath();
  ctx.clip();
  const u=Math.max(0,Math.min(corner.u,horizontal.u)-.012);
  const v=Math.max(0,Math.min(corner.v,vertical.v)-.012);
  const width=Math.min(1,Math.max(corner.u,horizontal.u)+.012)-u;
  const height=Math.min(1,Math.max(corner.v,vertical.v)+.012)-v;
  ctx.drawImage(rivalSheet,left+u*w,top+v*h,width*w,height*h,u,v,width,height);
  ctx.restore();
}

function rivalExpression(ctx,rig,vertex,time,burst,hurt,look){
  const blink=Math.max(0,1-Math.abs((time+rig.neck[0])%3.4-1.6)*11);
  const open=Math.max(.03,1-Math.max(blink,hurt));
  for(const [x,y,radius=9] of rig.eyes){
    const eye=vertex(x,y);
    ctx.save();
    ctx.translate(eye.x,eye.y);
    ctx.rotate(-.4+.22*burst);
    const halo=ctx.createRadialGradient(0,0,0,0,0,22+18*burst);
    halo.addColorStop(0,rig.glow+'ad');halo.addColorStop(1,rig.glow+'00');
    ctx.fillStyle=halo;
    const opacity=ctx.globalAlpha;
    ctx.globalAlpha=opacity*open;
    ctx.fillRect(-40,-40,80,80);
    ctx.globalAlpha=opacity;
    ctx.fillStyle='#271520';
    ctx.beginPath();ctx.ellipse(0,0,radius+2,6,0,0,Math.PI*2);ctx.fill();
    ctx.scale(1,open);
    ctx.fillStyle=rig.glow;
    ctx.beginPath();ctx.ellipse(0,0,radius,4.6+burst,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fffbe2';
    ctx.beginPath();ctx.ellipse(-2,-look*2,4+burst*2,3,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
}

// Shoulder and wrist move on different beats. The displacement fades towards
// the torso so the original coat, fur and armour stay connected at each joint.
function rivalGesture(boss,time,burst,side){
  const swing=Math.sin(time*4+side)*side;
  switch(boss.pattern){
    case 'arc':return side<0?[-36*burst,-9*swing-25*burst]:[8*swing,13*swing-16*burst];
    case 'beam':return [-32*burst+9*swing,-25*burst+11*Math.sin(time*9+side)];
    case 'rain':{
      const flap=Math.sin(time*9);
      return [side*(20*flap+22*burst),44*flap-36*burst];
    }
    case 'wave':return [-16*burst,7*swing-26*burst];
    case 'slam':return [side*23*Math.sin(time*(boss.charge?16:5)),-26*burst-15*swing];
    case 'ghost':return [-48*burst-12*swing,22*swing-26*burst];
    case 'mosaic':return [side*(13*burst+6*swing),9*swing-38*burst];
    case 'basket':return side<0?[-26*burst,-52*burst+13*swing]:[25*burst,21*swing];
    case 'king':return [-34*burst,Math.min(0,14*swing)-(boss.phase===2?52:30)*burst];
  }
}

function poseRival(ctx,boss,time,target){
  const frame=rivalFrames[boss.pattern],rig=rivalRigs[boss.pattern];
  const [,,w,h,height]=frame;
  const [neckX,neckY]=rig.neck;
  const age=time-(boss.attackTime??-1);
  const burst=age>=0&&age<.56?Math.sin(Math.PI*Math.sqrt(age/.56))**2:0;
  const hurt=Math.min(1,(boss.flash??0)*7);
  const running=boss.charge?.time<=0;
  const brace=boss.charge?.time>0;
  const walk=Math.sin(time*(running?16:5));
  const breath=Math.sin(time*(boss.phase===2?5:3.4));
  const look=target?Math.atan2(boss.y-height*.68-target.y+32,Math.abs(boss.x-target.x)+50):0;
  const turn=Math.max(-.23,Math.min(.23,look*.42))+.06*breath+.12*burst-.15*hurt;
  const hop=boss.pattern==='basket'?-Math.abs(walk)*22:running?-Math.abs(walk)*12:0;
  const lean=29*hurt-24*burst+9*Math.sin(time*2.7)+(brace?20:running?-32:0);
  const jawOpen=burst*22+hurt*9+breath*6-(boss.pattern==='wave'?24:9);
  const gestures=[rivalGesture(boss,time,burst,-1),rivalGesture(boss,time,burst,1)];
  function vertex(x,y){
    function weight([cx,cy],rx,ry){
      const d=Math.min(1,((x-cx)/rx)**2+((y-cy)/ry)**2);
      return (1-d)**2;
    }
    const head=Math.max(0,Math.min(1,(neckY+80-y)/98,(neckX+78-x)/92));
    const tilt=turn*head;
    const jaw=weight(rig.jaw,boss.pattern==='wave'?150:75,boss.pattern==='wave'?120:63);
    const torso=1-y/h;
    const step=walk*Math.max(-1,Math.min(1,(x/w-.5)*4))*Math.max(0,(y/h-.7)/.3);
    const stride=running?34:boss.pattern==='basket'?16:5;
    let dx=lean*torso-(y-neckY)*tilt+step*stride;
    let dy=hop+torso*(11*breath+(brace?27:0))+(x-neckX)*tilt+jaw*jawOpen-Math.max(0,step)*stride*.67;
    for(let i=0;i<2;i++){
      const hand=rig.hands[i],move=gestures[i];
      const elbow=[(hand[0]*3+w/2)/4,hand[1]-60];
      const wrist=weight(hand,148,145);
      const arm=weight(elbow,116,124)*(1-wrist);
      dx+=move[0]*wrist+move[1]*arm*(i?-.35:.35);
      dy+=move[1]*(wrist+.46*arm);
    }
    if(rig.tail){
      const trail=weight(rig.tail,183,187);
      dx+=trail*24*Math.cos(time*4+y*.012);
      dy+=trail*(Math.sin(time*5+x*.009)*27+burst*19);
    }
    return {u:x/w,v:y/h,x:x-w/2+dx,y:y-h+dy};
  }
  const [eyeX,eyeY]=rig.eyes[0];
  const columns=[0,eyeX*.51,eyeX,(eyeX+w*.6)/2,w*.6,w*.82,w];
  const rows=[0,eyeY,rig.jaw[1],(rig.jaw[1]+h*.69)/2,h*.69,h*.84,h];
  ctx.save();
  ctx.scale(height/h,height/h);
  let previous;
  for(const y of rows){
    const current=columns.map(x=>vertex(x,y));
    if(previous)for(let i=1;i<columns.length;i++){
      rivalTriangle(ctx,frame,previous[i-1],previous[i],current[i-1]);
      rivalTriangle(ctx,frame,current[i],current[i-1],previous[i]);
    }
    previous=current;
  }
  rivalExpression(ctx,rig,vertex,time,burst,hurt,look);
  ctx.restore();
}

export function paintArenaBoss(ctx,boss,time,target){
  const facing=(boss.charge?.direction??(target?.x-boss.x))>0?-1:1;
  const scale=boss.pattern==='king'&&boss.phase===2?1.2:1;
  ctx.save();ctx.translate(boss.x,boss.y);ctx.scale(facing*scale,scale);
  if(rivalSheet.naturalWidth)poseRival(ctx,boss,time,target);
  else bossSilhouettes[boss.pattern](ctx,time,boss);
  ctx.restore();
}
