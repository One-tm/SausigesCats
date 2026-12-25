export const PASSAGES=[
  ['Подземный вестибюль','Компостеры',22,-2,2],
  ['Пересадочная галерея','Сигналы',20,0,0],
  ['Служебный двор','Указатели',24,3,-3],
  null,
  ['Верхняя ферма','Маяки',24,0,0],
  ['Антенное поле','Антенны',22,0,0],
  ['Зал оптики','Призмы',20,-3,3],
  ['Литейный двор','Охладители',26,3,-3],
  ['Балкон рассвета','Осколки короны',24,0,0]
];
export const passageTasks=[
  'Пробейте билет действием, затем прыгните через турникет',
  'Ударьте первый сигнал лапкой, во второй выстрелите',
  'Сверните к камере за посылкой и доставьте её к дальней стене за 4 секунды',
  null,
  'Коснитесь двух старых маяков',
  'Разгоните антенны рывком по земле',
  'Встаньте на призму и не двигайтесь одну секунду',
  'Охладите обе печи выстрелами с расстояния',
  'Первый осколок возьмите на взлёте, второй на спуске'
];
export function passageMarks(scene){
  const [, ,distance,z1,z2]=PASSAGES[scene.district];
  return [{x:distance*.32,z:z1},{x:distance*.68,z:z2}];
}
export function passageHint(scene,display=true){
  if(scene.stamps===2)return 'Путь открыт. Соберитесь у арки и нажмите «Действие».';
  if(!display)return passageTasks[scene.district];
  let extra='';
  if(scene.delivery)extra=' · '+scene.delivery.toFixed(1)+' с';
  if(scene.focus)extra=' · '+Math.floor(scene.focus*100)+'%';
  return passageTasks[scene.district]+' · '+scene.stamps+'/2'+extra;
}
export function stepPassage(scene,inputs,delta){
  if(scene.delivery){
    scene.delivery=Math.max(0,scene.delivery-delta);
    if(!scene.delivery){scene.stamps=0;return true;}
  }
  const mark=passageMarks(scene)[scene.stamps];
  if(!mark)return false;
  const near=point=>Math.hypot(point.x-mark.x,point.z-mark.z)<1;
  const hit=scene.shots.some(shot=>near(shot)&&shot.y<2&&
    Math.hypot(scene.players[shot.owner].x-mark.x,scene.players[shot.owner].z-mark.z)>1.4);
  const reached=scene.players.some((player,index)=>{
    if(!near(player)||player.y<-.2)return false;
    switch(scene.district){
      case 0:return scene.stamps?player.y>.65:inputs[index]?.use;
      case 1:return !scene.stamps&&inputs[index]?.attack;
      case 5:return player.grounded&&player.dashTime>0;
      case 6:return player.grounded&&!player.stride&&!player.dashTime;
      case 7:return false;
      case 8:return player.y>.7&&(scene.stamps?player.vy<0:player.vy>0);
      default:return true;
    }
  });
  if(scene.district===6){
    scene.focus=reached?(scene.focus||0)+delta:0;
    if(scene.focus<1)return false;
    scene.focus=0;
  }
  if(!reached&&!(hit&&(scene.district===7||scene.district===1&&scene.stamps===1)))return false;
  scene.stamps++;
  scene.delivery=scene.district===2&&scene.stamps===1?4:0;
  scene.heardSpark=true;
  scene.bursts.push({...mark,y:1,life:.5,kind:'spark'});
  return true;
}
