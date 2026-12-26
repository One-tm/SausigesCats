import {SEWER_POINTS,DRAINS,pressureLow} from './sewer.js';
import {BRIDGE,isBridge,bridgeOpen,bridgeWave} from './bridge.js';
import {passageMarks} from './passages.js';
import {SQUARE_PADS,SQUARE_FEATHERS,squareScanner} from './square.js';
import {LIGHT_POOLS,SWITCH_POST} from './market-devourer.js';
import {NIGHT_DISTRICTS,NIGHT_MARKET,nightEchoes,nightThreats,marketMoth,nightDistrict,nightCanExit,nightPlatforms} from './chapter3d.js';
import {NIGHT_CACHES,NIGHT_COSTUMES} from './night-campaign.js';

const nightVertex=`#version 300 es
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 origin;
layout(location=3) in vec3 size;
layout(location=4) in vec3 tint;
layout(location=5) in float roll;
uniform vec3 eye, cameraRight, cameraUp, forward, atmosphere;
uniform float aspect, lens;
uniform bool skyPass;
out vec3 lit;
out vec3 worldPoint;
out vec2 screenPoint;
void main(){
  if(skyPass){
    vec2 quad=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.;
    gl_Position=vec4(quad,.999,1.);screenPoint=quad*.5+.5;lit=vec3(0.);worldPoint=vec3(0.);return;
  }
  mat2 tilt=mat2(cos(roll),sin(roll),-sin(roll),cos(roll));
  vec3 local=point*size;local.xy=tilt*local.xy;
  vec3 world=local+origin;
  worldPoint=world;screenPoint=vec2(0.);
  vec3 ray=world-eye;
  float depth=dot(ray,forward);
  gl_Position=vec4(dot(ray,cameraRight)*lens/aspect,dot(ray,cameraUp)*lens,depth*1.002-.2,depth);
  vec3 surface=normalize(normal/size);surface.xy=tilt*surface.xy;
  float key=max(0.,dot(surface,normalize(vec3(-.45,.78,.51))));
  float rim=max(0.,dot(surface,normalize(vec3(.55,.38,-.75))));
  float sheen=pow(max(0.,dot(surface,normalize(normalize(-ray)+vec3(-.25,.78,.42)))),22.);
  float edge=1.-abs(dot(normalize(-ray),surface));
  float luminous=smoothstep(.89,1.,max(tint.r,max(tint.g,tint.b)));
  vec3 color=tint*(.49+.56*key)+vec3(.09,.19,.36)*rim+tint*.32*sheen;
  color+=vec3(.22,.27,.34)*edge*edge*max(surface.y,0.);
  color+=tint*luminous*.22;
  lit=mix(color,atmosphere,smoothstep(12.,37.,depth)*.82);
}`;
const nightFragment=`#version 300 es
precision highp float;
in vec3 lit;
in vec3 worldPoint;
in vec2 screenPoint;
uniform bool skyPass;
uniform vec3 zenith, horizon;
uniform float scroll, clock, haze, areaRatio, district;
out vec4 pixel;
float fleck(vec2 at){return fract(sin(dot(at,vec2(41.7,289.1)))*1573.143);}
void main(){
  if(skyPass){
    vec2 uv=screenPoint;
    vec3 base=mix(horizon,zenith,smoothstep(.03,1.,uv.y));
    float ridge=.32+.085*sin(uv.x*9.+scroll)+.037*sin(uv.x*22.+scroll*1.7);
    float ridge2=.23+.056*sin(uv.x*14.+scroll*.7)+.043*sin(uv.x*31.-scroll);
    base=mix(base,zenith*.86+horizon*.14,(1.-smoothstep(ridge-.016,ridge+.07,uv.y))*.43);
    base=mix(base,zenith*.64,(1.-smoothstep(ridge2-.012,ridge2+.024,uv.y))*.53);
    vec2 speck=vec2(uv.x+scroll*.016,uv.y)*vec2(116.,64.);
    float star=step(.987,fleck(floor(speck)))*(1.-smoothstep(.05,.29,length(fract(speck)-.5)));
    float distanceToMoon=length((uv-vec2(.75,.79))*vec2(areaRatio,1.));
    float orb=1.-smoothstep(.052,.055,distanceToMoon);
    base+=vec3(.47,.26,.14)*exp(-distanceToMoon*9.)*haze;
    star*=.85+.35*sin(clock*1.6+floor(speck.x)*7.);
    base+=vec3(.32,.23,.09)*star*smoothstep(.43,.75,uv.y)*haze;
    base=mix(base,vec3(1.,.84,.56),orb*haze*.78);
    pixel=vec4(base,1.);return;
  }
  vec3 cells=floor(worldPoint*17.);
  float grain=fleck(cells.xz+cells.y*vec2(.73,.41));
  vec3 shaded=lit;
  if(district<.5 && abs(worldPoint.y)<.035){
    vec2 tile=worldPoint.xz*vec2(1.9,2.6);
    tile.x+=.5*mod(floor(tile.y),2.);
    vec2 edge=min(fract(tile),1.-fract(tile));
    float grout=smoothstep(.015,.09,min(edge.x,edge.y));
    vec2 pool=vec2(mod(worldPoint.x-1.,6.)-3.,worldPoint.z+2.);
    float amber=exp(-dot(pool,pool)*.28);
    shaded=shaded*mix(.66,1.12,grout)+vec3(.29,.13,.045)*amber;
  }
  if(district>4.5 && abs(worldPoint.y)<.008){
    vec2 grid=worldPoint.xz;
    if(district>5.5 && district<6.5)grid=vec2(grid.x-grid.y,grid.x+grid.y)*.61;
    vec2 seam=abs(fract(grid)-.5);
    float inset=max(seam.x,seam.y);
    float bevel=smoothstep(.46,.49,inset);
    shaded*=1.-.42*bevel+.07*mod(floor(grid.x)+floor(grid.y),2.);
    if(district>7.5){
      float border=abs(abs(grid.y)-1.26);
      float gold=1.-smoothstep(.018,.038,min(border,abs(border-.12)));
      shaded=mix(shaded,vec3(.88,.57,.24),gold*.8);
      shaded+=vec3(.15,.065,.24)*exp(-abs(grid.y+.92)*1.6);
    }
  }
  pixel=vec4(shaded*(.97+.052*grain)+vec3(.016,.011,.006),1.);
}`;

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
function nightEar(){
  const points=[[-.5,-.5,.33],[.5,-.5,.33],[.12,.5,.06],[0,-.4,-.5]],mesh=[];
  for(const [a,b,c] of [[0,1,2],[1,3,2],[3,0,2],[0,3,1]]){
    const u=points[b].map((n,i)=>n-points[a][i]),v=points[c].map((n,i)=>n-points[a][i]);
    const normal=nightUnit(nightCross(u,v));
    for(const k of [a,b,c])mesh.push(...points[k],...normal);
  }
  return mesh;
}
function nightRound(){
  const vertices=[], rings=8, segments=14;
  function point(ring,segment){
    const lat=Math.PI*ring/rings, lon=2*Math.PI*segment/segments;
    return [Math.sin(lat)*Math.cos(lon),Math.cos(lat),Math.sin(lat)*Math.sin(lon)];
  }
  for(let ring=0;ring<rings;ring++)for(let segment=0;segment<segments;segment++){
    const first=point(ring,segment),next=point(ring+1,segment),far=point(ring+1,segment+1),last=point(ring,segment+1);
    for(const entry of [first,next,far,first,far,last])vertices.push(...entry.map(value=>value*.5),...entry);
  }
  return vertices;
}
const nightUnit=vector=>{const length=Math.hypot(...vector);return vector.map(value=>value/length);};
const nightCross=([ax,ay,az],[bx,by,bz])=>[ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx];
const nightColors={grass:[.21,.38,.26],steel:[.28,.34,.4],stone:[.34,.3,.38],light:[1,.8,.34],mint:[.4,1,.65],shadow:[.12,.16,.22],pink:[1,.41,.62]};
const nightGround=[[.24,.39,.27],[.28,.34,.4],[.34,.3,.38],[.22,.39,.36],[.43,.34,.24],[.28,.32,.49],[.48,.41,.29],[.39,.31,.26],[.3,.24,.39]];
const nightSky=[[.09,.17,.27],[.06,.1,.16],[.14,.11,.23],[.055,.16,.16],[.29,.17,.2],[.12,.19,.3],[.22,.16,.19],[.24,.14,.12],[.095,.075,.17]];
const nightHorizons=[[.67,.43,.33],[.14,.33,.41],[.38,.22,.52],[.18,.48,.41],[.86,.52,.33],[.65,.43,.56],[.46,.29,.26],[.53,.29,.19],[.32,.19,.45]];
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
  const rounded=nightRound(), buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([...nightCube(),...nightGem(),...rounded,...nightEar()]),gl.STATIC_DRAW);
  for(const [index,offset] of [[0,0],[1,12]]){gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,3,gl.FLOAT,false,24,offset);}
  const uniforms=Object.fromEntries(['eye','cameraRight','cameraUp','forward','aspect','atmosphere','skyPass','zenith','horizon','scroll','clock','haze','district','areaRatio','lens'].map(name=>[name,gl.getUniformLocation(program,name)]));
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const vec=(name,vector)=>gl.uniform3fv(uniforms[name],vector);
  // Opaque meshes share one instance stream per shape and one upload per camera.
  let focalRange=0;
  const instanceSize=10, batches=[];
  function mesh(first,count){
    const batch={first,count,data:new Float32Array(instanceSize*512),length:0};
    batches.push(batch);
    return (x,y,z,w,h,d,color,roll=0)=>{
      if(Math.abs(x-focalRange)>w/2+27)return;
      if(batch.length===batch.data.length){
        const grown=new Float32Array(batch.data.length*2);
        grown.set(batch.data);
        batch.data=grown;
      }
      const pos=batch.length, data=batch.data;
      data[pos]=x;data[pos+1]=y;data[pos+2]=z;
      data[pos+3]=w;data[pos+4]=h;data[pos+5]=d;
      data[pos+6]=color[0];data[pos+7]=color[1];data[pos+8]=color[2];data[pos+9]=roll;
      batch.length+=instanceSize;
    };
  }
  const box=mesh(0,36),gem=mesh(36,48),round=mesh(84,rounded.length/6),ear=mesh(84+rounded.length/6,12);
  const instances=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,instances);
  gl.bufferData(gl.ARRAY_BUFFER,instanceSize*4,gl.DYNAMIC_DRAW);
  for(let location=2;location<=5;location++){
    gl.enableVertexAttribArray(location);
    gl.vertexAttribDivisor(location,1);
    gl.vertexAttribPointer(location,location===5?1:3,gl.FLOAT,false,instanceSize*4,(location-2)*12);
  }
  function flush(){
    for(const batch of batches){
      if(!batch.length)continue;
      gl.bufferData(gl.ARRAY_BUFFER,batch.data,gl.DYNAMIC_DRAW,0,batch.length);
      gl.drawArraysInstanced(gl.TRIANGLES,batch.first,batch.count,batch.length/instanceSize);
      batch.length=0;
    }
  }
  function metroCarriage(x,y,z,w,spin){
    const {steel,shadow,light}=nightColors;
    const teal=[.07,.35,.38],silver=[.68,.78,.8],glass=[.99,.64,.27];
    const face=z+.66;
    box(x,y,z,w,1.42,1.26,teal);
    round(x,y+.71,z,w+.1,.33,1.35,silver);
    box(x,y+.64,z,w-.07,.13,1.33,silver);
    box(x,y-.48,z,w-.04,.4,1.33,silver);
    box(x,y-.28,face,w-.04,.11,.08,glass);
    for(const dy of [-.56,-.44])box(x,y+dy,face+.015,w-.12,.033,.05,steel);
    box(x,y-.74,z,w+.24,.17,.93,shadow);
    for(const side of [-1,1]){
      const bay=x+side*w*.31;
      box(bay,y-.81,face-.17,.97,.22,.21,steel);
      for(const dx of [-.25,.25]){
        round(bay+dx,y-.9,face-.12,.46,.46,.24,shadow);
        round(bay+dx,y-.9,face+.01,.23,.23,.09,silver);
        box(bay+dx,y-.9,face+.06,.17,.05,.03,steel,spin);
      }
      const pane=w*.24;
      box(bay,y+.16,face,pane+.12,.69,.08,shadow);
      box(bay,y+.16,face+.05,pane,.55,.05,glass);
      box(bay,y+.16,face+.09,.045,.58,.04,steel);
      box(bay,y+.38,face+.09,pane-.05,.045,.04,light);
      box(bay+pane*.23,y+.17,face+.09,.046,.38,.04,[1,.87,.61],-.54);
      const door=x+side*.21;
      box(door,y-.01,face,.4,1.29,.1,steel);
      box(door,y-.01,face+.06,.35,1.19,.04,silver);
      box(door,y+.19,face+.09,.29,.57,.04,shadow);
      box(door,y+.19,face+.12,.225,.48,.04,light);
      box(door-side*.1,y-.28,face+.11,.038,.24,.055,shadow);
      box(x+side*(w*.5-.07),y+.05,face,.06,1.12,.08,silver);
      round(x+side*(w*.5-.15),y-.29,face+.05,.115,.115,.075,side<0?[1,.15,.08]:light);
    }
    box(x,y+.85,z,w*.32,.09,.66,steel);
    for(let i=-3;i<=3;i++)box(x+i*.12,y+.91,z,.045,.04,.48,shadow);
  }
  const lamp=(x,z,color)=>{
    const iron=[.23,.29,.34];round(x,.12,z,.48,.24,.48,iron);round(x,1.3,z,.15,2.6,.15,iron);
    gem(x,2.42,z,.39,.27,.39,iron);round(x,2.67,z,.45,.5,.45,color);gem(x,2.94,z,.65,.31,.65,iron);
  };
  function hero(x,y,z,kind,face,pulse,stride,costume){
    const coat=costume?.coat||nightCoats[kind],cream=[.99,.9,.76],ink=[.085,.06,.075];
    const stripe=coat.map(c=>c*.48),scarf=costume?.trim||nightColors.mint;
    const iris=kind==='cat'?[.38,.69,.22]:[.24,.68,.86],leather=[.39,.24,.15];
    const head=x+face*.11,hy=y+1.14+pulse,step=Math.sin(stride);
    // Slightly crouched haunches and forepaws under a cream bib.
    round(x,y+.59,z,.83,.98,.72,coat);round(x,y+.58,z+.22,.56,.79,.45,cream);
    round(x-face*.33,y+.64,z-.2,.45,.66,.54,leather);
    for(const side of [-1,1]){
      const swing=step*side;
      round(x+side*.245,y+.33,z-.02,.4,.54,.48,coat);
      round(x+side*.23,y+.15+Math.max(0,swing)*.1,z+.14+swing*.1,.34,.24,.46,cream);
      round(x+side*.34,y+.65-swing*.06,z+.18,.24,.48,.28,coat,side*.19);
      round(x+side*.37,y+.46-swing*.06,z+.25,.23,.22,.29,cream);
    }
    for(let i=0;i<9;i++){
      const u=i/8,w=.27-.095*u;
      round(x-face*(.31+.69*u),y+.43+.52*u*u+.05*step*u,z-.19-.12*Math.sin(u*3),w,w*1.1,w,i===8?cream:i%3===1?stripe:coat);
    }
    round(head,hy,z,1.08,.85,.86,coat);
    for(const side of [-1,1]){
      ear(head+side*.36,hy+.39,z,.44,.55,.44,coat,-side*.16);
      ear(head+side*.36,hy+.39,z+.105,.28,.36,.22,[.86,.53,.52],-side*.16);
      round(head+side*.43,hy-.085,z+.09,.32,.39,.4,coat,side*.39);
      for(let j=0;j<2;j++)round(head+side*(.41-j*.015),hy-.015-j*.094,z+.24,.2,.048,.095,stripe,side*.34);
      const ex=head+side*.218+face*.035;
      round(ex,hy+.07,z+.343,.27,.254,.144,ink,side*.13);
      round(ex,hy+.068,z+.391,.21,.21,.094,iris);
      round(ex+face*.02,hy+.063,z+.435,.066,.162,.038,ink);
      round(ex+.035,hy+.111,z+.452,.05,.05,.023,[1,1,.97]);
      round(head+face*.05+side*.115,hy-.107,z+.377,.28,.235,.218,cream);
      for(let j=0;j<3;j++)box(head+face*.05+side*.336,hy-.1-j*.04,z+.423,.32,.013,.013,cream,side*(.17-j*.16));
      round(head+side*.13,hy+.273,z+.258,.061,.21,.056,stripe,-side*.31);
    }
    round(head,hy-.211,z+.343,.25,.14,.19,cream);
    ear(head+face*.056,hy-.058,z+.491,.136,.098,.079,[.69,.37,.37],Math.PI);
    round(x,y+.884,z,.74,.17,.69,scarf);ear(x+face*.05,y+.735,z+.356,.39,.32,.15,scarf,Math.PI-.19);
    const metal=[1,.72,.26];
    const midnight=[.1,.13,.24];
    for(const side of [-1,1]){
      round(x+side*.34,y+.71-step*side*.06,z+.17,.31,.26,.36,scarf,side*.3);
      round(x+side*.34,y+.64-step*side*.06,z+.22,.3,.065,.32,metal,side*.3);
      round(x+side*.23,y+.21+Math.max(0,step*side)*.1,z+.14+step*side*.1,.37,.11,.44,scarf);
    }
    if(costume?.style!=='lynx'){
      gem(x,y+.64,z+.48,.24,.31,.09,metal);
      gem(x,y+.64,z+.53,.15,.21,.08,scarf);
    }
    if(costume?.style==='scarf'){
      const band=kind==='cat'?midnight:scarf;
      round(head,hy+.26,z,1.08,.14,.82,band);
      gem(head,hy+.26,z+.41,.18,.2,.08,metal);
      for(const side of [-1,1]){
        box(x-face*.67,y+.86+step*.055+side*.065,z-.12,.86,.14,.1,scarf,face*(.16+side*.14));
      }
    }else if(costume?.style==='storm'){
      const gold=[1,.82,.22];
      for(const side of [-1,1]){
        round(head+side*.51,hy+.03,z,.19,.35,.4,stripe);
        gem(head+side*.54,hy+.03,z+.12,.13,.24,.21,scarf);
        for(let i=0;i<3;i++){
          const length=.31+i*.08;
          box(x-face*(.46+length*.5),y+.54+i*.14+step*.04,z+side*.19,length,.07,.13,i===1?gold:scarf,-face*.36);
        }
      }
      gem(head,hy+.38,z+.23,.22,.33,.15,gold);
    }else if(costume?.style==='lynx'){
      for(const side of [-1,1]){
        ear(head+side*.43,hy+.73,z,.15,.41,.13,ink,-side*.28);
        for(let j=0;j<3;j++){
          ear(head+side*(.56-j*.05),hy-.1-j*.07,z+.13,.19,.36,.19,cream,-side*1.9);
        }
      }
      // A crescent follows the collar.
      for(let j=0;j<8;j++){
        const angle=1.1+j*.58;
        round(x+.11*Math.cos(angle),y+.65+.11*Math.sin(angle),z+.49,.08,.08,.06,scarf);
      }
    }else if(costume?.style==='hat'){
      round(head,hy+.41,z,1.15,.1,.84,scarf);
      ear(head,hy+.7,z,.72,.65,.62,scarf,-.25);
      round(head,hy+.51,z,.7,.1,.62,metal);
      gem(head+.07,hy+.54,z+.32,.18,.24,.12,coat);
      gem(head+.14,hy+1,z,.17,.24,.15,metal);
    }else if(costume?.style==='cape'){
      for(const side of [-1,1]){
        const spread=.58+step*.06;
        gem(x+side*spread,y+.74,z-.28,.48,.97,.24,scarf,-side*.74);
        gem(x+side*.54,y+.54,z-.26,.32,.72,.22,cream,-side*1.1);
        gem(head+side*.4,hy+.4,z+.18,.13,.28,.14,metal,side*.2);
      }
    }else{
      round(head,hy+.326,z,.96,.095,.69,leather);
      for(const side of [-1,1]){
        round(head+side*.205,hy+.35,z+.226,.33,.225,.16,leather);
        round(head+side*.205,hy+.36,z+.296,.252,.164,.092,[.18,.48,.57]);
        round(head+side*.205-.035,hy+.39,z+.333,.087,.032,.022,[.82,.94,.94],.28);
      }
    }
  }
  function character(x,y,z,kind,face,pulse=0,stride=0,costume){
    if(kind==='cat'||kind==='partner'){hero(x,y,z,kind,face,pulse,stride,costume);return;}
    const coat=costume?.coat||nightCoats[kind], tall=kind==='king'?1.45:kind==='builder'?1.15:1;
    const dark=nightColors.shadow, cream=[1,.85,.68], tail=kind==='pigeon'?.2:.48;
    round(x,y+.52*tall,z,.66*tall,.78*tall,.65,coat);round(x+.08*face,y+.51*tall,z+.28,.42,.46,.23,cream);
    round(x+.13*face,y+.99*tall+pulse,z,.92*tall,.66,.72,coat);
    for(const side of [-1,1]){
      gem(x+.13*face+side*.24*tall,y+1.25*tall+pulse,z,.27,.39,.27,kind==='rat'?cream:coat);
      round(x+.13*face+side*.15*tall,y+1.043*tall+pulse,z+.318,.15,.17,.13,cream);
      round(x+.15*face+side*.15*tall,y+1.041*tall+pulse,z+.378,.08,.105,.05,kind==='ghost'?cream:dark);
      const step=Math.sin(stride)*side;
      round(x+side*.19,y+.105+Math.max(0,step)*.11,z+.11+step*.16,.29,.22,.38,kind==='pigeon'?nightColors.light:coat);
      round(x+side*.31,y+.51+step*.13,z+.16+step*.15,.22,.31,.24,coat);
      if(kind==='pigeon'||kind==='king')gem(x+side*.37*tall,y+.52*tall,z-.07,.42,.71,.3,kind==='king'?dark:coat);
      if(kind==='raccoon')box(x+side*.13+.13*face,y+1.02,z+.31,.22,.11,.05,dark);
    }
    box(x+.13*face,y+.914*tall+pulse,z+.321,kind==='croc'?.35:.19,.09,kind==='croc'?.38:.14,kind==='pigeon'?nightColors.light:cream);
    for(let segment=0;segment<4;segment++)round(x-face*(.28+segment*.1),y+.56+pulse+segment*.07,z-.18,.29,tail*.45,.24,kind==='raccoon'&&segment%2?dark:coat);
    if(kind==='rat'){box(x,y+1.44,z,.05,.33,.05,dark);gem(x,y+1.62,z,.19,.22,.19,nightColors.mint);}
    if(kind==='builder')box(x+.08,y+1.48,z,.82,.16,.62,nightColors.light);
    if(kind==='king'){box(x+.11,y+1.76,z,.81,.19,.43,nightColors.light);for(const off of [-.3,0,.3])gem(x+.11+off,y+1.94,z,.18,.36,.19,nightColors.light);}
    if(kind==='keeper')box(x,y+.65,z+.26,.67,.085,.23,[.55,.91,.7]);

  }
  function drawNightRival(boss,time){
    const {x,z,kind}=boss, {light,mint,pink,steel,shadow}=nightColors;
    const swing=Math.sin(time*4)*.22;
    const strike=Math.max(0,1-Math.abs(boss.clock-1.23)*6);
    const turn=Math.tanh(boss.target-x);
    const look=x+turn*.12;
    const iron=[.085,.12,.23],flange=[.82,.38,.14],bronze=[1,.67,.2],ivory=[.93,.84,.69];
    round(x,.05,z,2.7,.06,1.9,[.12,.13,.22]);
    if(kind==='king'){
      for(const side of [-1,1]){
        gem(x+side*.82,1.05,z-.31,.96,2.1,.63,[.37,.1,.66],side*.35);
        for(let i=0;i<3;i++){
          gem(x+side*(.57+i*.2),1.72+i*.2+swing*.32,z-.24,.23,.68,.26,boss.phase===2?pink:bronze,-side*.47);
        }
      }
      const raised=boss.phase===2?.2:0;
      round(x,1.07,z-.16,1.58,2.05,.95,[.23,.14,.33]);
      for(const side of [-1,1]){
        const reach=side*turn>0?strike:0;
        round(x+side*.37,.23+Math.max(0,side*swing)*.55,z+.26+side*swing,.56,.45,.69,iron);
        round(x+side*(.81+reach*.49),1.04+side*swing+reach*.46,z+.43,.5,.5,.56,bronze);
        for(let i=0;i<3;i++)gem(x+side*(.75+reach*.49+i*.106),.89+side*swing+reach*.46,z+.66,.095,.35,.12,ivory,side*.4);
        round(x+side*.6,1.32,z+.02,.61,1.01,.53,[.37,.27,.46],side*(.21+swing*.15));
        round(x+side*.62,1.55,z+.19,.66,.28,.59,flange,side*.25);
        box(x+side*.54,.76,z+.39,.05,.79,.07,bronze,side*.18);
      }
      round(look,2.05+raised,z,1.36,.98,.92,[.35,.31,.4]);
      for(const side of [-1,1]){
        gem(look+side*.49,2.56+raised,z+.01,.39,.61,.41,[.35,.31,.4],-side*.3);
        round(look+side*.25,2.09+raised,z+.43,.33,.15,.13,iron,side*.21);
        round(look+side*.25,2.08+raised,z+.51,.16,.098,.047,boss.phase===2?pink:ivory,side*.21);
      }
      round(look,1.89+raised,z+.4,.67,.34,.44,[.61,.53,.58]);
      round(look,1.99+raised,z+.67,.21,.128,.09,iron);
      round(look,2.48+raised,z+.09,1.04,.18,.83,bronze);
      for(const side of [-1,0,1])gem(look+side*.35,2.63+raised,z+.17,.24,side?.26:.35,.24,light,side*.21);
    }
    else if(kind==='kiteguard'){
      const center=1.4+swing;
      round(x,center,z,1.47,1.48,1.13,steel);round(x,center,z+.47,1.15,1.13,.37,iron);
      for(let blade=0;blade<4;blade++){
        const angle=time*4+strike+blade*Math.PI*.5,dx=Math.cos(angle),dy=Math.sin(angle);
        box(x+dx*.74,center+dy*.74,z+.55,.84,.11,.14,flange,angle);
        box(x+dx*1.14,center+dy*1.14,z+.54,.53,.36,.28,steel,angle+.23);
        box(x+dx*1.31,center+dy*1.31,z+.66,.22,.21,.048,bronze,angle+.23);
        round(x+dx*.47,center+dy*.47,z+.64,.10,.10,.10,ivory);
      }
      round(x,center,z+.68,.64,.65,.31,steel);
    }else{
      round(x,1.25,z,1.65,1.54,1.3,flange);
      round(x,1.38,z+.49,1.33,1.27,.45,steel);round(x,1.38,z+.65,.98,.96,.29,iron);
      for(const offset of [-.91,.91]){
        box(x+offset,.37,z,.66,.64,1.37,iron);round(x+offset,.51,z+.27,.49,.47,.97,steel);
        round(x+offset,1.38,z,.36,1.39,.38,bronze);round(x+offset,1.89+swing,z,.5,.86,.54,steel);
        round(x+offset,2.29+swing,z,.51,.22,.53,iron);
        for(const depth of [-.37,.03,.43])box(x+offset,.14,z+depth,.64,.11,.095,steel);
      }
      box(x,2.1,z,.62,.48,.65,iron);round(x,2.24,z+.32,.42,.4,.17,ivory);
      box(x+.08,2.25,z+.42,.18,.033,.08,flange,-.7);
    }
    if(kind!=='king'){
      for(const side of [-1,1]){
        const height=kind==='kiteguard'?1.4+swing:1.37;
        gem(x+side*.86,height,z+.32,.42,.76,.31,iron,side*.39);
        gem(x+side*.86,height,z+.5,.24,.53,.15,kind==='kiteguard'?mint:pink,side*.39);
      }
    }
    round(x,kind==='king'?1.42:kind==='kiteguard'?1.4+swing:1.37,z+.81,.38,.39,.21,boss.open?mint:light);
    if(boss.mark!==null&&time<boss.markUntil)gem(x,2.65,z,.29,.37,.31,boss.mark===0?mint:pink);
    const bar=2.2*boss.hp/boss.maxHp;box(x,2.96,z,2.35,.15,.37,shadow);box(x-(2.2-bar)/2,2.96,z+.19,bar,.11,.08,boss.open?mint:pink);
    if(boss.flash||(boss.clock>=1.22&&boss.clock<1.38)){
      for(const zone of nightThreats(boss)){
        box(zone.x,.049,zone.z,zone.w,.071,zone.d,boss.flash?[.81,.16,.13]:pink);
        for(const side of [-1,1]){
          box(zone.x,.09,zone.z+side*zone.d/2,zone.w,.025,.055,light);
          box(zone.x+side*zone.w/2,.09,zone.z,.055,.025,zone.d,light);
        }
      }
    }
  }
  function drawMetroRat(scene){
    const m=scene.metro,x=29.5,{steel,shadow,light,mint,pink}=nightColors;
    const brass=[1,.58,.17],coat=[.17,.23,.42],red=[1,.11,.24],cream=[1,.91,.69];
    const charged=m.stage===1&&m.clock<1.4;
    const open=m.stage===1&&m.clock>=2.25&&!m.discharged&&m.relay;
    const bob=.055*Math.sin(scene.time*5),tip=charged?.4:.08;
    // Articulated copper tail winds into a coil before a rail discharge.
    for(let i=0;i<10;i++){
      const t=i/9,a=t*4.3;
      round(x+.54+t*1.55,.56+.55*t+Math.sin(a)*(.32+tip),-.28,.37-i*.018,.31-i*.012,.31-i*.012,i%2?brass:steel);
    }
    for(const side of [-1,1]){
      const step=side*.12*Math.sin(scene.time*6);
      round(x+side*.42,.25+Math.max(0,step),.06+step,.59,.52,.65,shadow);
      round(x+side*.42,.19+Math.max(0,step),.34+step,.54,.29,.66,brass);
    }
    round(x,1.06+bob,0,1.52,1.49,.95,coat);
    box(x,1.04+bob,.47,.81,.62,.14,shadow);
    for(let i=0;i<3;i++)box(x-.25+i*.25,1.04+bob,.56,.17,.42,.08,i<m.hp?(open?mint:light):steel);
    const head=x+.16*Math.tanh(scene.players[0].x-x);
    round(head-.09,2.01+bob,0,1.63,1.14,.99,coat);
    for(const side of [-1,1]){
      const ex=head+side*.71,ey=2.62+bob+(charged&&m.turn%2?.17:0);
      round(ex,ey,-.05,.88,.91,.29,brass);round(ex,ey,.12,.66,.71,.17,pink);
      round(ex,ey,.23,.31,.37,.09,shadow);
      round(head+side*.34,2.19+bob,.43,.46,.43,.18,cream);
      round(head+side*.34-.09,2.16+bob,.54,.18,.24,.09,shadow);
      box(head+side*.34,2.42+bob,.53,.5,.09,.09,shadow,side*.24);
      const lift=charged?.45:side*Math.sin(scene.time*6)*.18;
      round(x+side*.8,1.3+bob+lift*.5,0,.41,.88,.48,steel,side*(.45+lift));
      round(x+side*(.97+lift*.45),1.04+bob+lift,.18,.44,.48,.48,brass);
      for(let k=0;k<3;k++)box(x+side*.57,1.83+bob+k*.09,.71,.72,.028,.04,cream,side*(k-1)*.17);
    }
    round(head-.12,1.91+bob,.52,.86,.54,.68,coat);
    round(head-.23,1.99+bob,.88,.32,.21,.16,red);
    for(const dx of [-.14,.07])box(head+dx,1.65+bob,.82,.17,.33,.12,cream);
    round(head-.05,2.59+bob,.09,1.35,.34,.94,red,-.08);
    box(head-.13,2.48+bob,.49,1.2,.1,.57,shadow,-.08);
    for(const side of [-1,1]){
      for(const height of [.89,1.19])round(x+side*.48,height+bob,.57,.091,.092,.057,brass);
      for(const height of [.83,.96,1.09])box(x+side*.68,height+bob,.42,.21,.037,.083,shadow,side*.2);
      round(x+side*.73,1.45+bob,.29,.26,.26,.22,brass);
    }
    gem(x-.06,2.64+bob,.53,.21,.22,.1,light);
    if(m.stage!==1)return;
    if(m.turn%2===0){
      if(m.clock<1.1)for(let i=0;i<6;i++)gem(x+.9+i*.19,1.29+Math.sin(scene.time*9+i)*.17,0,.13,.28,.16,light);
      if(m.clock>=1.1&&m.clock<2.25){
        const wx=x-(m.clock-1.1)*6.5;
        for(let i=-1;i<=1;i++)gem(wx+i*.19,.23+Math.abs(i)*.07,.03,.22,.5,.51,light,i*.3);
      }
    }else if(m.clock<2.25){
      const height=m.clock<1.4?3.2:Math.min(3.2,.45+Math.max(0,m.clock-1.7)*6);
      box(m.target,.04,0,2.2,.06,2.4,m.clock<1.4?light:red);
      box(m.target,height,0,1.26,.68,.94,steel);
      for(const side of [-1,1])box(m.target+side*.48,height-.36,0,.3,.63,.94,red);
    }
  }
  function devourer(scene){
    const f=scene.market.devourer;
    if(!f)return;
    const defeated=f.phase==='defeated',farewell=scene.time-scene.market.dawn;
    if(defeated&&farewell>2.8)return;
    const x=f.x+(defeated?farewell*3:0),z=f.z,pool=LIGHT_POOLS[Math.min(f.freed,2)],post=SWITCH_POST;
    const plum=[.15,.075,.29],mane=[.63,.18,.57],ivory=[1,.86,.62],ink=[.09,.065,.15],gold=[1,.69,.24];
    const breath=f.phase==='inhale'?Math.min(1,f.elapsed/(1.65-f.freed*.15)):0;
    const dazed=f.phase==='dazed',rush=f.phase==='charge';
    const lift=defeated?Math.abs(Math.sin(farewell*6))*.44:dazed?-.53:rush?-.36:Math.sin(scene.time*3)*.05+breath*.21;
    for(let i=0;!defeated&&i<18;i++){
      const a=i*Math.PI/9;
      round(pool.x+Math.cos(a)*.84,.035,pool.z+Math.sin(a)*.84,.18,.055,.18,gold);
    }
    box(post.x,.5,post.z,.48,1,.48,ink);
    box(post.x+.13,1.13,post.z,.12,.62,.12,ivory,-.44);
    round(post.x+.26,1.39,post.z,.46,.27,.3,[.35,1,.66]);
    if(breath||rush)for(let i=1;i<=9;i++)round(x+(f.aimX-x)*i/9,.06,z+(f.aimZ-z)*i/9,.18,.05,.18,[1,.4,.22]);
    round(x,.035,z,2.45,.06,1.55,[.16,.14,.23]);
    for(const side of [-1,1]){
      round(x+side*.58,.34,z+.04,.74,.59,.88,plum);
      for(const toe of [-.17,.12])gem(x+side*.58+toe,.22,z+.47,.19,.21,.36,ivory);
    }
    const y=lift;
    round(x,1.57+y,z,2.16+breath*.42,2.25,.99+breath*.3,mane);
    round(x,1.49+y,z+.53,1.48,1.49,.31,ink);
    for(let i=0;i<3-f.freed;i++){
      const flick=Math.sin(scene.time*5+i);
      round(x+(i-1)*.34,1.45+y+flick*.12,z+.73,.29,.39,.2,
        breath>(i+1)*.26?[.29,.22,.26]:gold);
    }
    for(const bar of [-.55,-.19,.19,.55])box(x+bar,1.46+y,z+.84,.068,1.27,.06,[.71,.55,.35],bar*.17);
    for(const rim of [-.6,.6])round(x,1.48+y+rim,z+.72,1.36,.17,.3,[.77,.54,.32]);
    for(const side of [-1,1]){
      for(let i=0;i<3;i++)gem(x+side*(.97+i*.15),2.08+y-i*.21,z-.05,.65,.52,.54,[.36,.18,.4],side*(.38+i*.13));
      for(let i=0;i<3;i++)round(x+side*(.83+i*.15),2.49+y-i*.17,z+.34,.44,.74,.38,[.33+i*.04,.17,.39+i*.035],side*(.41+i*.14));
    }
    const faceY=2.74+y;
    round(x,faceY,z,2.29,1.38,1.26,plum);
    round(x,faceY-.27,z+.5,1.55,.76,.45,ink);
    for(const side of [-1,1]){
      gem(x+side*.99,faceY+.39,z,1.04,.65,.48,mane,side*.49);
      round(x+side*.82,faceY+.77,z,.38,.87,.39,ivory,-side*.59);
      gem(x+side*1.02,faceY+1.11,z,.29,.61,.27,gold,side*.17);
      round(x+side*.46,faceY+.14,z+.56,.58,.57,.25,ivory,side*.15);
      round(x+side*.46-.075,faceY+.12,z+.71,.25,dazed?.14:.3,.1,ink);
      box(x+side*.46,faceY+.43,z+.73,.61,.15,.13,mane,side*(dazed?-.4:.32));
      gem(x+side*.47,faceY-.29,z+.78,.22,.43,.15,ivory,side*.13);
      const reach=rush?.48:breath*.32;
      round(x+side*1.22,1.46+y+breath*.35,z+.12,.61,1.48,.62,mane,side*(.34+reach));
      round(x+side*(1.48+reach),.86+y+breath*.72,z+.42,.67,.58,.67,plum);
      for(const claw of [-.18,.05,.26])gem(x+side*1.51+claw,.65+y+breath*.72,z+.65,.14,.42,.18,ivory,side*.2);
    }
    round(x,faceY-.51,z+.56,1.18,.24,.43,mane);
    round(x+.09,faceY-.42,z+.75,.57,.14,.16,[.81,.39,.45]);
    round(x,faceY-.01,z+.76,.64,.32,.44,[.56,.32,.43]);
    if(dazed)for(let i=0;i<3;i++){
      const a=scene.time*3+i*2.1;gem(x+Math.cos(a)*.91,faceY+1.21,z+Math.sin(a)*.51,.23,.32,.17,gold);
    }
  }
  function pump(x,z,color,angle){
    const {steel,shadow,light}=nightColors;
    round(x,.53,z,1.45,1.05,.92,steel);box(x,.16,z,1.79,.27,1.15,shadow);
    round(x,.91,z+.43,.91,.91,.15,color);round(x,.91,z+.54,.68,.68,.08,shadow);
    for(let j=0;j<3;j++){const a=angle+j*Math.PI/3;box(x,.91,z+.62,.075,.69,.08,color,a);}
    round(x,.91,z+.68,.22,.22,.12,light);
    box(x+.62,1.24,z,.16,.98,.2,steel);round(x+.62,1.75,z,.54,.54,.15,light);
    box(x+.62,1.75,z+.1,.06,.33,.05,shadow,Math.sin(angle));
  }
  function drawDrain(scene){
    const {mint,light,steel,shadow,pink}=nightColors,t=scene.time,h=scene.hydro;
    for(let x=2;x<64;x+=4){
      if(Math.abs(x-focalRange)>18)continue;
      const brick=[.24,.31,.34];
      box(x,1.88,-5.9,4,4.4,1,brick);box(x,1,-5.27,4,.43,.34,[.48,.32,.22]);
      box(x,2.85,-5.26,4,.25,.35,steel);
      for(const off of [-1.55,1.55])box(x+off,1.85,-5.18,.24,3.7,.41,shadow);
      box(x,3.5,-5.03,1.33,.16,.29,light);
      round(x,.033,0,3.92,.066,7.5,[.12,.37,.39]);
      for(let j=0;j<4;j++){const drift=reduced.matches?0:t;box(x-1.5+j,.08,3.2-(drift*1.8+j*1.72)%6.4,.55,.035,.09,mint);}
    }
    const wheels=[SEWER_POINTS[1],SEWER_POINTS[2],SEWER_POINTS[3],...DRAINS];
    wheels.forEach((p,i)=>pump(p.x,p.z,i%2?mint:light,t*(scene.progress>i?3:.6)));
    // Mechanical crocodile with a hinged jaw, riveted snout and articulated tail.
    const x=scene.progress<1?6:52,z=scene.progress<1?-3:0;
    const attack=scene.progress===5,jaw=attack&&h.turn%2&&h.clock<2?.28:.04;
    const green=[.22,.48,.34],belly=[.79,.71,.41],coat=[.16,.32,.31],ivory=[1,.89,.65];
    const bob=.06*Math.sin(t*3);
    round(x,1.08+bob,z,2.35,1.65,1.45,green);round(x,1.06+bob,z+.63,1.59,1.05,.35,belly);
    for(let j=0;j<7;j++){
      const sway=attack&&h.turn%2===0?Math.min(1,h.clock)*.63:0;
      round(x+1.05+j*.32,.68+sway*j*.24,z-.19-j*.12,.85-j*.08,.7-j*.07,.8-j*.08,green);
      gem(x+.7+j*.3,1.11+sway*j*.24,z-.19-j*.12,.29,.39,.24,belly);
    }
    for(const side of [-1,1]){
      round(x+side*.79,.39,z+.21,.73,.63,.91,coat);
      round(x+side*.47,2.08+bob,z+.31,.56,.61,.4,green);
      round(x+side*.47,2.16+bob,z+.52,.33,.36,.15,ivory);round(x+side*.47-.05,2.15+bob,z+.6,.12,.19,.07,shadow);
    }
    round(x,1.77+bob,z+.73,1.67,.55,1.34,green);
    round(x,1.42+bob-jaw,z+.76,1.63,.29,1.29,belly);
    for(let row=0;row<3;row++)for(const side of [-1,1]){
      round(x+side*(.36+row*.12),1.87+bob-row*.028,z+1.18-row*.27,.138,.07,.17,coat);
      gem(x+side*(.45+row*.12),1.54+bob,z+1.12-row*.25,.105,.15,.12,ivory);
    }
    for(let j=-2;j<=2;j++)gem(x+j*.27,1.53+bob,z+1.27,.14,.25,.13,ivory);
    round(x,2.46+bob,z,1.31,.32,.93,light);round(x,2.39+bob,z+.42,.36,.34,.23,mint);
    if(attack&&h.clock<2.25){
      if(h.turn%2)box(49,.11,h.targetZ,9,.1,1.6,h.clock<1.35?light:mint);
      else{
        const r=h.clock<1?.48:Math.max(.1,(h.clock-1)*6);
        for(let j=0;j<28;j++){const a=j*Math.PI/14;round(52+r*Math.cos(a),.14,r*Math.sin(a),.23,.21,.23,h.clock<1?light:mint);}
      }
    }
    const next=scene.progress<5?SEWER_POINTS[scene.progress]:scene.progress===5?DRAINS[h.turn%2]:null;
    if(next)gem(next.x,2.1+bob,next.z,.28,.41,.28,scene.progress===3&&!pressureLow(t)?pink:light);
  }
  function drawPassage(scene){
    const d=nightDistrict(scene),id=scene.district,{light,mint,steel,shadow,pink}=nightColors;
    const accent=[light,mint,pink,mint,steel,pink,light,mint,pink][id],z=-(d.depth||1.7)-.8;
    for(let x=2;x<d.length;x+=3.4){
      if([0,1,6].includes(id)){
        box(x,1.94,z,3.32,3.88,.55,shadow);box(x,1.82,z+.3,1.92,1.54,.15,steel);
        if(id===6)gem(x,1.83,z+.46,.85,1.33,.48,accent);
        else{box(x,2.12,z+.44,1.33,.12,.08,accent);for(const dx of [-.45,0,.45])round(x+dx,1.61,z+.44,.17,.17,.08,accent);}
        box(x,3.45,z+.42,2.3,.13,.22,light);
      }else if(id===4||id===5){
        box(x,1.62,z,.18,3.24,.18,steel);
        box(x+1.55,2.1,z,.14,3.62,.13,steel,-.97);
        if(id===5){for(const dy of [2.5,3.2,3.7])box(x,dy,z,1.63,.09,.12,accent);gem(x,4,z,.23,.31,.23,light);}
      }else if(id===7)pump(x,z,accent,scene.time+x);
      else if(id===8){gem(x,1.46,z,1.3,3.05,1,accent);gem(x+.83,.78,z+.22,.71,1.59,.81,steel);}
      else{box(x,1.18,z,2.7,2.35,.66,shadow);box(x,1.84,z+.4,2.83,.41,.22,pink);round(x,1.88,z+.55,.21,.21,.12,light);}
    }
    passageMarks(scene).forEach((m,i)=>{
      const active=scene.stamps===i;
      round(m.x,.05,m.z,1.42,.11,1.42,active?light:steel);
      if(i>=scene.stamps)gem(m.x,1+.1*Math.sin(scene.time*3),m.z,.48,.69,.37,active?light:accent);
    });
  }
  function drawSignalBridge(scene){
    const {bridge,time}=scene,{steel,stone,light,mint,shadow,pink}=nightColors;
    const blue=[.24,.72,.95],gold=[1,.72,.25],ivory=[.94,.83,.65],river=[.13,.3,.43];
    const color=bridge.route==='air'?gold:blue;
    const glow=bridge.stage===4?mint:bridgeOpen(bridge)?mint:bridge.clock<.8&&bridge.stage===3?light:pink;
    box(22,-3.3,0,66,.15,28,river);
    for(let strip=0;strip<26;strip++){
      const x=strip*2.35-8,z=(strip*3.4)%19-9;
      box(x,-3.21,z,1.8+(strip%3)*.65,.025,.11,[.23,.42,.55]);
    }
    for(const tower of [1,10,23,39]){
      box(tower,-.1,-2.2,1.45,7,.82,stone);box(tower,3.35,-2.2,1.64,.25,1.02,steel);
      gem(tower,3.62,-2.2,.37,.38,.35,bridge.stage===4?mint:light);
    }
    for(let x=0;x<44;x+=.82){
      const cable=1.5+1.6*Math.pow(Math.sin(x*.17+.1),2);
      box(x,cable,-2.24,.88,.07,.07,bridge.stage===4?mint:steel);
      if(x<13||x>=21)box(x,cable/2,-2.24,.035,cable,.035,[.41,.4,.45]);
    }
    const flashes=reduced.matches?0:.14*Math.sin(time*5);
    character(BRIDGE.builder,0,-.55,'builder',1,0);
    if(!bridge.stage)gem(BRIDGE.builder,1.9+flashes,-.27,.28,.4,.26,light);
    for(const [x,tint,route] of [[BRIDGE.ferrySwitch,blue,'ferry'],[BRIDGE.airSwitch,gold,'air']]){
      const lit=bridge.stage===1||bridge.route===route;
      box(x,.42,-.45,.49,.84,.42,steel);box(x,1.1,-.48,1.07,.52,.24,lit?tint:shadow);
      if(route==='ferry')box(x,1.11,-.33,.63,.1,.04,ivory);
      else for(let step=0;step<3;step++)box(x+(step-1)*.19,1+step*.1,-.33,.2,.08,.04,ivory);
      if(bridge.stage===1)gem(x,1.7+flashes,-.4,.24,.34,.23,tint);
    }
    if(bridge.stage>=2&&bridge.route==='air'){
      round(12.2,.07,0,1.52,.14,1.48,gold);
      for(const path of BRIDGE.air)box(path.x,path.y-.12,1.73,path.w,.12,.08,gold);
      if(bridge.stage===2)for(let arrow=0;arrow<3;arrow++)gem(12.25,.4+arrow*.36+flashes,.22,.21,.23,.22,gold);
    }else if(bridge.route==='ferry'){
      const ferry=nightPlatforms(scene).find(platform=>platform.ferry);
      round(ferry.x,-.4,0,2.7,.74,2.7,[.19,.43,.69]);
      box(ferry.x,.04,1.75,2.56,.12,.13,blue);
      for(const side of [-.99,.99])round(ferry.x+side,.2,1.28,.21,.4,.24,ivory);
    }
    if(bridge.stage>=2){
      box(BRIDGE.landing,.04,0,1.1,.07,2.6,bridge.stage>=3?mint:steel);
      box(BRIDGE.landing,.64,-.8,.07,1.28,.07,steel);
      box(BRIDGE.landing+.27,1.16,-.8,.52,.28,.12,bridge.stage>=3?mint:color);
    }
    round(BRIDGE.brake,.04,0,1.5,.08,1.5,bridge.braked?mint:steel);
    box(BRIDGE.brake,.43,-.66,.35,.86,.35,steel);
    box(BRIDGE.brake,bridge.braked?.8:1,-.66,.74,.18,.24,bridge.braked?mint:blue);
    const x=BRIDGE.signal;
    for(const wheel of [-.85,.85])round(x+wheel,.35,0,.68,.67,1.55,shadow);
    round(x,.85,0,2.68,1.21,1.38,[.64,.36,.19]);
    round(x-.41,1.37,.06,1.3,1.3,1.18,steel);
    round(x-.44,1,.69,.68,.68,.3,glow);
    for(let latch=0;latch<2;latch++)box(x+.22+latch*.38,1.02,.68,.25,.49,.13,latch<bridge.seals?light:mint);
    if(bridge.stage<4)for(let beam=0;beam<5;beam++)box(x-1.07,.19+beam*.38,0,.075,.09,2.49,glow);
    if(bridge.stage===3&&bridge.clock<.8)box(x-3.85,.03,0,7.7,.045,2.55,[.66,.3,.2]);
    const wave=bridgeWave(bridge);
    if(wave!==null){box(wave,.17,0,.24,.34,2.9,pink);box(wave,.35,0,.13,.06,2.78,ivory);}
    if(bridge.stage===4){
      box(38,.07,-.48,7.6,.12,.18,mint);
      for(const station of [36,38,40])lamp(station,-.9,mint);
      box(37,1.05,-1.15,1.52,1.2,.23,blue);box(37,1.05,-1.01,1.18,.92,.07,ivory);
      for(const stroke of [-1,0,1])gem(37+stroke*.16,1.17,-.96,.14,.29,.12,[.73,.42,.19]);
    }
  }
  function drawDistrict(scene,viewer){
    const district=nightDistrict(scene), {grass,steel,stone,light,mint,shadow,pink}=nightColors;
    const ground=scene.district===0?[.32,.31,.38]:nightGround[scene.district];
    for(const {x,z=0,y,w,d=3.4} of nightPlatforms(scene)){
      box(x,y-.52,z,w,.76,d,ground.map(value=>value*.72));box(x,y-.075,z,w,.15,d,ground);
      box(x,y-.19,z+d/2-.065,w,.085,.12,y>0?pink:light);
      for(let edge=x-w/2+.24;edge<x+w/2-.16;edge+=1.46)box(edge,y-.38,z+d/2-.027,.13,.28,.05,ground.map(value=>value*.49));
    }
    if(scene.passage)drawPassage(scene);
    else if(scene.district===3&&!scene.free)drawDrain(scene);
    else if(isBridge(scene))drawSignalBridge(scene);
    else if(scene.district===0){
      const brass=[.92,.59,.22], bricks=[.44,.27,.24], cobble=[.58,.44,.31], awning=[.79,.29,.25];
      box(12,-.56,-.1,36,.55,24,[.15,.28,.26]);
      for(let x=-10;x<district.length+8;x+=2.6){
        const height=3.6+Math.sin(x*13)*1.25;
        const facade=x%3>1?[.38,.27,.39]:x%2>1?[.28,.45,.48]:[.42,.32,.28];
        box(x,height/2-.2,-9.6,2.42,height,1.5,facade);box(x,height-.12,-9.6,2.55,.28,1.6,[.28,.33,.42]);gem(x,height+.27,-9.6,2.62,1.02,1.68,[.23,.3,.39]);
        for(const offset of [-.65,.65])for(let row=1;row<=2;row++){
          box(x+offset,height*(.25+row*.21),-8.84,.42,.64,.04,[.26,.24,.31]);box(x+offset,height*(.25+row*.21),-8.801,.3,.49,.027,[.96,.68,.39]);
        }
      }
      for(let x=.5;x<24;x+=1.05){
        box(x,.017,-.36,1.01,.04,.68,cobble);box(x+.19,.017,.37,1.01,.04,.68,[.5,.4,.32]);
        box(x,.022,1.85,1.05,.05,.077,steel);box(x,.022,2.53,1.05,.05,.077,steel);
        box(x,.01,2.19,.17,.02,.92,bricks);
      }
      for(const x of [1,4,11,17,22]){
        round(x,1.03,-4.68,.37,2.23,.37,bricks);
        for(const [offset,height,color] of [[-.67,2.62,[.28,.47,.29]],[.48,2.87,[.34,.52,.3]],[0,3.32,[.42,.54,.31]]])round(x+offset,height,-4.76,1.8,1.45,1.82,color);
      }
      for(const x of [3,6,9,12,17,21])lamp(x,x===9?-2.7:-3.9,scene.ending==='dawn'?steel:scene.ending==='restore'?light:[6,9].includes(x)?mint:light);
      for(const [x,color] of [[4,awning],[12,[.24,.61,.58]],[18,[.92,.55,.24]]]){
        for(const offset of [-.8,.8])box(x+offset,1.02,4.4,.12,2.03,.15,bricks);
        box(x,.61,4.47,1.58,1.22,.72,bricks);box(x,1.24,4.36,1.79,.13,.98,cobble);
        for(let stripe=-2;stripe<=2;stripe++)round(x+stripe*.34,2,4.25,.4,.27,1.68,stripe%2===0?color:[.92,.72,.48]);
        for(const offset of [-.52,.02,.51])round(x+offset,1.36,4.08,.29,.21,.31,offset<0?awning:brass);
      }
      for(let flag=0;flag<26;flag++){
        const span=flag%7/7, x=1.5+flag*.85, y=3.82-Math.sin(span*Math.PI)*.52;
        box(x,y,-1.85,.88,.036,.034,brass);gem(x,y-.18,-1.85+(reduced.matches?0:.09*Math.sin(scene.time*2+flag*.45)),.45,.4,.06,[awning,mint,brass,[.53,.46,.88]][flag%4]);
      }
      for(let pot=0;pot<8;pot++){
        const x=1.6+pot*2.7,z=pot%2?-4:3.72;
        round(x,.21,z,.54,.42,.51,[.62,.31,.25]);round(x,.47,z,.64,.43,.57,grass);
        for(const petal of [-.2,.03,.22])round(x+petal,.62+Math.sin(petal*7)*.09,z,.2,.18,.19,pot%2?pink:light);
      }
      for(const x of [20.7,23.1])box(x,1.37,0,.29,2.74,.65,bricks);
      for(let stoneIndex=0;stoneIndex<=8;stoneIndex++){const angle=stoneIndex*Math.PI/8;box(21.9+Math.cos(angle)*1.2,2.6+Math.sin(angle)*1.2,0,.43,.43,.65,brass);}
      if(!scene.free){
        // Lanterns cast warm islands of light along the old tram line.
        for(let x=2;x<56;x+=3){
          const z=-1.85,y=3.08+.18*Math.sin(x);
          box(x,y+.35,z,.035,.69,.035,brass);
          round(x,y,z,.48,.58,.48,x%2?pink:light);
          for(const dy of [-.23,.23])round(x,y+dy,z,.35,.07,.35,brass);
          gem(x,y-.42,z,.09,.3,.09,awning);
        }
        // Canal, timber footbridge, floating crates and mooring posts.
        box(32,-.83,0,6,.12,14,[.08,.43,.51]);
        for(let i=0;i<18;i++){
          const z=-5+(i%7)*1.5;
          box(29.3+(i*.77)%5.6,-.75,z,.38+.18*Math.sin(scene.time+i),.025,.055,mint);
        }
        for(let x=29;x<35.2;x+=.48)box(x,.01,-3,.44,.035,1.53,bricks);
        for(const x of [29,32,35]){
          box(x,.58,-3.74,.13,1.35,.13,brass);
          round(x,1.29,-3.74,.24,.24,.24,light);
        }
        box(32,.97,-3.74,6,.08,.09,bricks);
        for(const [i,spot] of [NIGHT_MARKET.low,NIGHT_MARKET.high].entries()){
          const size=i?.65:1.1;
          const active=scene.progress>=5+i;
          for(const side of [-1,1])box(spot.x+side,1.25,spot.z,.2,2.5,.23,bricks);
          box(spot.x,2.47,spot.z,2.3,.2,.35,brass);
          round(spot.x,1.85,spot.z,size,size*1.2,size,active?light:brass);
          round(spot.x,1.52,spot.z,size*1.2,.18,size*1.2,active?light:brass);
          gem(spot.x,1.32,spot.z,.21,.32,.21,steel);
        }
        const moth=marketMoth(scene.time),wing=reduced.matches?.1:Math.sin(scene.time*8)*.23;
        round(moth.x,moth.y,moth.z,.68,1.15,.68,[.17,.13,.27]);
        round(moth.x,moth.y-.2,moth.z+.24,.44,.58,.38,moth.warning?pink:light);
        for(const side of [-1,1]){
          gem(moth.x+side*.69,moth.y+.22+wing,moth.z,1.27,.84,.31,[.48,.25,.61]);
          gem(moth.x+side*1.06,moth.y+.56+wing,moth.z,.67,.8,.18,[.74,.45,.72]);
          gem(moth.x+side*.55,moth.y-.3-wing,moth.z,.79,.69,.23,[.23,.28,.49]);
          round(moth.x+side*.68,moth.y+.28+wing,moth.z+.17,.35,.32,.15,moth.warning?pink:light);
          gem(moth.x+side*.23,moth.y+.69,moth.z,.15,.46,.12,brass);
        }
        // The clock above the station is visible from the bell square.
        box(55,2.55,-2,3.6,5.1,1.75,[.26,.34,.49]);
        gem(55,5.56,-2,4.1,2.25,2.38,[.23,.48,.51]);
        round(55,4,-1.08,2.04,2.04,.14,brass);round(55,4,-.96,1.75,1.75,.1,light);
        box(55,4.25,-.85,.09,.53,.08,steel);box(55.26,4,-.85,.58,.09,.08,steel);
        const awake=scene.progress===7;
        const opening=awake?Math.min(1,(scene.time-scene.market.dawn)/1.6):0;
        if(awake){
          const trainX=55+Math.max(0,11-(scene.time-scene.market.dawn)*3.3);
          for(let car=0;car<2;car++){
            const tx=trainX+car*3.1;
            metroCarriage(tx,.84,-4.15,3.04,(trainX-55)*4);
          }
          for(let i=0;i<9;i++){const a=scene.time*.8+i;gem(47+i+Math.cos(a)*.54,1.55+Math.sin(a*1.6)*.52,Math.sin(a)*2,.14,.2,.14,light);}
        }
        for(const side of [-1,1])box(55+side*(.54+opening*1.15),1.5,-.66,1.03,1.67,.12,[.21,.35,.39]);
        devourer(scene);
        // Amber ticket windows, fluted pilasters and the copper station canopy.
        for(const off of [-1.47,1.47]){
          box(55+off,1.99,-1.02,.29,3.97,.32,bricks);
          for(const y of [.18,1.2,2.7,3.82])box(55+off,y,-.98,.39,.12,.41,brass);
        }
        box(55,1.36,-1.02,2.2,2.26,.22,bricks);
        for(const off of [-.55,.55]){
          box(55+off,1.49,-.85,.94,1.61,.1,[.98,.64,.27]);
          box(55+off,1.49,-.77,.07,1.61,.08,steel);
          box(55+off,1.66,-.77,.94,.08,.08,steel);
        }
        box(55,2.73,-.61,3.89,.19,1.36,[.27,.55,.53]);
        for(const [x,z,color] of [[27,-4.5,awning],[38,-4.7,[.25,.57,.52]],[47,-4.6,[.5,.33,.61]],[41,4.5,awning]]){
          box(x,.6,z,2.65,1.2,.9,bricks);
          for(const side of [-1,1])box(x+side*1.22,1.52,z,.12,3,.14,brass);
          for(let i=-3;i<=3;i++){
            const stripe=i%2?color:[.91,.76,.55];
            box(x+i*.4,2.86,z,.41,.14,1.65,stripe);
            round(x+i*.4,2.7,z+.76,.41,.44,.14,stripe);
          }
          if(x===47){
            box(x,3.16,z+.51,2.36,.83,.12,[.12,.36,.41],-.08);
            round(x,3.18,z+.62,.92,.41,.1,[.92,.76,.55],-.08);
            gem(x-.56,3.2,z+.62,.45,.41,.1,light);round(x+.24,3.23,z+.69,.08,.08,.05,steel);
            for(let i=0;i<4;i++)box(x-.97+i*.55,3.39,z+.6,.2,.035,.04,mint,-.12);
          }
          for(let fruit=0;fruit<9;fruit++){
            const dx=fruit%3*.22,dz=Math.floor(fruit/3)*.19;
            round(x-.98+dx,1.29,z+dz-.23,.24,.22,.24,awning);
            gem(x+.24+dx,1.31,z+dz-.23,.24,.3,.21,light);
          }
        }
        for(const x of [26,37,42,49,54]){
          lamp(x,4.6,light);
          box(x+.85,.21,4.3,.95,.42,.69,bricks);
          for(let k=0;k<4;k++)round(x+.48+k*.22,.52,4.3,.36,.41,.43,[.29,.55,.4]);
        }
        for(let i=0;i<12;i++){const a=i*Math.PI/6;round(55+.72*Math.sin(a),4+.72*Math.cos(a),-.85,.08,.1,.05,steel);}
        const {cart,beam}=scene.market, {lamp:post,latch}=NIGHT_MARKET;
        const cat=scene.players[viewer];
        const runner=scene.players.length===2?viewer===1:beam;
        const target=[NIGHT_MARKET.crate,runner?latch:post,{x:cart,z:latch.z},{x:cart,z:latch.z},{x:32,z:-3},NIGHT_MARKET.high,scene.market.devourer?.phase==='dazed'?SWITCH_POST:LIGHT_POOLS[scene.market.devourer?.freed??0],district.exit][scene.progress];
        if(target){
          const dx=target.x-cat.x,dz=target.z-cat.z;
          const reach=Math.min(1,2.3/Math.max(.01,Math.hypot(dx,dz)));
          const beat=reduced.matches?0:Math.sin(scene.time*4);
          const x=cat.x+dx*reach,z=cat.z+dz*reach,y=1.48+.12*beat;
          const glow=scene.progress===1?(runner?pink:mint):light;
          gem(x,y,z,.25,.36,.25,glow);
          for(const wing of [-1,1])round(x+wing*.15,y+.09,z,.19,.08,.12,cobble);
        }
        box(cart,.39,latch.z,1.48,.46,.91,bricks);
        for(const offset of [-.49,.49])for(const side of [-.47,.47])round(cart+offset,.18,latch.z+side,.36,.33,.17,steel);
        round(cart-.15,.72,latch.z,.8,.49,.59,cobble);gem(cart+.4,.68,latch.z,.24,.32,.24,mint);
        if(scene.progress===1){
          box(latch.x,.42,latch.z+.87,.21,.84,.22,steel);gem(latch.x,.93,latch.z+.87,.34,.33,.34,scene.market.leverHeld?pink:beam?mint:brass);
          for(let index=0;index<=20;index++){
            const span=index/20;
            if(beam||index===0||index===20)round(post.x+(latch.x-post.x)*span,2.05-1.11*span,post.z+(latch.z+.87-post.z)*span,beam?.23:.4,beam?.19:.42,beam?.23:.4,mint);
          }
        }
        if(awake)character(47,.04,-3.75,'raccoon',1,.06*Math.sin(scene.time*4),scene.time*3);
        else if(scene.progress>0)character(scene.progress===2?Math.max(14,cart-1.9):15.1,0,3.03,'raccoon',1,Math.sin(scene.time*12)*.035,scene.progress===2?scene.time*14:0);
        if(scene.progress===3)gem(cart,1.28,latch.z,.32,.47,.32,mint);
      }
      if(scene.free){
        character(5,0,-1,'keeper',1);character(7,0,1.25,scene.ally==='rat'?'rat':'pigeon',-1);
        if(scene.ending==='dawn'){gem(-1,4,-8,3,3,1,[1,.65,.25]);box(5.85,.3,-1,.64,.6,.51,steel);gem(5.85,.68,-1,.33,.34,.28,mint);}
        else{lamp(7,-1,light);gem(5.85,1.04,-.65,.42,.3,.29,light);}
        if(scene.secrets.length>=3)for(const x of [9,10.5,12]){box(x,.61,2.8,.87,1.22,.45,stone);gem(x,1.34,2.8,.47,.37,.36,light);}
      }
    }else if(scene.district===1){
      const m=scene.metro,live=!scene.free,aboard=live&&m.stage>0;
      const enamel=[.09,.38,.4],copper=[.73,.42,.22],tile=[.45,.51,.53],ivory=[.91,.79,.56];
      const drift=aboard&&m.stage===1?(scene.time*5.8)%6:0;
      // Tunnel lining runs past the carriage. Recessed arches frame the station lights.
      box(22,1,-5.6,90,16,1.2,[.12,.16,.23]);
      box(22,-2.4,0,90,.6,13,[.14,.16,.19]);
      for(let bay=-2;bay<10;bay++){
        const x=bay*6-drift;
        if(Math.abs(x-focalRange)>18)continue;
        box(x,1.7,-4.88,5.9,5.1,.21,[.24,.31,.35]);
        box(x,1.62,-4.7,5.78,.23,.12,enamel);
        for(const side of [-1,1]){
          box(x+side*2.71,1.18,-4.42,.34,4.25,.52,tile);
          box(x+side*2.2,3.63,-4.41,.35,1.55,.51,tile,-side*.72);
        }
        box(x,4.18,-4.42,3.57,.31,.52,tile);
        box(x,2.46,-4.49,2.26,.9,.13,enamel);
        box(x,2.76,-4.39,1.99,.06,.06,ivory);
        for(let dot=0;dot<3;dot++)round(x-.54+dot*.54,2.35,-4.36,.18,.18,.07,dot===1?light:ivory);
        box(x,.38,-4.38,5.8,.12,.11,copper);
        box(x,3.53,-4.16,1.86,.24,.33,shadow);box(x,3.45,-3.96,1.54,.12,.1,light);
        for(const rail of [-1.1,.92])box(x,-1.89,rail,6.02,.14,.14,steel);
        for(let tie=0;tie<7;tie++)box(x-2.55+tie*.83,-2.04,-.1,.21,.18,2.93,[.35,.27,.22]);
      }
      if(aboard){
        const spin=m.stage===1?-scene.time*25:0;
        metroCarriage(25.2,-.88,.76,4.38,spin);
        metroCarriage(29.77,-.88,.76,4.38,spin);
        drawMetroRat(scene);
      }else{
        const train=live?m.rear:5+(scene.time*5)%48;
        for(let car=0;car<3;car++)metroCarriage(train+1.74+car*4.35,.75,-1.94,4.19,-train*4);
        if(live){
          box(train,1.03,-1.14,.14,.82,.12,light);box(train+.18,1.42,-1.14,.49,.12,.14,light);
          round(train-.19,.61,-1.19,.23,.24,.13,pink);
          gem(train,1.8+Math.sin(scene.time*4)*.1,-1.12,.21,.34,.21,light);
        }
        for(const slab of nightPlatforms(scene)){
          if(slab.y>0)continue;
          box(slab.x,-.62,.87,slab.w,1.14,.48,[.25,.29,.36]);
          for(let x=slab.x-slab.w/2+.22;x<slab.x+slab.w/2;x+=.62)box(x,.02,.72,.42,.045,.18,ivory);
        }
      }
      if(live){
        const post=m.stage?24.5:3;
        box(post,.54,-.65,.24,1.08,.26,steel);
        round(post,1.17,-.65,.38,.39,.3,(m.stage?m.relay:m.braking)?mint:light);
      }
    }else if(scene.district===2){
      const cyan=[.19,.87,.88],rose=[.96,.33,.56],gold=[1,.76,.33],navy=[.12,.16,.28],glass=[.19,.25,.39];
      const t=reduced.matches?0:scene.time,ready=!scene.free&&scene.progress===4;
      // Theatre fronts, illuminated marquees and huge animated signs below the skyline.
      for(let i=-1;i<9;i++){
        const x=1+i*4.4,h=5+Math.abs(i%3)*1.5,color=i%2?cyan:rose;
        box(x,h*.5,-7.4,4.27,h,1.5,glass);box(x,h+.13,-7.4,3.9,.25,1.4,navy);
        for(const side of [-1,1])box(x+side*1.97,2.55,-6.55,.11,5.1,.12,color);
        for(let row=0;row<3;row++)for(let col=-1;col<=1;col++){
          box(x+col*.94,h-.44-row*.62,-6.6,.57,.29,.12,(row+col+i)%3?gold:navy);
        }
        box(x,2.6,-6.38,3.7,1.82,.28,navy);
        for(let led=0;led<10;led++){
          const lx=x-1.58+led*.35;
          box(lx,1.83,-6.17,.19,.09,.06,(led+Math.floor(t*3)+i)%4?color:gold);
        }
        if(i%2){
          round(x,2.73,-6.08,1.24,.56,.17,cyan);gem(x-.77,2.74,-6.08,.58,.58,.16,gold);
          round(x+.33,2.83,-5.97,.12,.12,.06,navy);
          for(let k=0;k<3;k++)round(x+.77+k*.24,2.65+.15*Math.sin(t*2+k),-6.11,.12,.12,.08,cyan);
        }else{
          const wing=.2*Math.sin(t*3+i);
          round(x,2.71,-6.1,.76,.46,.18,rose);
          for(const side of [-1,1])gem(x+side*.48,2.86+wing,-6.1,.78,.34,.18,gold,side*(.38+wing));
        }
        box(x,.98,-6.11,4.01,.2,.9,color);
        for(const off of [-.67,.67])box(x+off,.46,-6.4,1.04,.77,.12,[.48,.43,.36]);
      }
      // The clock tower and theatre share a junction between the two routes.
      box(14,3.77,-7.08,3.34,7.5,1.63,navy);
      for(let step=0;step<3;step++)box(14,7.68+step*.48,-7.08,3.1-step*.65,.47,1.55-step*.25,glass);
      round(14,4.14,-6.08,2.48,2.48,.3,gold);round(14,4.14,-5.89,2.19,2.19,.15,navy);
      for(let tick=0;tick<12;tick++){
        const angle=tick*Math.PI/6;
        round(14+.92*Math.sin(angle),4.14+.92*Math.cos(angle),-5.76,.12,.12,.06,cyan);
      }
      const hand=t*.24;
      box(14-.31*Math.sin(hand),4.14+.31*Math.cos(hand),-5.74,.075,.66,.065,gold,hand);
      box(14.18,4.34,-5.72,.09,.58,.06,rose,-.72);
      box(21,3.03,-5.94,3.43,1.89,.22,navy);
      for(let j=0;j<7;j++){
        const count=ready?1.3:.38+.72*Math.abs(Math.sin(t*1.8+j*.87));
        box(19.78+j*.4,2.28+count/2,-5.76,.21,count,.08,ready?gold:j%2?rose:cyan);
      }
      // Traffic passes on the cross street, below the pedestrian decks.
      box(15,-1.82,-.1,40,.3,13,navy);
      for(let i=0;i<4;i++){
        const x=(i*9+t*2.7)%37-3,z=i%2?-1.3:1.15;
        round(x,-1.2,z,2.16,.58,.87,i%2?gold:rose);
        round(x-.12,-.91,z,1.12,.54,.72,glass);
        for(const dx of [-.62,.64])round(x+dx,-1.48,z+.35,.39,.39,.14,shadow);
        box(x+.93,-1.22,z+.39,.2,.14,.1,light);
      }
      for(const x of [3,8,21,26])lamp(x,-5.2,ready?gold:cyan);
      for(let i=0;i<4;i++){
        const x=1+(i*1.9+t*.58)%8;
        character(x,0,-5.5,i%2?'pigeon':'raccoon',1,.035*Math.sin(t*5+i),t*6+i);
      }
      if(!scene.free){
        if(scene.ally==='rat'){
          SQUARE_PADS.forEach((pad,i)=>{
            const color=scene.progress>=3?cyan:i?gold:cyan;
            round(pad.x,.05,pad.z,1.27,.1,1.27,color);
            box(pad.x,.39,pad.z-.43,.49,.72,.36,navy);
            gem(pad.x,.87,pad.z-.43,.3,.36,.25,color);
          });
          if(scene.progress>=3){
            for(let i=0;i<8;i++){
              const x=12.42+i*.87;
              box(x,.036,-3,.12,.065,2.32,glass);
              for(const side of [-1,1])box(x,.09,-3+side*1.15,.77,.17,.14,cyan);
            }
            box(15.5,.45,-4.2,6.85,.08,.07,steel);
            for(const x of [12.2,15.5,18.8])box(x,.24,-4.2,.09,.51,.09,steel);
            const x=squareScanner(scene.time);
            for(const side of [-1,1])box(x,.33,-3+side*1.15,.15,.65,.18,navy);
            box(x,.4,-3,.11,.12,2.37,rose);
          }
        }
        if(scene.ally==='pigeon'){
          SQUARE_FEATHERS.forEach((f,i)=>{
            const deck=f.y-.75,color=i<scene.progress?gold:rose;
            box(f.x,deck+.025,f.z,1.32,.05,1.87,navy);
            for(const side of [-1,1])box(f.x,deck+.069,f.z+side*.91,1.37,.08,.1,color);
            for(let dot=0;dot<=i;dot++)round(f.x+(dot-i/2)*.29,deck+.09,f.z,.17,.055,.17,gold);
            if(i!==scene.progress)return;
            const y=f.y+.12*Math.sin(t*4);
            box(f.x,y,f.z,.66,.43,.15,[1,.9,.69],-.14);
            gem(f.x,y+.045,f.z+.09,.38,.24,.1,rose);
          });
        }
        if(scene.ally){
          const rat=scene.ally==='rat',z=rat?-3:3,color=rat?cyan:rose;
          box(22.4,.53,z,.89,1.06,.72,rat?navy:rose);
          round(22.4,1.1,z,.99,.43,.77,color);
          box(22.4,.97,z+.4,.54,.12,.06,shadow);
          if(scene.progress===3)gem(22.4,1.71+.11*Math.sin(t*4),z,.3,.4,.23,gold);
          if(ready)for(let i=0;i<7;i++)round(23+i*.6,.03,z*(1-i/6),.27,.045,.16,color);
        }
      }
    }else{
      for(let x=2;x<district.length;x+=3){
        const z=-(district.depth||1.7)-.7;
        if(scene.district===3){box(x,1.6,z,3.05,3.2,.36,shadow);box(x,1.8,z+.29,3.04,.36,.26,steel);box(x,1.8,z+.43,1.35,.07,.07,mint);box(x,.015,3,3,.03,1.25,[.13,.37,.41]);}
        if(scene.district===4){box(x,2,z,.2,4,.21,stone);box(x,2.75,z,3.1,.12,.12,light);box(x,-2,z,3.1,.09,6,[.2,.32,.47]);}
        if(scene.district===5){
          const height=1+(x%5)*.49;box(x,height/2-.6,z,2.95,height,.8,shadow);box(x,height-.93,z+.43,.9,.16,.055,light);
          box(x,height*1.1-.9,z-2.8,2.31,height*2.2,1.2,[.24,.26,.38]);
          for(let row=0;row<3;row++)for(const column of [-.6,.6])box(x+column,row*.68,z-2.17,.29,.3,.06,(x+row)%3?light:[.34,.5,.75]);
          if(x%2===0){box(x,1.35,z,.12,1.64,.1,steel);box(x,2.1,z,.8,.09,.13,steel);round(x+.24,1.34,z,.79,.44,.28,[.73,.54,.42]);}
        }
        if(scene.district===6){box(x,1.8,z,3.05,3.6,.38,stone);box(x,1.78,z+.21,1.5,1.25,.12,light);box(x,1.78,z+.28,1.25,1.04,.12,shadow);}
        if(scene.district===7){
          box(x,1.9,z,3,3.8,.42,shadow);box(x,2.7,z+.25,2.93,.35,.3,steel);
          round(x,1.42,z+.54,1.06,2.85,.99,[.54,.34,.29]);round(x,2.26,z+.66,.91,.38,.87,steel);
          for(let gear=0;gear<6;gear++){const angle=gear*Math.PI/3+scene.time;round(x+Math.cos(angle)*.49,1.39+Math.sin(angle)*.5,z+1.02,.18,.17,.13,light);}
          box(x,1.42,z+1.06,.54,.57,.09,steel);gem(x,1.42,z+1.14,.37,.38,.16,pink);
        }
        if(scene.district===8){box(x,2,z,.32,4,.44,stone);gem(x,2.5,z+.33,.6,1,.45,pink);}
      }
    }
    for(const [index,spot] of district.spots.entries()){
      const kind=spot.kind==='helper'?scene.ally:spot.kind;
      if(scene.free&&scene.district===0||scene.district===1&&!scene.free)continue;
      if(kind==='king'&&(scene.boss||scene.free))continue;
      if(scene.district===2&&kind==='pigeon'){
        const x=spot.x,z=spot.z,wing=reduced.matches?0:.18*Math.sin(scene.time*4);
        for(const side of [-1,1]){
          box(x+side*.15,.16,z,.085,.29,.1,light);round(x+side*.15,.06,z+.08,.18,.09,.27,light);
          gem(x+side*.46,.65+wing,z-.1,.57,.87,.28,[.29,.47,.65],side*(.43+wing));
        }
        round(x,.68,z,.85,.9,.72,[.42,.56,.72]);round(x+.07,1.19,z+.06,.64,.64,.6,[.55,.66,.78]);
        round(x+.05,.99,z+.14,.67,.19,.54,pink);gem(x+.1,1.12,z+.42,.27,.18,.36,light);
        for(const dx of [-.13,.17])round(x+dx,1.26,z+.33,.115,.14,.08,shadow);
        box(x-.29,.61,z+.26,.36,.31,.13,[.69,.41,.21],-.12);
      }else if(scene.district===2&&kind==='rat'){
        character(spot.x,0,spot.z,'rat',1,0);
        for(const side of [-1,1]){round(spot.x+side*.36,1.38,spot.z,.42,.43,.17,steel);round(spot.x+side*.36,1.38,spot.z+.1,.29,.3,.07,pink);}
        round(spot.x,1.44,spot.z, .74,.2,.55,[.75,.21,.32]);box(spot.x,1.41,spot.z+.26,.64,.07,.33,shadow);
      }else if(nightCoats[kind])character(spot.x,0,spot.z,kind,1,.02*Math.sin(scene.time*4));
      else if(kind==='lamp')lamp(spot.x,spot.z,scene.progress?mint:steel);
      else{box(spot.x,.34,spot.z,.81,.68,.7,kind==='crate'?[.65,.43,.25]:steel);gem(spot.x,.81,spot.z,.52,.34,.51,kind==='crown'?light:mint);}
      const target=!scene.free&&(scene.district===2?!scene.ally:scene.progress===index&&!scene.boss?.hp);
      if(target)gem(spot.x,(kind==='king'?2.35:1.82)+.13*Math.sin(scene.time*5),spot.z,.26,.38,.26,mint);
    }
    const cache=NIGHT_CACHES[scene.district];
    if(!scene.passage&&!scene.secrets.includes(scene.district))gem(cache.x,.33,cache.z,.32,.4,.34,light);
    for(const echo of nightEchoes(scene)){
      const angle=reduced.matches?0:scene.time*2+echo.id;
      const height=echo.y+.09*Math.sin(angle);
      gem(echo.x,height,echo.z,.42,.71,.42,[.71,.32,1]);
      gem(echo.x,height,echo.z+.12,.21,.45,.24,[1,.83,1]);
      for(let i=0;i<3;i++){
        const a=angle+i*2.094;
        round(echo.x+.39*Math.cos(a),height+.14*Math.sin(a),echo.z+.38*Math.sin(a),.09,.09,.09,[.97,.59,1]);
      }
    }
    if(scene.boss?.hp)drawNightRival(scene.boss,scene.time);
    for(const spark of scene.trial?.route||[])if(!spark.picked){
      const drift=reduced.matches?0:Math.sin(scene.time*6+spark.x)*.13;
      gem(spark.x,spark.y+drift,spark.z,.33,.61,.34,light);round(spark.x,spark.y+.09+drift,spark.z,.19,.3,.2,[1,.98,.71]);
      round(spark.x,.026,spark.z,.53,.052,.5,[.74,.49,.24]);
    }
    for(const burst of scene.bursts){
      if(burst.kind==='dash'){round(burst.x,burst.y,burst.z,.31,.24,.32,burst.owner?pink:mint);continue;}
      const expand=(.5-burst.life)*2.1;
      for(let spark=0;spark<7;spark++){
        const angle=spark/7*Math.PI*2;gem(burst.x+Math.cos(angle)*expand,burst.y+expand*.57,burst.z+Math.sin(angle)*expand,.08+burst.life*.25,.16,.12,light);
      }
    }
    for(const shot of scene.shots){
      const {x,y,z,vx,vz,style}=shot;
      if(style==='storm'){
        gem(x,y,z,.33,.39,.33,[1,.95,.45]);
        for(let i=1;i<=9;i++){
          const dy=Math.sin(i*1.44)*.12;
          gem(x-vx*i*.005,y+dy,z-vz*i*.005,.21,.21,.21,[.27,.97,1]);
        }
      }else if(style==='lynx'){
        gem(x,y,z,.27,.39,.27,[1,.83,.31]);
        round(x-vx*.023,y,z-vz*.023,.19,.18,.18,[.79,.52,1]);
      }else{
        const color=shot.owner?pink:mint;
        round(x,y,z,.31,.29,.31,color);
        round(x-vx*.028,y,z-vz*.028,.19,.17,.17,color);
      }
    }
    const {x,z}=district.exit;
    for(const side of [-1,1])box(x+side*.7,.92,z,.15,1.84,.22,steel);
    box(x,1.86,z,1.55,.17,.22,nightCanExit(scene)?mint:light);
    scene.players.forEach((player,index)=>{
      if(player.y>=0&&player.y<1.6)round(player.x,.016,player.z,.64+player.y*.12,.028,.44,[.13,.19,.21]);
      if(scene.district===0&&player.z<-2.7){
        const shade=[.19,.17,.24];
        round(player.x+.45,1+player.y,-8.75,.67,.95,.07,shade);
        round(player.x+.49,1.55+player.y,-8.74,.82,.64,.08,shade);
        for(const side of [-1,1])gem(player.x+.49+side*.28,1.89+player.y,-8.73,.26,.43,.08,shade);
      }
      if(!player.hurt||Math.floor(player.hurt*18)%2===0)character(player.x,player.y,player.z,index?'partner':'cat',player.face,Math.sin(player.stride)*.04,player.stride,NIGHT_COSTUMES[scene.costumes?.[index]??index]);
      if(player.sprint>.3){
        for(let i=0;i<3;i++){
          const length=player.sprint*(.84+.23*i);
          const height=.18+i*.22+.05*Math.sin(player.stride+i);
          box(player.x-player.face*(.41+length/2),player.y+height,player.z,length,.045,.045,[.22,.93,1]);
        }
      }
      if(player.jumps===3){
        for(let i=0;i<7;i++){
          const a=i*.9+(reduced.matches?0:scene.time*5);
          gem(player.x+.52*Math.cos(a),player.y+.04,player.z+.52*Math.sin(a),.12,.18,.12,[1,.8,.33]);
        }
      }
      if(player.ward)for(let i=0;i<8;i++){
        const a=i*Math.PI/4+(reduced.matches?0:scene.time);
        gem(player.x+.63*Math.cos(a),player.y+.64+.23*Math.sin(a),player.z+.62*Math.sin(a),.12,.21,.12,[.81,.47,1]);
      }
      if(scene.boss?.hp)for(let heart=0;heart<player.hearts;heart++)gem(player.x-.28+heart*.27,player.y+1.69,player.z,.16,.18,.16,index?pink:mint);
    });
  }
  return scene=>{
    const area=canvas.clientWidth*canvas.clientHeight;
    const ratio=Math.max(1,Math.min(2,Math.max(1.25,window.devicePixelRatio||1),Math.sqrt(8294400/area)));
    const width=Math.round(canvas.clientWidth*ratio),height=Math.round(canvas.clientHeight*ratio);
    if(!width||!height||gl.isContextLost())return;
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    const side=NIGHT_DISTRICTS[scene.district].mode==='side',count=scene.players.length,stacked=count===2&&width<height;
    scene.players.forEach((player,index)=>{
      const start=count===1?0:Math.floor((stacked?height:width)*index/count), end=count===1?(stacked?height:width):Math.floor((stacked?height:width)*(index+1)/count);
      const area=stacked?[0,height-end,width,end-start]:[start,0,end-start,height];
      const sky=scene.free&&scene.district===0?(scene.ending==='dawn'?[.42,.32,.38]:[.14,.23,.34]):nightSky[scene.district];
      gl.uniform1f(uniforms.district,scene.district);
      gl.uniform1f(uniforms.areaRatio,area[2]/area[3]);
      gl.uniform1f(uniforms.clock,reduced.matches?0:scene.time);
      gl.viewport(...area);gl.scissor(...area);gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const horizon=scene.free&&scene.district===0&&scene.ending==='dawn'?[.98,.59,.38]:nightHorizons[scene.district];
      gl.uniform1i(uniforms.skyPass,1);vec('zenith',sky);vec('horizon',horizon);gl.uniform1f(uniforms.scroll,player.x*.083);gl.uniform1f(uniforms.haze,[1,3,6,7,8].includes(scene.district)?0:1);gl.drawArrays(gl.TRIANGLES,0,3);gl.uniform1i(uniforms.skyPass,0);
      const market=scene.district===0&&!scene.free;
      const trainFight=!scene.passage&&scene.district===1&&!scene.free&&scene.metro.stage===1;
      const focalX=trainFight?(player.x+29.5)/2:player.x+(side?1.8:market?1.65:0), focalZ=side?0:market?player.z*.6:player.z;
      focalRange=focalX;
      const eye=[focalX-(market?2.45:0),side?3.5:market?5.7:7,focalZ+(trainFight?8.15:side?10:market?7.2:8)];
      const forward=nightUnit([focalX-eye[0],1-eye[1],focalZ-eye[2]]),right=nightUnit(nightCross(forward,[0,1,0]));
      vec('eye',eye);vec('forward',forward);vec('cameraRight',right);vec('cameraUp',nightCross(right,forward));vec('atmosphere',horizon.map((channel,index)=>channel*.27+sky[index]*.73));gl.uniform1f(uniforms.aspect,area[2]/area[3]);gl.uniform1f(uniforms.lens,1.8-(reduced.matches?0:player.dashTime*.65));drawDistrict(scene,index);
      flush();
    });
  };
}
