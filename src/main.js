import {makeNightVoice} from './night-voice.js';
import {HUNTS,clueFeedback} from './hunts.js';
import {BRANCH_DOOR,secretLayout} from './districts.js';
import {arenaHint} from './combat.js';
import {whenCostumesReady} from './art.js';
import {NIGHT_LOG,CASES,caseMarker,endingText,theories,validTheory} from './story.js';
import {assignPads,mapPad,readPads} from './gamepad.js';
import {ACTIONS,ARENA_FLAG,collect,COURT_SKINS,END,GEAR,GEAR_SLOTS,KEY_DEFAULTS,LEVELS,loadSave,MID_FLAG,persist,SKINS} from './data.js';
import {createGame,enterVertical,step} from './engine.js';
import {VERTICAL_LEVELS} from './vertical.js';
import {cat,outfitDraw,render} from './render.js';
import {GameAudio,musicTrack} from './audio.js';
import {GAME_VERSION} from './version.js';
import {wireNight} from './night-ui.js';

const el=id=>document.getElementById(id), dialog=el('dialog'), body=el('panel-body'), canvas=el('world');
el('game-version').textContent=`Версия ${GAME_VERSION}`;
let storage;try{storage=window.localStorage;}catch{}
const save=loadSave(storage), audio=new GameAudio(save), ctx=canvas.getContext('2d');
const night=wireNight(audio);
const names={left:'Влево',right:'Вправо',jump:'Прыжок',use:'Действие',attack:'Лапка',special:'Магия',dash:'Рывок'};
const held=new Set(), edges=new Set(), touch=[new Set(),new Set()], touchEdges=[new Set(),new Set()], previousPads=[{},{}];
let game=null,activePanel=null,padSlots=[null,null],padSnapshot=[],menuPad={},selectPlayer=0,rebind=null,toastTimer=0,last=performance.now(),accum=0,view,focusBefore;
function write(){persist(storage,save);}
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
function close(){if(dialog.open)dialog.close();}
function playerTabs(panel){
  const players=section('panel-actions');
  for(const id of [0,1]){
    const switcher=button(`Игрок ${id+1}`,()=>{selectPlayer=id;show(panel);},'switch');
    switcher.setAttribute('aria-pressed',id===selectPlayer);players.append(switcher);
  }
  return players;
}
function show(name){
  activePanel=name;rebind=null;clearInput();stopCoach();
  const titles={skins:'Гардероб котиков',secrets:'Коллекция секреток',settings:'Настройки',controls:'Управление',pause:'Передышка',city:'Город после приключения',map:'Карта Нью-Йорка',win:'Город спасён!',restart:'Начать новое приключение?',evidence:game?CASES[game.index].title:'Улика',journal:'Досье расследования',deduction:'Куда исчез свет?',riddle:'Записка ночного Хранителя',relic:'След прежнего Хранителя'};
  el('panel-title').textContent=titles[name];body.replaceChildren();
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
    body.append(section('skin-art'));
    body.append(playerTabs('skins'));
    const grid=section('skin-grid');for(const [id,skin] of SKINS.entries()){
      const chosen=save.skins[selectPlayer]===id, unlocked=save.unlocked.includes(id);
      const card=button('',()=>{save.skins[selectPlayer]=id;if(game?.arenaTrial)game.save.skins=[...save.skins];write();audio.play('pickup');show('skins');},'skin');card.disabled=!unlocked;card.setAttribute('aria-pressed',chosen);
      const portrait=document.createElement('canvas');portrait.width=116;portrait.height=102;portrait.setAttribute('aria-hidden','true');const paint=()=>{const pencil=portrait.getContext('2d');pencil.clearRect(0,0,116,102);cat(pencil,61,94,1.12,id);};paint();whenCostumesReady(paint);
      const title=document.createElement('span');title.textContent=skin[0];const tag=document.createElement('small');tag.textContent=chosen?'Выбран':unlocked?'Открыт':skin[4];card.append(portrait,title,tag);grid.append(card);
    }body.append(grid);
    if(game)body.append(button('Вернуться в игру',close,'action-button primary'));
  }
  if(name==='gear'){
    el('panel-title').textContent='Экипировка';
    body.append(playerTabs('gear'),paragraph(selectPlayer===0?'Искра: дальняя звезда.':'Шустрик: две звезды — прямо и вверх.'));
    const preview=document.createElement('canvas'),paint=()=>{
      const pencil=preview.getContext('2d');pencil.clearRect(0,0,124,94);pencil.save();pencil.translate(62,86);
      cat(pencil,0,0,1,save.skins[selectPlayer]);outfitDraw(pencil,save.gear[selectPlayer],1);pencil.restore();
    };
    preview.width=124;preview.height=94;preview.setAttribute('aria-label','Выбранный наряд');body.append(preview);paint();whenCostumesReady(paint);
    const grid=section('case-grid gear-grid');
    for(const [slot,title] of Object.entries(GEAR_SLOTS)){
      const card=section('case-card'),heading=document.createElement('strong');heading.textContent=title;card.append(heading);
      const choices=section('panel-actions');
      const equip=id=>{if(id)save.gear[selectPlayer][slot]=id;else delete save.gear[selectPlayer][slot];
        if(game?.arenaTrial)game.save.gear=structuredClone(save.gear);
        const scroll=dialog.scrollTop;write();show('gear');dialog.scrollTop=scroll;
        body.querySelector(`[data-equip="${id??slot}"]`)?.focus({preventScroll:true});};
      const base=button(slot==='weapon'?'Суперсила':'Без предмета',()=>equip(null));base.dataset.equip=slot;base.setAttribute('aria-pressed',!save.gear[selectPlayer][slot]);choices.append(base);
      for(const [id,item] of Object.entries(GEAR))if(item.slot===slot){
        const found=save.gearFound.includes(id),pick=button(`${item.icon} ${item.name}`,()=>equip(id));
        pick.dataset.equip=id;pick.disabled=!found;pick.setAttribute('aria-pressed',save.gear[selectPlayer][slot]===id);choices.append(pick);
        const hint=found?item.info:`Найдите: ${LEVELS[item.level].name}${item.cache?' · в тайнике':''}.`;if(hint)card.append(paragraph(hint));
      }
      card.append(choices);grid.append(card);
    }
    body.append(grid);if(game)body.append(button('Вернуться в игру',close,'action-button primary'));
  }
  if(name==='secrets'){
    body.append(paragraph(`Найдено комнат: ${save.secrets.length} / ${LEVELS.length}. Осматривайте окружение: Хранитель прятал записки в обычных предметах.`));const list=document.createElement('ol');list.className='secret-list';
    LEVELS.forEach((level,id)=>{const item=document.createElement('li');item.textContent=`${level.name} — ${save.secrets.includes(id)?secretLayout(id).name:'ещё не найдено'}`;list.append(item);});body.append(list);
  }
  if(name==='riddle'){
    const hunt=game.hunt, found=save.huntSolved.includes(game.index);
    const quote=document.createElement('blockquote');quote.textContent=hunt.riddle;body.append(quote);
    const feedback=paragraph(found?`Разгадка записана: ${hunt.options[hunt.answer]}. Найдите предмет и сделайте то, что сказано в записке.`:'О каком предмете здесь говорится?');feedback.setAttribute('role','status');body.append(feedback);
    if(found)body.append(button('Вернуться к поискам',close,'action-button primary'));
    else{const picks=section('case-grid');hunt.options.forEach((text,index)=>picks.append(button(text,()=>{const wrong=clueFeedback(hunt,index);if(wrong){feedback.textContent=wrong;return;}collect(save.huntSolved,game.index);write();show('riddle');})));body.append(picks);}
  }
  if(name==='relic'){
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
    for(const level of Object.values(VERTICAL_LEVELS))for(const stage of level.sections){
      const secret=stage.secret;
      if(!secret||!save.verticalClues.includes(secret.id))continue;
      const card=section('case-card'),title=document.createElement('strong');
      const found=save.verticalRelics.includes(secret.id);title.textContent=found?secret.relic:`Записка · ${stage.title}`;
      card.append(title,paragraph(secret.text));body.append(card);
    }
    const current=game && !game.free ? {index:game.index,checkpoint:game.checkpoint>=MID_FLAG} : save.run;
    for(const [index,entry] of NIGHT_LOG.entries()){
      const passed=save.levels.includes(index), active=current?.index===index;
      if(!active&&!passed)continue;
      const card=section('case-card log-entry'), heading=document.createElement('strong');
      heading.textContent=entry.title;card.append(heading,paragraph(entry.opening));
      if(passed||active&&current.checkpoint)card.append(paragraph(entry.reply));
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
    const list=section('case-grid');CASES.forEach((dossier,index)=>{const card=section('case-card'),heading=document.createElement('strong');heading.textContent=save.evidence.includes(index)?dossier.title:`${index+1}. Запись пока не найдена`;card.append(heading);if(save.evidence.includes(index)){card.append(paragraph(dossier.clue));if(save.bosses.includes(index)||index>=6)card.append(paragraph(`${dossier.speaker}: ${dossier.testimony}`));}list.append(card);});body.append(list);
  }
  if(name==='deduction'){
    body.append(paragraph(CASES[6].clue));const feedback=paragraph('Сопоставьте наблюдения и выберите версию.');feedback.setAttribute('role','status');body.append(feedback);
    const picks=section('case-grid');theories.forEach((theory,pick)=>picks.append(button(theory,()=>{if(!validTheory(pick)){feedback.textContent='Эта версия противоречит уликам. Поезд пуст, а свет шёл против течения. Куда вёл кабель?';return;}save.deduced=true;write();close();toast('Версия подтверждена. Портал на фабрику открыт!');})));body.append(picks);
  }
  if(name==='settings'){
    for(const [key,title] of [['music','Музыка'],['sfx','Звуковые эффекты']]){const line=document.createElement('label');line.className='setting';line.append(title);const slider=document.createElement('input');slider.type='range';slider.min=0;slider.max=100;slider.value=Math.round(save[key]*100);slider.addEventListener('input',()=>{save[key]=slider.value/100;audio.update();write();});slider.addEventListener('change',()=>audio.play('coin'));line.append(slider);body.append(line);}
    body.append(button('Настроить клавиши →',()=>show('controls')));
  }
  if(name==='controls'){
    body.append(paragraph('Нажмите на клавишу в списке, чтобы переназначить её. На сенсорном экране используйте экранные кнопки.'));const grid=section('key-grid');grid.append('Команда','Игрок 1','Игрок 2');
    for(const action of ACTIONS){grid.append(names[action]);for(const id of [0,1]){const key=button(keyName(save.keys[id][action]),()=>{if(rebind)rebind.button.textContent=keyName(save.keys[rebind.id][rebind.action]);rebind={id,action,button:key};key.textContent='Нажмите…';});grid.append(key);}}body.append(grid);
    body.append(paragraph('Геймпад: крестовина или левый стик — ходьба, A — прыжок, X — лапка, Y — магия, B — действие, RB — рывок. Menu — пауза, View — досье. В меню: крестовина для выбора, A — открыть, B — назад. Первый подключённый геймпад управляет первым котиком, второй — вторым.'));
    body.append(button('Сбросить клавиши',()=>{save.keys=KEY_DEFAULTS.map(keys=>({...keys}));write();show('controls');}));
  }
  if(name==='pause'){const row=section('panel-actions');row.append(button('Продолжить',close,'action-button primary'),button('Настройки',()=>show('settings')),button('Управление',()=>show('controls')),button('Скины',()=>show('skins')),button('Экипировка',()=>show('gear')),button('В главное меню',back));body.append(row);}
  if(name==='restart'){body.append(paragraph('Текущая глава будет заменена. Открытые скины и секретки останутся в коллекции.'));const row=section('panel-actions');row.append(button('Сначала · 1 игрок',()=>newAdventure(1),'action-button primary'),button('Сначала · 2 игрока',()=>newAdventure(2)),button('Отмена',close));body.append(row);}
  if(name==='city'||name==='win'){
    body.append(paragraph(name==='win'?'Колбаски вернулись, а Тёмный король теперь доступен в гардеробе. В досье остаются записки о том, каким Хранитель был до короны.':'Все районы открыты. Исследуйте город в любом порядке, меняйте скины и находите оставшиеся секретки.'));
    if(name==='win'){const banner=document.createElement('img');banner.src='img/Giant Cat Boss Over Frozen New York.png';banner.alt='Тёмный король над Нью-Йорком';banner.style.cssText='width:100%;max-height:190px;object-fit:cover;object-position:center 48%;border-radius:10px';body.append(banner);}
    if(name==='win'){if(save.ending){body.append(paragraph(endingText(save.ending)));if(save.secrets.length>=3)body.append(paragraph('По найденным записям котики собрали выставку: теперь горожане знают не только о короне, но и о тех, кому Хранитель когда-то помог.'));}else{const choices=section('panel-actions');for(const [choice,title] of [['restore','Вернуть свет городу'],['dawn','Отключить насос и ждать рассвета']])choices.append(button(title,()=>{save.ending=choice;write();show('win');}));body.append(choices);}}
    const row=section('panel-actions');row.append(button('Исследовать одному',()=>start(1,0,true),'action-button primary'),button('Исследовать вдвоём',()=>start(2,0,true)));if(name==='win')row.append(button('В меню',back));body.append(row);
  }
  if(name==='map'){
    body.append(paragraph('Выберите район. Все секретки и скины сохраняются.'));const grid=section('map-grid');LEVELS.forEach((level,id)=>grid.append(button(level.name,()=>start(game.count,id,true))));body.append(grid);
  }
  if(!dialog.open){focusBefore=document.activeElement;dialog.showModal();}
}
function newAdventure(count){save.deduced=false;save.ending=null;start(count);}
function checkpoint(){
  if(!game||game.free||game.verticalTrial||game.arenaTrial)return;
  const room=game.room?.parent??game.room;
  save.run={count:game.count,index:game.index,checkpoint:game.checkpoint>=MID_FLAG,arena:game.checkpoint===ARENA_FLAG};
  if(room?.layout.kind==='vertical')save.run.vertical={section:room.layout.id,flag:room.flag};
  write();
}
function start(count,index=0,free=false,flag=false,vertical=null,trial=false,arenaTrial=false){
  stopCoach();radioVoice.stop();close();game=createGame(arenaTrial?structuredClone(save):save,count,index,free,flag);game.arenaTrial=arenaTrial;el('menu').hidden=true;el('play').hidden=false;el('map').hidden=!free;el('stage').classList.toggle('coop',count===2);clearInput();el('toast').hidden=true;clearTimeout(toastTimer);view=undefined;touchButtons(count);el('pause').focus();audio.set(musicTrack(game));
  if(vertical||trial)enterVertical(game,vertical);
  game.verticalTrial=trial;checkpoint();sync();
  if(!free&&!vertical&&!trial&&!arenaTrial)showLog(flag);
}
function showLog(atFlag){
  const entry=NIGHT_LOG[game.index], node=el('toast');
  toast(atFlag?entry.reply:entry.opening,9000);
  node.classList.add('field-log');
  node.dataset.heading=(atFlag?'Мая на связи':'Ночная смена')+'  /  '+entry.title;
}
function back(){stopCoach();radioVoice.stop();close();if(game&&!game.complete)checkpoint();game=null;el('play').hidden=true;el('menu').hidden=false;clearInput();audio.set('menu');refresh();document.querySelector('[data-action=new]').focus();}
function toast(text,duration=4300,radio=false){if(!text)return;const node=el('toast');node.classList.remove('field-log');node.classList.toggle('radio',radio);node.textContent=text;node.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{node.hidden=true;},duration);}
function sync(){
  const boss=game.boss,lead=game.players.find(player=>player.hp)||game.players[0], furthest=Math.max(...game.players.map(player=>player.x));
  el('chapter').textContent=game.arenaTrial?'АРЕНА':game.room?.layout.kind==='vertical'?game.room.layout.name:game.room?.layout.kind==='route'?'ОБХОДНОЙ МАРШРУТ':game.room?'СЕКРЕТНАЯ КОМНАТА':game.free?'СВОБОДНЫЙ ГОРОД':`ГЛАВА ${String(game.index+1).padStart(2,'0')} / ${LEVELS.length}`;
  el('place').textContent=game.room?.layout.title||game.room?.layout.name||game.level.name;
  el('stats').textContent=`${game.players.map(player=>`${game.count===2?`${player.id+1}P `:''}${player.hp} ♥`).join(' · ')}  |  ${game.snacks} 🥓 · ◈ ${game.beacons}/3${game.key?'  ⚿':''}`;
  let objective=game.layout.hint;
  el('coach').hidden=!(boss?.active&&!boss.dead&&!game.room);
  if(game.room){
    const room=game.room,task=room.layout;
    if(room.got)objective='Сокровище найдено. Действие у двери слева — выход.';
    else if(room.ready)objective='Сундук открыт! Подойдите и нажмите «Действие».';
    else if(task.kind==='scales')objective=`${task.hint} Вес · ${room.weight||0}/5 кг`;
    else objective=task.hint+(room.progress.length?(' · '+room.progress.length+'/'+task.nodes.length):'');
  }
  else if(game.free)objective='Город открыт · ищите записки и следы Хранителя';
  else if(boss?.active&&!boss.dead)objective=`${game.level.boss} · ${game.index===8?`фаза ${boss.phase} · `:''}${arenaHint(boss)}`;
  else if(game.arenaTrial&&!boss.dead)objective='Идите к арене →';
  else if(!game.free&&Math.abs(lead.x-caseMarker(game.index))<62&&lead.y>370&&(!boss?.active||boss.dead))objective='Действие у терминала ▤ — изучить улику.';
  else if(furthest>END-135||boss?.dead||!boss&&furthest>ARENA_FLAG)objective='Подойдите к порталу → и нажмите «Действие».';
  else if(game.branch&&game.players.some(cat=>cat.hp&&Math.abs(cat.x-BRANCH_DOOR)<54&&cat.y>432))objective=`${game.branch.name} · «Действие» у входа или продолжайте по основному пути.`;
  else if(furthest>=1560&&game.relays.size<game.layout.relays.length){
    const relay=game.players.some(cat=>cat.hp&&game.layout.relays.some((point,index)=>!game.relays.has(index)&&Math.abs(cat.x-point.x)<48&&cat.y>432));
    objective=relay?'Нажмите «Действие», чтобы включить реле.':`${game.layout.circuit} · реле ${game.relays.size}/2 · рывок в воздухе помогает над провалами`;
  }
  else if(game.layout.mechanic==='plates'&&!game.gate&&furthest>=1000)objective=game.count===2?'Встаньте на две плиты одновременно.':'Встаньте на плиту и нажмите «Действие».';
  else if(lead.x<310&&game.index===0)objective='В парке погас свет. Начните с тропы: через ямы поможет двойной прыжок.';
  if(!game.room&&(!boss?.active||boss.dead)){
    const note=game.hunt.note, nearNote=game.players.some(cat=>cat.hp&&Math.abs(cat.x-note.x)<28&&Math.abs(cat.y-note.y)<38);
    const found=save.huntOpened.includes(game.index)||save.secrets.includes(game.index);
    if(nearNote)objective='Край бумаги торчит из щели. Нажмите «Действие».';
    else if(found&&game.players.some(cat=>cat.hp&&Math.abs(cat.x-game.layout.door)<44&&cat.y>428))objective='«Действие» — спуститься в открытый проход.';
  }
  const target=el('objective');if(target.textContent!==objective)target.textContent=objective;
  const tips=el('tips');const text=game.players.map(player=>{const keys=save.keys[player.id],weapon=GEAR[save.gear[player.id].weapon];return `${player.id+1}P · ${keyName(keys.left)}/${keyName(keys.right)} бег · ${keyName(keys.jump)} прыжок ×2 · ${keyName(keys.use)} действие · ${keyName(keys.attack)} лапка · ${keyName(keys.special)} ${weapon?.name??'суперсила'} · ${keyName(keys.dash)} рывок`;}).join('　|　');if(tips.textContent!==text)tips.textContent=text;
}
function touchButtons(count){
  const container=el('touch');container.replaceChildren();
  for(let id=0;id<count;id++){
    const row=section('touch-set'),left=section('touch-side'),right=section('touch-side');
    for(const [action,glyph] of [['left','◀'],['right','▶'],['use','✦'],['jump','⬆'],['attack','✊'],['special','⚡'],['dash','»']]){
      const item=button(glyph,()=>{},'touch-button');item.setAttribute('aria-label',`${id+1}P ${names[action]}`);
      const directional=action==='left'||action==='right';let activeAction=action,startX=0;
      item.addEventListener('pointerdown',event=>{event.preventDefault();item.setPointerCapture(event.pointerId);startX=event.clientX;activeAction=action;touch[id].add(action);touchEdges[id].add(action);});
      if(directional)item.addEventListener('pointermove',event=>{if(!item.hasPointerCapture(event.pointerId))return;const shift=event.clientX-startX,next=Math.abs(shift)>12?(shift<0?'left':'right'):action;if(next!==activeAction){touch[id].delete(activeAction);activeAction=next;touch[id].add(next);}});
      for(const name of ['pointerup','pointercancel','lostpointercapture'])item.addEventListener(name,()=>touch[id].delete(activeAction));
      (['left','right','use'].includes(action)?left:right).append(item);
    }row.append(left,right);container.append(row);
  }
}
function inputs(consume){
  return save.keys.map((keys,id)=>{const padState=padSnapshot[id]||{};

    const result=Object.fromEntries(ACTIONS.map(action=>{
      const continuous=['left','right','attack','special'].includes(action);
      return [action,continuous?held.has(keys[action])||touch[id].has(action)||padState[action]||consume&&(edges.has(keys[action])||touchEdges[id].has(action)):consume&&(edges.has(keys[action])||touchEdges[id].has(action)||padState[action]&&!previousPads[id][action])];
    }));if(consume)previousPads[id]=padState;return result;
  });
}
const radioVoice=makeNightVoice(window.speechSynthesis,window.SpeechSynthesisUtterance);
const coachClips={arc:'audio/coach/arc.mp3',beam:'audio/coach/beam.mp3',rain:'audio/coach/rain.mp3',wave:'audio/coach/wave.mp3',slam:'audio/coach/slam.mp3',ghost:'audio/coach/ghost.mp3',king:'audio/coach/king.mp3',crown:'audio/coach/crown.mp3',mosaic:'audio/coach/mosaic.mp3',basket:'audio/coach/basket.mp3',basketShoot:'audio/coach/basketShoot.mp3',basketJump:'audio/coach/basketJump.mp3',basketDouble:'audio/coach/basketDouble.mp3'};
let coachAudio;
function stopCoach(){if(coachAudio){coachAudio.pause();coachAudio=null;}}
function coachSay(key){
  if(!coachClips[key]||save.muted||!save.sfx)return;
  stopCoach();radioVoice.stop();coachAudio=new Audio(coachClips[key]);coachAudio.volume=save.sfx;
  coachAudio.play().catch(()=>{});
}
function repeatCoach(){
  const boss=game?.boss;if(!boss?.active||boss.dead||game.room)return;
  if(save.muted||!save.sfx){toast('Для голосовых подсказок включите звук.');return;}
  const key=boss.pattern==='king'&&boss.phase===2?'crown':boss.pattern==='basket'&&boss.ball?.owner!=null?({3:'basketShoot',2:'basketJump',1:'basketDouble'})[boss.hp]:boss.pattern;
  coachSay(key);
}
function events(){
  for(const event of game.events.splice(0)){
    audio.play(event.type);toast(event.text,event.type==='broadcast'?10000:4300,event.type==='broadcast');
    if(event.type==='broadcast'&&!save.muted&&save.sfx>0){stopCoach();radioVoice.say(event.text,{repeat:true});}
    if(event.type==='boss')coachSay(game.boss.pattern);
    if(event.type==='phase')coachSay('crown');
    if(event.type==='coach')coachSay(event.voice);
    if(event.type==='gear'&&!game.arenaTrial)write();
    if(event.type==='cleared'){
      stopCoach();
      if(game.arenaTrial&&game.boss.pattern==='basket'){
        for(const skin of COURT_SKINS)collect(save.unlocked,skin);
        collect(save.gearFound,'ball');
      }
    }
    if(event.type==='checkpoint'){checkpoint();if(!game.free)showLog(true);}
    if(event.type==='arena')checkpoint();
    if(event.type==='vertical-save'||event.type==='vertical-exit')checkpoint();
    if(event.type==='vertical-clue'||event.type==='vertical-relic')write();
    if(event.type==='vertical-exit'&&game.verticalTrial){back();return;}
    if(['evidence','deduction','riddle'].includes(event.type)){write();show(event.type);}
    if(['found','cleared','passage'].includes(event.type))write();
    if(event.type==='found')show('relic');
    if(event.type==='victory'){collect(save.evidence,8);save.run=null;write();refresh();show('win');}
  }
  if(game.exit){if(game.arenaTrial){back();return;}if(game.free)show('map');else{collect(save.levels,game.index);const count=game.count,index=game.index;start(count,index+1);}game.exit=false;}
}
function draw(){
  const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return;
  const ratio=Math.min(devicePixelRatio||1,2);
  if(!view||view.width!==width||view.height!==height){canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);view={width,height};}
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
  if(game&&event.code==='KeyI'&&!save.keys.some(keys=>Object.values(keys).includes('KeyI'))&&!event.repeat&&!dialog.open){event.preventDefault();show('journal');return;}
  if(game&&event.code==='KeyV'&&!save.keys.some(keys=>Object.values(keys).includes('KeyV'))&&!event.repeat&&!dialog.open){event.preventDefault();repeatCoach();return;}
  if(game&&!dialog.open&&event.code==='Escape'){event.preventDefault();show(game.complete?'win':'pause');return;}
  if(game&&!dialog.open&&save.keys.some(keys=>Object.values(keys).includes(event.code))){event.preventDefault();if(!held.has(event.code))edges.add(event.code);held.add(event.code);}
});
document.addEventListener('keyup',event=>held.delete(event.code));window.addEventListener('blur',clearInput);
document.addEventListener('pointerdown',()=>audio.init(),{capture:true});document.addEventListener('keydown',()=>audio.init(),{capture:true});
dialog.addEventListener('close',()=>{activePanel=null;rebind=null;clearInput();if(game?.complete&&!el('play').hidden)back();else if(!game&&focusBefore?.offsetParent)focusBefore.focus();});
el('journal').onclick=()=>show('journal');el('close').onclick=close;el('pause').onclick=()=>show(game.complete?'win':'pause');el('map').onclick=()=>show('map');
el('coach').onclick=repeatCoach;
el('sound').onclick=()=>{save.muted=!save.muted;if(save.muted){radioVoice.stop();stopCoach();}audio.update();write();refresh();};
for(const item of document.querySelectorAll('[data-panel]'))item.onclick=()=>show(item.dataset.panel);
for(const item of document.querySelectorAll('[data-action]'))item.onclick=()=>{const action=item.dataset.action;if(action==='city')show('city');else if(action==='continue'&&save.run)start(save.run.count,save.run.index,false,save.run.arena?'arena':save.run.checkpoint,save.run.vertical);else if(action==='new'||action==='coop'){if(save.run)show('restart');else newAdventure(action==='coop'?2:1);}};
refresh();requestAnimationFrame(loop);









