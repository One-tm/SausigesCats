import {ARENA_FLAG,CROSSING_FLAG,FLOOR} from './data.js';

const districtProps=[
  ['box','crate','wheel'],
  ['ladder','box','crate'],
  ['rope','wheel','box'],
  ['rock','wheel','ladder'],
  ['crate','rope','rock'],
  ['rope','ladder','wheel'],
  ['wheel','crate','ladder'],
  ['ladder','box','rope'],
  ['box','rock','rope']
];

export const PROP_HINTS={
  box:'Разбейте коробку двумя ударами лапки',
  crate:'Толкайте ящик вправо или поставьте его на плиту',
  rock:'Ударьте камень лапкой, чтобы закатить на плиту',
  wheel:'Встаньте у колеса и трижды нажмите «Действие»',
  ladder:'Лестница · «Действие», затем вправо до верха',
  rope:'Верёвка · «Действие», раскачайтесь вправо и прыгните'
};

export function makeProps(index,signals){
  return districtProps[index].map((kind,i)=>{
    const center=signals[i].x;
    const start=['crate','rock'].includes(kind)?center-40:center;
    return {kind,x:start,y:FLOOR,start,target:center+45,turns:0,speed:0,
      gripX:center,gripY:FLOOR-50,angle:0};
  });
}

export function makeCargo(props){
  const crates=props.filter(prop=>prop.kind==='crate');
  const end=props[2].kind==='rope'?4250:4340;
  for(const x of [2930,2990,3835,end])crates.push({kind:'crate',x,start:x,y:FLOOR});
  return crates;
}

export function nearbyCrate(game,cat){
  let nearest;
  for(const crate of game.layout.cargo){
    if(crate.owner!=null||crate.vy||Math.abs(cat.x-crate.x)>60||Math.abs(cat.y-crate.y)>60)continue;
    if(game.layout.cargo.some(other=>other.owner==null&&other.y===crate.y-48&&Math.abs(other.x-crate.x)<46))continue;
    if(!nearest||Math.abs(cat.x-crate.x)<Math.abs(cat.x-nearest.x))nearest=crate;
  }
  return nearest;
}

function releaseCrate(game,cat,throwing){
  const crate=cat.cargo;
  cat.cargo=null;
  crate.owner=null;
  crate.x=cat.x+cat.face*48;
  crate.y=cat.y-68;
  crate.vy=throwing?-143:0;
  crate.vx=throwing?cat.face*505:0;
  if(!throwing){
    const stack=game.layout.cargo.find(other=>other!==crate&&other.owner==null&&!other.vy&&Math.abs(other.x-crate.x)<47);
    if(stack){
      crate.x=stack.x;
      for(const other of game.layout.cargo){
        if(other.owner==null&&other.x===stack.x&&other!==crate)crate.y=Math.min(crate.y,other.y-48);
      }
    }
  }
}

function updateCargo(game,delta,hitPatrol){
  for(const crate of game.layout.cargo){
    if(crate.owner!=null){
      const cat=game.players[crate.owner];
      if(!cat.hp||cat.x<CROSSING_FLAG-60||cat.x>ARENA_FLAG)releaseCrate(game,cat,false);
      else{
        crate.x=cat.x;
        crate.y=cat.y-(cat.giant>0?116:79);
        continue;
      }
    }
    if(!crate.vx&&!crate.vy&&crate.y===FLOOR)continue;
    const oldY=crate.y;
    crate.x+= (crate.vx||0)*delta;
    crate.vy=(crate.vy||0)+1450*delta;
    crate.y+=crate.vy*delta;
    if(crate.vx){
      const enemy=game.enemies.find(item=>item.hp&&Math.abs(item.x-crate.x)<39&&Math.abs(item.y-crate.y)<44);
      if(enemy){
        hitPatrol(game,enemy,2);
        crate.vx=0;
        crate.vy=-130;
      }
    }
    let landing=Infinity;
    for(const surface of game.layout.platforms){
      if(oldY<=FLOOR&&surface.y===FLOOR&&crate.x>=surface.x&&crate.x<=surface.x+surface.w)landing=FLOOR;
    }
    for(const base of game.layout.cargo){
      if(base===crate||base.owner!=null||base.vy||Math.abs(base.x-crate.x)>=46)continue;
      if(oldY<=base.y-48&&crate.y>=base.y-48){
        landing=base.y-48;
        crate.x=base.x;
      }
    }
    if(crate.y>=landing){
      crate.y=landing;
      crate.vx=crate.vy=0;
    }
    if(crate.y>620||crate.x<CROSSING_FLAG-80||crate.x>ARENA_FLAG){
      Object.assign(crate,{x:crate.start,y:FLOOR,vx:0,vy:0});
    }
  }
}

export function finishProp(game,i){
  const prop=game.layout.props[i];
  if(prop.kind==='rock')prop.x=prop.target;
  if(prop.kind==='crate'&&prop.owner==null&&!prop.vy&&prop.y===FLOOR){
    const occupied=game.layout.cargo.some(crate=>crate!==prop&&Math.abs(crate.x-prop.target)<46&&crate.y===FLOOR);
    if(!occupied)prop.x=prop.target;
  }
  if(prop.kind==='wheel')prop.turns=3;
  if(prop.kind==='box')prop.turns=2;
  game.lit.add(i);
}

function completeProp(game,i){
  if(game.lit.has(i))return;
  finishProp(game,i);
  const prop=game.layout.props[i];
  prop.doneAt=game.time;
  const next=game.layout.signals.findIndex((point,index)=>!game.lit.has(index));
  const onward=next<0?'Путь к арене открыт! →':'К механизму №'+(next+1)+(next<i?' ←':' →');
  game.events.push({type:'lantern',text:prop.kind==='wheel'?'Вентиль открыт! '+onward:next<0?onward:''});
}

export function operateProp(game,cat,action,attacking=false){
  if(game.free||game.room)return false;
  if(cat.cargo){
    releaseCrate(game,cat,action==='attack');
    return true;
  }
  for(const [i,prop] of game.layout.props.entries()){
    const {kind,x,gripX,gripY}=prop;
    if(kind==='rope'||kind==='ladder'){
      if(action!=='use')continue;
      const reachable=kind==='rope'
        ?Math.abs(cat.x-gripX)<50&&Math.abs(cat.y-45-gripY)<66
        :Math.abs(cat.x-x)<40&&cat.y>=game.layout.signals[i].y-10&&cat.y<=FLOOR;
      if(!reachable)continue;
      Object.assign(cat,{grip:i,vx:0,vy:0,grounded:false,ride:null,dash:0,jumps:0,airDash:false});
      return true;
    }
    if(game.lit.has(i)||Math.abs(cat.x-x)>65||Math.abs(cat.y-FLOOR)>63)continue;
    if(kind==='wheel'&&action==='use'){
      prop.turnedAt=game.time;
      if(++prop.turns===3)completeProp(game,i);
      return true;
    }
    if(action!=='attack')continue;
    if(kind==='box'){
      if(++prop.turns===2)completeProp(game,i);
      return true;
    }
    if(kind==='rock'){
      prop.speed=218;
      return true;
    }
  }
  if(action==='use'&&!attacking){
    const crate=nearbyCrate(game,cat);
    if(!crate)return false;
    crate.owner=cat.id;
    crate.x=cat.x;
    crate.y=cat.y-79;
    cat.cargo=crate;
    game.events.push({type:'pickup',text:'Действие — поставить · Лапка — бросить'});
    return true;
  }
  return false;
}

// Shared moving objects advance once per tick, independent of the number of cats.
export function advanceProps(game,inputs,delta,hitPatrol){
  if(game.free||game.room)return;
  updateCargo(game,delta,hitPatrol);
  for(const [i,prop] of game.layout.props.entries()){
    if(prop.kind==='rope'){
      let drive=0;
      for(const cat of game.players){
        if(cat.grip!==i||!cat.hp)continue;
        const input=inputs[cat.id];
        drive+=Number(!!input?.right)-Number(!!input?.left);
      }
      prop.speed+=(Math.sign(drive)*6.8-prop.angle*6-prop.speed*1.6)*delta;
      prop.angle=Math.max(-.68,Math.min(.68,prop.angle+prop.speed*delta));
      prop.gripX=prop.x+295*Math.sin(prop.angle);
      prop.gripY=125+295*Math.cos(prop.angle);
      if(prop.gripX>prop.x+80&&game.players.some(cat=>cat.hp&&cat.grip===i))completeProp(game,i);
    }
    if(game.lit.has(i))continue;
    if(prop.kind==='rock'&&prop.speed>0){
      prop.x+=prop.speed*delta;
      prop.speed=Math.max(0,prop.speed-206*delta);
    }
    if(prop.kind==='crate'){
      if(prop.owner==null&&prop.y===FLOOR&&game.players.some(cat=>cat.hp&&cat.grounded&&cat.y===FLOOR&&
        cat.x>=prop.x-44&&cat.x<prop.x&&inputs[cat.id]?.right))prop.x+=105*delta;
      if(game.layout.cargo.some(crate=>crate.owner==null&&crate.y===FLOOR&&Math.abs(crate.x-prop.target)<=14))completeProp(game,i);
    }else if(prop.x>=prop.target)completeProp(game,i);
  }
}

export function climbProp(game,cat,input,delta){
  const i=cat.grip;
  const prop=game.layout.props[i];
  if(input.jump||input.use||input.dash){
    cat.grip=null;
    if(input.use)cat.mo=.23;
    return false;
  }
  if(prop.kind==='rope'){
    cat.x=prop.gripX;
    cat.y=prop.gripY+45;
  }else{
    const top=game.layout.signals[i].y;
    const direction=Number(!!input.right)-Number(!!input.left);
    cat.x=prop.x;
    cat.y=Math.max(top,Math.min(FLOOR,cat.y-direction*180*delta));
    cat.stride+=direction*delta*11;
    if(cat.y===top&&direction>0)completeProp(game,i);
    if((cat.y===top&&direction>0)||(cat.y===FLOOR&&direction<0)){
      cat.grip=null;
      cat.grounded=true;
    }
  }
  return true;
}

export function collideProps(game,cat,oldX,oldY){
  if(game.free)return;
  for(const crate of game.layout.cargo){
    if(crate.owner!=null||crate.vy||Math.abs(cat.x-crate.x)>=39)continue;
    const top=crate.y-48;
    if(cat.y>=top&&oldY<=top&&cat.vy>=0){
      Object.assign(cat,{y:top,vy:0,grounded:true,ride:null,jumps:0,airDash:false});
    }
  }
  for(const [i,prop] of game.layout.props.entries()){
    if(prop.owner!=null||prop.vy||prop.y!==FLOOR)continue;
    if(prop.kind==='box'&&game.lit.has(i))continue;
    if(!['box','rock','crate'].includes(prop.kind)||Math.abs(cat.x-prop.x)>=39)continue;
    const top=FLOOR-48;
    if(cat.y<top||cat.y>FLOOR+4)continue;
    if(oldY<=top&&cat.vy>=0){
      Object.assign(cat,{y:top,vy:0,grounded:true,ride:null,jumps:0,airDash:false});
    }else cat.x=prop.x+(oldX<prop.x?-39:39);
  }
}
