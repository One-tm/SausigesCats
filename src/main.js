import {OPERATIONS,reactorNames,reactorTypes} from './operations.js';
import {finishProp,nearbyCrate,PROP_HINTS} from './props.js';
import {STORY_AUDIO} from './story-audio.js';
import {makeNightVoice,dialogueChannel} from './night-voice.js';
import {HUNTS,clueFeedback} from './hunts.js';
import {BRANCH_DOOR,SIGNAL_ACTIONS,secretLayout} from './districts.js';
import {arenaHint} from './combat.js';
import {paintArenaBoss} from './boss-art.js';
import {paintBackdrop,whenCostumesReady} from './art.js';
import {SUN_CIRCUITS,flipLights,darkCircuit,ACTS,MORNING,LAST_MORNING,storyEcho,storyEpilogue,RADIO_REPORTS,NIGHT_LOG,CASES,caseMarker,endingText,theories,validTheory} from './story.js';
import {assignPads,mapPad,readPads} from './gamepad.js';
import {activeGear,ARTIFACTS,ACTIONS,CROSSING_FLAG,ARENA_FLAG,collect,COURT_SKINS,END,GEAR,KEY_DEFAULTS,LEVELS,loadSave,MID_FLAG,persist,resetAdventure,SKINS} from './data.js';
import {ARCADE} from './arcade.js';
import {choosePlan,createGame,enterArcade,enterVertical,step} from './engine.js';
import {VERTICAL_LEVELS} from './vertical.js';
import {cat,outfitDraw,paintArcadeTask,render} from './render.js';
import {GameAudio,musicTrack} from './audio.js';
import {GAME_VERSION} from './version.js';
import {navigateMenu,wireNight} from './night-ui.js';

const el=id=>document.getElementById(id), dialog=el('dialog'), body=el('panel-body'), canvas=el('world');
el('game-version').textContent=`Версия ${GAME_VERSION}`;
let storage;try{storage=window.localStorage;}catch{}
const campaign=loadSave(storage);
let save=campaign;
const audio=new GameAudio(campaign), ctx=canvas.getContext('2d');
const night=wireNight(audio);
const names={left:'Влево',right:'Вправо',jump:'Прыжок',use:'Действие',attack:'Лапка',special:'Магия',dash:'Рывок'};
const held=new Set(), edges=new Set(), touch=[new Set(),new Set()], touchEdges=[new Set(),new Set()], previousPads=[{},{}];
let game=null,activePanel=null,padSlots=[null,null],padSnapshot=[],menuPad={},selectPlayer=0,rebind=null,toastTimer=0,last=performance.now(),accum=0,view,focusBefore;
function write(){
  if(save!==campaign){
    const {music,sfx,narration,muted,keys}=save;
    Object.assign(campaign,{music,sfx,narration,muted,keys});
  }
  persist(storage,campaign);
}
function clearInput(){held.clear();edges.clear();touch.forEach(set=>set.clear());touchEdges.forEach(set=>set.clear());}
function keyName(code){return ({ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Space:'Пробел'})[code]||code.replace(/^(Key|Digit)/,'');}
function refresh(){
  document.querySelector('[data-action=continue]').disabled=!save.run;
  document.querySelector('[data-action=city]').disabled=!save.win;
  el('city-label').textContent=save.win?'ОТКРЫТ':'ЗАМОК';el('sound').setAttribute('aria-pressed',!save.muted);el('sound').textContent=save.muted?'♪̸':'♫';
}
function button(text,action,style='action-button'){const item=document.createElement('button');item.className=style;item.textContent=text;item.addEventListener('click',action);return item;}
function paragraph(text){const item=document.createElement('p');item.className='panel-copy';item.textContent=text;return item;}
function section(className){const item=document.createElement('div');item.className=className;return item;}
function close(){if(dialog.open){if(activePanel!=='episode')stopCoach();dialog.close();}}
function playerTabs(panel){
  const players=section('panel-actions');
  for(const id of [0,1]){
    const switcher=button(`Игрок ${id+1}`,()=>{selectPlayer=id;show(panel);},'switch');
    switcher.setAttribute('aria-pressed',id===selectPlayer);players.append(switcher);
  }
  return players;
}
const gearEffects={
  bolt:['⚡','Быстрая молния'],
  fan:['🌙','3 лезвия ↗ → ↘'],
  punch:['🎫','Бьёт весь ряд'],
  siphon:['☁️','Останавливает врага'],
  disc:['🥏','Летит обратно ↩'],
  ball:['🏀','2 отскока от пола'],
  dawn:['🛡️','Щит со старта'],
  spring:['⬆️','Первый прыжок выше'],
  comet:['☄️','Рывок после 2 прыжков'],
  hat:['🎩'],glasses:['👓'],tie:['🎀'],shoes:['👟']
};
const gearPlayers=['Искра','Шустрик'];

function gearChoice(player,slot,id,label){
  const gear=save.gear[player];
  const chosen=(gear[slot]??null)===id;
  const pick=button('',()=>{
    if(chosen||!id)delete gear[slot];
    else gear[slot]=id;
    if(game?.arenaTrial)game.save.gear=structuredClone(save.gear);
    write();
    show('gear');
  },id?'gear-pick':'gear-cat');
  pick.dataset.player=player;
  pick.dataset.equip=id??slot;
  pick.setAttribute('aria-pressed',chosen);
  pick.setAttribute('aria-label',gearPlayers[player]+' · '+label);
  return pick;
}

function gearPortrait(player){
  const skin=save.skins[player],innate=SKINS[skin][5];
  const power=innate?GEAR[innate].name:player?'Две звезды → ↗':'Дальняя звезда';
  const pick=gearChoice(player,'weapon',null,'Суперсила · '+power);
  const preview=document.createElement('canvas');
  preview.width=248;
  preview.height=188;
  const paint=()=>{
    const pencil=preview.getContext('2d');
    pencil.setTransform(2,0,0,2,124,172);
    pencil.clearRect(-62,-86,124,94);
    cat(pencil,0,0,1,skin);
    outfitDraw(pencil,activeGear(save,player),1,skin);
  };
  paint();
  whenCostumesReady(paint);
  const caption=document.createElement('span');
  caption.textContent=(player+1)+' · '+gearPlayers[player];
  const detail=document.createElement('small');
  detail.textContent=power;
  caption.append(detail);
  pick.append(preview,caption);
  return pick;
}

function gearPanel(){
  el('panel-title').textContent='Экипировка';
  const heroes=section('gear-heroes');
  heroes.append(gearPortrait(0),gearPortrait(1));
  body.append(heroes);
  const weapons=section('gear-list'),extras=section('gear-list');
  body.append(weapons,extras);
  for(const [list,title,slot] of [[weapons,'Оружие','weapon'],[extras,'Артефакты','charm'],[extras,'Для красоты',null]]){
    const heading=document.createElement('strong');
    heading.textContent=title;
    if(slot==='weapon'){
      const tip=document.createElement('small');
      tip.textContent='Нажми на котика для суперсилы';
      heading.append(tip);
    }
    list.append(heading);
    for(const [id,item] of Object.entries(GEAR)){
      if(slot?item.slot!==slot:['weapon','charm'].includes(item.slot))continue;
      const row=section('gear-row');
      const [symbol,effect]=gearEffects[id];
      const icon=document.createElement('span');
      icon.textContent=symbol;
      icon.setAttribute('aria-hidden','true');
      const label=section('gear-label');
      label.textContent=item.name;
      if(effect){
        const hint=document.createElement('small');
        hint.textContent=effect;
        label.append(hint);
      }
      row.append(icon,label);
      row.title=item.info||item.name;
      if(item.starter||save.gearFound.includes(id)){
        for(const player of [0,1]){
          const pick=gearChoice(player,item.slot,id,item.name);
          pick.textContent=player+1;
          row.append(pick);
        }
      }else{
        const lock=section('gear-lock');
        lock.textContent='🔒 '+(item.circuit?'3 схемы':(item.cache?'Тайник ':'Глава ')+(item.level+1));
        row.title+=' · '+(item.circuit?'Тайная линия':LEVELS[item.level].name);
        row.append(lock);
      }
      list.append(row);
    }
  }
  if(game)body.append(button('Вернуться в игру',close,'action-button primary'));
}
function show(name){
  const previous=name===activePanel&&dialog.open?Array.from(body.querySelectorAll('button,input')).indexOf(document.activeElement):-1;
  dialog.dataset.screen=name;
  activePanel=name;rebind=null;clearInput();stopCoach();
  const titles={skins:'Гардероб котиков',secrets:'Коллекция секреток',settings:'Настройки',controls:'Управление',pause:'Передышка',city:'Город после приключения',map:'Карта Нью-Йорка',win:'Город спасён!',restart:'Начать новое приключение?',evidence:game?CASES[game.index].title:'Улика',journal:'Досье расследования',deduction:'Куда исчез свет?',riddle:'Записка ночного Хранителя',relic:'След прежнего Хранителя'};
  el('panel-title').textContent=titles[name];body.replaceChildren();
  dialog.classList.toggle('episode',name==='episode');
  if(name==='episode')episode();
  if(['chapters','arcade','operations'].includes(name)){
    const tabs=section('panel-actions');
    tabs.append(button('Сюжет · 9',()=>show('chapters')),button('Аркада · 11',()=>show('arcade')),button('Операции · 11',()=>show('operations')));
    tabs.children[['chapters','arcade','operations'].indexOf(name)].setAttribute('aria-pressed','true');
    body.append(tabs);
  }
  if(name==='operations'){
    el('panel-title').textContent='Операции';
    body.append(paragraph('5 этапов · Перехватите сигнал, выберите лазеры или электрощитовую, пройдите трассу и головоломку, вынесите ядро.'));
    const grid=section('chapter-grid');
    OPERATIONS.forEach((title,index)=>{
      const {name,theme}=ARCADE[index];
      const card=section('chapter-card');
      card.style.setProperty('--district',LEVELS[theme].trim);
      const heading=document.createElement('strong');
      heading.textContent=title;
      const row=section('panel-actions');
      row.append(button('Одному',()=>replay(theme,1,index,true)),button('Вдвоём',()=>replay(theme,2,index,true)));
      card.append(heading,paragraph(name+' · '+reactorNames[reactorTypes[index]]),row);
      grid.append(card);
    });
    body.append(grid);
  }
  if(name==='arcade'){
    el('panel-title').textContent='Аркада';
    const grid=section('chapter-grid');
    const titles={fruit:'Ловля фруктов',rescue:'Спасение зайчат',rocket:'Запуск ракет',drum:'Прыжки на барабанах'};
    ARCADE.forEach(({name,theme,tasks},index)=>{
      const card=section('chapter-card'),title=document.createElement('strong');
      card.style.setProperty('--district',LEVELS[theme].trim);
      title.textContent=name;
      const row=section('panel-actions');
      row.append(button('Одному',()=>replay(theme,1,index)),button('Вдвоём',()=>replay(theme,2,index)));
      const preview=document.createElement('canvas');
      preview.width=136;
      preview.height=130;
      const ctx=preview.getContext('2d');
      ctx.translate(68,67);
      ctx.scale(1.7,1.7);
      const kinds=[...new Set(tasks.split(' '))];
      paintArcadeTask(ctx,kinds[0],0);
      card.append(preview,title,paragraph(kinds.map(kind=>titles[kind]).join(' · ')),row);
      grid.append(card);
    });
    body.append(grid);
  }
  if(name==='chapters'){
    el('panel-title').textContent='Выбор уровня';
    body.append(paragraph('Начните главу с нуля. «Продолжить» вернёт вас к сохранённой кампании.'));
    const grid=section('chapter-grid');
    LEVELS.forEach((level,index)=>{
      const card=section('chapter-card'),title=document.createElement('strong');
      card.style.setProperty('--district',level.trim);
      const portrait=document.createElement('canvas');
      portrait.width=220;
      portrait.height=210;
      portrait.setAttribute('aria-hidden','true');
      const pencil=portrait.getContext('2d');
      pencil.translate(110,200);
      if(index!==8)pencil.scale(1.22,1.22);
      paintArenaBoss(pencil,{pattern:level.pattern,x:0,y:0},0);
      title.textContent=level.name;
      const row=section('panel-actions');
      row.append(button('Одному',()=>replay(index,1)),button('Вдвоём',()=>replay(index,2)));
      card.append(portrait,title,paragraph(level.boss),row);
      grid.append(card);
    });
    body.append(grid);
  }
  if(name==='arenas'){
    el('panel-title').textContent='Арены боссов';
    const grid=section('case-grid');
    for(const index of [7,6]){
      const card=section('case-card'),title=document.createElement('strong'),row=section('panel-actions');
      title.textContent=LEVELS[index].boss;
      row.append(button('Играть одному',()=>start(1,index,false,'arena',null,false,true)),button('Играть вдвоём',()=>start(2,index,false,'arena',null,false,true)));
      card.append(title,paragraph(index===7?'Лови мяч, прыгай и бросай в корзину.':'Перепрыгивай лучи и приземляйся на светящиеся плитки.'),row);grid.append(card);
    }
    body.append(grid);
  }
  if(name==='vertical'){
    el('panel-title').textContent='Вертикальные уровни';
    const grid=section('case-grid');
    for(const [index,level] of Object.entries(VERTICAL_LEVELS)){
      const card=section('case-card'),title=document.createElement('strong');title.textContent=level.name;
      const secrets=level.sections.filter(stage=>stage.secret),finds=secrets.filter(stage=>save.verticalRelics.includes(stage.secret.id)).length;
      const buttons=section('panel-actions');
      buttons.append(button('Играть одному',()=>start(1,Number(index),false,true,null,true)),button('Играть вдвоём',()=>start(2,Number(index),false,true,null,true)));
      card.append(title,paragraph(`Находки · ${finds}/${secrets.length}`),buttons);grid.append(card);
    }
    body.append(grid);
  }
  if(name==='skins'){
    body.append(playerTabs('skins'));
    const grid=section('skin-grid');
    const order=[...SKINS.keys()].sort((a,b)=>Number(!!SKINS[b][5])-Number(!!SKINS[a][5]));
    for(const id of order){
      const skin=SKINS[id];
      const chosen=save.skins[selectPlayer]===id, unlocked=!!skin[5]||save.unlocked.includes(id);
      const card=button('',()=>{save.skins[selectPlayer]=id;if(game?.arenaTrial)game.save.skins=[...save.skins];write();audio.play('pickup');show('skins');},'skin');card.disabled=!unlocked;card.setAttribute('aria-pressed',chosen);
      const portrait=document.createElement('canvas');portrait.width=232;portrait.height=204;portrait.setAttribute('aria-hidden','true');const paint=()=>{const pencil=portrait.getContext('2d');pencil.setTransform(2,0,0,2,0,0);pencil.clearRect(0,0,116,102);cat(pencil,61,94,1.12,id);};paint();whenCostumesReady(paint);
      const title=document.createElement('span');title.textContent=skin[0];const tag=document.createElement('small');tag.textContent=skin[5]?skin[4]:chosen?'Выбран':unlocked?'Открыт':skin[4];card.append(portrait,title,tag);grid.append(card);
    }body.append(grid);
    if(game)body.append(button('Вернуться в игру',close,'action-button primary'));
  }
  if(name==='gear')gearPanel();
  if(name==='circuit')circuitPanel();
  if(name==='secrets'){
    circuitLink();
    const count=save.artifacts.length;
    const collection=document.createElement('details');
    const heading=document.createElement('summary');
    heading.textContent=`Артефакты · ${count}/9 · ${5+Math.floor(count/3)} ♥`;
    collection.append(heading,paragraph('За каждый комплект из трёх артефактов оба котика получают дополнительное сердце. Каждые десять колбасок возвращают сердце, заряжают щит или продлевают защиту.'));
    ARTIFACTS.forEach((artifact,i)=>{
      const row=paragraph(LEVELS[i].name+' — '+(save.artifacts.includes(i)?artifact.icon+' '+artifact.name:'ещё не найден'));
      if(save.artifacts.includes(i))row.style.color=artifact.color;
      collection.append(row);
    });
    body.append(collection);
    body.append(paragraph(`Найдено комнат: ${save.secrets.length} / ${LEVELS.length}. Осматривайте окружение: Хранитель прятал записки в обычных предметах.`));const list=document.createElement('ol');list.className='secret-list';
    LEVELS.forEach((level,id)=>{const item=document.createElement('li');item.textContent=`${level.name} — ${save.secrets.includes(id)?secretLayout(id).name:'ещё не найдено'}`;list.append(item);});body.append(list);
  }
  if(name==='riddle'){
    const hunt=game.hunt, found=save.huntSolved.includes(game.index);
    const quote=document.createElement('blockquote');quote.textContent=hunt.riddle;body.append(quote);
    const feedback=paragraph(found?`Разгадка записана: ${hunt.options[hunt.answer]}. Найдите предмет и сделайте то, что сказано в записке.`:'О каком предмете здесь говорится?');feedback.setAttribute('role','status');body.append(feedback);
    if(found)body.append(button('Вернуться к поискам',close,'action-button primary'));
    else{const picks=section('case-grid');hunt.options.forEach((text,index)=>picks.append(button(text,()=>{const wrong=clueFeedback(hunt,index);if(wrong){feedback.textContent=wrong;narrate(wrong);return;}collect(save.huntSolved,game.index);write();show('riddle');})));body.append(picks);}
  }
  if(name==='relic'){
    circuitLink();
    if(game.room?.layout.kind==='scales')body.append(paragraph('Билетный компостер теперь в гардеробе у обоих котиков. Подождите, пока враги выстроятся в ряд, и выпустите один билет на всех.'));
    if(game.room?.layout.kind==='kitchen')body.append(paragraph('Сливочный сифон теперь в гардеробе у обоих котиков. Заляпайте врага суперсилой и добейте лапкой. Рецепт на баллоне: «Взболтать. На повара не направлять».'));
    const quote=document.createElement('blockquote');quote.textContent=game.hunt.lore;body.append(quote,button('Сохранить в досье',close,'action-button primary'));
  }
  if(name==='evidence'){
    const dossier=CASES[game.index], witness=save.bosses.includes(game.index)||game.index>=6;
    body.append(paragraph(dossier.clue));if(witness){const quote=document.createElement('blockquote');quote.textContent=`${dossier.speaker}: ${dossier.testimony}`;body.append(quote);}
    body.append(button('Убрать в досье',close,'action-button primary'));
  }
  if(name==='journal'){
    body.append(paragraph(stationStatus()));
    if(save.win){
      body.append(paragraph(morningStatus()));
      if(save.mornings.length===MORNING.length)body.append(paragraph(LAST_MORNING));
      for(const index of save.mornings)body.append(paragraph(MORNING[index]));
    }
    if(save.ending){
      for(const text of storyEpilogue(save))body.append(paragraph(text));
    }
    for(const index of save.stations)body.append(paragraph(RADIO_REPORTS[index]));
    for(const level of Object.values(VERTICAL_LEVELS))for(const stage of level.sections){
      const secret=stage.secret;
      if(!secret||!save.verticalClues.includes(secret.id))continue;
      const card=section('case-card'),title=document.createElement('strong');
      const found=save.verticalRelics.includes(secret.id);title.textContent=found?secret.relic:`Записка · ${stage.title}`;
      card.append(title,paragraph(secret.text));body.append(card);
    }
    const current=game && !game.free&&!game.arenaTrial&&!game.verticalTrial ? {index:game.index,checkpoint:game.checkpoint>=MID_FLAG} : save.run;
    for(const [index,entry] of NIGHT_LOG.entries()){
      const passed=current?index<current.index:save.levels.includes(index), active=current?.index===index;
      if(!active&&!passed)continue;
      const card=section('case-card log-entry'), heading=document.createElement('strong');
      heading.textContent=entry.title;card.append(heading,paragraph(entry.opening));
      if(passed||active&&current.checkpoint){
        const choice=save.decisions[index];
        for(const line of [storyEcho(save,index-3),entry.reply,entry.speaker+' — '+entry.line,entry.results[choice]]){
          if(line)card.append(paragraph(line));
        }
        if(choice==null&&active&&game&&!game.free&&!game.verticalTrial&&!game.arenaTrial){
          card.append(button('Ответить по рации',()=>show('episode')));
        }
      }
      body.append(card);
    }
    body.append(paragraph('Изучайте терминалы ▤ и показания противников. Записи сохраняются между главами.'));
    if(save.huntNotes.length||save.secrets.length){
      const hints=section('case-grid');for(const [index,hunt] of HUNTS.entries()){
        if(!save.huntNotes.includes(index)&&!save.secrets.includes(index))continue;
        const card=section('case-card'),title=document.createElement('strong');title.textContent=LEVELS[index].name;card.append(title);
        if(save.huntNotes.includes(index))card.append(paragraph(hunt.riddle));
        if(save.huntSolved.includes(index))card.append(paragraph(`Догадка: ${hunt.options[hunt.answer]}.`));
        if(save.secrets.includes(index))card.append(paragraph(hunt.lore));hints.append(card);
      }body.append(hints);
    }
    const list=section('case-grid');CASES.forEach((dossier,index)=>{const card=section('case-card'),heading=document.createElement('strong');heading.textContent=save.evidence.includes(index)?dossier.title:`${index+1}. Запись пока не найдена`;card.append(heading);if(save.evidence.includes(index)){card.append(paragraph(dossier.clue));if(save.bosses.includes(index))card.append(paragraph(LEVELS[index].hint));if(save.bosses.includes(index)||index>=6)card.append(paragraph(`${dossier.speaker}: ${dossier.testimony}`));}list.append(card);});body.append(list);
  }
  if(name==='deduction'){
    body.append(paragraph(CASES[6].clue));const feedback=paragraph('Сопоставьте наблюдения и выберите версию.');feedback.setAttribute('role','status');body.append(feedback);
    const picks=section('case-grid');theories.forEach((theory,pick)=>picks.append(button(theory,()=>{if(!validTheory(pick)){feedback.textContent='Эта версия противоречит уликам. Поезд пуст, а свет шёл против течения. Куда вёл кабель?';narrate(feedback.textContent);return;}save.deduced=true;write();close();toast('Версия подтверждена. Портал на фабрику открыт!');})));body.append(picks);
  }
  if(name==='settings'){
    for(const [key,title] of [['music','Музыка'],['sfx','Звуковые эффекты']]){const line=document.createElement('label');line.className='setting';line.append(title);const slider=document.createElement('input');slider.type='range';slider.min=0;slider.max=100;slider.value=Math.round(save[key]*100);slider.addEventListener('input',()=>{save[key]=slider.value/100;write();audio.update();});slider.addEventListener('change',()=>audio.play('coin'));line.append(slider);body.append(line);}
    const voiceToggle=button('',()=>{
      save.narration=save.narration===false;
      write();updateVoice();
      if(save.narration)narrate('Озвучка включена.');
      else stopCoach();
    });
    function updateVoice(){
      voiceToggle.textContent=save.narration===false?'Голос выключен':'Голос включён';
      voiceToggle.setAttribute('aria-pressed',String(save.narration!==false));
    }
    updateVoice();
    body.append(voiceToggle);
    body.append(button('Настроить клавиши →',()=>show('controls')));
  }
  if(name==='controls'){
    body.append(paragraph('Выберите команду и нажмите новую клавишу. Esc отменяет назначение.'));
    const grid=section('key-grid');grid.append('Команда','Игрок 1','Игрок 2');
    for(const action of ACTIONS){grid.append(names[action]);for(const id of [0,1]){const key=button(keyName(save.keys[id][action]),()=>{if(rebind)rebind.button.textContent=keyName(save.keys[rebind.id][rebind.action]);rebind={id,action,button:key};key.textContent='Нажмите…';});grid.append(key);}}body.append(grid);
    body.append(button('Геймпад и приёмы',()=>show('gamepad')));
    body.append(button('Сбросить клавиши',()=>{save.keys=KEY_DEFAULTS.map(keys=>({...keys}));write();show('controls');}));
  }
  if(name==='gamepad'){
    el('panel-title').textContent='Геймпад и приёмы';
    body.append(paragraph('Крестовина или левый стик — ходьба, A — прыжок, X — лапка, Y — магия, B — действие, RB — рывок. Menu — пауза, View — досье. В меню крестовина для выбора, A — открыть, B — назад. Первый подключённый геймпад управляет первым котиком, второй — вторым.'));
    body.append(paragraph('Отбейте светящийся снаряд лапкой, чтобы сразу зарядить магию. Три искры за парирования, удары и прыжки на врагов дают щит на один удар.'));
    body.append(button('К клавишам',()=>show('controls')));
  }
  if(name==='pause'){const row=section('panel-actions');row.append(button('Продолжить',close,'action-button primary'),button('Настройки',()=>show('settings')),button('Управление',()=>show('controls')),button('Скины',()=>show('skins')),button('Экипировка',()=>show('gear')),button('В главное меню',back));
    if(save!==campaign)row.append(button('Уровень сначала',()=>replay(game.index,game.count,game.arcade,!!game.operation)),button('Выбор уровня',()=>{const panel=game.operation?'operations':game.arcade!=null?'arcade':'chapters';back();show(panel);}));
    body.append(row);}
  if(name==='restart'){body.append(paragraph('Начать сюжет и сбор эфиров заново? Открытые скины и секретки останутся в коллекции.'));const row=section('panel-actions');row.append(button('Сначала · 1 игрок',()=>newAdventure(1),'action-button primary'),button('Сначала · 2 игрока',()=>newAdventure(2)),button('Отмена',close));body.append(row);}
  if(name==='city'||name==='win'){
    body.append(paragraph(name==='win'?'Хранитель: Мая? Я слышу тебя без рации.':'Все районы открыты. Исследуйте город в любом порядке, меняйте скины и находите оставшиеся секретки.'));
    if(name==='win'&&game)body.append(paragraph('Командный счёт · '+game.snacks*10+' очков'));
    if(name==='win'){const banner=document.createElement('img');banner.src='img/Giant Cat Boss Over Frozen New York.png';banner.alt='Тёмный король над Нью-Йорком';banner.style.cssText='width:100%;max-height:190px;object-fit:cover;object-position:center 48%;border-radius:10px';body.append(banner);}
    if(name==='win'||!save.run&&save.win){
      if(save.ending)for(const text of storyEpilogue(save))body.append(paragraph(text));
      if(!save.ending){
        const choices=section('panel-actions');
        for(const [choice,title] of [['restore','Вернуть свет городу'],['dawn','Отключить насос и ждать рассвета']]){
          choices.append(button(title,()=>finishStory(choice)));
        }
        body.append(choices);
      }
      if(save.ending!=='chorus'){
        body.append(paragraph(stationStatus()));
        if(save.stations.length>=3)body.append(button('Собрать общий эфир',()=>show('tune'),'action-button primary'));
      }
      if(save.ending&&save.secrets.length>=3)body.append(paragraph('По найденным записям котики собрали выставку о тех, кому Хранитель когда-то помог.'));
    }
    const row=section('panel-actions');row.append(button('Исследовать одному',()=>start(1,0,true),'action-button primary'),button('Исследовать вдвоём',()=>start(2,0,true)));if(name==='win')row.append(button('В меню',back));body.append(row);
  }
  if(name==='morning'){
    el('panel-title').textContent='Первый завтрак';
    body.append(paragraph(MORNING[game.index]),paragraph(LAST_MORNING),button('В город',close,'action-button primary'));
    audio.play('chorus');
  }
  if(name==='city')body.append(paragraph(morningStatus()));
  if(name==='tune'){
    el('panel-title').textContent='Общий эфир';
    const order=save.stations.slice(0,3);
    body.append(paragraph('Мая — Надо соединить три станции в том порядке, в котором мы их услышали. Подскажу первыми словами из эфира.'));
    const status=paragraph('');
    status.setAttribute('role','status');
    let position=0;
    const prompt=()=>RADIO_REPORTS[order[position]].split(' ').slice(0,5).join(' ')+'…';
    status.textContent=prompt();
    const row=section('panel-actions');
    for(const index of [order[2],order[0],order[1]]){
      row.append(button(LEVELS[index].name,()=>{
        audio.transmission(index);
        if(order[position]!==index){
          status.textContent='Помехи! Попробуйте другой район. '+prompt();
          narrate(status.textContent);
          return;
        }
        position++;
        if(position===3){finishStory('chorus');return;}
        status.textContent=position+'/3 · '+prompt();
        narrate(prompt());
      }));
    }
    body.append(status,row);
    for(const index of order.slice().sort((a,b)=>a-b))body.append(paragraph(LEVELS[index].name+' — '+RADIO_REPORTS[index]));
  }
  if(name==='map'){
    body.append(paragraph('Знаком ◈ отмечены собранные утренние эфиры.'));const grid=section('map-grid');LEVELS.forEach((level,id)=>grid.append(button(level.name+(save.mornings.includes(id)?' ◈':''),()=>start(game.count,id,true))));body.append(grid);
  }
  if(['riddle','relic','evidence','deduction','morning','tune','circuit','win','city'].includes(name)){
    const lines=Array.from(body.querySelectorAll('p,blockquote,.case-grid button'),item=>item.textContent);
    if(name==='win'&&!save.ending)lines.unshift({clip:STORY_AUDIO[8][4],text:LEVELS[8].hint});
    if((name==='win'||name==='city')&&!save.ending)lines.push('Вернуть свет городу? Или отключить насос и ждать рассвета?');
    if(name==='riddle'&&save.huntSolved.includes(game.index))lines.shift();
    const listen=()=>narrate(...lines);
    if(lines.length){listen();body.append(button('↻ Прослушать',listen));}
  }
  if(name==='journal'){
    for(const card of body.querySelectorAll('.case-card')){
      const lines=Array.from(card.querySelectorAll('p'),node=>node.textContent);
      if(lines.length)card.append(button('Прослушать',()=>narrate(...lines)));
    }
    const notes=Array.from(body.querySelectorAll(':scope > p'),node=>node.textContent);
    if(notes.length)body.prepend(button('Прослушать записи',()=>narrate(...notes)));
  }
  if(!dialog.open){focusBefore=document.activeElement;dialog.showModal();}
  if(name==='episode')body.querySelector('.plan').focus({preventScroll:true});
  if(['settings','controls','gear','skins','pause','restart'].includes(name)){
    const options=body.querySelectorAll('button,input');
    (options[previous]||options[0])?.focus({preventScroll:true});
  }
  dialog.scrollTop=0;
}
function circuitLink(){
  const solved=save.circuits.length;
  const needed=[1,4,7][solved];
  body.append(button('Тайная линия · '+solved+'/3',()=>show('circuit')));
  if(needed&&save.secrets.length<needed)body.append(paragraph('Для следующей схемы найдите тайники · '+save.secrets.length+'/'+needed));
}
function circuitPanel(){
  const stage=save.circuits.length,scheme=SUN_CIRCUITS[stage];
  el('panel-title').textContent=scheme?.name??'Солнце Зари';
  if(!scheme||save.secrets.length<[1,4,7][stage]){
    body.append(paragraph(scheme?'Найдите тайники в '+[1,4,7][stage]+' районах.':'Оберег открыт. Выберите его в экипировке для каждого котика.'));
  }else{
    const {size,switches}=scheme;
    let board=darkCircuit(scheme),moves=0;
    body.append(paragraph('Зажгите все окна ночного поезда. Нажатие переключает само окно и соседей по вертикали и горизонтали.'));
    const grid=section('light-grid'),status=paragraph('');
    grid.style.setProperty('--size',size);
    status.setAttribute('role','status');
    function paint(){
      board.forEach((on,index)=>{
        const tile=grid.children[index];
        tile.setAttribute('aria-pressed',on);
        tile.textContent=on?'✦':'·';
      });
      status.textContent='Горит '+board.filter(Boolean).length+' из '+board.length+' · ходов '+moves;
    }
    board.forEach((_,index)=>{
      const tile=button('',()=>{
        moves++;
        board=flipLights(board,size,index);
        paint();audio.play('signal');
        if(!board.every(Boolean))return;
        collect(save.circuits,stage);
        if(save.circuits.length===SUN_CIRCUITS.length)collect(save.gearFound,'dawn');
        write();audio.play('chorus');
        const next=button('К схемам',()=>show('circuit'),'action-button primary');
        body.replaceChildren(paragraph(scheme.story),next);
        if(save.gearFound.includes('dawn'))body.append(paragraph('В экипировке открыт оберег «Солнце Зари».'));
        narrate(scheme.story);
        next.focus();
      },'window-light');
      tile.setAttribute('aria-label','Ряд '+(1+Math.floor(index/size))+' окно '+(1+index%size));
      grid.append(tile);
    });
    paint();
    body.append(grid,status,button('Сбросить',()=>show('circuit')),button('Подсказка',()=>{
      status.textContent='После сброса нажмите по одному разу · '+switches.map(i=>(1+Math.floor(i/size))+' ряд, '+(1+i%size)+' окно').join(' → ');
    }));
  }
  for(const id of save.circuits)body.append(paragraph(SUN_CIRCUITS[id].story));
  body.append(button('В коллекцию',()=>show('secrets')));
}
function finishStory(choice){
  save.ending=choice;
  write();
  audio.play(choice==='chorus'?'chorus':'victory');
  show(game?.complete?'win':'city');
}
function morningStatus(){
  if(save.mornings.length===MORNING.length)return 'Все утренние эфиры собраны. «Первый завтрак» доступен в досье.';
  return 'После рассвета · '+save.mornings.length+'/9. Соберите три маяка ◈ в каждом районе свободного города и узнайте, куда исчезла вторая Искра.';
}
function stationStatus(){
  const count=save.stations.length;
  return count>=3?'Общий эфир доступен. На связи районов — '+count+'.':
    'Общий эфир · '+count+'/3 районов. Соберите три маяка ◈ в каждом из трёх районов, чтобы открыть третью развязку.';
}
function episode(){
  const index=game.index,entry=NIGHT_LOG[index];
  el('panel-title').textContent=entry.title;
  const frame=section('episode-frame'),art=document.createElement('canvas');
  art.width=2000;art.height=520;
  const pencil=art.getContext('2d');
  pencil.scale(2,2);
  const paint=()=>{
    pencil.clearRect(0,0,1000,260);
    paintBackdrop(pencil,index,1000,800,false,0,260);
    cat(pencil,178,257,3,save.skins[0]);
    cat(pencil,834,257,3,save.skins[1],-1);
  };
  paint();whenCostumesReady(paint);
  const caption=section('episode-caption');
  caption.textContent='Акт '+(1+Math.floor(index/3))+' · '+ACTS[Math.floor(index/3)]+' / '+LEVELS[index].name;
  frame.append(art,caption);body.append(frame);
  const echo=storyEcho(save,index-3);
  if(echo)body.append(paragraph(echo));
  body.append(paragraph(entry.reply));
  const speech=document.createElement('blockquote');
  speech.textContent=entry.speaker+' — '+entry.line;
  body.append(speech);
  const explain=()=>narrate(echo,entry.reply,{clip:STORY_AUDIO[index][1],text:entry.line,actor:entry.speaker},...entry.plans);
  explain();
  const options=section('plans');
  entry.plans.forEach((title,choice)=>{
    const plan=button(title,()=>{
      if(!choosePlan(game,choice))return;
      write();
      audio.play(choice?'haste':'shield');
      storySay(2+choice);
      speech.textContent=entry.results[choice];
      const next=button('Дальше',close,'action-button primary');
      body.replaceChildren(frame,speech,paragraph(effect.textContent),next,button('↻ Повторить',()=>storySay(2+choice)));
      next.focus();
    },'plan');
    const effect=document.createElement('small');
    effect.textContent=choice?'Шустрик · перезарядка магии на 30% короче':'Искра · защита после удара вдвое дольше';
    plan.append(effect);options.append(plan);
  });
  body.append(options,button('↻ Повторить',explain),paragraph('Бонус для всей команды до конца главы. Ответить позже можно в досье.'));
}
function replay(index,count,arcade,operation=false){
  save=structuredClone(campaign);
  resetAdventure(save);
  save.secrets=[];
  save.huntNotes=[];
  save.huntOpened=[];
  save.huntSolved=[];
  save.verticalClues=[];
  save.verticalRelics=[];
  start(count,index,false,false,null,false,false,arcade,operation);
}
function finishReplay(){
  const {index,count,arcade,operation}=game;
  back();
  show(operation?'operations':arcade!=null?'arcade':'chapters');
  el('panel-title').textContent=(operation?OPERATIONS[arcade]:(ARCADE[arcade]??LEVELS[index]).name)+' · Пройдено!';
  body.prepend(button('Сыграть ещё раз',()=>replay(index,count,arcade,!!operation),'action-button primary'));
  if(arcade!=null&&ARCADE[arcade+1]){
    body.prepend(button('Следующий уровень',()=>replay(ARCADE[arcade+1].theme,count,arcade+1,!!operation),'action-button primary'));
  }
}
function newAdventure(count){
  resetAdventure(save);
  start(count);
}
function checkpoint(){
  if(!game||save!==campaign||game.free||game.verticalTrial||game.arenaTrial)return;
  const room=game.room?.parent??game.room;
  const picked=game.layout.snacks.flatMap((item,i)=>item.got?[i]:[]);
  const defeated=game.enemies.flatMap((enemy,i)=>enemy.hp?[]:[i]);
  save.run={snacks:game.snacks,picked,defeated,branchCleared:game.branchCleared,count:game.count,index:game.index,checkpoint:game.checkpoint>=MID_FLAG,arena:game.checkpoint===ARENA_FLAG};
  if(game.checkpoint===CROSSING_FLAG)save.run.lit=[...game.lit];
  if(room?.layout.kind==='vertical')save.run.vertical={section:room.layout.id,flag:room.flag};
  write();
}
function start(count,index=0,free=false,flag=false,vertical=null,trial=false,arenaTrial=false,arcade,operation=false){
  stopCoach();close();activePanel=null;game=createGame(arenaTrial?structuredClone(save):save,count,index,free,flag);game.arenaTrial=arenaTrial;el('menu').hidden=true;el('play').hidden=false;el('map').hidden=!free;el('stage').classList.toggle('coop',count===2);clearInput();el('toast').hidden=true;clearTimeout(toastTimer);view=undefined;touchButtons(count);el('pause').focus();audio.set(musicTrack(game));
  if(!free&&!trial&&!arenaTrial&&save.run){
    const run=save.run;
    if(Number.isSafeInteger(run.snacks)&&run.snacks>=0)game.snacks=run.snacks;
    if(run.index===index){
      if(Array.isArray(run.picked))game.layout.snacks.forEach((item,i)=>{item.got=run.picked.includes(i);});
      game.beacons=game.layout.snacks.filter(item=>item.got&&item.beacon).length;
      if(Array.isArray(run.defeated))game.enemies.forEach((enemy,i)=>{if(run.defeated.includes(i))enemy.hp=0;});
      if(flag==='crossing'&&Array.isArray(run.lit)){
        game.layout.signals.forEach((point,i)=>{if(run.lit.includes(i))finishProp(game,i);});
      }
      if(run.branchCleared){
        game.branchCleared=true;
        game.layout.circuit.targets.forEach((point,i)=>{if(point.x<2390)game.goals.add(i);});
      }
    }
  }
  if(arcade!=null)enterArcade(game,arcade,operation);
  if(vertical||trial)enterVertical(game,vertical);
  game.verticalTrial=trial;checkpoint();sync();
  if(arcade==null&&!free&&!vertical&&!trial&&!arenaTrial)showLog(flag);
}
function showLog(atFlag){
  const entry=NIGHT_LOG[game.index], node=el('toast');
  const plan=save.decisions[game.index];
  toast(atFlag?(entry.results[plan]??entry.reply):entry.opening,9000);
  audio.transmission(game.index);
  if(!atFlag)storySay(0);
  else if(plan!=null)storySay(2+plan);
  else narrate(entry.reply);
  node.classList.add('field-log');
  node.dataset.heading=(atFlag?'Радиодневник':ACTS[Math.floor(game.index/3)])+'  /  '+entry.title;
}
function back(){stopCoach();close();if(game&&!game.complete)checkpoint();game=null;save=campaign;el('play').hidden=true;el('menu').hidden=false;clearInput();audio.set('menu');refresh();document.querySelector('[data-action=new]').focus();}
function toast(text,duration=4300,radio=false){if(!text)return;const node=el('toast');node.classList.remove('field-log');node.classList.toggle('radio',radio);node.textContent=text;node.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{node.hidden=true;},duration);}
function sync(){
  const boss=game.boss,lead=game.players.find(player=>player.hp)||game.players[0], furthest=Math.max(...game.players.map(player=>player.x));
  el('chapter').textContent=game.operation?OPERATIONS[game.arcade]+' · '+(game.operation.stage+1)+'/5':game.arcade!=null?'АРКАДА · '+(game.arcade+1)+'/11':game.arenaTrial?'АРЕНА':game.room?.layout.kind==='vertical'?game.room.layout.name:game.room?.layout.kind==='route'?'ОБХОДНОЙ МАРШРУТ':game.room?'СЕКРЕТНАЯ КОМНАТА':game.free?'СВОБОДНЫЙ ГОРОД':`ГЛАВА ${String(game.index+1).padStart(2,'0')} / ${LEVELS.length}`;
  el('place').textContent=game.room?.layout.title||game.room?.layout.name||game.level.name;
  el('stats').textContent=`${game.players.map(player=>`${game.count===2?`${player.id+1}P `:''}${player.hp} ♥`).join(' · ')}  |  ${game.snacks*10} очк. · ${game.snacks} 🥓 · ◈ ${game.beacons}/3${game.key?'  ⚿':''}`;
  let objective=game.layout.hint;
  el('coach').hidden=!(boss?.active&&!boss.dead&&!game.room);
  if(game.room){
    const room=game.room,task=room.layout;
    if(room.got)objective='Сокровище найдено. Действие у двери слева — выход.';
    else if(room.champion?.hp)objective=room.champion.name+' · Прыгайте сверху, бейте лапкой или стреляйте! · '+room.champion.hp+' ♥';
    else if(room.ready)objective='Сундук открыт! Подойдите и нажмите «Действие».';
    else if(room.objective)objective=room.objective;
    else objective=task.hint+(room.progress.length?(' · '+room.progress.length+'/'+task.nodes.length):'');
  }
  else if(game.free)objective=save.mornings.includes(game.index)?'Утренний эфир записан · смените район на карте':
    'Найдите три маяка ◈ · утренние эфиры '+save.mornings.length+'/9';
  else if(boss?.active&&!boss.dead)objective=`${game.level.boss} · ${game.index===8?`фаза ${boss.phase} · `:''}${arenaHint(boss)}`;
  else if(game.arenaTrial&&!boss.dead)objective='Идите к арене →';
  else if(!game.free&&Math.abs(lead.x-caseMarker(game.index))<62&&lead.y>370&&(!boss?.active||boss.dead))objective='Действие у терминала ▤ — изучить улику.';
  else if(furthest>END-135||boss?.dead||!boss&&furthest>ARENA_FLAG)objective='Подойдите к порталу → и нажмите «Действие».';
  else if(game.branch&&game.players.some(cat=>cat.hp&&Math.abs(cat.x-BRANCH_DOOR)<54&&cat.y>432))objective=`${game.branch.name} · «Действие» у входа или продолжайте по основному пути.`;
  else if(furthest>=CROSSING_FLAG){
    const {signals,crossing}=game.layout;
    const missing=signals.findIndex((point,i)=>!game.lit.has(i));
    const direction=missing>=0&&signals[missing].x<furthest-46?'←':'→';
    const prop=game.layout.props[missing];
    const alternative=missing===1?'':' или наверху — '+SIGNAL_ACTIONS[crossing.upper].toLowerCase();
    const hint=prop?PROP_HINTS[prop.kind]+alternative:'';
    objective=missing<0?'Путь открыт · к арене →':
      crossing.name+' · '+game.lit.size+'/'+signals.length+' · '+hint+' · '+direction+' №'+(missing+1);
    for(const cat of game.players){
      if(!cat.hp||cat.grip!=null)continue;
      const keys=save.keys[cat.id];
      const use='Действие ('+keyName(keys.use)+')';
      const wheel=game.layout.props.find(item=>item.kind==='wheel'&&item.turns<3&&Math.abs(item.x-cat.x)<=65&&cat.y>=item.y-63);
      let tip;
      if(cat.cargo)tip=use+' — поставить на землю или ящик · Лапка ('+keyName(keys.attack)+') — бросить';
      else if(wheel)tip='Вентиль · нажимайте '+use+' до трёх огоньков · '+wheel.turns+'/3';
      else if(nearbyCrate(game,cat))tip=use+' — поднять ящик';
      if(tip){
        objective=crossing.name+' · '+game.lit.size+'/'+signals.length+' · '+tip;
        break;
      }
    }
  }
  else if(furthest>=1560){
    const {goal,targets,kind}=game.layout.circuit;
    const remaining=game.deadline?' · '+(game.deadline-game.time).toFixed(1)+' с':'';
    const charge=kind==='drain'?Math.max(...game.players.map(cat=>cat.drainTime||0)):0;
    const meter=charge?' · '+Math.floor(charge*100)+'%':'';
    objective=game.goals.size===targets.length?'Путь открыт · к механизмам →':
      `${goal} · ${game.goals.size}/${targets.length}${remaining}${meter}`;
  }

  else if(lead.x<310&&game.index===0&&game.players.some(cat=>SKINS[save.skins[cat.id]][5])){
    const moves=game.players.map(cat=>SKINS[save.skins[cat.id]]).filter(skin=>skin[5]).map(skin=>skin[4].split(' · ')[0]);
    objective=[...new Set(moves)].join('  /  ');
  }
  else if(game.layout.firefly){
    if(game.gate)objective='Фонарь горит! Через пруд к флажку →';
    else if(game.fireflyCarrier!=null)objective='Донесите светлячка до фонаря на вершине дерева. Не упадите в воду!';
  }
  if(!game.room&&(!boss?.active||boss.dead)){
    const note=game.hunt.note, nearNote=game.players.some(cat=>cat.hp&&Math.abs(cat.x-note.x)<28&&Math.abs(cat.y-note.y)<38);
    const found=save.huntOpened.includes(game.index)||save.secrets.includes(game.index);
    if(nearNote)objective='Край бумаги торчит из щели. Нажмите «Действие».';
    else if(found&&game.players.some(cat=>cat.hp&&Math.abs(cat.x-game.layout.door)<44&&cat.y>428))objective='«Действие» — спуститься в открытый проход.';
  }
  const board=game.room?.board;
  if(board)el('stats').textContent=game.count===2?'1P + 2P':'1P';
  for(const key of document.querySelectorAll('#touch [data-down]')){
    const glyph=board?'▼':'✦';
    if(key.textContent!==glyph)key.textContent=glyph;
  }
  const target=el('objective');if(target.textContent!==objective)target.textContent=objective;
  if(board){
    const controls=game.players.map(({id})=>{
      const keys=save.keys[id];
      return (id+1)+'P · '+[keys.jump,keys.left,keys.use,keys.right].map(keyName).join(' ')+' · '+keyName(keys.attack)+' лапка';
    });
    el('tips').textContent=(game.count===1?'Стрелки или ':'')+controls.join('   |   ');
    return;
  }
  const tips=el('tips');const text=(game.count===1?'← → бег · ↑ прыжок · ↓ действие  |  ':'')+game.players.map(player=>{const keys=save.keys[player.id],weapon=GEAR[activeGear(save,player.id).weapon];return `${player.id+1}P · ${keyName(keys.left)}/${keyName(keys.right)} бег · ${keyName(keys.jump)} прыжок ×${SKINS[save.skins[player.id]][3]==='lynx'?3:2} · ${keyName(keys.use)} действие · ${keyName(keys.attack)} лапка · ${keyName(keys.special)} ${weapon?.name??'суперсила'} · ${keyName(keys.dash)} рывок`;}).join('　|　');if(tips.textContent!==text)tips.textContent=text;
}
function touchButtons(count){
  const container=el('touch');container.replaceChildren();
  for(let id=0;id<count;id++){
    const row=section('touch-set'),left=section('touch-side'),right=section('touch-side');
    for(const [action,glyph] of [['left','◀'],['right','▶'],['use','✦'],['jump','⬆'],['attack','✊'],['special','⚡'],['dash','»']]){
      const item=button(glyph,()=>{},'touch-button');item.setAttribute('aria-label',`${id+1}P ${names[action]}`);
      if(action==='use')item.dataset.down='';
      const directional=action==='left'||action==='right';let activeAction=action,startX=0;
      item.addEventListener('pointerdown',event=>{event.preventDefault();item.setPointerCapture(event.pointerId);startX=event.clientX;activeAction=action;touch[id].add(action);touchEdges[id].add(action);});
      if(directional)item.addEventListener('pointermove',event=>{if(!item.hasPointerCapture(event.pointerId))return;const shift=event.clientX-startX,next=Math.abs(shift)>12?(shift<0?'left':'right'):action;if(next!==activeAction){touch[id].delete(activeAction);activeAction=next;touch[id].add(next);}});
      for(const name of ['pointerup','pointercancel','lostpointercapture'])item.addEventListener(name,()=>touch[id].delete(activeAction));
      (['left','right','use'].includes(action)?left:right).append(item);
    }row.append(left,right);container.append(row);
  }
}
const soloArrows={left:'ArrowLeft',right:'ArrowRight',jump:'ArrowUp',use:'ArrowDown'};
function inputs(consume){
  return save.keys.map((keys,id)=>{const padState=padSnapshot[id]||{};

    const result=Object.fromEntries(ACTIONS.map(action=>{
      const continuous=game.room?.board?['left','right','jump','use'].includes(action):['left','right','attack','special'].includes(action);
      const arrow=game.count===1&&id===0?soloArrows[action]:null;
      const alias=arrow&&!Object.values(keys).includes(arrow)?arrow:null;
      const pressed=edges.has(keys[action])||edges.has(alias)||touchEdges[id].has(action);
      const down=held.has(keys[action])||held.has(alias)||touch[id].has(action);
      return [action,continuous?down||padState[action]||consume&&pressed:
        consume&&(pressed||padState[action]&&!previousPads[id][action])];
    }));if(consume)previousPads[id]=padState;return result;
  });
}
const radioVoice=makeNightVoice(window.speechSynthesis,window.SpeechSynthesisUtterance);
const coachClips={arc:'audio/coach/arc.mp3',beam:'audio/coach/beam.mp3',rain:'audio/coach/rain.mp3',wave:'audio/coach/wave.mp3',slam:'audio/coach/slam.mp3',ghost:'audio/coach/ghost.mp3',king:'audio/coach/king.mp3',crown:'audio/coach/crown.mp3',mosaic:'audio/coach/mosaic.mp3',basket:'audio/coach/basket.mp3',basketShoot:'audio/coach/basketShoot.mp3',basketJump:'audio/coach/basketJump.mp3',basketDouble:'audio/coach/basketDouble.mp3'};
const storyChannel=dialogueChannel(audio,new Audio(),radioVoice);
function stopCoach(){storyChannel.stop();}
function narrate(...lines){
  if(save.narration!==false)storyChannel.play(lines);
}
function storySay(slot){
  const entry=NIGHT_LOG[game.index];
  const text=[entry.opening,entry.line,...entry.results,game.level.hint][slot];
  narrate({clip:STORY_AUDIO[game.index][slot],text});
}
function coachSay(key){
  const hint=arenaHint(game.boss);
  if(['arc','beam','wave','slam','ghost','mosaic'].includes(key)&&radioVoice.available())narrate(hint);
  else narrate({clip:coachClips[key],text:hint});
}
function repeatCoach(){
  const boss=game?.boss;if(!boss?.active||boss.dead||game.room){narrate(el('objective').textContent);return;}
  if(save.muted||!save.sfx){toast('Для голосовых подсказок включите звук.');return;}
  const key=boss.pattern==='king'&&boss.phase===2?'crown':boss.pattern==='basket'&&boss.ball?.owner!=null?({3:'basketShoot',2:'basketJump',1:'basketDouble'})[boss.hp]:boss.pattern;
  coachSay(key);
}
function events(){
  for(const event of game.events.splice(0)){
    audio.play(event.type);toast(event.text,event.type==='broadcast'?10000:4300,event.type==='broadcast');
    if(event.type==='broadcast'){
      write();audio.transmission(game.index);
    }
    if(event.type==='morning')show('morning');
    if(event.type==='broadcast')narrate({text:event.text,actor:game.free?undefined:['Сторож','Дежурная','Лев','Мая','Сварщик','Голубь','Мая','Рита','Мая'][game.index]});
    if(['vertical-clue','vertical-relic','vertical-exit'].includes(event.type))narrate(event.text);
    if(['secret','vertical-save'].includes(event.type)&&game.room)narrate(game.room.layout.hint);
    if(event.type==='boss'){
      if(game.index===8)narrate(event.text,{clip:coachClips.king});
      else coachSay(game.boss.pattern);
    }
    if(event.type==='phase')coachSay('crown');
    if(event.type==='coach')coachSay(event.voice);
    if(event.type==='artifact'){
      write();
      audio.play('chorus');
      narrate(event.text);
    }
    if(event.type==='bonus')audio.play('shield');
    if(event.type==='gear'&&!game.arenaTrial)write();
    if(event.type==='cleared'){
      stopCoach();
      if(game.arenaTrial&&game.boss.pattern==='basket'){
        for(const skin of COURT_SKINS)collect(save.unlocked,skin);
        collect(save.gearFound,'ball');
      }
    }
    if(event.type==='checkpoint'){
      checkpoint();
      if(!game.free&&!game.arenaTrial&&!game.verticalTrial&&save.decisions[game.index]==null)show('episode');
    }
    if(['arena','crossing','lantern'].includes(event.type))checkpoint();
    if(event.type==='lantern')audio.play('pickup');
    if(event.type==='cleared'&&!game.arenaTrial){
      storySay(4);
      toast(event.text,10000);
    }
    if(event.type==='vertical-save'||event.type==='vertical-exit')checkpoint();
    if(event.type==='vertical-clue'||event.type==='vertical-relic')write();
    if(event.type==='vertical-exit'&&game.verticalTrial){back();return;}
    if(['evidence','deduction','riddle'].includes(event.type)){write();show(event.type);}
    if(['found','cleared','passage'].includes(event.type))write();
    if(event.type==='found')show('relic');
    if(event.type==='victory'&&save!==campaign){finishReplay();return;}
    if(event.type==='victory'){collect(save.evidence,8);save.run=null;write();refresh();show('win');}
  }
  if(game.exit&&save!==campaign){finishReplay();return;}
  if(game.exit){if(game.arenaTrial){back();return;}if(game.free)show('map');else{collect(save.levels,game.index);const count=game.count,index=game.index;checkpoint();start(count,index+1);}game.exit=false;}
}
function draw(){
  const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return;
  const ratio=Math.max(1,Math.min(3,Math.max(1.5,devicePixelRatio||1),Math.sqrt(8294400/(width*height))));
  if(!view||view.width!==width||view.height!==height||view.ratio!==ratio){
    canvas.width=Math.round(width*ratio);
    canvas.height=Math.round(height*ratio);
    ctx.imageSmoothingQuality='high';
    view={width,height,ratio};
  }
  ctx.setTransform(ratio,0,0,ratio,0,0);render(ctx,game,width,height);
}
function padNavigation(){
  const assigned=assignPads(readPads(navigator),padSlots);
  padSlots=assigned.map(pad=>pad?.index??null);
  const activePad=assigned.find(Boolean);
  padSnapshot=(game?.count===1?[activePad]:assigned).map(mapPad);
  const pad=mapPad(activePad),previous=menuPad,fresh=key=>pad[key]&&!previous[key];menuPad=pad;
  if(fresh('pause')&&game){audio.init();if(dialog.open)close();else show(game.complete?'win':'pause');return;}
  if(fresh('journal')){audio.init();if(activePanel==='journal')close();else show('journal');return;}
  if(game&&!dialog.open)return;
  if(dialog.open&&fresh('use')){close();return;}
  const scope=dialog.open?dialog:el('menu'),options=Array.from(scope.querySelectorAll('button:not(:disabled), input')).filter(node=>node.offsetParent);
  if(!options.length)return;
  const current=options.indexOf(document.activeElement);
  if(fresh('up')||fresh('left')||fresh('down')||fresh('right')){const direction=fresh('up')||fresh('left')?-1:1;options[current<0?0:(current+direction+options.length)%options.length].focus();}
  if(fresh('jump')){audio.init();(options[current]||options.find(option=>option.classList.contains('primary'))||options[0]).click();}
}
function loop(now){
  const delta=Math.max(0,Math.min((now-last)/1000,.08));last=now;
  if(night.active()){night.tick(delta);audio.set(night.track());audio.tick();requestAnimationFrame(loop);return;}
  padNavigation();
  if(game){
    if(!dialog.open){accum+=delta;let first=true;while(accum>=1/120){step(game,inputs(first),1/120);accum-=1/120;if(first){first=false;edges.clear();touchEdges.forEach(set=>set.clear());}}events();if(game)sync();}
    if(game){audio.set(musicTrack(game));draw();}
  }
  if(!game)audio.set('menu');
  audio.tick();requestAnimationFrame(loop);
}
document.addEventListener('keydown',event=>{
  if(rebind){if(event.code==='Escape'){rebind=null;show('controls');event.preventDefault();return;}if(!/^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Space)$/.test(event.code)){event.preventDefault();return;}
    const {id,action}=rebind;const duplicate=save.keys.some((keys,other)=>ACTIONS.some(name=>(other!==id||name!==action)&&keys[name]===event.code));if(!duplicate){save.keys[id][action]=event.code;write();show('controls');}else rebind.button.textContent='Занята · ещё раз';event.preventDefault();return;}
  if(night.active()||event.defaultPrevented)return;
  if(dialog.open||!game){
    if(dialog.open)navigateMenu(event,dialog,body.querySelector('button:enabled,input'));
    else navigateMenu(event,el('menu'),document.querySelector('[data-action=new]'));
    return;
  }
  if(game&&event.code==='KeyI'&&!save.keys.some(keys=>Object.values(keys).includes('KeyI'))&&!event.repeat&&!dialog.open){event.preventDefault();show('journal');return;}
  if(game&&event.code==='KeyV'&&!save.keys.some(keys=>Object.values(keys).includes('KeyV'))&&!event.repeat&&!dialog.open){event.preventDefault();repeatCoach();return;}
  if(game&&!dialog.open&&event.code==='Escape'){event.preventDefault();show(game.complete?'win':'pause');return;}
  if(game&&!dialog.open&&(save.keys.some(keys=>Object.values(keys).includes(event.code))||game.count===1&&Object.values(soloArrows).includes(event.code))){event.preventDefault();if(!held.has(event.code))edges.add(event.code);held.add(event.code);}
});
document.addEventListener('keyup',event=>held.delete(event.code));window.addEventListener('blur',clearInput);
document.addEventListener('pointerdown',()=>audio.init(),{capture:true});document.addEventListener('keydown',()=>audio.init(),{capture:true});
dialog.addEventListener('close',()=>{if(dialog.open)return;if(activePanel&&activePanel!=='episode')stopCoach();activePanel=null;rebind=null;clearInput();if(game?.complete&&!el('play').hidden)back();else if(!game&&focusBefore?.offsetParent)focusBefore.focus();});
el('journal').onclick=()=>show('journal');el('close').onclick=close;el('pause').onclick=()=>show(game.complete?'win':'pause');el('map').onclick=()=>show('map');
el('coach').onclick=repeatCoach;
el('sound').onclick=()=>{save.muted=!save.muted;if(save.muted){stopCoach();}audio.update();write();refresh();};
for(const item of document.querySelectorAll('[data-panel]'))item.onclick=()=>show(item.dataset.panel);
for(const item of document.querySelectorAll('[data-action]'))item.onclick=()=>{const action=item.dataset.action;if(action==='city')show('city');else if(action==='continue'&&save.run)start(save.run.count,save.run.index,false,save.run.arena?'arena':Array.isArray(save.run.lit)?'crossing':save.run.checkpoint,save.run.vertical);else if(action==='new'||action==='coop'){if(save.run||save.ending||save.mornings.length)show('restart');else newAdventure(action==='coop'?2:1);}};
refresh();requestAnimationFrame(loop);









