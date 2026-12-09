export const FLOOR = 470;
export const ARENA_OFFSET = 1440;
export const MID_FLAG = 1410;
export const ARENA_FLAG = 1460+ARENA_OFFSET;
export const END = 2130+ARENA_OFFSET;
export const SKINS = [
  ['Кот-ниндзя','#e98937','#ff5366','ninja','Сразу'],['Космокот','#d9ebf2','#58d8ff','space','Сразу'],
  ['Кот-волшебник','#d99cff','#994fe1','wizard','Тайник в парке'],['Робокот 3000','#a3bdd2','#54f3ff','robot','Тайник в метро'],
  ['Суперколбасик','#ffac50','#ed5046','hero','Тайник на Таймс-сквер'],['Пират Мурр','#ba804e','#f8cb56','pirate','Тайник на мосту'],
  ['Кот-призрак','#b2faff','#6fdcf0','ghost','Тайник на крышах'],['Динокот','#a6df62','#388e57','dino','Тайник в канализации'],
  ['Радужный котик','#f9c7fe','#ff7ebe','rainbow','Тайник в музее'],['Тёмный король','#544678','#efd46a','king','Победа в финале']
];
export const LEVELS = [
  {name:'Центральный парк',tag:'ПРОПАВШИЕ КОЛБАСКИ',sky:'#182c52',haze:'#755475',land:'#254136',trim:'#86c77d',prop:'trees',secret:'Дупло под фонарём',boss:'Енот-повар',pattern:'arc',hint:'В рецепте енота спрятан билет в метро.',skin:2},
  {name:'Метро',tag:'ПОСЛЕДНИЙ ПОЕЗД',sky:'#151e35',haze:'#4c4266',land:'#3d4657',trim:'#efb96e',prop:'rail',secret:'Забытый вагон',boss:'Робокрыса',pattern:'beam',hint:'На чипе крысы записан адрес: Таймс-сквер.',skin:3},
  {name:'Таймс-сквер',tag:'ГОРОД НЕ СПИТ',sky:'#20234b',haze:'#803b78',land:'#413454',trim:'#fb89c2',prop:'neon',secret:'За вывеской «МЯУ»',boss:'Король голубей',pattern:'rain',hint:'Голубь уронил карту подземных туннелей.',skin:4},
  {name:'Канализация',tag:'ПОД УЛИЦАМИ',sky:'#102b38',haze:'#28565a',land:'#254946',trim:'#61e3b7',prop:'pipes',secret:'Пещера за водопадом',boss:'Крокодил',pattern:'wave',hint:'Из воды всплыл ключ с эмблемой моста.',skin:7},
  {name:'Бруклинский мост',tag:'ВЕТЕР НАД РЕКОЙ',sky:'#202e51',haze:'#83687a',land:'#544653',trim:'#ffc775',prop:'bridge',secret:'Будка смотрителя',boss:'Бульдог-строитель',pattern:'slam',hint:'Рабочий чертёж отмечает путь по крышам.',skin:5},
  {name:'Крыши небоскрёбов',tag:'ВЫШЕ ОГНЕЙ',sky:'#162f55',haze:'#625d8b',land:'#384b66',trim:'#96e0ff',prop:'roofs',secret:'Лунный чердак',boss:'Кот-призрак',pattern:'ghost',hint:'След призрака указывает на старый музей.',skin:6},
  {name:'Музей',tag:'ЗАГАДКА ЭКСПОНАТА',sky:'#27213f',haze:'#76506a',land:'#574356',trim:'#ebc990',prop:'museum',secret:'Зал радужных древностей',skin:8},
  {name:'Заброшенная фабрика',tag:'СЛЕДЫ КОРОНЫ',sky:'#251f33',haze:'#744a51',land:'#554449',trim:'#f2a36f',prop:'factory',secret:'Обесточенная вентиляция',requires:3},
  {name:'Логово короля',tag:'ПОСЛЕДНЯЯ ТАЙНА',sky:'#1b1534',haze:'#483164',land:'#47395f',trim:'#c5a0ff',prop:'portal',secret:'Трон за зеркалом',requires:9,boss:'Тёмный король',pattern:'king',hint:'Свет вернулся! Город снова принадлежит котикам.'},
];
export const ACTIONS = ['left','right','jump','use','attack','special','dash'];
export const KEY_DEFAULTS = [
  {left:'KeyA',right:'KeyD',jump:'KeyW',use:'KeyS',attack:'KeyF',special:'KeyG',dash:'KeyH'},
  {left:'ArrowLeft',right:'ArrowRight',jump:'ArrowUp',use:'ArrowDown',attack:'KeyK',special:'KeyL',dash:'KeyJ'}
];
export function defaultSave(){return {version:1,unlocked:[0,1],skins:[0,1],secrets:[],verticalClues:[],verticalRelics:[],bosses:[],levels:[],evidence:[],huntNotes:[],huntSolved:[],huntOpened:[],deduced:false,ending:null,win:false,run:null,music:.42,sfx:.64,muted:false,keys:KEY_DEFAULTS.map(keys=>({...keys}))};}
export function loadSave(storage){try{const raw=JSON.parse(storage.getItem('sausage-cats-v1'));return raw?.version===1?{...defaultSave(),...raw}:defaultSave();}catch{return defaultSave();}}
export function persist(storage,save){try{storage.setItem('sausage-cats-v1',JSON.stringify(save));return true;}catch{return false;}}
export function collect(list,value){if(!list.includes(value))list.push(value);}


