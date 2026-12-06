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
export function passageMarks(scene){
  const [, ,distance,z1,z2]=PASSAGES[scene.district],x=0;
  return [{x:x+distance*.32,z:z1},{x:x+distance*.68,z:z2}];
}
export function stepPassage(scene){
  const mark=passageMarks(scene)[scene.stamps];
  if(mark&&scene.players.some(p=>Math.hypot(p.x-mark.x,p.z-mark.z)<1.2&&p.y>=-.2)){
    scene.stamps++;scene.heardSpark=true;return true;
  }
  return false;
}
