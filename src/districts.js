import {ARENA_OFFSET,ARTIFACTS,END,FLOOR} from './data.js';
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
 const arenaLedges=layout.ledges.filter(surface=>surface.x>=1500).map(surface=>({...surface,x:surface.x+ARENA_OFFSET}));
 const floor=layout.floor.map(([start,end])=>[start,Math.min(end,1730)]);
 floor.push(...circuit.floor,[2880,2205+ARENA_OFFSET]);
 const extras=index===0?[[505,245],[545,209],[591,177],[640,151],[950,342],[991,342],[1150,262],[1280,443]]:layout.ledges.slice(0,5).map(surface=>[surface.x+surface.w*.48,surface.y-24]);
 const snacks=[[126,443],[166,443],...extras,[1450,443],[1525,443],[END-115,443]].map(([x,y],i)=>({x,y,beacon:[2,1+extras.length,2+extras.length].includes(i)}));
 snacks.push(...circuit.ledges.filter(surface=>!circuit.targets.some(target=>target.y===surface.y&&Math.abs(target.x-surface.x-surface.w/2)<35)).map(surface=>({x:surface.x+surface.w/2,y:surface.y-25})));
 return {...layout,artifact:ARTIFACTS[index],circuit,springs:circuit.springs||[],platforms:[...layout.ledges.filter(surface=>surface.x<1500),...circuit.ledges,...arenaLedges,...ground(floor)],key:{x:layout.key[0],y:layout.key[1]},switches:layout.switches||[],hazards:[...(layout.hazards||[]),...(circuit.hazards||[])],zones:[...(layout.zones||[]),...(circuit.zones||[])],snacks};
}
const rooms=[
 {kind:'kitchen',name:'Корни фонарного дерева',hint:'На корнях кипят две кастрюли. Хлопните лапкой по каждой, когда подпрыгнет крышка.',nodes:[node(288,406,'Ⅰ'),node(470,342,'Ⅱ')],ledges:[plank(232,406,144),plank(404,342,142)],chest:[636,FLOOR],tint:'#ad744d'},
 {kind:'scales',name:'Вагон с запечатанным багажом',hint:'Лифт берёт ровно 5 кг. Действием ставьте и снимайте багаж.',nodes:[node(245,FLOOR,'1 кг'),node(419,402,'2 кг'),node(593,FLOOR,'4 кг')],weights:[1,2,4],ledges:[plank(350,402,138)],chest:[677,FLOOR],tint:'#6d93b7'},
 {kind:'sequence',name:'Репетиция неоновой вывески',hint:'Шифр: ✦ → ♪ → ☾. Нажимайте «Действие» у знаков.',nodes:[node(262,399,'♪'),node(416,FLOOR,'✦'),node(539,383,'☾')],order:[1,0,2],ledges:[plank(215,399,119),plank(483,383,111)],chest:[665,FLOOR],tint:'#c94cb2'},
 {kind:'collect',name:'Пещера со светлячками',hint:'Соберите трёх светлячков. Тёплый пар поможет подняться.',nodes:[node(287,416,'✶'),node(403,319,'✶'),node(533,395,'✶')],zones:[{x:349,w:91,lift:-535,kind:'steam'}],ledges:[plank(355,346,121),plank(487,420,136)],chest:[675,FLOOR],tint:'#4abca3'},
 {kind:'plates',name:'Будка с противовесом',hint:'Вдвоём встаньте на обе плиты. В одиночку включите любой противовес.',nodes:[node(305,FLOOR,'◆'),node(534,FLOOR,'◆')],ledges:[],chest:[674,FLOOR],tint:'#dda259'},
 {kind:'comets',name:'Чердак над облаками',hint:'Пролетите рывком сквозь три кометы. Приземляйтесь для перезарядки.',nodes:[node(256,349,'✧'),node(435,259,'✧'),node(597,336,'✧')],ledges:[plank(200,376,115,{lift:28}),plank(362,285,141),plank(538,363,118,{lift:26})],chest:[663,FLOOR],tint:'#9388e9'},
 {kind:'forgery',name:'Зал трёх экспонатов',hint:'Действием отметьте подделку. Подлинники читаются одинаково в обе стороны.',nodes:[node(258,407,'808'),node(414,FLOOR,'916'),node(576,385,'191')],fake:1,ledges:[plank(209,407,107),plank(521,385,109)],chest:[668,FLOOR],tint:'#d6ad6e'},
 {kind:'break',name:'Заблокированные вентиляторы',hint:'Ударьте лапкой по двум заклинившим шестерням.',nodes:[node(325,398,'⚙'),node(542,373,'⚙')],ledges:[plank(267,398,115),plank(483,373,122)],zones:[{x:229,w:100,force:69,kind:'belt'}],chest:[666,FLOOR],tint:'#dc886b'},
 {kind:'mirror',name:'Зеркальный тронный зал',hint:'Погасите зеркала в любом порядке. Луна — магия, звезда — лапка, ромб — действие.',nodes:[node(248,398,'✦'),node(414,350,'◇'),node(562,399,'☾')],actions:['attack','use','special'],ledges:[plank(188,398,131),plank(355,350,127),plank(496,399,125)],chest:[663,FLOOR],tint:'#aa6be7'}
];
export function secretLayout(index){const room=rooms[index];return {...room,nodes:room.nodes||[],zones:room.zones||[],platforms:[...room.ledges,...ground([[0,750]])],chest:{x:room.chest[0],y:room.chest[1]}};}
export const lidRaised=(time,index)=>(time+index*.9)%2.4>=1.35;
export function hazardPhase(item,time){if(!item.period)return 'active';const phase=(time+item.offset)%item.period;return phase<item.period*.55?'safe':phase<item.period*.74?'warning':'active';}
