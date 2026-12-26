import {ARENA_FLAG,ARENA_OFFSET,ARTIFACTS,END,FLOOR} from './data.js';
import {makeProps} from './props.js';
import {verticalLayout} from './vertical.js';

const plank=(x,y,w,options={})=>({x,y,w,...options});
const ground=ranges=>ranges.map(([start,end])=>plank(start,FLOOR,end-start));
const hazard=(x,w,kind,period=0,offset=0)=>({x,w,kind,period,offset});
const node=(x,y,mark)=>({x,y,mark});
const configs=[
  {
    mechanic:'firefly',hint:'Коснитесь светлячка на первой кувшинке и отнесите к фонарю наверху.',
    firefly:{start:{x:320,y:368},finish:{x:695,y:176}},
    door:795,key:[505,246],gate:865,
    floor:[[0,220],[300,435],[747,876],[1150,1730]],
    ledges:[plank(263,368,114),plank(451,271,108),plank(635,176,120),
      plank(537,412,90,{lift:27}),plank(920,370,104,{motion:41}),plank(1105,287,86,{crumble:true})]
  },{
    mechanic:'signals',hint:'Станция на ремонте. Избегайте красных полос и прыгайте по крышам вагонов.',
    door:1000,key:[768,325],
    floor:[[0,396],[455,554],[605,730],[945,1060],[1290,1730]],
    ledges:[plank(254,365,136),plank(417,275,144,{motion:46}),plank(620,207,105),
      plank(755,331,130,{lift:61}),plank(1045,347,145,{motion:54}),plank(1225,234,86)],
    hazards:[hazard(451,107,'train',3.3),hazard(605,125,'train',3.1,1.25),hazard(1290,70,'train',3.9,2.2)]
  },{
    mechanic:'sequence',hint:'Зажгите вывески действием от верхней к нижней. Месяц, звезда, ромб.',
    door:723,key:[407,342],gate:1210,
    floor:[[0,350],[409,541],[656,776],[1065,1730]],
    ledges:[plank(211,408,101),plank(355,369,121),plank(523,265,90,{lift:24}),
      plank(696,173,104),plank(834,350,104),plank(1000,258,104)],
    switches:[node(1052,258,'✦'),node(748,173,'☾'),node(886,350,'◆')],order:[1,0,2]
  },{
    mechanic:'current',hint:'Идите по течению к струе пара. Оттолкнитесь в воздухе над провалом.',
    door:1175,key:[710,294],
    floor:[[0,417],[699,895],[1090,1220],[1348,1730]],
    ledges:[plank(385,387,80),plank(535,271,86),plank(638,365,159),
      plank(756,173,98,{crumble:true}),plank(928,284,85,{motion:50}),plank(1216,376,87)],
    zones:[{x:190,w:222,force:136,kind:'water'},{x:380,w:94,lift:-685,kind:'steam'},
      {x:857,w:75,lift:-648,kind:'steam'},{x:1105,w:95,force:-105,kind:'water'}]
  },{
    mechanic:'wind',hint:'Порывы меняют направление. Переждите встречный ветер на подъёмнике.',
    door:1290,key:[949,339],
    floor:[[0,347],[685,812],[1235,1730]],
    ledges:[plank(282,374,97),plank(436,320,112,{lift:72}),plank(592,237,98,{motion:54}),
      plank(788,397,105),plank(835,173,81),plank(962,317,87,{lift:67}),plank(1112,237,98,{crumble:true})],
    zones:[{x:349,w:874,force:112,kind:'wind'}]
  },{
    mechanic:'updraft',hint:'Три вентилятора над улицей. Оставьте второй прыжок до конца взлёта.',
    door:1080,key:[912,235],
    floor:[[0,356],[1015,1160],[1360,1730]],
    ledges:[plank(235,354,90),plank(438,237,90,{motion:38}),plank(583,153,75),
      plank(690,337,104),plank(874,219,92,{crumble:true}),plank(1194,322,90,{motion:54})],
    zones:[{x:367,w:109,lift:-630,kind:'air'},{x:651,w:116,lift:-680,kind:'air'},{x:910,w:109,lift:-605,kind:'air'}]
  },{
    mechanic:'archive',hint:'Лучи сторожат витрины. Перелетите красные полосы по стеклянным полкам.',
    door:781,key:[656,353],
    floor:[[0,287],[412,558],[612,817],[1051,1130],[1280,1730]],
    ledges:[plank(216,350,95),plank(402,242,104,{lift:38}),plank(596,380,120),
      plank(657,167,100),plank(854,289,105,{crumble:true}),plank(1038,188,82),plank(1185,306,95,{crumble:true})],
    hazards:[hazard(417,123,'scanner',3.2),hazard(1051,79,'scanner',3.6,2),hazard(1280,88,'scanner',3.1,1.7)]
  },{
    mechanic:'switches',hint:'Включите оба рубильника действием. Остерегайтесь встречной ленты.',
    door:589,key:[472,320],gate:1320,
    floor:[[0,344],[532,827],[1168,1730]],
    ledges:[plank(235,417,100),plank(404,347,124),plank(655,232,86,{crumble:true}),
      plank(802,155,90,{motion:51}),plank(967,265,103,{lift:49}),plank(1115,325,125)],
    switches:[node(500,347,'I'),node(1169,325,'II')],
    zones:[{x:643,w:184,force:136,kind:'belt'},{x:1168,w:121,force:-124,kind:'belt'}]
  },{
    mechanic:'rift',hint:'Осколки рушатся под лапами. Отталкивайтесь сразу после приземления.',
    door:1215,key:[985,310],
    floor:[[0,230],[1100,1730]],
    ledges:[plank(292,368,97,{crumble:true}),plank(458,269,87,{crumble:true}),
      plank(625,166,83,{motion:48}),plank(739,394,84,{crumble:true}),
      plank(814,257,82,{crumble:true}),plank(965,352,88,{lift:54}),
      plank(1540,375,123,{fragile:true}),plank(1770,340,126,{fragile:true}),plank(1930,389,103,{fragile:true})]
  }
];
const circuitRoutes=[
  {
    kind:'nest',name:'Гнёзда в кронах',goal:'Приземлитесь сверху на каждое гнездо',
    floor:[[2320,2530],[2740,2880]],
    ledges:[plank(1740,390,118,{crumble:true}),plank(1930,303,108),plank(2120,225,108,{crumble:true}),plank(2325,342,112,{lift:36}),plank(2550,300,105)],
    targets:[node(1799,390,'♣'),node(2174,225,'♣'),node(2602,300,'♣')]
  },{
    kind:'express',name:'Последний вагон',goal:'От билета до вагона за 4 секунды',
    floor:[[1730,2880]],ledges:[plank(1910,370,103),plank(2160,310,88),plank(2380,365,90),plank(2580,350,85)],
    hazards:[hazard(1850,200,'train',3.3),hazard(2100,235,'train',3.7,1),hazard(2480,195,'train',3,2)],
    targets:[node(1780,FLOOR,'▤'),node(2690,FLOOR,'▣')]
  },{
    kind:'neon',name:'Мигающий фасад',goal:'Лапкой по вывескам в порядке ♪ → ★ → ☾',
    floor:[[1980,2520],[2700,2880]],springs:[1695,2470],
    ledges:[plank(1770,345,120),plank(1940,245,112),plank(2110,355,96),plank(2265,230,110),plank(2530,312,115,{motion:32})],
    targets:[node(2160,355,'♪'),node(1996,245,'★'),node(2320,230,'☾')]
  },{
    kind:'drain',name:'Обратный поток',goal:'Удержитесь у каждого стока секунду',
    floor:[[1730,2070],[2320,2530],[2650,2880]],
    ledges:[plank(2080,390,96,{motion:40}),plank(2210,305,96),plank(2510,345,92,{crumble:true})],
    zones:[{x:1740,w:320,kind:'water',force:142},{x:2310,w:222,kind:'water',force:-130},{x:2650,w:130,kind:'water',force:155}],
    targets:[node(1920,FLOOR,'≈'),node(2450,FLOOR,'≈'),node(2710,FLOOR,'≈')]
  },{
    kind:'rings',name:'Сорванные тросы',goal:'Рывком сквозь кольца в воздухе',
    floor:[[2310,2520],[2710,2880]],
    ledges:[plank(1860,392,115),plank(2090,326,110,{lift:45}),plank(2270,382,95),plank(2560,390,92,{motion:33})],
    zones:[{x:1690,w:1080,kind:'wind',force:105}],
    targets:[node(1800,367,'»'),node(2600,360,'»')]
  },{
    kind:'flight',name:'Термальный поток',goal:'Поймайте звёзды на взлёте',
    floor:[[1940,2090],[2330,2520],[2740,2880]],springs:[1695,2010,2480],
    ledges:[plank(1780,328,94,{crumble:true}),plank(2140,330,89),plank(2280,239,92,{crumble:true}),plank(2570,320,105)],
    targets:[node(1790,258,'✦'),node(2110,245,'✦'),node(2580,250,'✦')]
  },{
    kind:'stealth',name:'Ночная охрана',goal:'От ключа до сейфа, минуя активные лучи',
    floor:[[1730,2880]],ledges:[plank(1900,380,88,{crumble:true}),plank(2070,290,92),plank(2250,377,86,{crumble:true}),plank(2460,335,90,{lift:40})],
    hazards:[hazard(1860,164,'scanner',2.8),hazard(2090,148,'scanner',3.1,1),hazard(2275,145,'scanner',2.6,.6),hazard(2490,145,'scanner',2.7,1.3)],
    targets:[node(1770,FLOOR,'⚿'),node(2710,FLOOR,'▣')]
  },{
    kind:'fuses',name:'Литейный цех',goal:'Сбейте предохранители магией',
    floor:[[1730,1960],[2120,2510],[2680,2880]],
    ledges:[plank(1780,384,100),plank(1950,300,114),plank(2170,390,115,{lift:28}),plank(2350,328,97),plank(2530,248,99,{crumble:true})],
    zones:[{x:1760,w:200,kind:'belt',force:140},{x:2130,w:367,kind:'belt',force:-145}],
    targets:[node(2020,380,'ϟ'),node(2280,298,'ϟ'),node(2590,330,'ϟ')]
  },{
    kind:'seal',name:'Печать короны',goal:'По порядку за 7 с · лапка → магия → рывок',
    floor:[[2000,2120],[2340,2520],[2740,2880]],
    ledges:[plank(1770,380,95),plank(1930,287,100,{crumble:true}),plank(2130,260,100),plank(2290,356,93,{motion:30}),plank(2600,395,88,{crumble:true})],
    targets:[node(1818,380,'✹'),node(2200,287,'ϟ'),node(2630,365,'»')]
  }
];
export const SIGNAL_GATE=ARENA_FLAG-90;
export const SIGNAL_ACTIONS={
  touch:'Касание',land:'Прыжок сверху',rise:'На взлёте',dash:'Рывок',
  attack:'Лапка',special:'Магия',still:'Замрите'
};
const crossings=[
  {name:'Светлячковая аллея',upper:'touch',
    heights:[310,243,290],floor:[[2880,3330],[3440,3890],[4010,ARENA_FLAG]],
    steps:[plank(3000,380,115),plank(3420,325,145,{lift:40}),plank(3960,310,132,{motion:38}),plank(4470,368,96)]},
  {name:'Маневровые пути',upper:'land',
    heights:[330,290,330],floor:[[2880,ARENA_FLAG]],
    hazards:[hazard(3010,125,'train',3),hazard(3390,215,'train',3.3,1),hazard(3920,236,'train',3,2),hazard(4420,100,'train',2.8)],
    steps:[plank(3040,395,93),plank(3410,330,138,{motion:65}),plank(3960,315,145,{motion:75})]},
  {name:'Уличный концерт',upper:'attack',
    heights:[245,320,215],floor:[[2880,3070],[3120,3400],[3550,3900],[4100,ARENA_FLAG]],
    springs:[3030,3370,3860],steps:[plank(3450,312,92,{crumble:true}),plank(3960,337,85)]},
  {name:'Паровые шлюзы',upper:'rise',
    heights:[285,265,305],floor:[[2880,3320],[3590,3890],[4130,ARENA_FLAG]],
    zones:[3010,3490,4030].map(x=>({x,w:86,lift:-695,kind:'steam'})),
    steps:[plank(3390,380,130,{lift:34}),plank(3920,352,108,{motion:18})]},
  {name:'Подвесные люльки',upper:'dash',
    heights:[300,230,290],floor:[[2880,3060],[3140,3320],[3650,3860],[4170,4390],[4550,ARENA_FLAG]],
    zones:[{x:3020,w:1450,force:88,kind:'wind'}],
    steps:[plank(3010,347,118),plank(3420,351,150,{lift:64}),plank(3960,334,142,{lift:58}),plank(4430,374,115)]},
  {name:'Воздушная почта',upper:'rise',
    heights:[275,230,260],floor:[[2880,3420],[3630,3980],[4190,ARENA_FLAG]],
    springs:[3070,3400,3960],steps:[plank(3490,309,94,{crumble:true}),plank(4000,338,95,{crumble:true})]},
  {name:'Зал тишины',upper:'still',
    heights:[292,210,310],floor:[[2880,ARENA_FLAG]],
    hazards:[hazard(2990,180,'scanner',2.9),hazard(3300,360,'scanner',3.4,1),hazard(3850,337,'scanner',3.2,2),hazard(4370,155,'scanner',2.6)],
    steps:[plank(3010,373,100,{crumble:true}),plank(3430,270,115,{motion:66}),plank(3950,325,105,{crumble:true})]},
  {name:'Линия сборки',upper:'special',
    heights:[300,342,240],floor:[[2880,3510],[3650,4080],[4200,ARENA_FLAG]],
    zones:[{x:3020,w:480,kind:'belt',force:154},{x:3660,w:410,kind:'belt',force:-148},{x:4200,w:320,kind:'belt',force:160}],
    steps:[plank(3000,377,113,{lift:35}),plank(3440,245,115,{crumble:true}),plank(3960,335,140,{lift:70})]},
  {name:'Расколотая корона',upper:'dash',
    heights:[290,226,295],floor:[[2880,3020],[3130,3310],[3650,3850],[4190,4370],[4560,ARENA_FLAG]],
    steps:[plank(3010,375,87,{crumble:true}),plank(3430,350,112,{crumble:true}),plank(3960,368,120,{crumble:true}),plank(4430,380,90,{crumble:true})]}
];

export const CIRCUIT_GATE=2810;
export const BRANCH_DOOR=1600;
const sideRoutes={
  0:{name:'Под корнями парка',down:true,tint:'#ae7652'},
  4:{name:'Башня над пролётом',down:false,tint:'#e6ab72'},
};
export function sideRoute(index){
  const vertical=verticalLayout(index);
  if(vertical)return vertical;
  const route=sideRoutes[index];
  if(!route)return null;
  if(route.down){
    return {...route,kind:'route',hint:'Спускайтесь по шахте. У нижнего шлюза нажмите «Действие».',start:node(115,210,'↩'),finish:node(630,1060,'↗'),bottom:1210,
      platforms:[plank(58,210,207),plank(312,335,174,{motion:36}),plank(485,465,153),plank(260,598,170),plank(77,732,151),plank(340,861,158,{crumble:true}),plank(500,1060,195)],zones:[],nodes:[node(340,598,'I'),node(420,861,'II')]};
  }
  return {...route,kind:'route',hint:'Поднимайтесь по уступам и дождитесь подъёмников. На крыше нажмите «Действие».',start:node(115,FLOOR,'↩'),finish:node(609,-347,'↗'),bottom:650,
    platforms:[plank(54,FLOOR,215),plank(248,344,142),plank(385,221,154,{lift:28}),plank(212,101,145),plank(379,-24,137,{motion:28}),plank(538,-127,123),plank(380,-237,125,{lift:20}),plank(542,-347,143)],zones:[],nodes:[node(458,221,'I'),node(588,-127,'II')]};
}
export function districtLayout(index){
 const layout=configs[index];
 const circuit=circuitRoutes[index];
 const crossing=crossings[index];
 const signals=crossing.heights.map((y,i)=>({x:3220+i*530,y}));
 const props=makeProps(index,signals);
 const balconies=signals.flatMap(({x,y},i)=>i===1&&props[i].kind!=='ladder'?[]:[plank(x-75,y,150)]);
 const arenaLedges=layout.ledges.filter(surface=>surface.x>=1500).map(surface=>({...surface,x:surface.x+ARENA_OFFSET}));
 const floor=layout.floor.map(([start,end])=>[start,Math.min(end,1730)]);
 floor.push(...circuit.floor,...crossing.floor,[ARENA_FLAG,2205+ARENA_OFFSET]);
 const extras=index===0?[[505,245],[545,209],[591,177],[640,151],[950,342],[991,342],[1150,262],[1280,443]]:layout.ledges.slice(0,5).map(surface=>[surface.x+surface.w*.48,surface.y-24]);
 const snacks=[[126,443],[166,443],...extras,[1450,443],[1525,443],[END-115,443]].map(([x,y],i)=>({x,y,beacon:[2,1+extras.length,2+extras.length].includes(i)}));
 snacks.push(...circuit.ledges.filter(surface=>!circuit.targets.some(target=>target.y===surface.y&&Math.abs(target.x-surface.x-surface.w/2)<35)).map(surface=>({x:surface.x+surface.w/2,y:surface.y-25})));
 for(const [i,{x,y}] of signals.entries()){
   if(i===1&&props[i].kind!=='ladder')continue;
   for(const dx of [-52,52])snacks.push({x:x+dx,y:y-26});
 }
 const pizza={x:1488,y:278,got:false};
 const skyPrize={x:1700,y:68,got:false};
 const perch=plank(pizza.x-63,pizza.y+28,126);
 return {...layout,crossing,signals,props,pizza,skyPrize,artifact:ARTIFACTS[index],circuit,springs:[...(circuit.springs||[]),...(crossing.springs||[])],platforms:[...layout.ledges.filter(surface=>surface.x<1500),perch,...circuit.ledges,...crossing.steps,...balconies,...arenaLedges,...ground(floor)],key:{x:layout.key[0],y:layout.key[1]},switches:layout.switches||[],hazards:[...(layout.hazards||[]),...(circuit.hazards||[]),...(crossing.hazards||[])],zones:[...(layout.zones||[]),...(circuit.zones||[]),...(crossing.zones||[])],snacks};
}
const rooms=[
  {
    kind:'kitchen',name:'Корни фонарного дерева',tint:'#ad744d',width:1220,
    hint:'Хлопните лапкой по трём кастрюлям, когда крышки подпрыгнут.',
    nodes:[node(288,406,'Ⅰ'),node(550,312,'Ⅱ'),node(913,384,'Ⅲ')],
    ledges:[plank(214,406,154),plank(473,312,157),plank(683,398,108,{lift:28}),plank(838,384,145)],
    guards:[['walker',420],['flier',763]],chest:[1110,FLOOR]
  },{
    kind:'scales',name:'Вагон с запечатанным багажом',tint:'#6d93b7',width:1290,
    hint:'Действием возьмите чемодан и отнесите к сундуку. Нужно ровно 5 кг.',
    nodes:[node(245,FLOOR,'1 кг'),node(457,376,'2 кг'),node(712,293,'3 кг'),node(935,FLOOR,'4 кг')],
    weights:[1,2,3,4],ledges:[plank(377,376,160),plank(632,293,160),plank(878,380,128,{motion:35})],
    guards:[['courier',590],['sentry',1050]],chest:[1175,FLOOR]
  },{
    kind:'sequence',name:'Репетиция неоновой вывески',tint:'#c94cb2',width:1340,
    hint:'За 12 секунд зажгите знаки действием. ✦ → ♪ → ☾ → ♥',
    nodes:[node(273,389,'♪'),node(518,FLOOR,'✦'),node(785,318,'☾'),node(1041,395,'♥')],
    order:[1,0,2,3],ledges:[plank(199,389,149),plank(477,333,118,{lift:41}),plank(704,318,160),plank(969,395,144)],
    guards:[['flier',434],['hopper',656],['sentry',922]],chest:[1225,FLOOR]
  },{
    kind:'collect',name:'Пещера со светлячками',tint:'#4abca3',width:1390,
    hint:'Поймайте пять светлячков на лету. Пар подбросит вас вверх.',
    nodes:[node(277,381,'✶'),node(467,246,'✶'),node(698,318,'✶'),node(908,240,'✶'),node(1114,362,'✶')],
    zones:[{x:395,w:120,lift:-655,kind:'steam'},{x:847,w:118,lift:-655,kind:'steam'}],
    ledges:[plank(210,406,146),plank(539,311,105),plank(662,392,122),plank(1000,321,133)],
    guards:[['walker',345],['moth',654],['courier',1029]],chest:[1280,FLOOR]
  },{
    kind:'plates',name:'Будка с противовесом',tint:'#dda259',width:1360,
    hint:'Вдвоём стойте на двух плитах секунду. Соло наступите на обе за 5 секунд.',
    nodes:[node(305,FLOOR,'◆'),node(1060,FLOOR,'◆')],
    ledges:[plank(399,393,128),plank(585,308,136,{motion:48}),plank(802,392,148)],
    floor:[[0,550],[784,1360]],guards:[['walker',445],['flier',660],['courier',920]],chest:[1240,FLOOR]
  },{
    kind:'comets',name:'Чердак над облаками',tint:'#9388e9',width:1480,
    hint:'Пролетите рывком сквозь четыре кометы. Приземляйтесь для нового рывка.',
    nodes:[node(278,349,'✧'),node(530,250,'✧'),node(827,336,'✧'),node(1116,244,'✧')],
    ledges:[plank(214,376,150,{lift:24}),plank(452,285,163),plank(750,363,158,{lift:22}),plank(1042,277,163)],
    zones:[{x:560,w:523,force:85,kind:'wind'}],
    guards:[['flier',431],['moth',900],['hopper',1220]],chest:[1360,FLOOR]
  },{
    kind:'forgery',name:'Зал под охраной',tint:'#d6ad6e',width:1440,
    hint:'Найдите подделку действием. У остальных номер одинаков с обоих концов.',
    nodes:[node(263,407,'808'),node(514,FLOOR,'121'),node(779,290,'916'),node(1080,385,'191')],
    fake:2,ledges:[plank(190,407,145),plank(451,356,123),plank(700,290,153),plank(1010,385,146)],
    guards:[['sentry',412],['courier',696],['flier',1006]],chest:[1320,FLOOR]
  },{
    kind:'break',name:'Заблокированные вентиляторы',tint:'#dc886b',width:1510,
    hint:'Разбейте три шестерни. Каждой нужны два удара лапкой.',
    nodes:[node(325,398,'⚙'),node(701,288,'⚙'),node(1140,384,'⚙')],
    ledges:[plank(247,398,154),plank(447,343,112,{crumble:true}),plank(628,288,153),plank(855,357,123,{lift:46}),plank(1067,384,149)],
    zones:[{x:369,w:639,force:-83,kind:'belt'}],
    guards:[['courier',426],['sentry',727],['flier',989],['walker',1255]],chest:[1388,FLOOR]
  },{
    kind:'mirror',name:'Зеркальный тронный зал',tint:'#aa6be7',width:1660,
    hint:'Погасите зеркала. ☾ магия · ✦ лапка · ◇ действие. Победите стражей.',
    nodes:[node(272,398,'✦'),node(559,312,'◇'),node(864,399,'☾'),node(1260,289,'✦')],
    actions:['attack','use','special','attack'],
    ledges:[plank(199,398,149),plank(483,312,153),plank(790,399,147),plank(988,345,118,{motion:43}),plank(1180,289,161)],
    guards:[['hopper',379],['flier',636],['sentry',944],['crab',1360]],chest:[1530,FLOOR]
  }
];
export function secretLayout(index){
  const room=rooms[index];
  return {...room,nodes:room.nodes.map(point=>({...point})),zones:room.zones||[],
    platforms:[...room.ledges,...ground(room.floor??[[0,room.width]])],
    chest:{x:room.chest[0],y:room.chest[1]}};
}
export const lidRaised=(time,index)=>(time+index*.9)%2.4>=1.35;
export function hazardPhase(item,time){if(!item.period)return 'active';const phase=(time+item.offset)%item.period;return phase<item.period*.55?'safe':phase<item.period*.74?'warning':'active';}
