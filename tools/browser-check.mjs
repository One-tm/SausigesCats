import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {GAME_VERSION} from '../src/version.js';
import {GEAR,LEVELS} from '../src/data.js';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined});
const url=process.env.GAME_URL||'http://127.0.0.1:4173/';
await mkdir('docs/screenshots',{recursive:true});
const errors=[];
const listen=page=>{page.on('pageerror',error=>errors.push(error.message));page.on('response',response=>{if(response.status()>=400&&!response.url().endsWith('favicon.ico'))errors.push(response.url());});};
async function checkMenus(){
  const expected=`Версия ${GAME_VERSION}`;
  const page=await browser.newPage({viewport:{width:1440,height:900}});listen(page);
  await page.goto(url);
  assert.equal(await page.locator('#game-version').innerText(),expected);
  await page.screenshot({path:'docs/screenshots/menu.png',animations:'disabled'});
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});listen(mobile);await mobile.goto(url);
  const version=mobile.locator('#game-version');
  assert.equal(await version.innerText(),expected);
  const labelBounds=await mobile.locator('.footer-meta > :first-child').boundingBox(),versionBounds=await version.boundingBox();
  assert.ok(versionBounds.y>=labelBounds.y+labelBounds.height&&versionBounds.x+versionBounds.width<=390);
  await mobile.screenshot({path:'docs/screenshots/mobile-menu.png',animations:'disabled',fullPage:true});
  const offline=await browser.newPage();listen(offline);await offline.context().setOffline(true);await offline.goto(pathToFileURL(resolve('dist/index.html')).href);
  assert.equal(await offline.locator('#game-version').innerText(),expected);
  await offline.close();
  return {page,mobile};
}
async function checkKeyboardMenus(page){
  const press=key=>page.keyboard.press(key);
  const reach=async selector=>{
    for(let i=0;i<36;i++){
      if(await page.locator(selector+':focus').count())return;
      await press('ArrowRight');
    }
    assert.fail('Unreachable control '+selector);
  };
  const fits=async selector=>{
    for(const [width,height] of [[1280,720],[1024,600],[390,844],[320,568],[844,390],[568,320]]){
      await page.setViewportSize({width,height});
      const overflow=await page.locator(selector).evaluate(node=>Math.max(
        node.scrollWidth-node.clientWidth,node.scrollHeight-node.clientHeight,
        node.getBoundingClientRect().bottom-innerHeight
      ));
      assert.ok(overflow<=1,`${selector} at ${width}×${height} overflows by ${overflow}px`);
    }
    await page.setViewportSize({width:1280,height:720});
  };
  for(const name of ['settings','controls','skins','gear']){
    await reach('[data-panel='+name+']');
    await press('Enter');
    await fits('#dialog');
    if(name==='settings'){
      const slider=page.getByRole('slider').first();
      const before=Number(await slider.inputValue());
      await press('ArrowLeft');
      assert.equal(Number(await slider.inputValue()),before-1);
      await press('ArrowDown');
      assert.equal(await page.locator('input:focus').count(),1);
    }
    if(name==='skins'){
      await press('ArrowRight');
      await press('Enter');
      await reach('.skin');
      await press('Enter');
      assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('sausage-cats-v1')).skins[1]),12);
    }
    if(name==='gear'){
      assert.equal(await page.locator('.gear-row').count(),Object.keys(GEAR).length);
      await reach('[data-equip=bolt][data-player="1"]');
      await press('Enter');
      assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('sausage-cats-v1')).gear[1].weapon),'bolt');
      await page.locator('[data-equip=fan][data-player="0"]').click();
      await page.locator('[data-equip=fan][data-player="0"]').click();
      assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('sausage-cats-v1')).gear),[{}, {weapon:'bolt'}]);
    }
    await press('Escape');
    await page.locator('#dialog').waitFor({state:'hidden'});
  }
  await reach('#night-launch');
  await press('Enter');
  for(const name of ['dress','config']){
    await reach('#night-'+name);
    await press('Enter');
    await fits('#night-setup');
    if(name==='dress'){
      await reach('.night-look-grid button');
      await press('ArrowRight');
      await press('Enter');
      assert.equal(await page.locator('.night-look-grid button:focus').getAttribute('aria-pressed'),'true');
    }
    await press('Escape');
    assert.equal(await page.locator('#night-'+name+':focus').count(),1);
  }
  await press('Escape');
  await reach('[data-action=coop]');
  await press('Enter');
  await fits('#hud');
  assert.deepEqual(errors,[]);
  console.log('2D and 3D keyboard menus, settings, wardrobes and co-op HUD passed.');
}
async function checkPowers(page){
  await page.getByRole('button',{name:'Скины',exact:true}).click();
  await page.locator('.skin').filter({hasText:'Грозовой кот'}).click();
  await page.getByRole('button',{name:'Игрок 2'}).click();
  await page.locator('.skin').filter({hasText:'Лунная рысь'}).click();
  await page.screenshot({path:'docs/screenshots/skins.png'});
  await page.reload();
  await page.clock.install();
  await page.getByRole('button',{name:'Играть вдвоём'}).click();
  await page.keyboard.down('d');
  await page.clock.runFor(860);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('g');
  await page.keyboard.press('l');
  await page.clock.runFor(145);
  assert.match(await page.locator('#tips').innerText(),/Громовой разряд.*×3.*Лунный веер/);
  await page.screenshot({path:'docs/screenshots/powers-2d.png'});
  await page.keyboard.up('d');
  await page.reload();
  await page.locator('#night-launch').click();
  await page.locator('#night-dress').click();
  await page.getByRole('button',{name:/Грозовой кот/}).first().click();
  await page.getByRole('button',{name:/Лунная рысь/}).last().click();
  await page.screenshot({path:'docs/screenshots/night-wardrobe.png'});
  await page.reload();
  await page.locator('#night-launch').click();
  await page.locator('#night-coop').click();
  await page.keyboard.down('d');
  await page.clock.runFor(960);
  await page.keyboard.press('k');
  await page.keyboard.down('t');
  await page.keyboard.down('o');
  await page.clock.runFor(130);
  await page.screenshot({path:'docs/screenshots/powers-3d.png'});
  assert.deepEqual(errors,[]);
  console.log('Both new heroes selected and played in 2D and 3D.');
}
async function checkChapters(){
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  listen(page);
  await page.goto(url);
  const run={index:2,count:1,checkpoint:true,snacks:128};
  await page.evaluate(run=>localStorage.setItem('sausage-cats-v1',JSON.stringify({version:1,run})),run);
  await page.reload();
  const click=name=>page.getByRole('button',{name,exact:true}).click();
  await click('Выбор уровня');
  await page.screenshot({path:'docs/screenshots/chapters.png',animations:'disabled'});
  await click('Операции · 11');
  await page.locator('.chapter-card').first().getByRole('button',{name:'Одному'}).click();
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(300);
  assert.match(await page.locator('#objective').innerText(),/сигнал/);
  await page.screenshot({path:'docs/screenshots/operation.png'});
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').getByRole('button',{name:'Выбор уровня'}).click();
  await click('Аркада · 11');
  const tracks=page.locator('.chapter-card');
  assert.equal(await tracks.count(),11);
  await page.screenshot({path:'docs/screenshots/arcade-list.png',animations:'disabled'});
  await tracks.first().getByRole('button',{name:'Одному'}).click();
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(620);
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(305);
  await page.keyboard.press('ArrowUp');
  await page.keyboard.down('g');
  await page.waitForTimeout(900);
  await page.keyboard.up('g');
  await page.keyboard.up('ArrowRight');
  await page.screenshot({path:'docs/screenshots/arcade.png'});
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').getByRole('button',{name:'Выбор уровня'}).click();
  await tracks.last().getByRole('button',{name:'Вдвоём'}).click();
  assert.match(await page.locator('#stats').innerText(),/2P/);
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').getByRole('button',{name:'Выбор уровня'}).click();
  await click('Сюжет · 9');
  for(const [index,level] of LEVELS.entries()){
    const card=page.locator('.chapter-card').filter({hasText:level.name});
    await card.getByRole('button',{name:index%2?'Вдвоём':'Одному'}).click();
    assert.equal(await page.locator('#place').innerText(),level.name);
    assert.match(await page.locator('#stats').innerText(),/· [01] 🥓/);
    await page.keyboard.press('Escape');
    await click('Уровень сначала');
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').getByRole('button',{name:'Выбор уровня'}).click();
  }
  await page.keyboard.press('Escape');
  await page.reload();
  await page.getByRole('button',{name:'Продолжить'}).click();
  assert.match(await page.locator('#stats').innerText(),/128 🥓/);
  assert.equal(await page.locator('#place').innerText(),LEVELS[2].name);
  await page.close();
  assert.deepEqual(errors,[]);
  console.log('All chapter starts, retries and campaign resume passed.');
}
async function checkGameplay(page,mobile){
  await page.clock.install();
  assert.ok(await page.getByRole('button',{name:'Город после приключения'}).isDisabled());
  await page.getByRole('button',{name:'Скины',exact:true}).click();assert.equal(await page.locator('.skin').count(),14);await page.screenshot({path:'docs/screenshots/skins.png'});
  await page.getByRole('button',{name:'Закрыть'}).click();await page.getByRole('button',{name:'Играть вдвоём'}).click();
  assert.match(await page.locator('#toast').innerText(),/Мой дедушка не вернулся/);
  await page.keyboard.press('i');
  assert.ok(await page.locator('.log-entry').getByText('Три короткие вспышки').isVisible());
  assert.equal(await page.locator('.log-entry').count(),1);
  await page.keyboard.press('Escape');
  await page.screenshot({path:'docs/screenshots/night-shift-2d.png'});
  await page.keyboard.down('d');await page.keyboard.down('ArrowRight');await page.clock.runFor(500);await page.keyboard.up('d');await page.keyboard.up('ArrowRight');
  assert.match(await page.locator('#stats').innerText(),/2P.*2 🥓/);
  await page.keyboard.press('w');await page.keyboard.press('ArrowUp');await page.clock.runFor(160);await page.screenshot({path:'docs/screenshots/coop.png'});
  await page.reload();await page.getByRole('button',{name:'Продолжить'}).click();assert.match(await page.locator('#stats').innerText(),/1P.+2P/);
  await page.keyboard.press('Escape');await page.getByRole('button',{name:'Настройки'}).click();assert.equal(await page.getByRole('slider').count(),2);
  await mobile.clock.install();await mobile.getByRole('button',{name:'Новая игра'}).tap();assert.ok(await mobile.getByRole('button',{name:'1P Магия'}).isVisible());
  const touch=await mobile.context().newCDPSession(mobile), area=await mobile.getByRole('button',{name:'1P Вправо'}).boundingBox();
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:area.x+area.width/2,y:area.y+area.height/2}]});await mobile.clock.runFor(440);
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.match(await mobile.locator('#stats').innerText(),/[1-9] 🥓/);
  await mobile.screenshot({path:'docs/screenshots/mobile-play.png'});
  const controller=await browser.newPage({viewport:{width:1150,height:710}});listen(controller);
  await controller.addInitScript(()=>{window.pads=[0,1].map(index=>({index,connected:true,mapping:'standard',axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false}))}));Object.defineProperty(navigator,'getGamepads',{value:()=>window.pads});});
  await controller.goto(url);await controller.clock.install();await controller.getByRole('button',{name:'Играть вдвоём'}).click();
  await controller.evaluate(()=>window.pads.forEach(pad=>{pad.axes[0]=.8;}));await controller.clock.runFor(540);
  await controller.evaluate(()=>window.pads.forEach(pad=>{pad.axes[0]=0;}));assert.match(await controller.locator('#stats').innerText(),/[2-5] 🥓/);
  await controller.evaluate(()=>{window.pads[0].buttons[8].pressed=true;});await controller.clock.runFor(34);assert.ok(await controller.getByRole('heading',{name:'Досье расследования'}).isVisible());
  await controller.evaluate(()=>{window.pads[0].buttons[8].pressed=false;window.pads[0].buttons[1].pressed=true;});await controller.clock.runFor(34);assert.ok(!await controller.locator('dialog').isVisible());
  const park=await browser.newPage({viewport:{width:1280,height:780}});listen(park);await park.clock.install({time:new Date('2026-12-06T00:00:00Z')});
  await park.clock.pauseAt(new Date('2026-12-06T00:00:01Z'));await park.goto(url);
  await park.getByRole('button',{name:'Новая игра'}).click();
  const walk=async ms=>{await park.keyboard.down('d');await park.clock.runFor(ms);await park.keyboard.up('d');};
  async function climb(key,ms){
    await park.keyboard.down(key);
    await park.keyboard.press('w');await park.clock.runFor(250);
    await park.keyboard.press('w');await park.clock.runFor(ms-250);
    await park.keyboard.up(key);await park.clock.runFor(1300-ms);
  }
  await walk(370);await climb('d',540);
  await park.keyboard.press('w');await park.clock.runFor(280);
  await park.keyboard.press('w');await park.clock.runFor(1100);
  assert.deepEqual(await park.evaluate(()=>JSON.parse(localStorage.getItem('sausage-cats-v1')).artifacts),[0]);
  await walk(315);await park.clock.runFor(480);
  await park.keyboard.press('s');await park.clock.runFor(50);
  await park.getByRole('button',{name:'скамейка',exact:true}).click();assert.match(await park.getByRole('dialog').getByRole('status').innerText(),/не объясняет/);
  await park.getByRole('button',{name:'дерево у фонаря',exact:true}).click();await park.getByRole('button',{name:'Вернуться к поискам'}).click();
  await park.clock.runFor(300);
  await climb('a',315);await climb('d',705);await climb('d',720);
  assert.match(await park.locator('#objective').innerText(),/Фонарь горит/);
  await park.screenshot({path:'docs/screenshots/canopy.png'});
  await walk(380);await park.clock.runFor(720);
  await park.keyboard.press('f');await park.clock.runFor(60);await park.keyboard.press('s');await park.clock.runFor(60);assert.equal(await park.locator('#place').innerText(),'Корни фонарного дерева');
  await park.screenshot({path:'docs/screenshots/secret-park.png'});
  await park.evaluate(()=>localStorage.setItem('sausage-cats-v1',JSON.stringify({version:1,run:{count:1,index:0,checkpoint:true}})));
  await park.reload();await park.getByRole('button',{name:'Продолжить'}).click();await park.clock.runFor(80);
  await park.keyboard.press('i');
  await park.getByRole('button',{name:'Ответить по рации'}).click();
  await park.screenshot({path:'docs/screenshots/episode.png'});
  await park.keyboard.press('Enter');
  await park.getByRole('button',{name:'Дальше'}).click();
  assert.equal(await park.evaluate(()=>JSON.parse(localStorage.getItem('sausage-cats-v1')).decisions[0]),0);
  await park.clock.runFor(80);
  await walk(950);
  for(const [index,distance] of [140,185,190,176,252,218].entries()){
    await park.keyboard.press('w');
    await walk(250);
    await park.keyboard.press('w');
    await walk(Math.round(distance/262*1000)-250);
    await park.clock.runFor(1320-Math.round(distance/262*1000));
    if(index===1){
      await park.screenshot({path:'docs/screenshots/park-circuit.png'});
      assert.match(await park.locator('#objective').innerText(),/гнездо · 1\/3/);
    }
  }
  assert.match(await park.locator('#objective').innerText(),/Путь открыт/);
  await walk(560);
  const lanterns=()=>park.evaluate(()=>JSON.parse(localStorage.getItem('sausage-cats-v1')).run.lit);
  assert.deepEqual(await lanterns(),[]);
  await walk(1160);
  await park.keyboard.down('f');
  await park.clock.runFor(450);
  await park.keyboard.up('f');
  assert.deepEqual(await lanterns(),[0]);
  await park.reload();
  await park.getByRole('button',{name:'Продолжить'}).click();
  await park.clock.runFor(90);
  assert.match(await park.locator('#objective').innerText(),/аллея · 1\/3/);
  await walk(1520);
  await park.keyboard.press('w');
  await walk(1740);
  await park.screenshot({path:'docs/screenshots/park-lanterns.png'});
  await walk(790);
  assert.deepEqual(await lanterns(),[0,1]);
  await park.keyboard.press('w');
  await walk(280);
  await park.keyboard.press('w');
  await walk(1810);
  await park.clock.runFor(250);
  for(let turn=0;turn<3;turn++){
    await park.keyboard.press('s');
    await park.clock.runFor(290);
  }
  assert.deepEqual(await lanterns(),[0,1,2]);
  await walk(1820);
  assert.equal(await park.evaluate(()=>JSON.parse(localStorage.getItem('sausage-cats-v1')).run.arena),true);
  for(const [index,name] of [[3,'Приёмная шахта'],[5,'Пожарная лестница']]){
    await park.evaluate(i=>localStorage.setItem('sausage-cats-v1',JSON.stringify({version:1,run:{count:1,index:i,checkpoint:true}})),index);
    await park.reload();await park.getByRole('button',{name:'Продолжить'}).click();await park.clock.runFor(90);
    await walk(726);await park.keyboard.press('s');await park.clock.runFor(300);
    assert.equal(await park.locator('#place').innerText(),name);
    assert.ok(await park.evaluate(()=>JSON.parse(localStorage.getItem('sausage-cats-v1')).run.vertical));
  }
  await park.evaluate(()=>localStorage.setItem('sausage-cats-v1',JSON.stringify({version:1,run:{count:1,index:3,checkpoint:true,vertical:{section:'intake',flag:true}}})));
  await park.reload();await park.getByRole('button',{name:'Продолжить'}).click();await park.clock.runFor(300);
  await park.screenshot({path:'docs/screenshots/sewer-descent-2d.png'});
  await walk(240);await park.clock.runFor(500);
  await park.keyboard.down('a');await park.clock.runFor(308);await park.keyboard.up('a');
  await park.keyboard.press('s');await park.clock.runFor(100);
  assert.equal(await park.locator('#place').innerText(),'Водосброс');
  const savedCircuit=await park.evaluate(()=>localStorage.getItem('sausage-cats-v1'));
  await park.reload();await park.getByRole('button',{name:'Вертикальные уровни'}).click();
  const tower=park.locator('.case-card').filter({hasText:'Подъём на небоскрёб'});
  await tower.getByRole('button',{name:'Играть вдвоём'}).click();await park.clock.runFor(100);
  assert.match(await park.locator('#stats').innerText(),/1P.+2P/);
  assert.equal(await park.evaluate(()=>localStorage.getItem('sausage-cats-v1')),savedCircuit);
  await park.evaluate(()=>localStorage.setItem('sausage-cats-v1',JSON.stringify({version:1,run:{count:1,index:5,checkpoint:true,vertical:{section:'scaffold',flag:true}}})));
  await park.reload();await park.getByRole('button',{name:'Продолжить'}).click();await park.clock.runFor(100);
  assert.equal(await park.locator('#place').innerText(),'Наружные леса');
  await park.screenshot({path:'docs/screenshots/rooftop-climb-2d.png'});
  const metro=await browser.newPage({viewport:{width:1280,height:780}});listen(metro);await metro.goto(url);
  await metro.evaluate(()=>localStorage.setItem('sausage-cats-v1',JSON.stringify({version:1,run:{count:1,index:1,checkpoint:false}})));
  await metro.reload();await metro.clock.install();await metro.getByRole('button',{name:'Продолжить'}).click();
  await metro.keyboard.down('d');await metro.clock.runFor(1510);await metro.keyboard.up('d');await metro.clock.runFor(2200);
  assert.match(await metro.locator('#objective').innerText(),/крышам вагонов/);await metro.screenshot({path:'docs/screenshots/metro.png'});
  const museum=await browser.newPage();listen(museum);await museum.goto(url);await museum.evaluate(()=>localStorage.setItem('sausage-cats-v1',JSON.stringify({version:1,run:{count:1,index:6,checkpoint:true,arena:true}})));
  await museum.reload();await museum.clock.install();await museum.getByRole('button',{name:'Продолжить'}).click();
  const moveMuseum=async (key,ms)=>{await museum.keyboard.down(key);await museum.clock.runFor(ms);await museum.keyboard.up(key);};
  await moveMuseum('d',650);await museum.clock.runFor(1150);
  await museum.screenshot({path:'docs/screenshots/mosaic-2d.png'});
  for(const [index,key,ms] of [[0,'d',0],[1,'d',1490],[2,'a',745],[3,'a',380],[4,'d',760]]){
    if(ms)await moveMuseum(key,ms);
    for(let attempt=0;attempt<4;attempt++){
      await museum.keyboard.press('w');await museum.clock.runFor(1090);
      const objective=await museum.locator('#objective').innerText();
      if(objective.includes(index===4?'порталу':`${index+1}/5`))break;
      assert.ok(attempt<3,objective);
    }
  }
  await moveMuseum('d',1100);await museum.keyboard.press('s');await museum.clock.runFor(50);
  await museum.getByRole('button',{name:'Свет унесла река.',exact:false}).click();assert.match(await museum.getByRole('status').last().innerText(),/противоречит/);
  await museum.getByRole('button',{name:'Свет отвели по кабелю',exact:false}).click();await museum.keyboard.press('s');await museum.clock.runFor(310);await museum.keyboard.press('s');await museum.clock.runFor(40);assert.equal(await museum.locator('#place').innerText(),'Заброшенная фабрика');
  const final=await browser.newPage({viewport:{width:1366,height:768}});listen(final);
  await final.goto(url);await final.evaluate(()=>localStorage.setItem('sausage-cats-v1',JSON.stringify({version:1,run:{count:1,index:8,checkpoint:true,arena:true}})));
  await final.reload();await final.clock.install();await final.getByRole('button',{name:'Продолжить'}).click();
  await final.keyboard.down('d');await final.clock.runFor(870);await final.keyboard.up('d');
  await final.keyboard.down('g');
  let sawPhase=false;
  for(let attempt=0;attempt<220;attempt++){
    await final.clock.runFor(500);
    const objective=await final.locator('#objective').innerText();
    if(objective.includes('фаза 2')){sawPhase=true;await final.screenshot({path:'docs/screenshots/final.png'});break;}
  }
  await final.keyboard.up('g');assert.ok(sawPhase);
  await final.clock.runFor(1750);
  for(const [travel,progress] of [[0,'1/3'],[765,'2/3'],[700,null]]){
    if(travel){await final.keyboard.down('d');await final.clock.runFor(travel);await final.keyboard.up('d');}
    await final.keyboard.press('s');await final.clock.runFor(80);
    if(progress)assert.match(await final.locator('#objective').innerText(),new RegExp(progress));
  }
  assert.ok(await final.getByRole('heading',{name:'Город спасён!'}).isVisible());
  await final.getByRole('button',{name:'Отключить насос и ждать рассвета'}).click();assert.ok(await final.getByText('Хранитель находит киоск по голосу Маи',{exact:false}).isVisible());
  await final.getByRole('button',{name:'Исследовать вдвоём'}).click();await final.getByRole('button',{name:'Карта города'}).click();
  await final.getByRole('button',{name:'Крыши небоскрёбов'}).click();assert.equal(await final.locator('#place').innerText(),'Крыши небоскрёбов');
  await final.reload();assert.ok(await final.getByRole('button',{name:'Город после приключения'}).isEnabled());
  await final.evaluate(()=>localStorage.setItem('sausage-cats-v1',JSON.stringify({version:1,win:true,stations:[4,2,0]})));
  await final.reload();
  await final.getByRole('button',{name:'Город после приключения'}).click();
  await final.getByRole('button',{name:'Собрать общий эфир'}).click();
  for(const name of ['Центральный парк','Бруклинский мост','Таймс-сквер','Центральный парк']){
    await final.getByRole('button',{name,exact:true}).click();
  }
  assert.equal(await final.evaluate(()=>JSON.parse(localStorage.getItem('sausage-cats-v1')).ending),'chorus');
  await final.evaluate(()=>localStorage.setItem('sausage-cats-v1',JSON.stringify({version:1,secrets:[0,1,2,3,4,5,6]})));
  await final.reload();
  await final.getByRole('button',{name:'Секретки',exact:true}).click();
  await final.getByRole('button',{name:/Тайная линия/}).click();
  for(const solution of [[0,5,7],[2,4,11,13],[0,7,10,14,18,21]]){
    if(solution.length===4)await final.screenshot({path:'docs/screenshots/secret-line.png'});
    for(const tile of solution)await final.locator('.window-light').nth(tile).click();
    await final.getByRole('button',{name:'К схемам'}).click();
  }
  assert.ok(await final.evaluate(()=>JSON.parse(localStorage.getItem('sausage-cats-v1')).gearFound.includes('dawn')));
  const offline=await browser.newPage();listen(offline);await offline.context().setOffline(true);await offline.goto(pathToFileURL(resolve('dist/index.html')).href);
  await offline.evaluate(()=>{
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){
      window.storyClip=this;
      return play.call(this);
    };
  });
  await offline.getByRole('button',{name:'Новая игра'}).click();
  await offline.waitForFunction(()=>window.storyClip?.src.startsWith('data:audio/mpeg')&&window.storyClip.currentTime>0);
  assert.ok(await offline.locator('#world').isVisible());
  for(let index=0;index<9;index++){
    await offline.evaluate(index=>{
      const save=JSON.parse(localStorage.getItem('sausage-cats-v1'));
      save.run={count:2,index,checkpoint:true};
      localStorage.setItem('sausage-cats-v1',JSON.stringify(save));
    },index);
    await offline.reload();
    await offline.getByRole('button',{name:'Продолжить'}).click();
    await offline.keyboard.press('i');
    await offline.getByRole('button',{name:'Ответить по рации'}).click();
    const choice=index%2;
    await offline.locator('.plan').nth(choice).click();
    await offline.getByRole('button',{name:'Дальше'}).click();
    assert.equal(await offline.evaluate(index=>JSON.parse(localStorage.getItem('sausage-cats-v1')).decisions[index],index),choice);
  }
  assert.deepEqual(errors,[]);console.log('Browser smoke passed: keyboard co-op, persistence, settings, mobile touch, two simulated Xbox controllers, deduction, final fight and epilogue, city mode, offline; screenshots saved.');
}
async function walkPassage(page,count,distance,z1,z2,district){
  const two=count===2,right=two?['d','ArrowRight']:['d'];
  const hold=async(keys,ms)=>{
    if(!ms)return;
    for(const k of keys)await page.keyboard.down(k);
    await page.clock.runFor(Math.round(ms));
    for(const k of keys)await page.keyboard.up(k);
  };
  const depth=async delta=>hold(delta>0?(two?['s','ArrowDown']:['s']):(two?['w','ArrowUp']:['w']),Math.abs(delta)/4.8*1000);
  async function activate(second){
    const shoot=district===7||district===1&&second;
    if(shoot){
      await hold([second?'d':'a'],425);
      await hold([second?'a':'d'],35);
      await page.keyboard.press('t');
      await page.clock.runFor(220);
      await hold([second?'a':'d'],390);
    }else if(district===0||district===1){
      await page.keyboard.press(district===1?'h':second?'f':'g');
      await page.clock.runFor(second?940:65);
    }else if(district===5){
      await page.keyboard.press('r');
      await page.clock.runFor(260);
      await hold(['a'],580);
    }else if(district===6)await page.clock.runFor(1100);
    else if(district===8){
      await page.keyboard.press('f');
      await page.clock.runFor(950);
    }
  }
  await depth(z1);await hold(right,(distance*.32-1)/4.8*1000);
  await activate(false);
  await depth(z2-z1);await hold(right,(distance*.14-.7)/4.8*1000);
  for(const k of right)await page.keyboard.down(k);
  for(let jump=0;jump<2;jump++){
    await page.keyboard.press('f');if(two)await page.keyboard.press('k');
    await page.clock.runFor(jump?Math.round((distance*.22+.7)/4.8*1000)-300:300);
  }
  for(const k of right)await page.keyboard.up(k);
  await page.clock.runFor(500);
  await activate(true);
  await depth(-z2);await hold(right,distance*.32/4.8*1000);
  await page.keyboard.press('g');await page.clock.runFor(40);
}
async function checkPassages(page){
  await page.clock.install();
  for(const [district,distance,z1,z2] of [[0,22,-2,2],[1,20,0,0],[2,24,3,-3],[5,22,0,0],[6,20,-3,3],[7,26,3,-3],[8,24,0,0]]){
    await page.evaluate(id=>localStorage.setItem('sausage-cats-night-v1',JSON.stringify({
      district:id,count:1,ally:'rat',passageFor:id
    })),district);
    await page.locator('#night-launch').click();
    await page.locator('#night-resume').click();
    if(district===6)await page.screenshot({path:'docs/screenshots/optics.png'});
    await walkPassage(page,1,distance,z1,z2,district);
    if(district===8)assert.ok(await page.getByRole('button',{name:'Вернуть свет городу'}).isVisible());
    else assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('sausage-cats-night-v1')).district),district+1,await page.locator('#night-hint').innerText());
    await page.keyboard.press('Escape');
  }
  assert.deepEqual(errors,[]);
  console.log('Seven campaign passages passed.');
}
async function checkNight(page,mobile){
  await page.clock.install();
  const move=async (keys,duration)=>{
    for(const key of keys)await page.keyboard.down(key);
    await page.clock.runFor(duration);
    for(const key of keys)await page.keyboard.up(key);
  };
  const inspect=async()=>{await page.keyboard.press('g');await page.clock.runFor(40);};
  await page.locator('#night-launch').click();
  await page.locator('#night-solo').click();
  assert.match(await page.locator('#night-hint').innerText(),/куда уходит свет/);
  const speaking=async key=>{
    const player=page.locator('#night-dialogue-audio');
    await player.evaluate((el,name)=>new Promise((resolve,reject)=>{
      const limit=performance.now()+7000;
      function check(){if(el.src.endsWith('/'+name+'.mp3')&&!el.paused&&el.readyState>=2&&el.duration>0){resolve();return;}
        if(performance.now()>limit){reject(Error('Реплика '+name+' не воспроизводится'));return;}requestAnimationFrame(check);}
      check();
    }),key);
  };
  await speaking('arrival');
  await page.screenshot({path:'docs/screenshots/night-market-start.png'});
  await move(['d','w'],900);await inspect();
  assert.match(await page.locator('#night-hint').innerText(),/светлячок/);
  await speaking('crate');
  await move(['d'],805);await inspect();
  assert.match(await page.locator('#night-hint').innerText(),/Луч закреплён/);
  await page.screenshot({path:'docs/screenshots/night-beam.png'});
  await move(['d'],1042);await move(['s'],1094);await inspect();
  assert.match(await page.locator('#night-hint').innerText(),/Догоните вагонетку/);
  await speaking('chase');
  await move(['d'],1458);await page.clock.runFor(750);await inspect();
  assert.match(await page.locator('#night-hint').innerText(),/городской печатью/);
  await page.screenshot({path:'docs/screenshots/night-park.png'});
  await move(['w'],1090);await move(['d'],1850);
  await page.screenshot({path:'docs/screenshots/night-canal.png'});
  await move(['d'],1670);await inspect();
  assert.match(await page.locator('#night-hint').innerText(),/Низкая нота/);
  await move(['d'],1460);await move(['s'],1250);await inspect();
  const fight=async coop=>{
    let x=coop?46:45,z=coop?0:3;
    async function go(tx,tz){
      if(Math.abs(tx-x)>.01)await move([tx>x?'d':'a'],Math.round(Math.abs(tx-x)/4.8*1000));
      if(Math.abs(tz-z)>.01)await move([tz>z?'s':'w'],Math.round(Math.abs(tz-z)/4.8*1000));
      x=tx;z=tz;
    }
    for(const [round,[tx,tz]] of [[49,0],[51,-1.4],[49,0]].entries()){
      await go(tx,tz);
      assert.match(await page.locator('#night-hint').innerText(),/втягивает воздух/);
      if(!round&&!coop)await page.screenshot({path:'docs/screenshots/night-devourer.png'});
      if(coop){await go(tx,2.4);}else{await go(47.5,2.8);}
      await page.clock.runFor(1900);
      assert.match(await page.locator('#night-hint').innerText(),/Рога застряли/);
      await page.keyboard.press(coop?'l':'g');await page.clock.runFor(80);
      if(round<2){
        assert.match(await page.locator('#night-stats').innerText(),new RegExp((round+1)+'/3'));
        await page.clock.runFor(1200);
      }
    }
    assert.match(await page.locator('#night-hint').innerText(),/башне/);
    await page.clock.runFor(1800);
    if(!coop){await go(53,0);await page.screenshot({path:'docs/screenshots/night-quay.png'});}
    await go(55,0);
    if(coop){await move(['ArrowRight'],1560);await move(['ArrowUp'],580);}
    await inspect();await walkPassage(page,coop?2:1,22,-2,2,0);
  };
  await speaking('monster');
  await fight(false);
  assert.match(await page.locator('#night-title').innerText(),/Последний поезд/);
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#menu').isVisible());
  await page.locator('#night-launch').click();await page.locator('#night-coop').click();
  await move(['d','w'],900);await inspect();await move(['d'],805);
  await move(['ArrowRight'],2290);await move(['ArrowDown'],315);
  await page.keyboard.press('l');await page.clock.runFor(40);
  assert.match(await page.locator('#night-hint').innerText(),/держи «Действие»/);
  await page.keyboard.down('l');await page.clock.runFor(40);
  assert.match(await page.locator('#night-subtitle').innerText(),/Рычаг у меня/);
  await page.keyboard.down('g');await page.clock.runFor(40);
  await page.keyboard.up('l');await page.keyboard.up('g');
  assert.match(await page.locator('#night-hint').innerText(),/Догоните вагонетку/);
  await page.keyboard.press('Escape');
  await page.evaluate(()=>localStorage.setItem('sausage-cats-night-v1',JSON.stringify({district:0,marketStage:6,count:2})));
  await page.locator('#night-launch').click();await page.locator('#night-resume').click();
  await fight(true);
  assert.match(await page.locator('#night-title').innerText(),/Последний поезд/);
  await page.keyboard.press('Escape');
  await mobile.locator('#night-launch').tap();await mobile.locator('#night-coop').tap();
  assert.equal(await mobile.locator('#night-touch > div').count(),2);
  assert.ok(await mobile.getByRole('button',{name:'2P Прыжок'}).isVisible());
  assert.ok(await mobile.getByRole('button',{name:'2P Выстрел'}).isVisible());
  await mobile.screenshot({path:'docs/screenshots/night-coop.png'});
  await page.evaluate(()=>localStorage.setItem('sausage-cats-night-v1',JSON.stringify({district:1,count:2})));
  await page.locator('#night-launch').click();await page.locator('#night-resume').click();
  assert.match(await page.locator('#night-title').innerText(),/Вид сбоку/);
  await page.keyboard.press('Escape');
  const loadNight=async checkpoint=>{
    await page.evaluate(saved=>localStorage.setItem('sausage-cats-night-v1',JSON.stringify(saved)),checkpoint);
    await page.locator('#night-launch').click();await page.locator('#night-resume').click();
  };
  for(const count of [1,2]){
    await loadNight({district:1,count});await speaking('whistle');
    if(count===2)await page.keyboard.down('l');
    await move(['d'],1100);
    for(const ms of [1660,1250,800]){
      await page.keyboard.down('d');await page.keyboard.press('f');await page.clock.runFor(ms);await page.keyboard.up('d');
    }
    if(count===1)await page.screenshot({path:'docs/screenshots/night-train-chase.png'});
    await inspect();await speaking('spark');
    assert.match(await page.locator('#night-stats').innerText(),/РОБОКРЫСА · 3/);
    if(count===1)await page.screenshot({path:'docs/screenshots/night-roborat.png'});
    await page.keyboard.down('t');await page.clock.runFor(1300);await page.keyboard.press('f');await page.clock.runFor(1700);
    assert.match(await page.locator('#night-stats').innerText(),/РОБОКРЫСА · 2/);
    await page.clock.runFor(1900);await speaking('magnet');await move(['d'],410);await page.clock.runFor(2650);
    assert.match(await page.locator('#night-stats').innerText(),/РОБОКРЫСА · 1/);
    await page.clock.runFor(4900);await page.keyboard.up('t');if(count===2)await page.keyboard.up('l');
    await speaking('ledger');
    await move(['d'],410);
    if(count===2)await move(['ArrowRight'],1140);
    await inspect();await walkPassage(page,count,20,0,0,1);assert.match(await page.locator('#night-title').innerText(),/Таймс-сквер/);
    await page.keyboard.press('Escape');
  }
  for(const [district,progress,key] of [[5,2,'wind'],[7,3,'pump']]){
    await loadNight({district,progress,count:1,ally:'rat',late:{district,progress,fight:1}});
    await page.clock.runFor(760);
    await speaking(key);
    await page.screenshot({path:'docs/screenshots/night-'+key+'.png'});
    await page.keyboard.press('Escape');
  }
  await loadNight({district:8,count:1,ally:'rat'});
  await move(['d'],835);await inspect();
  assert.match(await page.locator('#night-hint').innerText(),/Тёмный король.*3 ♥/);
  await move(['d'],1710);
  await page.screenshot({path:'docs/screenshots/night-boss.png'});
  await move(['t'],8500);
  assert.match(await page.locator('#night-hint').innerText(),/Корона погасла/);
  await page.keyboard.press('Escape');
  await loadNight({district:6,count:1,ally:'rat'});
  await move(['d','w'],885);await inspect();
  await move(['d'],1042);await move(['s'],1250);await inspect();
  await move(['d'],1042);await move(['w'],1250);await inspect();
  await move(['d'],1042);await move(['s'],625);await inspect();
  await page.getByRole('button',{name:'Колбаски увезли за город.'}).click();
  assert.match(await page.locator('#night-hint').innerText(),/Поезд пуст/);
  await page.getByRole('button',{name:'Поезд ушёл пустым: он отвлекал внимание.'}).click();
  await page.screenshot({path:'docs/screenshots/night-museum.png'});
  await page.getByRole('button',{name:'Свет шёл по трубам против течения.'}).click();
  await page.getByRole('button',{name:'На фабрику.'}).click();
  assert.match(await page.locator('#night-hint').innerText(),/Архив открыл путь/);
  await page.keyboard.press('Escape');
  await loadNight({district:8,count:1,ally:'pigeon',ending:'dawn',secrets:[0,1,2]});
  await page.clock.runFor(40);
  assert.match(await page.locator('#night-hint').innerText(),/На рассвете/);
  await page.screenshot({path:'docs/screenshots/night-dawn.png'});
  await page.getByRole('button',{name:'Карта',exact:true}).click();
  await page.getByRole('button',{name:'Заброшенная фабрика',exact:true}).click();
  assert.match(await page.locator('#night-title').innerText(),/Заброшенная фабрика · Свободный город/);
  await page.keyboard.press('Escape');
  await loadNight({district:8,count:1,ally:'rat',ending:'restore'});
  await page.clock.runFor(40);
  assert.match(await page.locator('#night-hint').innerText(),/передал ключи/);
  await page.screenshot({path:'docs/screenshots/night-restore.png'});
  await page.keyboard.press('Escape');await page.locator('#night-launch').click();
  await page.getByRole('button',{name:'Клавиши 3D'}).click();
  await page.getByRole('button',{name:'1P · Лапка: H',exact:true}).click();await page.keyboard.press('v');
  assert.match(await page.locator('#night-keyline').innerText(),/V лапка/);
  await page.reload();await page.locator('#night-launch').click();
  assert.match(await page.locator('#night-keyline').innerText(),/V лапка/);
  await page.getByRole('button',{name:'Гардероб 3D'}).click();
  await page.getByRole('button',{name:'Лунный пилот',exact:true}).first().click();
  assert.equal(await page.getByRole('button',{name:'Лунный пилот',exact:true}).first().getAttribute('aria-pressed'),'true');
  await page.screenshot({path:'docs/screenshots/night-wardrobe.png'});
  await page.reload();await page.locator('#night-launch').click();await page.getByRole('button',{name:'Гардероб 3D'}).click();
  assert.equal(await page.getByRole('button',{name:'Лунный пилот',exact:true}).first().getAttribute('aria-pressed'),'true');
  await page.getByRole('button',{name:'Световые заезды',exact:true}).click();
  await page.screenshot({path:'docs/screenshots/night-command.png'});
  const storySave=await page.evaluate(()=>localStorage.getItem('sausage-cats-night-v1'));
  await page.getByRole('button',{name:/Витрины и фонари/}).click();
  await page.clock.runFor(40);
  await page.screenshot({path:'docs/screenshots/night-trial.png'});
  for(const [key,duration] of [['d',417],['w',625],['d',417],['s',1042],['d',625],['w',625],['d',625],['s',833],['d',833],['w',1250],['d',833],['s',833]])await move([key],duration);
  assert.match(await page.locator('#night-stats').innerText(),/6 \/ 6/);
  await move(['d'],417);await move(['w'],208);await page.clock.runFor(40);
  assert.match(await page.locator('#night-question').innerText(),/Новый рекорд/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('sausage-cats-night-v1')),storySave);
  assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('sausage-cats-night-records-v1'))['0:1']>0));
  const voice=await browser.newPage();listen(voice);
  await voice.addInitScript(()=>{
    window.nightSpeech=[];
    Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[{lang:'ru-RU',localService:true}],speak:utterance=>window.nightSpeech.push(utterance.text),cancel:()=>{},addEventListener:()=>{}}});
    window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
  });
  await voice.goto(url);await voice.locator('#night-launch').click();await voice.locator('#night-solo').click();
  assert.match(await voice.locator('#night-voice').innerText(),/персонажи/);
  assert.equal(await voice.evaluate(()=>window.nightSpeech.length),0);
  await voice.locator('#night-voice').click();
  assert.match(await voice.evaluate(()=>window.nightSpeech.at(-1)),/куда уходит свет/);
  await voice.getByRole('button',{name:'Повторить подсказку'}).click();
  assert.equal(await voice.evaluate(()=>window.nightSpeech.length),2);
  const unavailable=await browser.newPage();listen(unavailable);
  await unavailable.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind==='webgl2'?null:original.call(this,kind,...args);};});
  await unavailable.goto(url);await unavailable.locator('#night-launch').click();
  assert.match(await unavailable.locator('#night-status').innerText(),/3D недоступно/);
  await unavailable.getByRole('button',{name:'Новая игра'}).click();assert.ok(await unavailable.locator('#world').isVisible());
  const offline=await browser.newPage();listen(offline);await offline.context().setOffline(true);await offline.goto(pathToFileURL(resolve('dist/index.html')).href);
  await offline.locator('#night-launch').click();await offline.locator('#night-solo').click();assert.ok(await offline.locator('#night-world').isVisible());
  await offline.waitForFunction(()=>{const clip=document.querySelector('#night-dialogue-audio');return clip.src.startsWith('data:audio/mpeg;base64,')&&clip.currentTime>.1&&!clip.paused;});
  await offline.keyboard.press('Escape');
  await offline.evaluate(()=>localStorage.setItem('sausage-cats-night-v1',JSON.stringify({district:1,count:1})));
  await offline.locator('#night-launch').click();await offline.locator('#night-resume').click();
  await offline.waitForFunction(()=>{const clip=document.querySelector('#night-dialogue-audio');return document.querySelector('#night-subtitle').textContent.startsWith('Робокрыса')&&clip.src.startsWith('data:audio/mpeg;base64,')&&clip.currentTime>.1;});
  assert.deepEqual(errors,[]);
  console.log('3D smoke passed: WebGL, complete time trial, separate records, co-op, ranged final fight, wardrobe, speech UI, museum, epilogues, 2D fallback, offline.');
}
async function checkSquare(){
  const page=await browser.newPage({viewport:{width:1280,height:800}});listen(page);
  // A screenshot during the relay jump must not advance the players.
  await page.clock.install({time:new Date('2026-12-25T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-25T00:00:01Z'));
  await page.goto(url);
  const hold=async(keys,ms)=>{
    for(const key of keys)await page.keyboard.down(key);
    await page.clock.runFor(ms);
    for(const key of keys)await page.keyboard.up(key);
  };
  const act=async(key='g')=>{await page.keyboard.press(key);await page.clock.runFor(40);};
  const voice=async key=>{
    await page.waitForFunction(name=>{
      const a=document.querySelector('#night-dialogue-audio');
      return a.src.endsWith('/'+name+'.mp3')&&a.readyState>=2&&!a.paused;
    },key);
  };
  for(const count of [1,2])for(const ally of ['rat','pigeon']){
    const rat=ally==='rat',two=count===2,forward=two?['d','ArrowRight']:['d'];
    const depth=rat?'w':'s';
    await page.evaluate(n=>localStorage.setItem('sausage-cats-night-v1',JSON.stringify({district:2,count:n})),count);
    await page.locator('#night-launch').click();await page.locator('#night-resume').click();
    await hold(['d'],833);await hold([depth],625);await voice(rat?'cableOffer':'skyOffer');await act();
    await voice(rat?'circuit':'airMail');
    if(rat){
      await hold(['d'],625);
      if(two){
        await hold(['ArrowRight'],1292);await hold(['ArrowUp'],146);
        await act('l');assert.match(await page.locator('#night-hint').innerText(),/контакта/);
        await page.keyboard.down('g');await act('l');await page.keyboard.up('g');
        await hold(['ArrowUp'],625);
      }else{await act();await hold(['s'],625);await act();await hold(['w'],625);}
      await voice('meter');
      await hold(forward,1042);
      for(const key of forward)await page.keyboard.down(key);
      await page.keyboard.press('f');if(two)await page.keyboard.press('k');
      await page.clock.runFor(790);
      for(const key of forward)await page.keyboard.up(key);
      if(!two)await page.screenshot({path:'docs/screenshots/night-square-cable.png'});
      await hold(forward,962);
    }else{
      await hold(['d'],1190);
      if(two){await hold(['ArrowRight'],1858);await hold(['ArrowDown'],479);}
      for(const key of forward)await page.keyboard.down(key);
      for(const ms of [475,558,600]){
        await page.keyboard.press('f');if(two)await page.keyboard.press('k');
        await page.clock.runFor(ms);
        if(two&&ms===475)await page.screenshot({path:'docs/screenshots/night-square-airmail.png'});
      }
      for(const key of forward)await page.keyboard.up(key);
      await voice('mailbox');
      await hold(forward,618);
    }
    await act();await voice(rat?'wireClue':'postClue');
    assert.match(await page.locator('#night-stats').innerText(),/УЛИКА ПОЛУЧЕНА/);
    await hold(forward,958);await hold(rat?(two?['s','ArrowDown']:['s']):(two?['w','ArrowUp']:['w']),625);
    await act();await walkPassage(page,count,24,3,-3,2);assert.match(await page.locator('#night-title').innerText(),/Канализация/);
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('sausage-cats-night-v1')));
    assert.equal(saved.ally,ally);assert.equal(saved.district,3);
    await page.keyboard.press('Escape');
  }
  await page.context().setOffline(true);
  await page.goto(pathToFileURL(resolve('dist/index.html')).href);
  await page.evaluate(()=>localStorage.setItem('sausage-cats-night-v1',JSON.stringify({district:2,count:1,ally:'pigeon',squareStage:3})));
  await page.locator('#night-launch').click();await page.locator('#night-resume').click();
  await page.waitForFunction(()=>{const a=document.querySelector('#night-dialogue-audio');return a.src.startsWith('data:audio/mpeg;base64,')&&a.currentTime>.1&&!a.paused;});
  assert.match(await page.locator('#night-subtitle').innerText(),/Голубь.*почта/);
  await page.close();assert.deepEqual(errors,[]);console.log('Times Square: both routes cleared solo and in co-op, dialogue and ally persistence verified.');
}
async function checkSewer(){
  const p=await browser.newPage({viewport:{width:1280,height:800}});listen(p);
  await p.goto(url);await p.clock.install();
  const hint=()=>p.locator('#night-hint').innerText();
  const move=async(key,ms)=>{await p.keyboard.down(key);await p.clock.runFor(ms);await p.keyboard.up(key);};
  const act=async()=>{await p.keyboard.press('g');await p.clock.runFor(34);};
  const voice=async key=>p.waitForFunction(k=>{const a=document.querySelector('#night-dialogue-audio');return a.src.endsWith('/'+k+'.mp3')&&a.readyState>=2&&!a.paused;},key);
  const load=async saved=>{
    await p.evaluate(s=>localStorage.setItem('sausage-cats-night-v1',JSON.stringify(s)),saved);
    await p.locator('#night-launch').click();await p.locator('#night-resume').click();
  };
  for(const count of [1,2]){
    await load({district:3,count,ally:'rat'});await voice('drainEntry');
    await move('d',833);await move('w',625);await act();await voice('priming');
    if(count===1){
      await move('s',1520);await move('d',1250);await move('w',210);await act();
      assert.match(await hint(),/Течение толкает/);
      await move('d',2292);await move('w',1570);await act();
    }else{
      await move('ArrowDown',760);await move('ArrowRight',1917);await move('ArrowUp',220);
      await p.keyboard.down('l');
      await move('w',300);await move('d',3542);await move('s',270);await act();
      await p.keyboard.up('l');
    }
    assert.match(await hint(),/манометру/);
    await move('s',2000);await move('d',2292);await move('w',270);
    for(let i=0;i<12&&(await hint()).includes('манометру');i++){await act();await p.clock.runFor(180);}
    assert.match(await hint(),/машинный зал/);
    await move('w',690);await move('d',2292);await act();await voice('wake');
    assert.match(await p.locator('#night-stats').innerText(),/КРОКОДИЛ/);
    if(count===1)await p.screenshot({path:'docs/screenshots/night-crocodile.png'});
    await p.clock.runFor(1330);await p.keyboard.press('f');if(count===2)await p.keyboard.press('k');
    await p.clock.runFor(1030);
    if(count===2){await p.keyboard.down('g');await p.keyboard.down('l');}
    else await act();
    await p.clock.runFor(100);assert.match(await hint(),/1\/3/);
    if(count===1){await move('d',417);await move('s',1042);}
    await p.clock.runFor(count===1?2270:3720);await voice('jet');
    if(count===2)await p.screenshot({path:'docs/screenshots/night-sewer-coop.png'});
    await p.clock.runFor(2210);if(count===1)await act();
    await p.clock.runFor(100);assert.match(await hint(),/2\/3/);
    if(count===1){await move('a',417);await move('w',1042);}
    await p.clock.runFor(count===1?4520:5980);
    if(count===1)await act();else{await p.keyboard.up('g');await p.keyboard.up('l');}
    await voice('release');await move('d',2708);await move('s',521);
    if(count===2){await move('ArrowRight',2292);await move('ArrowUp',521);}
    await act();assert.match(await p.locator('#night-title').innerText(),/Бруклинский мост/);
    await p.keyboard.press('Escape');
  }
  for(const [district,d,z1,z2] of [[4,24,0,0],[5,22,0,0],[6,20,-3,3],[7,26,3,-3],[8,24,0,0]]){
    await load({district,count:1,ally:'rat',passageFor:district});
    await walkPassage(p,1,d,z1,z2,district);
    if(district===8){assert.ok(await p.getByRole('button',{name:'Вернуть свет городу'}).isVisible());}
    else assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('sausage-cats-night-v1')).district),district+1);
    await p.keyboard.press('Escape');
  }
  await p.close();assert.deepEqual(errors,[]);console.log('Sewer solo/co-op, both attacks, Russian voice and late-game passages passed.');
}
async function checkBridge(){
  for(const [count,route] of [[1,'ferry'],[2,'air']]){
    const p=await browser.newPage({viewport:{width:1280,height:800}});listen(p);
    if(count===2)await p.context().setOffline(true);
    const start=new Date('2026-12-12T00:00:00Z');
    await p.clock.install({time:start});await p.clock.pauseAt(new Date(+start+1000));
    await p.addInitScript(saved=>{
      if(!localStorage.getItem('sausage-cats-night-v1'))localStorage.setItem('sausage-cats-night-v1',JSON.stringify(saved));
      window.bridgeVoices=[];
      document.addEventListener('playing',event=>{
        if(event.target.id==='night-dialogue-audio')window.bridgeVoices.push([event.target.src,event.target.duration]);
      },true);
    },{district:4,count,ally:'rat',secrets:[1]});
    await p.goto(count===1?url:pathToFileURL(resolve('dist/index.html')).href);
    const launch=async()=>{await p.locator('#night-launch').click();await p.locator('#night-resume').click();await p.clock.runFor(34);};
    const run=ms=>p.clock.runFor(ms);
    const move=async(ms,...keys)=>{for(const key of keys)await p.keyboard.down(key);await run(ms);for(const key of keys)await p.keyboard.up(key);};
    const press=async(...keys)=>{for(const key of keys)await p.keyboard.press(key);await run(34);};
    const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('sausage-cats-night-v1')));
    await launch();
    await p.waitForFunction(count=>window.bridgeVoices.some(([src,duration])=>duration>1&&duration<8&&(count===1?src.endsWith('/bridgeArrival.mp3'):src.startsWith('data:audio/mpeg'))),count,{polling:100});
    await move(625,'d');await press('g');assert.equal((await save()).bridge.stage,1);
    if(count===1){await move(310,'d');await p.screenshot({path:'docs/screenshots/night-bridge-choice.png'});}
    await move(route==='ferry'?315:1250,'d');await press('g');
    assert.deepEqual((await save()).bridge,{stage:2,route});
    await p.keyboard.press('Escape');await launch();
    if(route==='ferry'){
      await move(400,'d');await run(3150);
      await p.screenshot({path:'docs/screenshots/night-bridge-ferry.png'});
      await move(550,'d');
    }else{
      await move(95,'ArrowRight');
      const leap=async(ms,dash=false)=>{
        await p.keyboard.down('d');await p.keyboard.down('ArrowRight');
        await press('f','k');
        if(dash){await run(66);await press('r','i');}
        await run(ms-(dash?134:34));await p.keyboard.up('d');await p.keyboard.up('ArrowRight');
      };
      await leap(792);await run(340);
      await leap(625);await p.screenshot({path:'docs/screenshots/night-bridge-air.png'});
      await leap(375,true);await run(695);
    }
    assert.deepEqual((await save()).bridge,{stage:3,route});
    await p.keyboard.press('Escape');await launch();
    if(count===2)await move(659,'ArrowRight');
    await move(1550,'d');
    if(count===2)await p.keyboard.down('l');
    await p.keyboard.down('t');
    for(let beat=0;beat<16&&(await save()).bridge.stage===3;beat++){
      await press('f');await run(497);
      if(count===2&&beat===0)await p.screenshot({path:'docs/screenshots/night-bridge-signal.png'});
    }
    await p.keyboard.up('t');if(count===2)await p.keyboard.up('l');
    assert.deepEqual((await save()).bridge,{stage:4,route});
    await p.keyboard.press('Escape');await launch();
    await move(1040,'d');
    if(count===2){await press('g');assert.equal((await save()).district,4);await move(1135,'ArrowRight');}
    await press('g');assert.match(await p.locator('#night-title').innerText(),/Крыши небоскрёбов/);
    const state=await save();assert.equal(state.district,5);assert.deepEqual(state.secrets,[1]);
    await p.close();
  }
  assert.deepEqual(errors,[]);console.log('Bridge ferry solo and steps co-op, checkpoints, signal fight, rooftop exit and offline voice passed.');
}
async function checkDistrictArt(bosses=false){
  const page=await browser.newPage({viewport:{width:1100,height:720}});
  listen(page);await page.goto(url);
  const frames=[];
  for(let index=0;index<9;index++){
    await page.evaluate(({index,bosses})=>localStorage.setItem('sausage-cats-v1',JSON.stringify({version:1,muted:true,run:{index,count:1,checkpoint:bosses,arena:bosses}})),{index,bosses});
    await page.reload();
    if(bosses)await page.clock.install();
    await page.getByRole('button',{name:'Продолжить'}).click();
    if(bosses){
      await page.keyboard.down('d');await page.clock.runFor(index===7?1460:1100);await page.keyboard.up('d');await page.clock.runFor(index===8?4100:index===2?2500:1500);
      assert.ok((await page.locator('#objective').innerText()).includes(LEVELS[index].boss));
    }
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const frame=await page.evaluate(()=>({title:document.querySelector('#place').textContent,image:document.querySelector('#world').toDataURL()}));
    frames.push(bosses?{...frame,title:LEVELS[index].boss}:frame);
  }
  const board=await browser.newPage({viewport:{width:1500,height:1020},deviceScaleFactor:1});
  await board.setContent('<style>*{box-sizing:border-box}body{margin:0;background:#121b26;display:grid;grid-template-columns:repeat(3,1fr);gap:2px;font:600 18px system-ui;color:#eadcc6}figure{margin:0}img{width:100%;height:296px;display:block;object-fit:cover}figcaption{height:42px;padding:8px 14px}</style>');
  await board.evaluate(async frames=>{
    for(const frame of frames){
      const fig=document.createElement('figure'), pic=new Image(), title=document.createElement('figcaption');
      pic.src=frame.image;await pic.decode();title.textContent=frame.title;
      fig.append(pic,title);document.body.append(fig);
    }
  },frames);
  await board.screenshot({path:`docs/screenshots/${bosses?'bosses-2d':'districts-2d'}.png`});
  assert.deepEqual(errors,[]);await page.close();await board.close();
}
async function checkBasketball(){
  const page=await browser.newPage({viewport:{width:1366,height:768}});listen(page);
  const savedRun={count:1,index:2,checkpoint:true};
  await page.addInitScript(run=>{if(!localStorage.getItem('sausage-cats-v1'))localStorage.setItem('sausage-cats-v1',JSON.stringify({version:1,run}));},savedRun);
  await page.goto(url);await page.clock.install();await page.clock.pauseAt(new Date(Date.now()+1500));
  await page.getByRole('button',{name:'Арены боссов'}).click();
  await page.locator('.case-card').filter({hasText:'Кенгуру-баскетболистка'}).getByRole('button',{name:'Играть одному'}).click();
  const move=async (key,ms)=>{await page.keyboard.down(key);await page.clock.runFor(ms);await page.keyboard.up(key);};
  const press=async (key,ms=40)=>{await page.keyboard.press(key);await page.clock.runFor(ms);};
  await move('d',1045);await page.clock.runFor(2800);
  const objective=page.locator('#objective');
  for(let round=0;round<3;round++){
    await press('s',280);assert.match(await objective.innerText(),round===0?/бросок/:round===1?/Прыгните/:/Двойной прыжок/);
    if(round){await press('w',320);if(round===2)await press('w',200);}
    if(round===2)await page.screenshot({path:'docs/screenshots/basketball-2d.png'});
    await press('s',2800);
  }
  assert.match(await objective.innerText(),/порталу/);
  await page.keyboard.press('Escape');await page.getByRole('button',{name:'В главное меню'}).click();
  await page.getByRole('button',{name:'Скины',exact:true}).click();
  await page.getByRole('button',{name:/Команда «Искры»/}).click();await page.locator('#close').click();
  await page.getByRole('button',{name:'Экипировка',exact:true}).click();
  await page.getByRole('button',{name:/Искра · Баскетбольный мяч/}).click();
  await page.locator('#dialog').evaluate(dialog=>{dialog.scrollTop=0;});
  await page.screenshot({path:'docs/screenshots/gear-2d.png'});
  const save=await page.evaluate(()=>JSON.parse(localStorage.getItem('sausage-cats-v1')));
  assert.deepEqual(save.run,savedRun);assert.ok(save.unlocked.includes(11));assert.equal(save.skins[0],10);assert.equal(save.gear[0].weapon,'ball');
  assert.deepEqual(save.bosses,[]);
  const offline=await browser.newContext({offline:true}),standalone=await offline.newPage();listen(standalone);
  await standalone.addInitScript(()=>{
    window.coachPlayback=[];
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){if(this.src.startsWith('data:audio/mpeg'))this.addEventListener('playing',()=>window.coachPlayback.push(this.src.length),{once:true});return play.call(this);};
  });
  await standalone.goto(pathToFileURL(resolve('dist/index.html')).href);await standalone.clock.install();
  await standalone.getByRole('button',{name:'Арены боссов'}).click();
  await standalone.locator('.case-card').filter({hasText:'Кенгуру-баскетболистка'}).getByRole('button',{name:'Играть вдвоём'}).click();
  await standalone.keyboard.down('d');await standalone.clock.runFor(360);await standalone.keyboard.up('d');
  await standalone.waitForFunction(()=>window.coachPlayback.length>=1);
  await standalone.getByRole('button',{name:'Повторить голосовую подсказку'}).click();
  await standalone.waitForFunction(()=>window.coachPlayback.length>=2);
  await offline.close();await page.close();assert.deepEqual(errors,[]);
  console.log('Basketball smoke passed: three hoops by keyboard, practice rewards without campaign changes, saved outfit and ball, offline audio with replay in co-op.');
}
try{
  if(process.argv.includes('--bridge-only'))await checkBridge();
  else{
    const {page,mobile}=await checkMenus();
    assert.deepEqual(errors,[]);
    console.log('Menu version passed: desktop, narrow touch viewport, offline; menu screenshots saved.');
    if(process.argv.includes('--chapters-only'))await checkChapters();
    else if(process.argv.includes('--menus-only'))await checkKeyboardMenus(page);
    else if(process.argv.includes('--passages-only'))await checkPassages(page);
    else if(process.argv.includes('--powers-only'))await checkPowers(page);
    else if(process.argv.includes('--basketball-only'))await checkBasketball();
    else if(process.argv.includes('--boss-art'))await checkDistrictArt(true);
    else if(process.argv.includes('--district-art'))await checkDistrictArt();
    else if(process.argv.includes('--sewer-only'))await checkSewer();
    else if(process.argv.includes('--square-only'))await checkSquare();
    else if(process.argv.includes('--night-only')){await checkNight(page,mobile);await checkSquare();await checkSewer();await checkBridge();}
    else if(!process.argv.includes('--menu-only')){await checkGameplay(page,mobile);await checkBasketball();}
  }
}finally{await browser.close();}







