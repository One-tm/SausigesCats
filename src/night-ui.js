import {LATE_AUDIO} from './story-audio.js';
import {PASSAGES} from './passages.js';
import {BRIDGE_LINES,bridgeLine,isBridge} from './bridge.js';
import {SEWER_LINES,sewerLine} from './sewer.js';
import {SQUARE_LINES,squareLine} from './square.js';
import {METRO_LINES,metroLine} from './metro.js';
import {MARKET_DIALOGUE} from "./market-dialogue.js";
import {lateLine,marketLine,NIGHT_DISTRICTS,newNight,newNightTrial,nightCanExit,nightCheckpoint,nightChoose,nightHint,nightSpokenHint,stepNight} from './chapter3d.js';
import {NIGHT_MYSTERY,NIGHT_CACHES,NIGHT_COSTUMES,NIGHT_TRIALS} from './night-campaign.js';
import {makeNightRenderer} from './night-render.js';
import {makeNightVoice,dialogueChannel} from './night-voice.js';
import {assignPads,mapPad,readPads} from './gamepad.js';

const NIGHT_SAVE='sausage-cats-night-v1';
const NIGHT_KEY_SAVE='sausage-cats-night-keys-v1';
const NIGHT_LOOK_SAVE='sausage-cats-night-look-v1';
const NIGHT_RECORDS='sausage-cats-night-records-v1';
const nightArrows={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown'};
const NIGHT_KEYS=[{left:'KeyA',right:'KeyD',up:'KeyW',down:'KeyS',jump:'KeyF',use:'KeyG',attack:'KeyH',shoot:'KeyT',dash:'KeyR'},{left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',jump:'KeyK',use:'KeyL',attack:'KeyJ',shoot:'KeyO',dash:'KeyI'}];
const NIGHT_BUTTONS={left:'Влево',right:'Вправо',up:'В глубину',down:'К камере',jump:'Прыжок',use:'Действие',attack:'Лапка',shoot:'Выстрел',dash:'Рывок'};
const nightKeyName=code=>({ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Space:'Пробел'}[code]||code.replace(/^Key|^Digit/,''));
const nightKeyAllowed=code=>/^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Space)$/.test(code);

// Follow the rendered rows, including wrapped grids and disabled costumes.
export function navigateMenu(event,scope,first){
  if(event.defaultPrevented||event.altKey||event.metaKey||event.ctrlKey)return;
  const options=Array.from(scope.querySelectorAll('button:enabled,input:enabled,summary')).filter(node=>node.getClientRects().length);
  if(!options.length)return;
  const index=options.indexOf(document.activeElement);
  const current=options[index];
  if(event.key==='Enter'){
    if(!current){
      event.preventDefault();
      (first||options[0]).click();
    }
    return;
  }
  if(!event.key.startsWith('Arrow'))return;
  const horizontal=event.key==='ArrowRight'||event.key==='ArrowLeft';
  if(horizontal&&current?.type==='range')return;
  event.preventDefault();
  if(!current){(first||options[0]).focus();return;}
  const direction=event.key==='ArrowLeft'||event.key==='ArrowUp'?-1:1;
  let next=options[(index+direction+options.length)%options.length];
  if(!horizontal){
    const origin=current.getBoundingClientRect();
    let best=Infinity;
    for(const node of options){
      const rect=node.getBoundingClientRect();
      const distance=direction*(rect.top-origin.top);
      if(distance<Math.min(rect.height,origin.height)*.5)continue;
      const score=distance+Math.abs(rect.left+rect.width/2-origin.left-origin.width/2)*.32;
      if(score<best){best=score;next=node;}
    }
  }
  next.focus();
}

export function wireNight(audio){
  const find=id=>document.getElementById(id), menu=find('menu'), shell=find('night'), canvas=find('night-world'), launcher=find('night-launch');
  const setup=find('night-setup'), title=find('night-title'), hint=find('night-hint'), touchControls=find('night-touch'), status=find('night-status'), resume=find('night-resume');
  const choicePanel=find('night-choice'), options=find('night-options'), mapButton=find('night-map'), bindings=find('night-bindings');
  const wardrobe=find('night-wardrobe'), trials=find('night-trials'), voiceButton=find('night-voice'), voiceStatus=find('night-voice-status');
  const stats=find('night-stats'), modeLabel=find('night-mode-label');
  const cast=document.createElement('audio');

  cast.id='night-dialogue-audio';cast.preload='auto';shell.append(cast);
  const subtitle=document.createElement('p');subtitle.id='night-subtitle';
  hint.before(subtitle);
  const lines={...LATE_AUDIO,...MARKET_DIALOGUE,...METRO_LINES,...SQUARE_LINES,...SEWER_LINES,...BRIDGE_LINES};
  const lineKey=s=>s.passage?null:lateLine(s)||bridgeLine(s)||sewerLine(s)||squareLine(s)||metroLine(s)||marketLine(s);
  const narrator=makeNightVoice(window.speechSynthesis,window.SpeechSynthesisUtterance);
  const channel=dialogueChannel(audio,cast,narrator);
  const held=new Set(), queued=[new Set(),new Set()], pointers=[new Map(),new Map()];
  let renderer,scene,slots=[null,null],previous=[{},{}],panelId='',rebinding=null;
  let keys=NIGHT_KEYS.map(key=>({...key})), looks=[0,1], voiceMode='cartoon', lastLine='', voiceArmed=false, records={}, trialCount=1;
  try{
    const saved=JSON.parse(localStorage.getItem(NIGHT_KEY_SAVE));
    const claimed=new Set(keys.flatMap((key,index)=>Object.keys(key).map(action=>saved?.[index]?.[action]).filter(Boolean)));
    const migrated=keys.map((key,index)=>Object.fromEntries(Object.keys(key).map(action=>{
      let code=saved?.[index]?.[action];
      if(saved&&['shoot','dash'].includes(action)&&!code){code=[key[action],'KeyY','KeyU','KeyP',...Array.from({length:10},(_,digit)=>`Digit${digit}`)].find(candidate=>!claimed.has(candidate));claimed.add(code);}
      return [action,code];
    })));
    const codes=migrated.flatMap(key=>Object.values(key));
    if(codes.every(code=>typeof code==='string'&&nightKeyAllowed(code))&&new Set(codes).size===codes.length)keys=migrated;
    const profile=JSON.parse(localStorage.getItem(NIGHT_LOOK_SAVE));
    if(profile?.looks?.length===2&&profile.looks.every(look=>Number.isInteger(look)&&NIGHT_COSTUMES[look]))looks=profile.looks;
    voiceMode=profile?.voiceMode==='off'||profile?.voice===false?'off':profile?.castVersion===1&&profile.voiceMode==='speech'?'speech':'cartoon';
    const savedRecords=JSON.parse(localStorage.getItem(NIGHT_RECORDS));
    if(savedRecords&&typeof savedRecords==='object'&&!Array.isArray(savedRecords))records=savedRecords;
  }catch{}
  const recordId=(district,count)=>`${district}:${count}`;
  const timeText=time=>`${time.toFixed(1)} с`;
  const storeRecord=()=>{
    const id=recordId(scene.district,scene.players.length), before=records[id];
    scene.trial.best=!Number.isFinite(before)||scene.time<before;
    if(scene.trial.best){records[id]=scene.time;try{localStorage.setItem(NIGHT_RECORDS,JSON.stringify(records));}catch{}}
  };
  const saveProfile=()=>{try{localStorage.setItem(NIGHT_LOOK_SAVE,JSON.stringify({looks,voiceMode,castVersion:1}));}catch{}};
  const read=()=>{try{return JSON.parse(localStorage.getItem(NIGHT_SAVE))||null;}catch{return null;}};
  const store=()=>{if(scene.trial)return;try{localStorage.setItem(NIGHT_SAVE,JSON.stringify({...nightCheckpoint(scene),count:scene.players.length}));}catch{}};
  const clear=()=>{held.clear();queued.forEach(set=>set.clear());pointers.forEach(map=>map.clear());};
  const showKeys=()=>{find('night-keyline').textContent=keys.map((key,index)=>`${index+1}P: ${[key.left,key.right,key.up,key.down].map(nightKeyName).join('/')} · ${nightKeyName(key.jump)} прыжок · ${nightKeyName(key.use)} действие · ${nightKeyName(key.attack)} лапка · ${nightKeyName(key.shoot)} выстрел · ${nightKeyName(key.dash)} рывок`).join(' | ')+' | Геймпад: A / B / X / Y / RB';};
  const voiceLabel=()=>{voiceButton.textContent='Голос: '+({cartoon:'персонажи',speech:'русская речь',off:'выкл.'})[voiceMode];voiceStatus.textContent=voiceMode==='speech'&&!narrator.available()?'Локальный русский голос не найден. Подсказки остаются на экране.':'';};
  function speak(repeat=false){
    if(!voiceArmed||voiceMode==='off'||!scene)return;
    const modal=scene.modal;
    const key=modal?null:lineKey(scene);
    const line=modal?null:nightSpokenHint(scene);
    const state=modal?[modal,scene.theory,scene.message].join('|'):[key,line].join('|');
    if(!repeat&&state===lastLine)return;
    lastLine=state;
    if(modal){
      channel.play([scene.message,find('night-question').textContent,...Array.from(options.querySelectorAll('button'),button=>button.textContent)]);
      return;
    }
    const recorded=lines[key];
    const queue=[];
    if(recorded&&voiceMode==='cartoon'){
      queue.push({clip:recorded.clip,text:recorded.line,actor:recorded.actor});
    }
    if(!recorded||voiceMode==='speech'||scene.message||scene.echoUntil>scene.time||scene.district>=5&&!scene.boss?.hp){
      queue.push(line);
    }else if(!scene.boss?.hp&&hint.textContent&&!hint.textContent.includes(recorded.line)){
      queue.push(hint.textContent);
    }
    channel.play(queue);
  }
  const actionButton=(label,select)=>{const button=document.createElement('button');button.type='button';button.className='action-button';button.textContent=label;button.onclick=select;return button;};
  function showChoices(){
    const id=scene?.modal?`${scene.modal}:${scene.theory}`:'';
    if(id===panelId)return;
    clear();panelId=id;choicePanel.hidden=!id;options.replaceChildren();
    if(!id){if(scene)canvas.focus();return;}
    const choice=scene.modal, museum=NIGHT_MYSTERY[scene.theory];
    if(choice==='result'){
      const {district,players,trial,time}=scene;
      find('night-question').textContent=`${trial.best?'Новый рекорд!':'Финиш!'} ${timeText(time)} ${time<=trial.goal?' · ★ Золотой маршрут':''}`;
      options.append(actionButton('Ещё раз',()=>begin(players.length,undefined,district)),actionButton('К списку маршрутов',()=>{showSetup();showTrials();}));
      options.firstChild.focus();return;
    }
    find('night-question').textContent=choice==='museum'?museum.question:choice==='ending'?'Что делать с накопленным светом?':'Карта ночного города';
    const entries=choice==='museum'?museum.answers.map((text,index)=>[text,index]):choice==='ending'?[['Вернуть свет городу','restore'],['Отключить насос и дождаться рассвета','dawn']]:NIGHT_DISTRICTS.map((district,index)=>[district.name,index]);
    for(const [text,value] of entries)options.append(actionButton(text,()=>{if(nightChoose(scene,value))store();sync();}));
    if(choice==='map'&&scene.echoes.length){
      const progress=document.createElement('p');
      progress.textContent='Осколки Зари · '+scene.echoes.length+'/12. '+NIGHT_DISTRICTS.slice(5).map((district,i)=>{
        const count=scene.echoes.filter(id=>Math.floor(id/3)===i).length;
        return district.name+' '+count+'/3';
      }).join(' · ');
      options.append(progress);
    }
    if(choice==='map'&&scene.secrets.length){
      const notes=document.createElement('details'), summary=document.createElement('summary');summary.textContent=`Записки Хранителя: ${scene.secrets.length} из ${NIGHT_CACHES.length}`;notes.append(summary);
      notes.ontoggle=()=>{if(notes.open&&voiceMode!=='off')channel.play(scene.secrets.map(index=>NIGHT_CACHES[index].text));};
      for(const index of scene.secrets){const note=document.createElement('p');note.textContent=NIGHT_CACHES[index].text;notes.append(note);}
      options.append(notes);
    }
    if(choice==='map')options.append(actionButton('Закрыть карту',()=>{scene.modal=null;sync();}));
    options.querySelector('button').focus();
  }
  const sync=()=>{
    const district=NIGHT_DISTRICTS[scene.district];
    const heading=scene.passage?PASSAGES[scene.district][0]:scene.trial?scene.trial.label:`${district.name} · ${scene.free?'Свободный город':district.mode==='depth'?'Свободное 3D':'Вид сбоку'}`;
    if(title.textContent!==heading)title.textContent=heading;
    const exit=scene.players.length===2?' Оба котика должны подойти к выходу; действие нажимает один.':'';
    const marketInstructions={arrival:'Узнайте, куда уходит свет. У дальнего ряда откройте ящик.',chase:'Догоните вагонетку по рельсам.',cart:'Осмотрите груз у первой арки.',lever:'Держи «Действие» у рычага, пока Искра включает фонарь.',beam:'Шустрик, нажми «Действие» у рычага.'};
    const text=((!scene.passage&&marketInstructions[marketLine(scene)])||nightHint(scene))+(scene.players.length===2&&!scene.free&&nightCanExit(scene)?exit:'');
    const dialogue=scene.modal?null:lines[lineKey(scene)];
    const caption=dialogue?`${dialogue.actor}: «${dialogue.line}»`:'';
    if(subtitle.textContent!==caption)subtitle.textContent=caption;
    subtitle.hidden=!caption;
    if(hint.textContent!==text)hint.textContent=text;
    shell.dataset.mode=district.mode;
    modeLabel.textContent=scene.trial?'СВЕТОВОЙ ЗАЕЗД':scene.free?'СВОБОДНЫЙ ГОРОД':`ГЛАВА ${String(scene.district+1).padStart(2,'0')} / ${NIGHT_DISTRICTS.length}`;
    const actionKeys=keys.slice(0,scene.players.length).map(key=>nightKeyName(key.use)).join(' / ');
    const marketGoal=[`Открыть ящик · ${actionKeys}`,'Освободите вагонетку','Догоните груз','Осмотрите груз','Расшифруйте билет','Вторая нота',`Пожиратель фонарей · ${scene.market.devourer?.freed??0}/3`,'В метро'];
    const tally=scene.passage?`${PASSAGES[scene.district][1]} · ${scene.stamps}/2`:scene.district===3&&!scene.free?(scene.progress===5?`КРОКОДИЛ · ${scene.hydro.hp}/3   ♥ ${scene.players.map(p=>p.hearts).join(" / ")}`:'НАСОСНАЯ СТАНЦИЯ'):scene.district===2&&!scene.free?(scene.progress===4?'УЛИКА ПОЛУЧЕНА':scene.ally==='rat'?'КАБЕЛЬНАЯ ГАЛЕРЕЯ':scene.ally==='pigeon'?`ВОЗДУШНАЯ ПОЧТА · ${Math.min(3,scene.progress)}/3`:'ДВА МАРШРУТА'):scene.district===1&&!scene.free?(scene.metro.stage===0?`ХВОСТОВОЙ ВАГОН · ${Math.round(Math.abs(scene.metro.rear-scene.players[0].x))} м`:scene.metro.stage===1?`РОБОКРЫСА · ${scene.metro.hp}/3   ♥ ${scene.players.map(p=>p.hearts).join(" / ")}`:"МАРШРУТ ПОЛУЧЕН"):scene.district===0&&!scene.free?`РЫНОК · ${marketGoal[scene.progress]}`:scene.trial?`✦ ${scene.trial.found} / ${scene.trial.route.length}   ·   ${timeText(scene.time)}`:scene.boss?.hp?`♥ ${scene.players.map(player=>player.hearts).join(' / ')}   ·   ЦЕЛЬ ${scene.boss.hp} / ${scene.boss.maxHp}`:`✦ ЗАПИСКИ ${scene.secrets.length} / ${NIGHT_CACHES.length}`;
    const bridgeGoal=isBridge(scene)?['СИГНАЛЬНАЯ МАШИНА','ДВА МАРШРУТА',scene.bridge.route==='ferry'?'ПЕРЕПРАВА · ПАРОМ':'ПЕРЕПРАВА · СТУПЕНИ',`ЗАЩЁЛКИ · ${2-scene.bridge.seals}/2`,'МОСТ ОСВЕЩЁН'][scene.bridge.stage]:tally;
    let display=bridgeGoal;
    if(scene.district>=5&&!scene.trial&&!scene.passage){
      const shards=scene.echoes.filter(id=>5+Math.floor(id/3)===scene.district).length;
      const shields=scene.players.filter(player=>player.ward).length;
      display+=' · ◈ '+shards+'/3'+(shields?' · Щит ×'+shields:'');
    }
    if(stats.textContent!==display)stats.textContent=display;
    mapButton.hidden=!scene.free||!!scene.trial;showChoices();speak();
  };
  const showMenu=()=>{scene=null;rebinding=null;channel.stop();subtitle.hidden=true;audio.stopVoice();lastLine='';showChoices();clear();shell.hidden=true;menu.hidden=false;launcher.focus();};
  const showSetup=()=>{channel.stop();lastLine='';scene=null;clear();showChoices();shell.dataset.screen='setup';setup.hidden=false;canvas.hidden=true;touchControls.hidden=true;mapButton.hidden=true;bindings.hidden=true;wardrobe.hidden=true;trials.hidden=true;title.textContent='Город, который погас';modeLabel.textContent='НОЧНАЯ СМЕНА / 3D';stats.textContent='';hint.textContent='Девять районов · один или два игрока';resume.hidden=!read();showKeys();voiceLabel();find('night-solo').focus();};
  function makeControls(count){
    touchControls.replaceChildren();
    for(let index=0;index<count;index++){
      const group=document.createElement('div');group.setAttribute('role','group');group.setAttribute('aria-label',`Управление: котик ${index+1}`);
      for(const [action,label] of Object.entries(NIGHT_BUTTONS)){
        const key=document.createElement('button');key.type='button';key.dataset.nightInput=action;key.textContent=({left:'←',right:'→',up:'↑',down:'↓',jump:'Прыг.',use:'Дейст.',attack:'Лапка',shoot:'Свет',dash:'Рывок'})[action];key.setAttribute('aria-label',`${index+1}P ${label}`);
        key.onpointerdown=event=>{event.preventDefault();key.setPointerCapture(event.pointerId);pointers[index].set(event.pointerId,action);queued[index].add(action);};
        for(const type of ['pointerup','pointercancel','lostpointercapture'])key.addEventListener(type,event=>pointers[index].delete(event.pointerId));
        key.onclick=event=>{if(event.detail===0)queued[index].add(action);};group.append(key);
      }
      touchControls.append(group);
    }
  }
  function begin(count,checkpoint,course){
    clear();voiceArmed=true;scene=course===undefined?newNight(count,checkpoint):newNightTrial(count,course);scene.costumes=looks;shell.dataset.screen='play';setup.hidden=true;canvas.hidden=false;touchControls.hidden=false;makeControls(scene.players.length);sync();store();canvas.focus();
  }
  function showTrials(){
    wardrobe.hidden=true;bindings.hidden=true;rebinding=null;trials.hidden=false;trials.replaceChildren();
    const countSelect=document.createElement('div');countSelect.className='panel-actions';
    for(const count of [1,2]){const button=actionButton(count===1?'Заезд соло':'Заезд вдвоём',()=>{trialCount=count;showTrials();trials.querySelectorAll('button')[count-1].focus();});button.setAttribute('aria-pressed',String(trialCount===count));countSelect.append(button);}
    trials.append(countSelect);
    const grid=document.createElement('div');grid.className='night-trial-grid';
    NIGHT_TRIALS.forEach((course,district)=>{
      const best=records[recordId(district,trialCount)], button=actionButton(course.label,()=>begin(trialCount,undefined,district));
      const clock=document.createElement('small');clock.textContent=Number.isFinite(best)?`Рекорд ${timeText(best)}`:`Золото · ${course.target} с`;button.append(clock);grid.append(button);
    });trials.append(grid);
  }
  launcher.onclick=()=>{
    try{renderer??=makeNightRenderer(canvas);}catch{renderer=null;}
    if(!renderer){status.textContent='3D недоступно: браузер не запустил WebGL 2. Классическая игра по-прежнему доступна.';return;}
    status.textContent='';menu.hidden=true;shell.hidden=false;showSetup();
  };
  find('night-solo').onclick=()=>begin(1);
  find('night-coop').onclick=()=>begin(2);
  resume.onclick=()=>{const saved=read();if(saved)begin(saved.count,saved);};
  find('night-back').onclick=showMenu;
  find('night-race').onclick=()=>{if(trials.hidden)showTrials();else trials.hidden=true;};
  voiceButton.onclick=()=>{channel.stop();voiceArmed=true;voiceMode=({cartoon:'speech',speech:'off',off:'cartoon'})[voiceMode];audio.stopVoice();saveProfile();voiceLabel();speak(true);};
  find('night-repeat').onclick=()=>{voiceArmed=true;if(voiceMode==='off'){voiceMode='cartoon';saveProfile();}voiceLabel();speak(true);};
  window.speechSynthesis?.addEventListener('voiceschanged',()=>{voiceLabel();speak();});
  find('night-dress').onclick=()=>{
    if(!wardrobe.hidden){wardrobe.hidden=true;return;}
    trials.hidden=true;bindings.hidden=true;rebinding=null;wardrobe.hidden=false;wardrobe.replaceChildren();
    for(let player=0;player<2;player++){
      const section=document.createElement('section'), label=document.createElement('h3'), grid=document.createElement('div');label.textContent=`Гардероб · Котик ${player+1}`;grid.className='night-look-grid';section.append(label,grid);
      NIGHT_COSTUMES.forEach((costume,look)=>{
        const button=actionButton(costume.name,()=>{looks[player]=look;saveProfile();Array.from(grid.children).forEach((item,index)=>item.setAttribute('aria-pressed',String(index===look)));});
        const portrait=document.createElement('span');portrait.className='night-look-cat';portrait.dataset.style=costume.style;portrait.setAttribute('aria-hidden','true');
        const paint=rgb=>`rgb(${rgb.map(value=>Math.round(value*255)).join(' ')})`;
        portrait.style.setProperty('--coat',paint(costume.coat));portrait.style.setProperty('--trim',paint(costume.trim));
        if(costume.info){
          const power=document.createElement('small');
          power.textContent=costume.info;
          button.title=costume.info;
          button.append(power);
        }
        button.prepend(portrait);button.setAttribute('aria-pressed',String(looks[player]===look));grid.append(button);
      });
      wardrobe.append(section);
    }
  };
  mapButton.onclick=()=>{if(scene?.free){scene.message='';scene.modal='map';sync();}};
  find('night-config').onclick=()=>{
    if(!bindings.hidden){bindings.hidden=true;rebinding=null;return;}
    trials.hidden=true;wardrobe.hidden=true;bindings.replaceChildren();bindings.hidden=false;
    keys.forEach((key,index)=>Object.entries(key).forEach(([action,code])=>{
      const button=actionButton(`${index+1}P · ${NIGHT_BUTTONS[action]}: ${nightKeyName(code)}`,()=>{rebinding={index,action,button};button.textContent='Нажмите свободную клавишу';});
      bindings.append(button);
    }));
  };
  canvas.addEventListener('webglcontextlost',()=>{renderer=null;showMenu();status.textContent='3D остановилось: потерян графический контекст. Перезагрузите страницу, чтобы продолжить с контрольной точки.';});
  document.addEventListener('keydown',event=>{
    if(shell.hidden)return;
    if(rebinding){
      event.preventDefault();const {index,action,button}=rebinding;
      if(event.code!=='Escape'){
        if(!nightKeyAllowed(event.code)||keys.some((key,player)=>Object.entries(key).some(([name,code])=>code===event.code&&(player!==index||name!==action)))){button.textContent='Клавиша занята или недоступна';return;}
        keys[index][action]=event.code;try{localStorage.setItem(NIGHT_KEY_SAVE,JSON.stringify(keys));}catch{}showKeys();
      }
      button.textContent=`${index+1}P · ${NIGHT_BUTTONS[action]}: ${nightKeyName(keys[index][action])}`;rebinding=null;return;
    }
    if(event.code==='Escape'){
      event.preventDefault();
      if(!scene){
        for(const [panel,trigger] of [[bindings,'night-config'],[wardrobe,'night-dress'],[trials,'night-race']]){
          if(panel.hidden)continue;
          panel.hidden=true;
          find(trigger).focus();
          return;
        }
      }
      if(scene?.modal==='map'){scene.modal=null;sync();}else showMenu();return;
    }
    if(!scene||scene.modal){
      navigateMenu(event,scene?choicePanel:shell,scene?options.querySelector('button'):find('night-solo'));
      return;
    }
    keys.forEach((key,index)=>{
      const action=Object.keys(key).find(name=>key[name]===event.code)||
        (scene.players.length===1&&Object.keys(nightArrows).find(name=>nightArrows[name]===event.code));
      if(!action||index>=scene.players.length)return;
      event.preventDefault();if(!held.has(event.code))queued[index].add(action);held.add(event.code);
    });
  });
  document.addEventListener('keyup',event=>held.delete(event.code));
  window.addEventListener('blur',clear);
  return {active:()=>!shell.hidden,track:()=>{
    if(!scene)return 'menu';
    if(scene.trial)return scene.trial.finished?'victory':'pop';
    if(scene.free||scene.district===0&&scene.progress===7)return 'victory';
    if(scene.district===0&&scene.progress===6)return 'heavy';
    if(scene.boss?.hp)return scene.boss.phase===2?'phase':'heavy';
    if(scene.district===7||scene.district===1&&scene.metro.stage===1)return 'heavy';
    return [1,3,6,8].includes(scene.district)?'eerie':'pop';
  },tick(delta){
    const assigned=assignPads(readPads(navigator),slots);slots=assigned.map(pad=>pad?.index??null);
    const pads=(scene?.players.length===2?assigned:[assigned.find(Boolean)]).map(mapPad);
    const first=pads[0], prior=previous[0];
    if(!scene||scene.modal){
      const buttons=scene?[...options.querySelectorAll('button')]:[...setup.querySelectorAll('button:not([hidden])')].filter(button=>button.offsetParent).concat(find('night-back'));
      const selected=buttons.indexOf(document.activeElement);
      if((first.down&&!prior.down)||(first.right&&!prior.right))buttons[(selected+1)%buttons.length].focus();
      if((first.up&&!prior.up)||(first.left&&!prior.left))buttons[(selected+buttons.length-1)%buttons.length].focus();
      if(first.jump&&!prior.jump)(buttons[selected]||buttons[0]).click();
      if(first.use&&!prior.use){if(scene?.modal==='map'){scene.modal=null;sync();}else if(!scene)showMenu();}
    }else if(first.pause&&!prior.pause){showMenu();}
    else if(delta>0){
      const inputs=scene.players.map((_,index)=>Object.fromEntries([...Object.keys(NIGHT_BUTTONS),'holdUse'].map(action=>{
        if(action==='holdUse')return [action,Boolean(pads[index]?.use||held.has(keys[index].use)||Array.from(pointers[index].values()).includes('use'))];
        if(action==='shoot')return [action,Boolean(pads[index]?.special||queued[index].has(action)||held.has(keys[index].shoot)||Array.from(pointers[index].values()).includes(action))];
        const momentary=['jump','use','attack','dash'].includes(action),pad=pads[index]?.[action]&&(!momentary||!previous[index]?.[action]);
        const arrow=scene.players.length===1&&held.has(nightArrows[action])&&!Object.values(keys[index]).includes(nightArrows[action]);
        return [action,pad||queued[index].has(action)||!momentary&&(arrow||held.has(keys[index][action])||Array.from(pointers[index].values()).includes(action))];
      })));
      const marketActive=scene.district===0&&!scene.free;
      const oldProgress=scene.progress,oldBeam=scene.market.beam;
      const slices=Math.ceil(delta*120);
      for(let slice=0;slice<slices;slice++){
        if(stepNight(scene,inputs,delta/slices)){if(scene.trial?.finished)storeRecord();else store();break;}
        inputs.forEach(input=>{input.jump=false;input.use=false;input.attack=false;input.dash=false;});
      }
      if(marketActive&&scene.district===0){
        if(scene.progress!==oldProgress)audio.play(['','pickup','gate','checkpoint','found','bellLow','bellHigh','victory'][scene.progress]);
        else if(scene.market.beam&&!oldBeam)audio.play('signal');
      }
      if(!scene.costumes)scene.costumes=looks;
      if(scene.heardGrowl){audio.play('inhale');scene.heardGrowl=false;}
      if(scene.heardBump){audio.play('hurt');scene.heardBump=false;}
      if(scene.heardShot){audio.play('magic');scene.heardShot=false;}
      if(scene.heardHit){audio.play('hit');scene.heardHit=false;}
      if(scene.heardDash){audio.play('dash');scene.heardDash=false;}
      if(scene.heardSpark){audio.play('coin');scene.heardSpark=false;}
      queued.forEach(set=>set.clear());sync();renderer(scene);
    }
    previous=pads;
  }};
}
