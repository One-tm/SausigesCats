import {ARENA_OFFSET,END,FLOOR} from './data.js';
import {verticalLayout} from './vertical.js';

const plank=(x,y,w,options={})=>({x,y,w,...options});
const ground=ranges=>ranges.map(([start,end])=>plank(start,FLOOR,end-start));
const hazard=(x,w,kind,period=0,offset=0)=>({x,w,kind,period,offset});
const node=(x,y,mark)=>({x,y,mark});
const configs=[
 {mechanic:'plates',hint:'Парк · двойной прыжок, затем напольные плиты.',door:795,key:[468,327],floor:[[0,560],[652,930],[1002,2205]],ledges:[plank(215,400,145),plank(400,354,128),plank(548,399,103,{motion:42}),plank(818,385,108),plank(1040,364,121)],plates:[1094,1158],gate:1210},
 {mechanic:'signals',hint:'Метро · красная полоса предупреждает о поезде. Переждите на платформе.',door:1000,key:[768,325],floor:[[0,2205]],ledges:[plank(210,388,196),plank(596,385,104,{lift:36}),plank(725,352,117),plank(1030,382,146)],hazards:[hazard(425,167,'train',5.8),hazard(851,111,'train',6.5,1.25),hazard(1180,144,'train',7,2.2)]},
 {mechanic:'sequence',hint:'Таймс-сквер · повторите узор вывесок: ☾ → ✦ → ◆.',door:723,key:[407,342],floor:[[0,522],[613,2205]],ledges:[plank(273,415,102),plank(355,369,121),plank(516,404,105),plank(846,362,103),plank(1022,397,123)],switches:[node(847,FLOOR,'✦'),node(1006,FLOOR,'☾'),node(1110,FLOOR,'◆')],order:[1,0,2],gate:1210},
 {mechanic:'current',hint:'Канализация · течение толкает по воде, пар поднимает к верхним трубам.',door:1175,key:[710,294],floor:[[0,528],[699,972],[1090,2205]],ledges:[plank(443,409,147),plank(595,412,152,{motion:45}),plank(638,365,159),plank(657,321,104),plank(922,410,170)],zones:[{x:190,w:327,force:115,kind:'water'},{x:637,w:79,lift:-550,kind:'steam'},{x:1105,w:254,force:-105,kind:'water'}]},
 {mechanic:'wind',hint:'Мост · оранжевые ленты показывают направление порывов. Дождитесь подъёмника.',door:1290,key:[949,339],floor:[[0,415],[650,839],[1090,1248],[1250,2205]],ledges:[plank(382,420,130),plank(505,408,128,{lift:55}),plank(788,397,105),plank(905,366,112,{motion:38}),plank(1040,414,102)],zones:[{x:420,w:810,force:93,kind:'wind'}]},
 {mechanic:'updraft',hint:'Крыши · воздушные струи поднимают котиков выше двойного прыжка.',door:1080,key:[912,235],floor:[[0,400],[570,750],[1020,2205]],ledges:[plank(301,413,133),plank(438,351,120),plank(587,394,118),plank(690,337,104),plank(799,298,108),plank(866,262,120),plank(983,344,112)],zones:[{x:385,w:82,lift:-575,kind:'air'},{x:724,w:97,lift:-570,kind:'air'},{x:946,w:79,lift:-530,kind:'air'}]},
 {mechanic:'archive',hint:'Музей · обойдите охранные лучи и у выхода сопоставьте три улики.',door:781,key:[656,353],floor:[[0,2205]],ledges:[plank(391,381,122),plank(596,380,120),plank(887,359,122),plank(1120,399,105)],hazards:[hazard(431,112,'scanner',5.6),hazard(841,124,'scanner',6.8,2),hazard(1145,115,'scanner',7.4,3)]},
 {mechanic:'switches',hint:'Фабрика · найдите два рубильника. Вдвоём их можно включать параллельно.',door:589,key:[472,320],floor:[[0,2205]],ledges:[plank(246,400,132),plank(404,347,124),plank(688,400,135),plank(893,383,148,{lift:36}),plank(1115,325,125)],gate:1320,switches:[node(500,347,'I'),node(1169,325,'II')],zones:[{x:561,w:266,force:94,kind:'belt'},{x:928,w:227,force:-95,kind:'belt'}]},
 {mechanic:'rift',hint:'Логово · руны над провалами надёжны, пока держится корона. В бою читайте предупреждения.',door:1215,key:[985,310],floor:[[0,474],[674,869],[1095,2205]],ledges:[plank(384,403,116),plank(522,348,122,{motion:28}),plank(730,390,132),plank(868,375,106),plank(947,337,112,{lift:22}),plank(1540,375,123,{fragile:true}),plank(1770,340,126,{fragile:true}),plank(1930,389,103,{fragile:true})]}
];
const circuitRoutes=[
 {name:'Тропа над оврагом', ledges:[plank(1745,402,122,{crumble:true}),plank(2202,385,132,{motion:40}),plank(2550,399,112,{crumble:true})]},
 {name:'Перегон', ledges:[plank(1755,411,130,{motion:46}),plank(2207,395,124,{lift:48}),plank(2554,405,124)],hazards:[hazard(1920,106,'train',4.4),hazard(2378,102,'train',4.8,2)]},
 {name:'Крыши над площадью', ledges:[plank(1754,407,125),plank(2190,387,149,{crumble:true}),plank(2567,371,125,{lift:36})],springs:[1695,2520]},
 {name:'Водосброс', ledges:[plank(1740,410,151,{motion:38}),plank(2205,397,143),plank(2550,381,159,{motion:43})],zones:[{x:1920,w:155,kind:'water',force:-105},{x:2580,w:82,kind:'steam',lift:-540}]},
 {name:'Подвесные леса', ledges:[plank(1750,399,121,{lift:49}),plank(2206,370,130,{motion:48}),plank(2552,402,137,{lift:40})],zones:[{x:1690,w:1130,kind:'wind',force:87}]},
 {name:'Вентиляционные шахты', ledges:[plank(1750,367,124),plank(2185,363,150,{crumble:true}),plank(2550,338,141,{crumble:true})],springs:[1695,2154,2520]},
 {name:'Хранилище', ledges:[plank(1751,412,135),plank(2190,399,142),plank(2551,402,139)],hazards:[hazard(1905,124,'scanner',4.5),hazard(2375,122,'scanner',4.1,1.5)]},
 {name:'Литейная линия', ledges:[plank(1745,410,137,{motion:35}),plank(2202,403,127,{crumble:true}),plank(2550,400,135,{lift:48})],zones:[{x:1900,w:270,kind:'belt',force:115},{x:2370,w:167,kind:'belt',force:-110}]},
 {name:'Разлом короны', ledges:[plank(1750,397,136,{crumble:true}),plank(2195,390,144,{crumble:true}),plank(2557,381,136,{motion:42})],springs:[2154,2520]}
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
 floor.push([1900,2180],[2360,2545],[2730,2205+ARENA_OFFSET]);
 const extras=index===0?[[250,375],[303,375],[442,330],[508,330],[598,370],[837,365],[890,365],[1078,445],[1280,443]]:layout.ledges.slice(0,5).map(surface=>[surface.x+surface.w*.48,surface.y-24]);
 const snacks=[[126,443],[166,443],...extras,[1450,443],[1525,443],[END-115,443]].map(([x,y],i)=>({x,y,beacon:[2,1+extras.length,2+extras.length].includes(i)}));
 snacks.push(...circuit.ledges.map(surface=>({x:surface.x+surface.w/2,y:surface.y-25})),{x:2055,y:441},{x:2495,y:441});
 return {...layout,circuit:circuit.name,springs:circuit.springs||[],relays:[node(2110,FLOOR,'I'),node(2770,FLOOR,'II')],platforms:[...layout.ledges.filter(surface=>surface.x<1500),...circuit.ledges,...arenaLedges,...ground(floor)],key:{x:layout.key[0],y:layout.key[1]},plates:layout.plates||[],switches:layout.switches||[],hazards:[...(layout.hazards||[]),...(circuit.hazards||[])],zones:[...(layout.zones||[]),...(circuit.zones||[])],snacks};
}
const rooms=[
 {kind:'kitchen',name:'Корни фонарного дерева',hint:'На корнях кипят две кастрюли. Хлопните лапкой по каждой, когда подпрыгнет крышка.',nodes:[node(288,406,'Ⅰ'),node(470,342,'Ⅱ')],ledges:[plank(232,406,144),plank(404,342,142)],chest:[636,FLOOR],tint:'#ad744d'},
 {kind:'scales',name:'Вагон с запечатанным багажом',hint:'Лифт берёт ровно 5 кг. Действием ставьте и снимайте багаж.',nodes:[node(245,FLOOR,'1 кг'),node(419,402,'2 кг'),node(593,FLOOR,'4 кг')],weights:[1,2,4],ledges:[plank(350,402,138)],chest:[677,FLOOR],tint:'#6d93b7'},
 {kind:'sequence',name:'Репетиция неоновой вывески',hint:'Шифр: ✦ → ♪ → ☾. Нажимайте «Действие» у знаков.',nodes:[node(262,399,'♪'),node(416,FLOOR,'✦'),node(539,383,'☾')],order:[1,0,2],ledges:[plank(215,399,119),plank(483,383,111)],chest:[665,FLOOR],tint:'#c94cb2'},
 {kind:'collect',name:'Пещера со светлячками',hint:'Соберите трёх светлячков. Тёплый пар поможет подняться.',nodes:[node(287,416,'✶'),node(403,319,'✶'),node(533,395,'✶')],zones:[{x:349,w:91,lift:-535,kind:'steam'}],ledges:[plank(355,346,121),plank(487,420,136)],chest:[675,FLOOR],tint:'#4abca3'},
 {kind:'plates',name:'Будка с противовесом',hint:'Вдвоём встаньте на обе плиты. В одиночку включите любой противовес.',nodes:[node(305,FLOOR,'◆'),node(534,FLOOR,'◆')],ledges:[],chest:[674,FLOOR],tint:'#dda259'},
 {kind:'collect',name:'Чердак над облаками',hint:'Подберите три звёздных осколка на подъёмниках.',nodes:[node(256,349,'✧'),node(435,259,'✧'),node(597,336,'✧')],ledges:[plank(200,376,115,{lift:28}),plank(362,285,141),plank(538,363,118,{lift:26})],chest:[663,FLOOR],tint:'#9388e9'},
 {kind:'sequence',name:'Зал трёх экспонатов',hint:'Луна освещает мост. Поезд проезжает последним: ☾ → ╬ → ▣.',nodes:[node(258,407,'╬'),node(414,FLOOR,'▣'),node(576,385,'☾')],order:[2,0,1],ledges:[plank(209,407,107),plank(521,385,109)],chest:[668,FLOOR],tint:'#d6ad6e'},
 {kind:'break',name:'Заблокированные вентиляторы',hint:'Ударьте лапкой по двум заклинившим шестерням.',nodes:[node(325,398,'⚙'),node(542,373,'⚙')],ledges:[plank(267,398,115),plank(483,373,122)],zones:[{x:229,w:100,force:69,kind:'belt'}],chest:[666,FLOOR],tint:'#dc886b'},
 {kind:'sequence',name:'Зеркальный тронный зал',hint:'Надпись в зеркале: ◇ → ✦ → ☾. Повторите её с конца.',nodes:[node(248,398,'✦'),node(414,350,'◇'),node(562,399,'☾')],order:[2,0,1],ledges:[plank(188,398,131),plank(355,350,127),plank(496,399,125)],chest:[663,FLOOR],tint:'#aa6be7'}
];
export function secretLayout(index){const room=rooms[index];return {...room,nodes:room.nodes||[],zones:room.zones||[],platforms:[...room.ledges,...ground([[0,750]])],chest:{x:room.chest[0],y:room.chest[1]}};}
export const lidRaised=(time,index)=>(time+index*.9)%2.4>=1.35;
export function hazardPhase(item,time){if(!item.period)return 'active';const phase=(time+item.offset)%item.period;return phase<item.period*.55?'safe':phase<item.period*.74?'warning':'active';}
