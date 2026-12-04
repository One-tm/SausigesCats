import {NIGHT_DISTRICTS,newNight,nightCanExit,nightCheckpoint,nightChoose,nightHint,stepNight} from './chapter3d.js';
import {NIGHT_MYSTERY,NIGHT_CACHES} from './night-campaign.js';
import {makeNightRenderer} from './night-render.js';
import {assignPads,mapPad,readPads} from './gamepad.js';

const NIGHT_SAVE='sausage-cats-night-v1';
const NIGHT_KEY_SAVE='sausage-cats-night-keys-v1';
const NIGHT_KEYS=[{left:'KeyA',right:'KeyD',up:'KeyW',down:'KeyS',jump:'KeyF',use:'KeyG',attack:'KeyH'},{left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',jump:'KeyK',use:'KeyL',attack:'KeyJ'}];
const NIGHT_BUTTONS={left:'Влево',right:'Вправо',up:'В глубину',down:'К камере',jump:'Прыжок',use:'Действие',attack:'Лапка'};
const nightKeyName=code=>({ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Space:'Пробел'}[code]||code.replace(/^Key|^Digit/,''));
const nightKeyAllowed=code=>/^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Space)$/.test(code);

export function wireNight(){
  const find=id=>document.getElementById(id), menu=find('menu'), shell=find('night'), canvas=find('night-world'), launcher=find('night-launch');
  const setup=find('night-setup'), title=find('night-title'), hint=find('night-hint'), touchControls=find('night-touch'), status=find('night-status'), resume=find('night-resume');
  const choicePanel=find('night-choice'), options=find('night-options'), mapButton=find('night-map'), bindings=find('night-bindings');
  const held=new Set(), queued=[new Set(),new Set()], pointers=[new Map(),new Map()];
  let renderer,scene,slots=[null,null],previous=[{},{}],panelId='',rebinding=null;
  let keys=NIGHT_KEYS.map(key=>({...key}));
  try{
    const saved=JSON.parse(localStorage.getItem(NIGHT_KEY_SAVE));
    const codes=keys.flatMap((key,index)=>Object.keys(key).map(action=>saved?.[index]?.[action]));
    if(codes.every(code=>typeof code==='string'&&nightKeyAllowed(code))&&new Set(codes).size===codes.length)keys=saved;
  }catch{}
  const read=()=>{try{return JSON.parse(localStorage.getItem(NIGHT_SAVE))||null;}catch{return null;}};
  const store=()=>{try{localStorage.setItem(NIGHT_SAVE,JSON.stringify({...nightCheckpoint(scene),count:scene.players.length}));}catch{}};
  const clear=()=>{held.clear();queued.forEach(set=>set.clear());pointers.forEach(map=>map.clear());};
  const showKeys=()=>{find('night-keyline').textContent=keys.map((key,index)=>`${index+1}P: ${[key.left,key.right,key.up,key.down].map(nightKeyName).join('/')} · ${nightKeyName(key.jump)} прыжок · ${nightKeyName(key.use)} действие · ${nightKeyName(key.attack)} лапка`).join(' | ')+' | Геймпад: A / B / X';};
  const actionButton=(label,select)=>{const button=document.createElement('button');button.type='button';button.className='action-button';button.textContent=label;button.onclick=select;return button;};
  function showChoices(){
    const id=scene?.modal?`${scene.modal}:${scene.theory}`:'';
    if(id===panelId)return;
    clear();panelId=id;choicePanel.hidden=!id;options.replaceChildren();
    if(!id){if(scene)canvas.focus();return;}
    const choice=scene.modal, museum=NIGHT_MYSTERY[scene.theory];
    find('night-question').textContent=choice==='museum'?museum.question:choice==='ending'?'Что делать с накопленным светом?':'Карта ночного города';
    const entries=choice==='museum'?museum.answers.map((text,index)=>[text,index]):choice==='ending'?[['Вернуть свет городу','restore'],['Отключить насос и дождаться рассвета','dawn']]:NIGHT_DISTRICTS.map((district,index)=>[district.name,index]);
    for(const [text,value] of entries)options.append(actionButton(text,()=>{if(nightChoose(scene,value))store();sync();}));
    if(choice==='map'&&scene.secrets.length){
      const notes=document.createElement('details'), summary=document.createElement('summary');summary.textContent=`Записки Хранителя: ${scene.secrets.length} из ${NIGHT_CACHES.length}`;notes.append(summary);
      for(const index of scene.secrets){const note=document.createElement('p');note.textContent=NIGHT_CACHES[index].text;notes.append(note);}
      options.append(notes);
    }
    if(choice==='map')options.append(actionButton('Закрыть карту',()=>{scene.modal=null;sync();}));
    options.querySelector('button').focus();
  }
  const sync=()=>{
    const district=NIGHT_DISTRICTS[scene.district];
    const heading=`${district.name} · ${scene.free?'Свободный город':district.mode==='depth'?'Свободное 3D':'Вид сбоку'}`;
    if(title.textContent!==heading)title.textContent=heading;
    const exit=scene.players.length===2?' Оба котика должны подойти к выходу; действие нажимает один.':'';
    const text=nightHint(scene)+(scene.players.length===2&&!scene.free&&nightCanExit(scene)?exit:'');
    if(hint.textContent!==text)hint.textContent=text;
    shell.dataset.mode=district.mode;
    mapButton.hidden=!scene.free;showChoices();
  };
  const showMenu=()=>{scene=null;rebinding=null;showChoices();clear();shell.hidden=true;menu.hidden=false;launcher.focus();};
  const showSetup=()=>{scene=null;clear();setup.hidden=false;canvas.hidden=true;touchControls.hidden=true;mapButton.hidden=true;bindings.hidden=true;title.textContent='Город, который погас';hint.textContent='Девять районов · один или два игрока';resume.hidden=!read();showKeys();find('night-solo').focus();};
  function makeControls(count){
    touchControls.replaceChildren();
    for(let index=0;index<count;index++){
      const group=document.createElement('div');group.setAttribute('role','group');group.setAttribute('aria-label',`Управление: котик ${index+1}`);
      for(const [action,label] of Object.entries(NIGHT_BUTTONS)){
        const key=document.createElement('button');key.type='button';key.dataset.nightInput=action;key.textContent=({left:'←',right:'→',up:'↑',down:'↓',jump:'Прыг.',use:'Дейст.',attack:'Лапка'})[action];key.setAttribute('aria-label',`${index+1}P ${label}`);
        key.onpointerdown=event=>{event.preventDefault();key.setPointerCapture(event.pointerId);pointers[index].set(event.pointerId,action);queued[index].add(action);};
        for(const type of ['pointerup','pointercancel','lostpointercapture'])key.addEventListener(type,event=>pointers[index].delete(event.pointerId));
        key.onclick=event=>{if(event.detail===0)queued[index].add(action);};group.append(key);
      }
      touchControls.append(group);
    }
  }
  function begin(count,checkpoint){
    clear();scene=newNight(count,checkpoint);setup.hidden=true;canvas.hidden=false;touchControls.hidden=false;makeControls(scene.players.length);sync();store();canvas.focus();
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
  mapButton.onclick=()=>{if(scene?.free){scene.message='';scene.modal='map';sync();}};
  find('night-config').onclick=()=>{
    if(!bindings.hidden){bindings.hidden=true;rebinding=null;return;}
    bindings.replaceChildren();bindings.hidden=false;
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
      if(scene?.modal==='map'){scene.modal=null;sync();}else showMenu();return;
    }
    if(!scene||scene.modal)return;
    keys.forEach((key,index)=>{
      const action=Object.keys(key).find(name=>key[name]===event.code);if(!action||index>=scene.players.length)return;
      event.preventDefault();if(!held.has(event.code))queued[index].add(action);held.add(event.code);
    });
  });
  document.addEventListener('keyup',event=>held.delete(event.code));
  window.addEventListener('blur',clear);
  return {active:()=>!shell.hidden,track:()=>{
    if(!scene)return 'menu';
    if(scene.free)return 'victory';
    if(scene.boss?.hp)return scene.boss.phase===2?'phase':'heavy';
    if(scene.district===7)return 'heavy';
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
      const inputs=scene.players.map((_,index)=>Object.fromEntries(Object.keys(NIGHT_BUTTONS).map(action=>{
        const momentary=['jump','use','attack'].includes(action),pad=pads[index]?.[action]&&(!momentary||!previous[index]?.[action]);
        return [action,pad||queued[index].has(action)||!momentary&&(held.has(keys[index][action])||Array.from(pointers[index].values()).includes(action))];
      })));
      const slices=Math.ceil(delta*120);
      for(let slice=0;slice<slices;slice++){
        if(stepNight(scene,inputs,delta/slices)){store();break;}
        inputs.forEach(input=>{input.jump=false;input.use=false;input.attack=false;});
      }
      queued.forEach(set=>set.clear());sync();renderer(scene);
    }
    previous=pads;
  }};
}
