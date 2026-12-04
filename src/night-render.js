import {NIGHT_DISTRICTS,nightPlatforms} from './chapter3d.js';
import {NIGHT_CACHES} from './night-campaign.js';

const nightVertex=`#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
uniform vec3 origin, size, eye, cameraRight, cameraUp, forward, tint;
uniform float aspect;
out vec3 lit;
void main(){
  vec3 ray=point*size+origin-eye;
  float depth=dot(ray,forward);
  gl_Position=vec4(dot(ray,cameraRight)*1.8/aspect,dot(ray,cameraUp)*1.8,depth*1.002-.2,depth);
  lit=tint*(.62+.38*max(0.,dot(normal,normalize(vec3(-.4,.85,.5)))));
}`;
const nightFragment=`#version 300 es
precision mediump float;
in vec3 lit;
out vec4 pixel;
void main(){pixel=vec4(lit,1.);}`;

function nightCube(){
  const out=[];
  for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
    const normal=[0,0,0];normal[axis]=sign;
    for(const [first,second] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
      const point=[0,0,0];point[axis]=sign/2;point[(axis+1)%3]=first/2;point[(axis+2)%3]=second/2;out.push(...point,...normal);
    }
  }
  return new Float32Array(out);
}
function nightGem(){
  const out=[], ring=Array.from({length:8},(_,index)=>[.5*Math.cos(index*Math.PI/4),0,.5*Math.sin(index*Math.PI/4)]);
  for(const height of [-.5,.5])for(let index=0;index<ring.length;index++){
    const first=ring[index],second=ring[(index+1)%ring.length];
    const normal=nightUnit([first[0]+second[0],height,first[2]+second[2]]);
    for(const point of [[0,height,0],first,second])out.push(...point,...normal);
  }
  return out;
}
const nightUnit=vector=>{const length=Math.hypot(...vector);return vector.map(value=>value/length);};
const nightCross=([ax,ay,az],[bx,by,bz])=>[ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx];
const nightColors={grass:[.21,.38,.26],steel:[.28,.34,.4],stone:[.34,.3,.38],light:[1,.8,.34],mint:[.4,1,.65],shadow:[.12,.16,.22],pink:[1,.41,.62]};
const nightGround=[[.24,.39,.27],[.28,.34,.4],[.34,.3,.38],[.22,.39,.36],[.43,.34,.24],[.28,.32,.49],[.48,.41,.29],[.39,.31,.26],[.3,.24,.39]];
const nightSky=[[.09,.17,.27],[.06,.1,.16],[.14,.11,.23],[.055,.16,.16],[.29,.17,.2],[.12,.19,.3],[.22,.16,.19],[.24,.14,.12],[.095,.075,.17]];
const nightCoats={cat:[.96,.47,.23],partner:[.62,.76,.9],raccoon:[.5,.4,.32],rat:[.25,.68,.72],pigeon:[.56,.5,.75],croc:[.28,.62,.34],builder:[.76,.52,.33],ghost:[.67,.88,1],king:[.32,.19,.48],keeper:[.58,.48,.67]};

export function makeNightRenderer(canvas){
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false});
  if(!gl)return null;
  const compile=(kind,source)=>{
    const shader=gl.createShader(kind);gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));return shader;
  };
  const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,nightVertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,nightFragment));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.enable(gl.SCISSOR_TEST);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([...nightCube(),...nightGem()]),gl.STATIC_DRAW);
  for(const [index,offset] of [[0,0],[1,12]]){gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,3,gl.FLOAT,false,24,offset);}
  const uniforms=Object.fromEntries(['origin','size','eye','cameraRight','cameraUp','forward','tint','aspect'].map(name=>[name,gl.getUniformLocation(program,name)]));
  const vec=(name,vector)=>gl.uniform3fv(uniforms[name],vector);
  let focalRange=0;
  const shape=(offset,vertices,x,y,z,w,h,d,color)=>{if(Math.abs(x-focalRange)>w/2+27)return;vec('origin',[x,y,z]);vec('size',[w,h,d]);vec('tint',color);gl.drawArrays(gl.TRIANGLES,offset,vertices);};
  const box=(...args)=>shape(0,36,...args),gem=(...args)=>shape(36,48,...args);
  const lamp=(x,z,color)=>{box(x,1.3,z,.12,2.6,.12,nightColors.steel);box(x,2.65,z,.42,.33,.42,color);box(x,2.86,z,.55,.09,.55,nightColors.shadow);};
  function character(x,y,z,kind,face,pulse=0,stride=0){
    const coat=nightCoats[kind], tall=kind==='king'?1.45:kind==='builder'?1.15:1;
    const dark=nightColors.shadow, cream=[1,.85,.68], tail=kind==='pigeon'?.2:.48;
    box(x,y+.49*tall,z,.59*tall,.65*tall,.56,coat);gem(x+.12*face,y+.53*tall,z+.27,.37,.52,.18,cream);
    gem(x+.13*face,y+.99*tall+pulse,z,.98*tall,.64,.82,coat);
    for(const side of [-1,1]){
      gem(x+.13*face+side*.24*tall,y+1.25*tall+pulse,z,.27,.39,.27,kind==='rat'?cream:coat);
      box(x+.13*face+side*.135*tall,y+1.025*tall+pulse,z+.343,.071,.085,.035,kind==='ghost'?cream:dark);
      const step=Math.sin(stride)*side;
      box(x+side*.19,y+.105+Math.max(0,step)*.11,z+.11+step*.16,.23,.21,.35,kind==='pigeon'?nightColors.light:coat);
      if(kind==='pigeon'||kind==='king')gem(x+side*.37*tall,y+.52*tall,z-.07,.42,.71,.3,kind==='king'?dark:coat);
      if(kind==='raccoon')box(x+side*.13+.13*face,y+1.02,z+.31,.22,.11,.05,dark);
    }
    box(x+.13*face,y+.914*tall+pulse,z+.321,kind==='croc'?.35:.19,.09,kind==='croc'?.38:.14,kind==='pigeon'?nightColors.light:cream);
    gem(x-face*.46,y+.61+pulse,z,.55,tail,.23,kind==='raccoon'?dark:coat);
    if(kind==='rat'){box(x,y+1.44,z,.05,.33,.05,dark);gem(x,y+1.62,z,.19,.22,.19,nightColors.mint);}
    if(kind==='builder')box(x+.08,y+1.48,z,.82,.16,.62,nightColors.light);
    if(kind==='king'){box(x+.11,y+1.76,z,.81,.19,.43,nightColors.light);for(const off of [-.3,0,.3])gem(x+.11+off,y+1.94,z,.18,.36,.19,nightColors.light);}
    if(kind==='keeper')box(x,y+.65,z+.26,.67,.085,.23,[.55,.91,.7]);
    if(kind==='cat'||kind==='partner')box(x,y+.72,z+.15,.66,.095,.46,kind==='cat'?nightColors.mint:nightColors.pink);
  }
  function drawDistrict(scene){
    const district=NIGHT_DISTRICTS[scene.district], {grass,steel,stone,light,mint,shadow,pink}=nightColors;
    const ground=nightGround[scene.district];
    for(const {x,z=0,y,w,d=3.4} of nightPlatforms(scene)){
      box(x,y-.22,z,w,.44,d,ground);box(x,y-.04,z+d/2-.06,w,.08,.12,y>0?pink:light);
    }
    if(scene.district===0){
      for(let x=2;x<24;x+=3){box(x,.015,0,2.9,.03,1.4,[.51,.44,.33]);box(x,1,-4.65,.32,2,.32,[.42,.26,.18]);gem(x,2.42,-4.65,2.25,2.22,1.85,grass);gem(x+.38,2.09,-4.48,1.52,1.54,1.35,[.29,.45,.27]);}
      for(const x of [3,6,11,17,21])lamp(x,-3.9,scene.ending==='dawn'?steel:scene.ending==='restore'?light:x===6?mint:light);
      for(const x of [8,14,18]){box(x,.48,4.35,1.15,.96,.8,stone);box(x,1.09,4.35,1.55,.26,1.05,pink);}
      if(scene.free){
        character(5,0,-1,'keeper',1);character(7,0,1.25,scene.ally==='rat'?'rat':'pigeon',-1);
        if(scene.ending==='dawn'){gem(-1,4,-8,3,3,1,[1,.65,.25]);box(5.85,.3,-1,.64,.6,.51,steel);gem(5.85,.68,-1,.33,.34,.28,mint);}
        else{lamp(7,-1,light);gem(5.85,1.04,-.65,.42,.3,.29,light);}
        if(scene.secrets.length>=3)for(const x of [9,10.5,12]){box(x,.61,2.8,.87,1.22,.45,stone);gem(x,1.34,2.8,.47,.37,.36,light);}
      }
    }else if(scene.district===1){
      for(let x=1;x<32;x+=3){box(x,1.5,-2.5,2.95,3,.3,shadow);box(x,2.2,-2.31,1.8,.11,.08,light);}
      const train=5+(scene.time*5)%48;
      for(let car=0;car<3;car++){
        const x=train-car*4.5;box(x,1.04,-1.8,4.25,1.95,.7,steel);
        for(const offset of [-1.25,0,1.25])box(x+offset,1.35,-1.425,.75,.45,.06,[.59,.66,.72]);
      }
    }else if(scene.district===2){
      for(let x=1;x<29;x+=3){const height=3.4+(x%5)*.8;box(x,height/2,-6.8,2.8,height,1,shadow);for(const y of [1.8,3.2,4.6])if(y<height)box(x,y,-6.27,1.8,.32,.05,x%2?pink:mint);}
      for(const x of [3,8,21,26])lamp(x,4.9,light);
      if(scene.ally==='rat'){box(12.4,.65,-4.45,1.2,1.3,.28,steel);box(12.4,1.25,-4.27,1.05,.14,.08,mint);}
    }else{
      for(let x=2;x<district.length;x+=3){
        const z=-(district.depth||1.7)-.7;
        if(scene.district===3){box(x,1.6,z,3.05,3.2,.36,shadow);box(x,1.8,z+.29,3.04,.36,.26,steel);box(x,1.8,z+.43,1.35,.07,.07,mint);box(x,.015,3,3,.03,1.25,[.13,.37,.41]);}
        if(scene.district===4){box(x,2,z,.2,4,.21,stone);box(x,2.75,z,3.1,.12,.12,light);box(x,-2,z,3.1,.09,6,[.2,.32,.47]);}
        if(scene.district===5){const height=1+(x%5)*.49;box(x,height/2-.6,z,2.95,height,.8,shadow);box(x,height-.93,z+.43,.9,.16,.055,light);}
        if(scene.district===6){box(x,1.8,z,3.05,3.6,.38,stone);box(x,1.78,z+.21,1.5,1.25,.12,light);box(x,1.78,z+.28,1.25,1.04,.12,shadow);}
        if(scene.district===7){box(x,1.9,z,3,3.8,.42,shadow);box(x,2.7,z+.25,2.93,.35,.3,steel);gem(x,2.28,z+.4,.47,.5,.4,pink);}
        if(scene.district===8){box(x,2,z,.32,4,.44,stone);gem(x,2.5,z+.33,.6,1,.45,pink);}
      }
    }
    for(const [index,spot] of district.spots.entries()){
      const kind=spot.kind==='helper'?scene.ally:spot.kind;
      if(scene.free&&scene.district===0)continue;
      if(kind==='king'&&(scene.boss||scene.free))continue;
      if(nightCoats[kind])character(spot.x,0,spot.z,kind,1,.02*Math.sin(scene.time*4));
      else if(kind==='lamp')lamp(spot.x,spot.z,scene.progress?mint:steel);
      else{box(spot.x,.34,spot.z,.81,.68,.7,kind==='crate'?[.65,.43,.25]:steel);gem(spot.x,.81,spot.z,.52,.34,.51,kind==='crown'?light:mint);}
      const target=!scene.free&&(scene.district===2?!scene.ally:scene.progress===index&&!scene.boss?.hp);
      if(target)gem(spot.x,(kind==='king'?2.35:1.82)+.13*Math.sin(scene.time*5),spot.z,.26,.38,.26,mint);
    }
    const cache=NIGHT_CACHES[scene.district];
    if(!scene.secrets.includes(scene.district))gem(cache.x,.33,cache.z,.32,.4,.34,light);
    if(scene.boss?.hp){
      const boss=scene.boss;character(boss.x,0,0,'king',-1,Math.sin(scene.time*5)*.045);
      if(boss.flash||(boss.clock>=1.22&&boss.clock<1.38))box(boss.target,.032,0,boss.phase===1?3.4:5.2,.06,3.25,boss.flash?light:pink);
      if(boss.open)gem(boss.x,2.35,0,.3,.45,.3,mint);
    }
    const {x,z}=district.exit;
    for(const side of [-1,1])box(x+side*.7,.92,z,.15,1.84,.22,steel);
    box(x,1.86,z,1.55,.17,.22,scene.ally||scene.progress===district.spots.length?mint:light);
    scene.players.forEach((player,index)=>{if(!player.hurt||Math.floor(player.hurt*18)%2===0)character(player.x,player.y,player.z,index?'partner':'cat',player.face,Math.sin(player.stride)*.04,player.stride);});
  }
  return scene=>{
    const ratio=Math.min(window.devicePixelRatio||1,1.5), width=Math.round(canvas.clientWidth*ratio),height=Math.round(canvas.clientHeight*ratio);
    if(!width||!height||gl.isContextLost())return;
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    const side=NIGHT_DISTRICTS[scene.district].mode==='side',count=scene.players.length,stacked=count===2&&width<height;
    scene.players.forEach((player,index)=>{
      const start=count===1?0:Math.floor((stacked?height:width)*index/count), end=count===1?(stacked?height:width):Math.floor((stacked?height:width)*(index+1)/count);
      const area=stacked?[0,height-end,width,end-start]:[start,0,end-start,height];
      const sky=scene.free&&scene.district===0?(scene.ending==='dawn'?[.42,.32,.38]:[.14,.23,.34]):nightSky[scene.district];
      gl.viewport(...area);gl.scissor(...area);gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const focalX=player.x+(side?1.8:0), focalZ=side?0:player.z;
      focalRange=focalX;
      const eye=[focalX,side?3.5:7,focalZ+(side?10:8)];
      const forward=nightUnit([0,1-eye[1],focalZ-eye[2]]),right=nightUnit(nightCross(forward,[0,1,0]));
      vec('eye',eye);vec('forward',forward);vec('cameraRight',right);vec('cameraUp',nightCross(right,forward));gl.uniform1f(uniforms.aspect,area[2]/area[3]);drawDistrict(scene);
    });
  };
}
