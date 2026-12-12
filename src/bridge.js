export const BRIDGE={length:44,gaps:[[13,21]],exit:{x:42,z:0},spots:[],ledges:[],
  builder:5,ferrySwitch:8,airSwitch:11,dock:12,landing:22.3,brake:25,signal:34,
  air:[{x:15.8,y:.7,w:2.05},{x:19,y:1.35,w:2.4}]};

export const BRIDGE_LINES={
  bridgeArrival:{actor:'Бульдог',line:'Эй, котики! Подойдите. Сигнальная машина застряла!',clip:'audio/bridge/bridgeArrival.mp3'},
  bridgeChoice:{actor:'Бульдог',line:'Слева паром. Справа воздушные ступени. Света хватит на один путь!',clip:'audio/bridge/bridgeChoice.mp3'},
  bridgeFerry:{actor:'Бульдог',line:'Шагните на паром. Он довезёт вас до другой стороны.',clip:'audio/bridge/bridgeFerry.mp3'},
  bridgeAir:{actor:'Бульдог',line:'Прыгайте с пружины на светящиеся ступени!',clip:'audio/bridge/bridgeAir.mp3'},
  bridgeSignal:{actor:'Бульдог',line:'Прыгайте через волну! Когда глаз откроется, стреляйте светом!',clip:'audio/bridge/bridgeSignal.mp3'},
  bridgeDone:{actor:'Бульдог',line:'Снова светло! Смотрите: кабель уходит на фабрику. На чертеже печать Хранителя!',clip:'audio/bridge/bridgeDone.mp3'}
};

export const isBridge=scene=>scene.district===4&&!scene.free&&!scene.passage;
export function newBridge(saved){
  const route=['ferry','air'].includes(saved?.route)?saved.route:null;
  const stage=Number.isInteger(saved?.stage)&&saved.stage>=1&&saved.stage<=4&&((saved.stage===1)===!route)?saved.stage:0;
  return {stage,route:stage>=2?route:null,ride:0,clock:0,seals:stage===4?0:2,spent:false,braked:false};
}
export const bridgeSpawn=bridge=>[2,6.1,BRIDGE.dock,BRIDGE.landing,37][bridge.stage];
export const bridgeLine=scene=>isBridge(scene)?['bridgeArrival','bridgeChoice',scene.bridge.route==='air'?'bridgeAir':'bridgeFerry','bridgeSignal','bridgeDone'][scene.bridge.stage]:null;

export function bridgeHint({bridge,players}){
  if(bridge.stage===0)return 'Подойдите к Бульдогу и нажмите «Действие».';
  if(bridge.stage===1)return 'Выберите «Действием»: синий паром слева или золотые ступени справа.';
  if(bridge.stage===2)return bridge.route==='ferry'?'Дождитесь парома у края. Встаньте на палубу и сойдите на другом берегу.':'Прыгните с золотой пружины. Дальше — двойной прыжок и рывок через ступени.';
  if(bridge.stage===4)return 'Свет вернулся. Идите к арке на крыши.';
  const assist=players.length===2?' Второй котик может держать тормоз и открыть глаз раньше.':'';
  return (bridge.spent?'Одна защёлка снята! Приготовьтесь к новой волне.':bridgeOpen(bridge)?'Глаз открыт! Выстрелите в него с настила.':bridge.clock<1.6?'Прыжок через сигнальную волну!':'Подойдите и приготовьте выстрел.')+assist;
}

const ferryX=ride=>14+6*Math.max(0,Math.min(1,(ride-.8)/2.75,(7.1-ride)/2.75));
export function moveBridgeFerry(scene,dt){
  const {bridge}=scene;
  if(bridge.stage<2||bridge.route!=='ferry')return;
  const before=ferryX(bridge.ride);
  bridge.ride=(bridge.ride+dt)%7.9;
  const shift=ferryX(bridge.ride)-before;
  for(const cat of scene.players)if(cat.grounded&&cat.y===0&&Math.abs(cat.x-before)<=1.4&&cat.x>13&&cat.x<21)cat.x+=shift;
}
export function bridgePlatforms(bridge){
  if(bridge.stage<2)return [];
  return bridge.route==='ferry'?[{x:ferryX(bridge.ride),y:0,w:2.8,ferry:true}]:BRIDGE.air;
}
export const bridgeJump=(scene,cat)=>isBridge(scene)&&scene.bridge.stage===2&&scene.bridge.route==='air'&&cat.grounded&&cat.x>=11.4&&cat.x<=13?10.3:6.7;
export const bridgeOpen=bridge=>bridge.stage===3&&!bridge.spent&&bridge.clock>=(bridge.braked?1.65:2.1);
export const bridgeWave=bridge=>bridge.stage===3&&bridge.clock>=.8&&bridge.clock<1.5?BRIDGE.signal-(bridge.clock-.8)*11:null;

export function bridgeHit(scene,shot){
  const {bridge}=scene;
  if(bridge.stage!==3||Math.abs(shot.x-BRIDGE.signal)>.46||Math.abs(shot.y-1)>.55)return false;
  if(bridgeOpen(bridge)){
    bridge.seals--;bridge.spent=true;scene.heardHit=true;
    scene.bursts.push({x:BRIDGE.signal,z:0,y:1,life:.5,kind:'spark'});
  }else scene.heardBump=true;
  return true;
}

const atBridge=(cat,x)=>Math.abs(cat.x-x)<1.15&&Math.abs(cat.y)<.8;
export function stepBridge(scene,inputs,dt){
  const {bridge,players}=scene;
  const use=x=>players.some((cat,index)=>inputs[index]?.use&&atBridge(cat,x));
  if(bridge.stage===0&&use(BRIDGE.builder))bridge.stage=1;
  else if(bridge.stage===1){
    if(use(BRIDGE.ferrySwitch))bridge.route='ferry';
    else if(use(BRIDGE.airSwitch))bridge.route='air';
    if(!bridge.route)return false;
    bridge.stage=2;
  }else if(bridge.stage===2&&players.every(cat=>cat.x>=21&&cat.grounded))bridge.stage=3;
  else if(bridge.stage===3){
    if(!bridge.seals)bridge.stage=4;
    else{
      bridge.braked=players.some((cat,index)=>(inputs[index]?.holdUse||inputs[index]?.use)&&atBridge(cat,BRIDGE.brake));
      bridge.clock+=dt;
      const period=bridge.seals===2||bridge.spent?4.6:3.85;
      if(bridge.clock>=period){bridge.clock-=period;bridge.spent=false;}
      const wave=bridgeWave(bridge);
      if(wave!==null)for(const cat of players){
        if(Math.abs(cat.x-wave)>.4||cat.y>=.48||cat.hurt||cat.dashTime>0)continue;
        cat.hurt=.75;cat.x=Math.max(BRIDGE.landing-.85,cat.x-1.6);cat.vy=2.9;
        scene.heardBump=true;
      }
      return false;
    }
  }else return false;
  scene.heardSpark=true;scene.message='';return true;
}
