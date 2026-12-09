const ledge=(x,y,w,options={})=>({x,y,w,...options});
const point=(x,y,mark)=>({x,y,mark});
const pulse=(x,y,w,period,offset=0)=>({x,y,w,period,offset});
const current=(x,y,w,force)=>({x,y,w,force,kind:'water'});
const gust=(x,y,w,force)=>({x,y,w,force,kind:'wind'});
const vent=(x,y,w,lift)=>({x,y,w,lift,kind:'air'});
const cache=(id,name,clue,door,action,text,relic)=>({id,name,clue,door,action,text,relic});

const descentSections=[
  {id:'intake',title:'Приёмная шахта',start:[115,200],steps:[[55,200,215],[297,305,170],[485,412,164],[690,527,190],[405,650,510]],flag:[835,527],
    exits:[[524,650,'Сухой ход','dry'],[816,650,'Водосброс','spill']],hazards:[pulse(710,527,85,3.8)],
    hint:'У нижней развилки выберите сухой ход или водосброс.'},
  {id:'dry',title:'Сухой ход',start:[115,200],steps:[[55,200,215],[292,309,155,{crumble:true}],[475,420,155],[675,538,180],[510,655,180],[230,784,685]],flag:[765,538],
    exits:[[343,784,'Старые шлюзы','sluice'],[797,784,'Напорный тоннель','pressure']],hazards:[pulse(490,420,88,3.7),pulse(510,655,80,4.2,1.1)],
    secret:cache('dry-log','Архив смотрителя',point(311,784),point(540,420),'attack','В журнале сухого хода один шов помечен двойной насечкой. Простучи кирпичи рядом с паром.','Журнал ручных смен'),
    hint:'Плиты осыпаются под лапами. Пережидайте выбросы пара на целых уступах.'},
  {id:'spill',title:'Водосброс',start:[115,200],steps:[[55,200,215],[286,327,180,{motion:40}],[494,447,169],[679,552,211],[480,681,164,{motion:32}],[215,803,697]],flag:[800,552],
    exits:[[356,803,'Старые шлюзы','sluice'],[793,803,'Напорный тоннель','pressure']],zones:[current(500,447,154,120),current(683,552,90,120),current(455,803,230,-130)],
    secret:{...cache('spill-gauge','Камера прилива',point(831,552),point(600,803),'use','Водомер заедает. У третьего шва глубже остальных оставили маленькое кольцо.','Латунный водомер'),mode:'collect'},
    hint:'Светлые полосы показывают течение. Двигайтесь против потока или перескакивайте его.'},
  {id:'sluice',title:'Старые шлюзы',start:[115,200],steps:[[55,200,215],[280,322,181],[472,460,173,{crumble:true}],[674,577,190],[467,714,172],[208,835,694]],flag:[778,577],
    exits:[[390,835,'Нижняя насосная','sump']],hazards:[pulse(291,322,102,4.1,.4),pulse(678,577,69,3.4,1)],
    hint:'Пройдите чередующиеся шлюзы и спуститесь к нижней насосной.'},
  {id:'pressure',title:'Напорный тоннель',start:[115,200],steps:[[55,200,215],[281,314,178],[479,433,161,{motion:35}],[665,559,205],[446,697,194],[205,826,704]],flag:[790,559],
    exits:[[386,826,'Нижняя насосная','sump']],zones:[current(665,559,112,-110)],hazards:[pulse(475,433,110,3.2,1.3),pulse(461,697,91,3.9)],
    secret:cache('pressure-key','Запертая цистерна',point(528,697),point(850,559),'use','На старой табличке сказано: «Ручка у самой стены, далеко от струи». Подними её, пока манометр погас.','Ключ от первого коллектора'),
    hint:'Пар перекрывает настилы короткими выбросами. До выхода можно добраться по правым опорам.'},
  {id:'sump',title:'Нижняя насосная',start:[115,200],steps:[[55,200,215],[286,322,180,{motion:30}],[460,439,180],[665,566,216],[427,695,196,{crumble:true}],[201,825,709]],flag:[805,566],
    exits:[[370,825,'Вернуться в район',null]],zones:[current(673,566,90,-120)],hazards:[pulse(463,439,99,3.6),pulse(504,825,145,3.9,.8)],
    hint:'Спуститесь вдоль насосов и выйдите через нижнюю арку.'}
];

const ascentSections=[
  {id:'lobby',title:'Пожарная лестница',start:[115,470],steps:[[55,470,215],[243,349,155],[383,227,155,{lift:20}],[522,106,155],[380,-17,153],[315,-146,600]],flag:[600,106],
    exits:[[395,-146,'Наружные леса','scaffold'],[816,-146,'Лифтовая шахта','elevator']],
    hint:'На верхней площадке выберите наружные леса или лифтовую шахту.'},
  {id:'scaffold',title:'Наружные леса',start:[115,470],steps:[[55,470,215],[236,351,150],[367,226,155,{crumble:true}],[514,107,153],[655,-17,160,{motion:23}],[511,-144,168],[298,-277,617]],flag:[595,107],
    exits:[[387,-277,'Мачты','antenna'],[815,-277,'Вентиляция','ventilation']],zones:[gust(379,210,174,79),gust(626,-30,180,-82)],
    secret:cache('scaffold-lens','Мастерская стекольщика',point(728,-277),point(648,107),'attack','В стекольной ведомости одно окно числится пустым. Поищи раму с неполным крестом и постучи по ней.','Призма стекольщика'),
    hint:'Снаружи дует ветер. Планируйте прыжки, пока временные настилы ещё держатся.'},
  {id:'elevator',title:'Лифтовая шахта',start:[115,470],steps:[[55,470,215],[237,350,152,{lift:30}],[374,229,149],[514,102,164,{lift:20}],[666,-26,153],[507,-151,166],[297,-280,619]],flag:[632,102],
    exits:[[388,-280,'Мачты','antenna'],[811,-280,'Вентиляция','ventilation']],zones:[vent(529,102,40,-585)],hazards:[pulse(678,-26,57,4.9)],
    secret:{...cache('elevator-ticket','Кабина без номера',point(732,-280),point(480,229),'attack','В старом расписании лифта указано: третий этаж, боковина без кнопки. Попробуй выбить заевшую защёлку.','Первый лифтовый билет'),mode:'collect'},
    hint:'Подъёмники меняют высоту. Используйте поток воздуха у шахты или дождитесь кабины.'},
  {id:'antenna',title:'Мачты',start:[115,470],steps:[[55,470,215],[239,347,150],[376,226,153],[514,100,153],[649,-20,161],[511,-152,146,{crumble:true}],[306,-281,607]],flag:[620,100],
    exits:[[387,-281,'Сигнальная площадка','skyline']],zones:[gust(535,100,203,103)],hazards:[pulse(388,226,86,4.7),pulse(660,-20,91,3.4,1.4)],
    hint:'Дождитесь, пока искры погаснут. На мачтах сильные боковые порывы.'},
  {id:'ventilation',title:'Вентиляция',start:[115,470],steps:[[55,470,215],[240,349,149],[375,225,164],[517,99,153],[649,-25,159],[502,-151,157,{lift:19}],[301,-281,616]],flag:[620,99],
    exits:[[390,-281,'Сигнальная площадка','skyline']],zones:[vent(340,349,34,-565),vent(657,-25,45,-620)],
    secret:cache('vent-blueprint','Служебная антенная',point(641,99),point(615,-151),'use','Одна решётка дрожит, хотя вентилятор остановлен. У её крепления спрятана защёлка.','Чертёж городской антенны'),
    hint:'Пройдите шахту по уступам или поднимайтесь на струях вентиляции.'},
  {id:'skyline',title:'Сигнальная площадка',start:[115,470],steps:[[55,470,215],[237,346,146],[371,225,155,{motion:24}],[513,102,154],[652,-23,161],[510,-148,150,{crumble:true}],[302,-278,620]],flag:[622,102],
    exits:[[391,-278,'Вернуться в район',null]],zones:[gust(625,-23,112,-91)],hazards:[pulse(686,-23,100,3.7,.7)],
    hint:'Поднимитесь к сигнальному фонарю и выйдите через верхнюю арку.'}
];

export const VERTICAL_LEVELS={
  3:{name:'Глубокий коллектор',down:true,tint:'#56caad',sections:descentSections},
  5:{name:'Подъём на небоскрёб',down:false,tint:'#84cfff',sections:ascentSections}
};
export function verticalLayout(index,id){
  const level=VERTICAL_LEVELS[index];
  if(!level)return null;
  const stage=id===undefined?level.sections[0]:level.sections.find(section=>section.id===id);
  if(!stage)return null;
  return {...stage,kind:'vertical',name:level.name,down:level.down,tint:level.tint,width:980,bottom:Math.max(...stage.steps.map(step=>step[1]))+162,
    start:point(...stage.start,'↩'),flag:point(...stage.flag,'⚑'),nodes:[],zones:stage.zones||[],hazards:stage.hazards||[],
    platforms:stage.steps.map(step=>ledge(...step)),exits:stage.exits.map(([x,y,label,next])=>({x,y,label,next}))};
}
export function verticalVault(secret,tint){
  if(secret.mode==='collect')return {kind:'vault',name:secret.name,tint,secret,
    hint:'Доберитесь до трёх осколков на движущихся опорах, затем откройте сундук.',
    platforms:[ledge(32,470,686),ledge(210,390,140,{lift:31}),ledge(419,311,131,{motion:38})],zones:[],chest:point(652,470),
    task:'touch',nodes:[point(276,345,'✧'),point(486,284,'✧'),point(562,455,'✧')]};
  const sequence=secret.action==='attack';
  return {kind:'vault',name:secret.name,tint,secret,
    hint:sequence?'На жетоне процарапано: волна, круг, звезда. Наберите код.':'Найдите крепления по обеим сторонам комнаты и сбейте их лапкой.',
    platforms:[ledge(32,470,686),ledge(210,366,140),ledge(453,339,143)],zones:[],chest:point(652,470),
    task:sequence?'use':'attack',nodes:[point(271,366,sequence?'○':'⚙'),point(420,470,sequence?'≋':'⚙'),point(523,339,sequence?'✦':'⚙')],order:sequence?[1,0,2]:undefined};
}
export function verticalPulse(hazard,time){
  const ratio=((time+hazard.offset)%hazard.period)/hazard.period;
  return ratio<.55?'safe':ratio<.75?'warning':'active';
}
