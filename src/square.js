export const SQUARE_PADS=[{x:9,z:-3},{x:9,z:0}];
export const SQUARE_FEATHERS=[{x:12.8,z:3,y:1.2},{x:15.5,z:3,y:1.85},{x:18.2,z:3,y:1.3}];
export const SQUARE_LINES={
  cableOffer:{actor:'Робокрыса',line:'Видишь, вывески гаснут по очереди? Я могу узнать, кто тянет ток. Спустимся к кабелям!',clip:'audio/square/cableOffer.mp3'},
  skyOffer:{actor:'Голубь',line:'Эй, хвостатые! С высоты я видел курьера. Хотите узнать, куда он делся?',clip:'audio/square/skyOffer.mp3'},
  circuit:{actor:'Робокрыса',line:'Ага, мост обесточен. Соединим два контакта, и секции встанут на место!',clip:'audio/square/circuit.mp3'},
  meter:{actor:'Робокрыса',line:'Отлично! Осторожнее с лучом. На той стороне осталась запись счётчика.',clip:'audio/square/meter.mp3'},
  wireClue:{actor:'Робокрыса',line:'Вот он, скачок тока! Под площадью работает насос. Кабель уходит прямо в коллектор.',clip:'audio/square/wireClue.mp3'},
  airMail:{actor:'Голубь',line:'Курьер рассыпал письма на вывесках! Подбирайте конверты с пером. Всего их три!',clip:'audio/square/airMail.mp3'},
  mailbox:{actor:'Голубь',line:'Вся почта в сборе! Опустите конверты в красный ящик. Глянем на обратный адрес!',clip:'audio/square/mailbox.mp3'},
  postClue:{actor:'Голубь',line:'На каждом конверте один штамп. Насосная, под площадью! Теперь мы знаем, куда идти.',clip:'audio/square/postClue.mp3'}
};
export function squareLine(scene){
  if(scene.free||scene.district!==2)return null;
  if(!scene.ally)return scene.players.some(p=>p.z>1.4&&p.x<9)?'skyOffer':'cableOffer';
  const rat=scene.ally==='rat';
  if(scene.progress===4)return rat?'wireClue':'postClue';
  if(scene.progress===3)return rat?'meter':'mailbox';
  return rat?'circuit':'airMail';
}
export function squareHint(scene){
  if(!scene.ally)return 'Выберите проводника действием: Робокрыса у дальней стены ведёт к кабелям, Голубь у ближнего края — на вывески.';
  if(scene.progress===4)return 'Улика в деле. Соберитесь у арки и нажмите «Действие».';
  if(scene.progress===3)return scene.ally==='rat'?'Перейдите по бирюзовому мосту. Перепрыгните сканер и снимите показания прибора у дальней стены.':'Доставьте три конверта в красный ящик за вывесками. Нажмите «Действие».';
  if(scene.ally==='pigeon')return scene.players.length===1?'Прыгайте по розовым вывескам. Подберите три конверта по порядку.':`Эстафета: конверт № ${scene.progress+1} подбирает ${scene.progress===1?'Шустрик (2P)':'Искра (1P)'}. Прыгайте по розовым вывескам.`;
  if(scene.players.length===2)return 'Искра держит «Действие» у дальнего бирюзового контакта, Шустрик нажимает «Действие» у жёлтого в центре.';
  return scene.progress?'Первый контакт закреплён. Нажмите «Действие» у жёлтого контакта.':'Включите дальний бирюзовый контакт действием, затем жёлтый в центре.';
}
export function squareScanner(time){return 15.5+.6*Math.sin(time*1.6);}
export function stepSquare(scene,inputs){
  const cats=scene.players,coop=cats.length===2,stage=scene.progress;
  const near=(cat,obj)=>Math.hypot(cat.x-obj.x,cat.z-obj.z)<1.25&&Math.abs(cat.y)<1.1;
  if(!scene.ally||stage===4)return false;
  if(scene.ally==='rat'&&stage<3){
    const onFirst=near(cats[0],SQUARE_PADS[0])&&(inputs[0]?.holdUse||inputs[0]?.use);
    if(!coop&&onFirst)scene.progress=1;
    const op=coop?1:0;
    if((coop?onFirst:scene.progress===1)&&near(cats[op],SQUARE_PADS[1])&&inputs[op]?.use)scene.progress=3;
  }else if(scene.ally==='pigeon'&&stage<3){
    const feather=SQUARE_FEATHERS[stage],cat=cats[coop&&stage===1?1:0];
    if(Math.hypot(cat.x-feather.x,cat.z-feather.z)<.95&&Math.abs(cat.y+.65-feather.y)<1.8&&cat.y>.15)scene.progress++;
  }else{
    if(scene.ally==='rat')for(const cat of cats){
      if(Math.abs(cat.x-squareScanner(scene.time))<.36&&Math.abs(cat.z+3)<1.42&&cat.y<.5&&!cat.hurt){
        Object.assign(cat,{x:13.5,z:-3,y:0,vy:0,hurt:.8});scene.heardBump=true;
      }
    }
    const desk={x:22.4,z:scene.ally==='rat'?-3:3};
    if(cats.some((cat,i)=>near(cat,desk)&&inputs[i]?.use))scene.progress=4;
  }
  if(scene.progress===stage)return false;
  scene.message='';scene.heardSpark=true;return true;
}
