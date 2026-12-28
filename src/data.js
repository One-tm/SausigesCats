export const FLOOR = 470;
export const CROSSING_FLAG = 2900;
export const CROSSING_LENGTH = 1800;
export const ARENA_OFFSET = 1440+CROSSING_LENGTH;
export const MID_FLAG = 1410;
export const ARENA_FLAG = CROSSING_FLAG+CROSSING_LENGTH;
export const ARENA_ENTRY = ARENA_FLAG+55;
export const END = 2130+ARENA_OFFSET;
export const ARTIFACTS=[
  {name:'Янтарный лист',icon:'❧',color:'#ffd96a',x:320,y:186},
  {name:'Камертон машиниста',icon:'♬',color:'#92e8ff',x:982,y:149},
  {name:'Неоновая звезда',icon:'✦',color:'#ff91da',x:300,y:172},
  {name:'Сердце прилива',icon:'≈',color:'#65ffcc',x:566,y:129},
  {name:'Якорь ветров',icon:'⚓',color:'#ffa95b',x:318,y:185},
  {name:'Лунное перо',icon:'☾',color:'#d6c1ff',x:1240,y:140},
  {name:'Осколок солнца',icon:'☀',color:'#ffdc8d',x:798,y:128},
  {name:'Грозовой сплав',icon:'ϟ',color:'#ff8364',x:390,y:150},
  {name:'Венец рассвета',icon:'♛',color:'#ffc0ec',x:230,y:170}
];
export const SKINS = [
  ['Шустрик','#e98937','#ff5366','ninja','Сразу'],['Искра','#d9ebf2','#58d8ff','space','Сразу'],
  ['Кот-волшебник','#d99cff','#994fe1','wizard','Тайник в парке'],['Робокот 3000','#a3bdd2','#54f3ff','robot','Тайник в метро'],
  ['Суперколбасик','#ffac50','#ed5046','hero','Тайник на Таймс-сквер'],['Пират Мурр','#ba804e','#f8cb56','pirate','Тайник на мосту'],
  ['Кот-призрак','#b2faff','#6fdcf0','ghost','Тайник на крышах'],['Динокот','#a6df62','#388e57','dino','Тайник в канализации'],
  ['Радужный котик','#f9c7fe','#ff7ebe','rainbow','Тайник в музее'],['Тёмный король','#544678','#efd46a','king','Победа в финале'],
  ['Команда «Искры»','#f6ad64','#eb595c','jersey','Победа на баскетбольной арене'],['Команда «Кометы»','#c5e1ef','#4695dc','jersey','Победа на баскетбольной арене'],
  ['Грозовой кот','#25408e','#ffdf49','storm','Разгон на бегу · молния','bolt'],
  ['Лунная рысь','#a284df','#fff1ac','lynx','Тройной прыжок · веер','fan']
];
export function activeGear(save,id){
  const gear=save.gear[id];
  const innate=SKINS[save.skins[id]]?.[5];
  return innate&&!gear.weapon?{...gear,weapon:innate}:gear;
}
export const COURT_SKINS=[10,11];
export const GEAR_SLOTS={hat:'Головной убор',glasses:'Очки',tie:'Галстук',shoes:'Обувь',weapon:'Оружие',charm:'Артефакт'};
export const GEAR={
  bolt:{slot:'weapon',name:'Громовой разряд',icon:'ϟ',color:'#ffe565',starter:true,info:'Быстрые молнии. При полном разгоне выстрел пробивает строй.'},
  fan:{slot:'weapon',name:'Лунный веер',icon:'☽',color:'#caa3ff',starter:true,info:'Три лезвия летят прямо, выше и ниже. Стреляйте с прыжка.'},
  dawn:{slot:'charm',name:'Солнце Зари',icon:'☀',color:'#ffe49b',circuit:true,info:'Начинайте главу с готовым щитом. Награда за три схемы в секретках.'},
  punch:{slot:'weapon',name:'Билетный компостер',icon:'▤',color:'#9fe8ff',level:1,cache:true,info:'Прошивает ряд противников одним билетом. Каждый враг получает один удар.'},
  siphon:{slot:'weapon',name:'Сливочный сифон',icon:'☁',color:'#ffe5ac',level:0,cache:true,info:'Короткая струя сливок останавливает патруль. Ударьте заляпанного врага лапкой.'},
  tie:{slot:'tie',name:'Мятная бабочка',icon:'⋈',color:'#87efd2',level:0,x:188},
  disc:{slot:'weapon',name:'Диск-бумеранг',icon:'◉',color:'#a7f8e1',level:1,x:190,info:'Возвращается и может задеть врага на обратном пути.'},
  glasses:{slot:'glasses',name:'Звёздные очки',icon:'∞',color:'#ed9be9',level:2,x:405,y:369},
  spring:{slot:'charm',name:'Пружина',icon:'⇈',color:'#a4f5ae',level:3,x:726,y:365,info:'Усиливает первый прыжок.'},
  shoes:{slot:'shoes',name:'Красные кеды',icon:'➜',color:'#ff9d90',level:4,x:831,y:397},
  hat:{slot:'hat',name:'Лунная шляпа',icon:'☾',color:'#c6a9ff',level:5,x:752,y:337},
  comet:{slot:'charm',name:'Хвост кометы',icon:'✦',color:'#9fe9ff',level:6,x:660,y:380,info:'После двойного прыжка даёт ещё один рывок в воздухе.'},
  ball:{slot:'weapon',name:'Баскетбольный мяч',icon:'●',color:'#ff9b55',level:7,x:190,info:'Летит дугой, отскакивает от пола и сбивает врагов.'}
};
export const LEVELS = [
  {name:'Центральный парк',tag:'ПРОПАВШИЕ КОЛБАСКИ',sky:'#182c52',haze:'#755475',land:'#254136',trim:'#86c77d',prop:'trees',secret:'Дупло под фонарём',boss:'Енот-повар',pattern:'arc',hint:'Федя: Билет в метро у меня в рецепте. Передайте Реле пирожок. Пока горячий!',skin:2},
  {name:'Метро',tag:'ПОСЛЕДНИЙ ПОЕЗД',sky:'#151e35',haze:'#4c4266',land:'#3d4657',trim:'#efb96e',prop:'rail',secret:'Забытый вагон',boss:'Робокрыса',pattern:'beam',hint:'Реле: Искра, я тебя помню! Приказ пришёл с Таймс-сквер. Ищи там Гуля.',skin:3},
  {name:'Таймс-сквер',tag:'ГОРОД НЕ СПИТ',sky:'#20234b',haze:'#803b78',land:'#413454',trim:'#fb89c2',prop:'neon',secret:'За вывеской «МЯУ»',boss:'Король голубей',pattern:'rain',hint:'Гуль: Эфир окончен! Под сценой люк. Скажите Басу, что я больше не читаю чужих приказов.',skin:4},
  {name:'Канализация',tag:'ПОД УЛИЦАМИ',sky:'#102b38',haze:'#28565a',land:'#254946',trim:'#61e3b7',prop:'pipes',secret:'Пещера за водопадом',boss:'Крокодил',pattern:'wave',hint:'Бас: Держите ключ от моста. И спойте Семёну мимо нот. Он поймёт.',skin:7},
  {name:'Бруклинский мост',tag:'ВЕТЕР НАД РЕКОЙ',sky:'#202e51',haze:'#83687a',land:'#544653',trim:'#ffc775',prop:'bridge',secret:'Будка смотрителя',boss:'Бульдог-строитель',pattern:'slam',hint:'Семён: На крыше вас уже ждут. Искра, ты точно сюда первый раз пришла?',skin:5},
  {name:'Крыши небоскрёбов',tag:'ВЫШЕ ОГНЕЙ',sky:'#162f55',haze:'#625d8b',land:'#384b66',trim:'#96e0ff',prop:'roofs',secret:'Лунный чердак',boss:'Кот-призрак',pattern:'ghost',hint:'Призрак: Я так и не открыла музей. Попробуй ты. И держись за лапу Шустрика.',skin:6},
  {name:'Музей',tag:'ЗАГАДКА ЭКСПОНАТА',sky:'#27213f',haze:'#76506a',land:'#574356',trim:'#ebc990',prop:'museum',secret:'Зал радужных древностей',skin:8,boss:'Мозаичный страж',pattern:'mosaic',hint:'Смальт: Последняя плитка ваша. У выхода назовите, куда пропал свет.'},
  {name:'Заброшенная фабрика',tag:'СЛЕДЫ КОРОНЫ',sky:'#251f33',haze:'#744a51',land:'#554449',trim:'#f2a36f',prop:'factory',secret:'Обесточенная вентиляция',requires:3,boss:'Кенгуру-баскетболистка',pattern:'basket',hint:'Рита: Три корзины! Бегите в башню. Я пока постучу мячом за всех нас.'},
  {name:'Логово короля',tag:'ПОСЛЕДНЯЯ ТАЙНА',sky:'#1b1534',haze:'#483164',land:'#47395f',trim:'#c5a0ff',prop:'portal',secret:'Трон за зеркалом',requires:9,boss:'Тёмный король',pattern:'king',hint:'Хранитель: Мая? Я слышу тебя без рации.'},
];
export const ACTIONS = ['left','right','jump','use','attack','special','dash'];
export const KEY_DEFAULTS = [
  {left:'KeyA',right:'KeyD',jump:'KeyW',use:'KeyS',attack:'KeyF',special:'KeyG',dash:'KeyH'},
  {left:'ArrowLeft',right:'ArrowRight',jump:'ArrowUp',use:'ArrowDown',attack:'KeyK',special:'KeyL',dash:'KeyJ'}
];
export function defaultSave(){return {version:1,artifacts:[],circuits:[],decisions:{},stations:[],mornings:[],unlocked:[0,1],skins:[0,1],gearFound:[],gear:[{},{}],secrets:[],clearedSecrets:[],clearedVaults:[],verticalClues:[],verticalRelics:[],bosses:[],levels:[],evidence:[],huntNotes:[],huntSolved:[],huntOpened:[],deduced:false,ending:null,win:false,run:null,music:.42,sfx:.64,muted:false,keys:KEY_DEFAULTS.map(keys=>({...keys}))};}
export function resetAdventure(save){
  Object.assign(save,{
    run:null,decisions:{},stations:[],mornings:[],deduced:false,ending:null,
    clearedSecrets:[],clearedVaults:[]
  });
}
export function loadSave(storage){
  try{
    const raw=JSON.parse(storage.getItem('sausage-cats-v1'));
    if(raw?.version!==1)return defaultSave();
    const save={...defaultSave(),...raw};
    // Older saves tracked completed rooms only through the permanent collection.
    if(!Array.isArray(raw.clearedSecrets))save.clearedSecrets=[...save.secrets];
    if(!Array.isArray(raw.clearedVaults))save.clearedVaults=[...save.verticalRelics];
    return save;
  }catch{return defaultSave();}
}
export function persist(storage,save){try{storage.setItem('sausage-cats-v1',JSON.stringify(save));return true;}catch{return false;}}
export function collect(list,value){if(!list.includes(value))list.push(value);}


