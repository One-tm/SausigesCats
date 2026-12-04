export function mapPad(pad){
  const press=index=>Boolean(pad?.buttons?.[index]?.pressed), axis=pad?.axes?.[0]||0, vertical=pad?.axes?.[1]||0;
  return {left:axis<-.28||press(14),right:axis>.28||press(15),jump:press(0),use:press(1),attack:press(2),special:press(3),dash:press(5),pause:press(9),journal:press(8),up:vertical<-.45||press(12),down:vertical>.45||press(13)};
}
export function readPads(navigation){try{return Array.from(navigation.getGamepads?.()||[]).filter(pad=>pad&&pad.connected!==false);}catch{return [];}}
export function assignPads(pads,slots){
  const connected=new Map(pads.map(pad=>[pad.index,pad]));
  const available=pads.filter(pad=>!slots.includes(pad.index));
  return slots.map(index=>connected.get(index)??available.shift()??null);
}
