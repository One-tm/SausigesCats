export const OPERATIONS=[
  'Пропавший сигнал','Ночной перехват','Пираты эфира','Полярный код',
  'Чёрная вода','Петля времени','Подводный кабель','Диверсия',
  'Слепая зона','Воздушная блокада','Последняя частота'
];
export const MAP_WIDTH=21;
export const MAP_HEIGHT=11;
const base=MAP_WIDTH+1;
const directions=[1,-1,MAP_WIDTH,-MAP_WIDTH];

function stationMap(seed){
  const floor=new Set([base]),stack=[base];
  function random(n){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return Math.floor(seed/4294967296*n);
  }
  while(stack.length){
    const from=stack.at(-1);
    const options=directions.filter(d=>{
      const to=from+d*2;
      return to>=base&&to<MAP_WIDTH*(MAP_HEIGHT-1)&&
        Math.abs(to%MAP_WIDTH-from%MAP_WIDTH)<=2&&!floor.has(to);
    });
    if(!options.length){stack.pop();continue;}
    const d=options[random(options.length)];
    floor.add(from+d);
    floor.add(from+2*d);
    stack.push(from+2*d);
  }
  // Cross passages let players choose shortcuts and split up.
  const links=[];
  for(let y=1;y<MAP_HEIGHT-1;y++)for(let x=1;x<MAP_WIDTH-1;x++){
    const at=y*MAP_WIDTH+x;
    if(!floor.has(at)&&x%2!==y%2)links.push(at);
  }
  for(let i=0;i<10;i++)floor.add(links.splice(random(links.length),1)[0]);
  const sites=[];
  for(const [x,y] of [[15,1],[1,7],[9,3],[15,7],[5,1]]){
    sites.push(x+2*random(x===5?2:3)+(y+2*random(2))*MAP_WIDTH);
  }
  return {floor,sites};
}

export const reactorTypes=['cargo','boxes','ice','ice','cargo','boxes','cargo','boxes','ice','cargo','boxes'];
export const reactorNames={cargo:'Доставка батарей',boxes:'Склад блоков',ice:'Ледяной лабиринт'};

function iceTargets(floor){
  const stops=new Set([base]);
  for(const start of stops)for(const d of directions){
    let at=start;
    while(floor.has(at+d))at+=d;
    stops.add(at);
  }
  return [...stops].slice(-5);
}

function warehouse(board,index){
  board.floor.clear();
  const shift=index%3;
  for(let y=1;y<=9;y++)for(let x=1;x<=19;x++){
    if((x===6+shift||x===13+shift)&&![2,5,8].includes(y))continue;
    board.floor.add(y*MAP_WIDTH+x);
  }
  board.boxes=[3*MAP_WIDTH+4,6*MAP_WIDTH+10,7*MAP_WIDTH+17];
  board.sites=[2*MAP_WIDTH+9,5*MAP_WIDTH+16,8*MAP_WIDTH+3];
}

export function startSector(game,stage,branch){
  const index=game.arcade;
  const mode=['signal',branch,'run',reactorTypes[index],'escape'][stage];
  const {floor,sites}=stationMap(73+index*493+stage*83);
  const title={signal:'Перехват',power:'Электрощитовая',stealth:'Лазерный коридор',...reactorNames,escape:'Эвакуация'};
  const board={mode,stage,branch,floor,sites,base,done:0,mask:0,clock:0,
    agents:game.players.map(()=>({at:base,wait:0,face:1}))};
  if(mode==='boxes')warehouse(board,index);
  if(mode==='ice')board.sites=iceTargets(floor);
  if(mode==='power')board.mask=[9,17,10,18,4,0,13,14,21,22,3][index%6];
  if(mode==='stealth'){
    board.lasers=[...floor].filter(at=>at!==base&&!sites.includes(at)&&at%3!==0&&
      (at%MAP_WIDTH%2===0||Math.floor(at/MAP_WIDTH)%2===0));
  }
  if(mode==='escape'){
    const distance=new Map([[base,0]]);
    for(const [at,n] of distance)for(const d of directions){
      if(floor.has(at+d)&&!distance.has(at+d))distance.set(at+d,n+1);
    }
    board.core=[...distance.keys()].at(-1);
    board.budget=distance.get(board.core)+Math.max(2,8-index);
  }
  game.operation={stage,branch};
  game.room={layout:{kind:'station',name:title[mode]},board,objective:stationHint(board)};
  game.enemies=[];
  game.shots=[];
  game.particles=[];
  game.popups=[];
}

export function scannerPhase(board,at){
  return (board.clock+at*.47)%3.6;
}

function stationHint(b){
  if(b.mode==='signal')return b.done<3?'Перехватите сигнал по порядку · '+(b.done+1)+' из 3':'Лапкой выберите путь · А — переключатели, Б — лазеры';
  if(b.mode==='power')return 'Лапка меняет лампу и соседние номера · включите все пять';
  if(b.mode==='stealth')return 'Обойдите красные лазеры · соберите чипы '+b.done+'/4';
  if(b.mode==='boxes')return 'Толкайте блоки на три площадки · лапка — сброс склада';
  if(b.mode==='ice')return 'Скользите до стены · кристаллы '+b.done+'/5 · лапка — на базу';
  if(b.mode==='cargo')return 'Перенесите батареи на базу ⌂ по одной · '+b.done+'/4';
  const carrier=b.agents.find(a=>a.carry);
  return carrier?'Несите ядро на базу ⌂ · осталось шагов '+carrier.steps:'Заберите ядро ◆ и спланируйте обратный путь · '+b.budget+' шагов';
}

function operateStation(game,b,agent,input){
  const at=agent.at,i=b.sites.indexOf(at);
  if(b.mode==='signal'){
    if(i===b.done&&i<3)b.done++;
    if(b.done===3&&i>=3&&input.attack)startSector(game,1,i===3?'power':'stealth');
  }else if(b.mode==='power'){
    if(input.attack&&i>=0){
      // The centre bit and its neighbours, clipped to the five lamps.
      b.mask^=((7<<i)>>1)&31;
      game.events.push({type:'signal'});
    }
    if(b.mask===31)return true;
  }else if(b.mode==='stealth'){
    if(b.lasers.includes(at)&&scannerPhase(b,at)<1.55){
      agent.at=base;
      game.events.push({type:'notice',text:'Тревога! Чипы сохранены.'});
    }else if(i>=0&&i<4){
      b.sites[i]=-1;
      b.done++;
    }
    if(b.done===4)return true;
  }else if(b.mode==='ice'){
    if(input.attack){
      agent.at=base;
      agent.slide=0;
    }
    if(i>=0){
      b.sites[i]=-1;
      b.done++;
    }
    if(b.done===5)startSector(game,4,b.branch);
  }else if(b.mode==='boxes'){
    if(b.boxes.every(box=>b.sites.includes(box)))startSector(game,4,b.branch);
    else if(input.attack)startSector(game,3,b.branch);
  }else if(b.mode==='cargo'){
    if(!agent.carry&&i>=0&&i<4){
      b.sites[i]=-1;
      agent.carry=true;
    }
    if(agent.carry&&at===base){
      agent.carry=false;
      b.done++;
    }
    if(b.done===4)startSector(game,4,b.branch);
  }else if(at===b.core&&!b.agents.some(a=>a.carry)){
    agent.carry=true;
    agent.steps=b.budget;
  }else if(agent.carry){
    if(at===base)game.exit=true;
    else if(!agent.steps){
      agent.carry=false;
      agent.at=base;
      game.events.push({type:'notice',text:'Заряд иссяк. Ядро снова в хранилище.'});
    }
  }
  return false;
}

export function stepStation(game,inputs,delta){
  const {board}=game.room;
  board.clock+=delta;
  for(const [id,agent] of board.agents.entries()){
    const input=inputs[id]||{};
    const dx=Number(!!input.right)-Number(!!input.left);
    const dy=Number(!!input.use)-Number(!!input.jump);
    const direction=agent.slide||dx||dy*MAP_WIDTH;
    const target=agent.at+direction;
    agent.wait=Math.max(0,agent.wait-delta);
    if(!direction)agent.wait=0;
    if(direction&&(!agent.wait||agent.direction!==direction)&&board.floor.has(target)){
      const crate=board.boxes?.indexOf(target)??-1;
      if(crate>=0){
        const beyond=target+direction;
        if(!board.floor.has(beyond)||board.boxes.includes(beyond)||board.agents.some(a=>a.at===beyond))continue;
        board.boxes[crate]=beyond;
      }
      agent.at=target;
      if(board.mode==='ice')agent.slide=board.floor.has(target+direction)?direction:0;
      agent.wait=.145;
      agent.direction=direction;
      if(dx)agent.face=dx;
      if(agent.carry&&board.mode==='escape')agent.steps--;
    }
    const before=board.done;
    if(operateStation(game,board,agent,input))return true;
    if(board.done>before)game.events.push({type:'pickup'});
    if(game.room.board!==board||game.exit)break;
    game.room.objective=stationHint(board);
  }
  return false;
}
