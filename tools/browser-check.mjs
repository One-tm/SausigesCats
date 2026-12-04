import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {GAME_VERSION} from '../src/version.js';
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
async function checkGameplay(page,mobile){
  await page.clock.install();
  assert.ok(await page.getByRole('button',{name:'Город после приключения'}).isDisabled());
  await page.getByRole('button',{name:'Скины',exact:true}).click();assert.equal(await page.locator('.skin').count(),10);await page.screenshot({path:'docs/screenshots/skins.png'});
  await page.getByRole('button',{name:'Закрыть'}).click();await page.getByRole('button',{name:'Играть вдвоём'}).click();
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
  const park=await browser.newPage({viewport:{width:1280,height:780}});listen(park);await park.goto(url);await park.clock.install();
  await park.getByRole('button',{name:'Новая игра'}).click();
  const walk=async ms=>{await park.keyboard.down('d');await park.clock.runFor(ms);await park.keyboard.up('d');};
  await walk(1060);await park.keyboard.press('s');await park.clock.runFor(50);
  await park.getByRole('button',{name:'скамейка',exact:true}).click();assert.match(await park.getByRole('dialog').getByRole('status').innerText(),/не объясняет/);
  await park.getByRole('button',{name:'дерево у фонаря',exact:true}).click();await park.getByRole('button',{name:'Вернуться к поискам'}).click();
  await park.keyboard.down('a');await park.clock.runFor(350);await park.keyboard.up('a');
  await park.keyboard.press('w');await park.clock.runFor(690);
  await park.keyboard.press('w');await walk(725);await park.clock.runFor(360);
  await park.keyboard.press('w');await walk(560);await park.keyboard.press('w');await walk(665);await park.clock.runFor(900);
  await park.keyboard.press('f');await park.clock.runFor(60);await park.keyboard.press('s');await park.clock.runFor(60);assert.equal(await park.locator('#place').innerText(),'Корни фонарного дерева');
  await park.screenshot({path:'docs/screenshots/secret-park.png'});
  const metro=await browser.newPage({viewport:{width:1280,height:780}});listen(metro);await metro.goto(url);
  await metro.evaluate(()=>localStorage.setItem('sausage-cats-v1',JSON.stringify({version:1,run:{count:1,index:1,checkpoint:false}})));
  await metro.reload();await metro.clock.install();await metro.getByRole('button',{name:'Продолжить'}).click();
  await metro.keyboard.down('d');await metro.clock.runFor(1510);await metro.keyboard.up('d');await metro.clock.runFor(2200);
  assert.match(await metro.locator('#objective').innerText(),/поезде/);await metro.screenshot({path:'docs/screenshots/metro.png'});
  const museum=await browser.newPage();listen(museum);await museum.goto(url);await museum.evaluate(()=>localStorage.setItem('sausage-cats-v1',JSON.stringify({version:1,run:{count:1,index:6,checkpoint:true}})));
  await museum.reload();await museum.clock.install();await museum.getByRole('button',{name:'Продолжить'}).click();await museum.keyboard.down('d');await museum.clock.runFor(2690);await museum.keyboard.up('d');await museum.keyboard.press('s');await museum.clock.runFor(50);
  await museum.getByRole('button',{name:'Свет унесла река.',exact:false}).click();assert.match(await museum.getByRole('status').last().innerText(),/противоречит/);
  await museum.getByRole('button',{name:'Свет отвели по кабелю',exact:false}).click();await museum.keyboard.press('s');await museum.clock.runFor(310);await museum.keyboard.press('s');await museum.clock.runFor(40);assert.equal(await museum.locator('#place').innerText(),'Заброшенная фабрика');
  const final=await browser.newPage({viewport:{width:1366,height:768}});listen(final);
  await final.goto(url);await final.evaluate(()=>localStorage.setItem('sausage-cats-v1',JSON.stringify({version:1,run:{count:1,index:8,checkpoint:true}})));
  await final.reload();await final.clock.install();await final.getByRole('button',{name:'Продолжить'}).click();
  await final.keyboard.down('d');await final.clock.runFor(870);await final.keyboard.up('d');
  await final.keyboard.down('g');
  let sawPhase=false;
  for(let attempt=0;attempt<120;attempt++){
    await final.clock.runFor(500);
    const objective=await final.locator('#objective').innerText();
    if(!sawPhase&&objective.includes('фаза 2')){sawPhase=true;await final.screenshot({path:'docs/screenshots/final.png'});}
    if(await final.getByRole('heading',{name:'Город спасён!'}).isVisible())break;
  }
  await final.keyboard.up('g');assert.ok(sawPhase);assert.ok(await final.getByRole('heading',{name:'Город спасён!'}).isVisible());
  await final.getByRole('button',{name:'Отключить насос и ждать рассвета'}).click();assert.ok(await final.getByText('Город встречает рассвет',{exact:false}).isVisible());
  await final.getByRole('button',{name:'Исследовать вдвоём'}).click();await final.getByRole('button',{name:'Карта города'}).click();
  await final.getByRole('button',{name:'Крыши небоскрёбов'}).click();assert.equal(await final.locator('#place').innerText(),'Крыши небоскрёбов');
  await final.reload();assert.ok(await final.getByRole('button',{name:'Город после приключения'}).isEnabled());
  const offline=await browser.newPage();listen(offline);await offline.context().setOffline(true);await offline.goto(pathToFileURL(resolve('dist/index.html')).href);
  await offline.getByRole('button',{name:'Новая игра'}).click();assert.ok(await offline.locator('#world').isVisible());
  assert.deepEqual(errors,[]);console.log('Browser smoke passed: keyboard co-op, persistence, settings, mobile touch, two simulated Xbox controllers, deduction, final fight and epilogue, city mode, offline; screenshots saved.');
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
  await move(['d','w'],900);await inspect();
  assert.match(await page.locator('#night-hint').innerText(),/городская печать/);
  await page.screenshot({path:'docs/screenshots/night-park.png'});
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#menu').isVisible());
  await mobile.locator('#night-launch').tap();await mobile.locator('#night-coop').tap();
  assert.equal(await mobile.locator('#night-touch > div').count(),2);
  assert.ok(await mobile.getByRole('button',{name:'2P Прыжок'}).isVisible());
  await mobile.screenshot({path:'docs/screenshots/night-coop.png'});
  await page.evaluate(()=>localStorage.setItem('sausage-cats-night-v1',JSON.stringify({district:1,count:2})));
  await page.locator('#night-launch').click();await page.locator('#night-resume').click();
  assert.match(await page.locator('#night-title').innerText(),/Вид сбоку/);
  await page.keyboard.press('Escape');
  const loadNight=async checkpoint=>{
    await page.evaluate(saved=>localStorage.setItem('sausage-cats-night-v1',JSON.stringify(saved)),checkpoint);
    await page.locator('#night-launch').click();await page.locator('#night-resume').click();
  };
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
  const unavailable=await browser.newPage();listen(unavailable);
  await unavailable.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind==='webgl2'?null:original.call(this,kind,...args);};});
  await unavailable.goto(url);await unavailable.locator('#night-launch').click();
  assert.match(await unavailable.locator('#night-status').innerText(),/3D недоступно/);
  await unavailable.getByRole('button',{name:'Новая игра'}).click();assert.ok(await unavailable.locator('#world').isVisible());
  const offline=await browser.newPage();listen(offline);await offline.context().setOffline(true);await offline.goto(pathToFileURL(resolve('dist/index.html')).href);
  await offline.locator('#night-launch').click();await offline.locator('#night-solo').click();assert.ok(await offline.locator('#night-world').isVisible());
  assert.deepEqual(errors,[]);
  console.log('3D smoke passed: WebGL, keyboard interaction, mobile co-op, saved side view, museum, both epilogues, city map, 2D fallback, offline.');
}
try{
  const {page,mobile}=await checkMenus();
  assert.deepEqual(errors,[]);
  console.log('Menu version passed: desktop, narrow touch viewport, offline; menu screenshots saved.');
  if(process.argv.includes('--night-only'))await checkNight(page,mobile);
  else if(!process.argv.includes('--menu-only'))await checkGameplay(page,mobile);
}finally{await browser.close();}







