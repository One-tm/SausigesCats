export const ARCADE_TASKS={
  fruit:'Поймайте мандарин',
  rescue:'Лопните пузырь лапкой или выстрелом',
  rocket:'Запустите ракету кнопкой «Действие»',
  drum:'Прыгните на барабан'
};

export function arcadeTarget(node,time){
  const phase=time*2.7+node.x;
  return node.kind==='fruit'?{x:node.x+60*Math.sin(phase),y:node.y-55-41*Math.cos(phase)}:node;
}

// * marks the next task in route order.
export const ARCADE=[
  {name:'Мандариновая роща',theme:0,tasks:'fruit fruit fruit',route:'4w 3 2* 3w 4 3f 2* 1 2w 3 4* 3h'},
  {name:'Экспресс на закате',theme:1,tasks:'rocket rocket rocket',route:'4 4b 3* 4w 4b 3 2f 3* 4 4b 3h 2* 3 4'},
  {name:'Бухта воздушных змеев',theme:4,tasks:'rescue rescue rescue',route:'3 2m 1* 2f 3 4w 3m 2* 1 2m 3f 4 3* 2'},
  {name:'Ледяной карнавал',theme:5,tasks:'drum drum drum',route:'4 3v 2* 1f 2 3w 4 3v 2* 3 4h 3 2v 1* 2 3'},
  {name:'Лимонадные каналы',theme:3,tasks:'fruit drum fruit',route:'3w 4 4b 3* 2 3h 4 4b 3* 2m 1f 2 3 4* 4b 3'},
  {name:'Часовая башня',theme:6,tasks:'drum rocket drum',route:'4h 3m 2 1* 2v 3 2s 1* 2m 3 4 3h 2 1* 2 3m 4'},
  {name:'Пляж звёздных волн',theme:0,tasks:'rescue fruit rescue',route:'4 3f 4 3* 2 1m 2 3s 4* 3m 2h 3 4 3v 2* 3 4w'},
  {name:'Фабрика хлопушек',theme:7,tasks:'rocket drum rocket',route:'4b 4s 3 2* 3m 4 4b 3h 2 3* 4b 4 3f 2v 1* 2 3s 4'},
  {name:'Неоновый квартал',theme:2,tasks:'fruit rocket rescue',route:'3 2f 1* 2 3m 2s 3 4h 3v 2* 1 2m 3 4b 3 2* 1f 2 3'},
  {name:'Остров дирижаблей',theme:5,tasks:'rescue drum rocket',route:'4 3v 2m 1* 2 1f 2 3m 4 3* 2v 1 2s 3 4 3m 2* 1 2h 3'},
  {name:'Кометная корона',theme:8,tasks:'drum rescue fruit',route:'4w 3m 2 1* 2v 3 4b 3h 2 3m 4* 3 2s 1 2v 3 4b 3 2* 1f 2m 3 4h'}
];

export function arcadeLayout(index){
  const {name,route,tasks}=ARCADE[index];
  const platforms=[{x:0,y:470,w:250}],guards=[],zones=[],nodes=[];
  const missions=tasks.split(' ');
  const steps=route.split(' ');
  const types={w:'walker',f:'flier',s:'sentry',h:'hopper'};
  let x=300,flag;
  for(const [i,step] of steps.entries()){
    const feature=step[1],y=470-(4-Number(step[0]))*70;
    const w=feature==='b'?292:feature==='*'?180:164;
    const plank={x,y,w,mission:feature==='*'};
    if(feature==='m')plank.motion=24;
    if(feature==='v')plank.lift=27;
    if(feature==='b')zones.push({kind:'belt',x,y,w,force:i%2?70:-65});
    if(types[feature])guards.push([types[feature],x+w/2,y]);
    if(feature==='*')nodes.push({x:x+w/2,y,kind:missions[nodes.length]});
    if(!flag&&i>=Math.floor(steps.length/2)-1&&!feature)flag={x:x+w/2,y};
    platforms.push(plank);
    x+=w+52+(index*7+i*13)%31;
  }
  platforms.push({x,y:470,w:280});
  const clouds=[];
  for(let i=1;i<platforms.length-2;i++){
    const plank=platforms[i],next=platforms[i+1];
    if(plank.y<400||next.y<400||plank.mission||next.mission)continue;
    const start=plank.x+plank.w-65;
    clouds.push({x:start,y:plank.y-156,w:104,cloud:true,crumble:true},
      {x:next.x+next.w-103,y:next.y-156,w:104,cloud:true,crumble:true});
    i+=2;
  }
  return {kind:'arcade',name,platforms:[...platforms,...clouds],clouds,guards,zones,nodes,flag:flag??nodes[1],
    start:{x:82,y:470},finish:{x:x+180,y:470},width:x+280,bottom:605,
    hint:ARCADE_TASKS[missions[0]]};
}
