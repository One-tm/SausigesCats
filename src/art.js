const ref=(path)=>{const image=new Image();image.src=path;return image;};
const costumeArt=ref('img/heroes.png');
const districtArt=ref('img/city-lights.png');
export function whenCostumesReady(callback){if(costumeArt.complete)callback();else costumeArt.addEventListener('load',callback,{once:true});}
// Atlas bounds and the horizontal pivot between the paws (tails are asymmetric).
const costumes=[
  [0,0,320,312,225], [350,0,641,312,519], [650,0,982,312,826],
  [985,0,1255,312,1160], [1266,0,1619,312,1506],
  [9,316,311,638,204], [319,316,650,638,517], [655,316,950,638,827],
  [965,316,1284,638,1155], [1295,316,1619,638,1500],
  [0,645,303,971,203], [326,645,615,971,514],
  [620,645,951,971,855], [965,645,1270,971,1170]
];
export function paintCostume(ctx,x,y,height,skin,face=1,movement=0,stride=0){
  if(!costumes[skin]||!costumeArt.naturalWidth)return false;
  const [left,top,right,bottom,pivot]=costumes[skin];
  const tall=bottom-top,scale=height/tall,stretch=Math.sin(movement)*.026;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(face*scale*(1+stretch),scale*(1-stretch));
  const cuff=Math.floor(tall*.82);
  ctx.drawImage(costumeArt,left,top,right-left,cuff,left-pivot,-tall,right-left,cuff);
  const feet=tall-cuff;
  for(const [start,end,step] of [[left,pivot,stride],[pivot,right,-stride]]){
    ctx.save();
    ctx.translate(0,-feet);
    ctx.transform(1,0,step*.15,1-Math.max(0,step*.28),0,0);
    ctx.drawImage(costumeArt,start,top+cuff,end-start,feet,start-pivot,0,end-start,feet);
    ctx.restore();
  }
  ctx.restore();
  return true;
}
// A two-pixel inset keeps neighbouring paintings out of the sampling footprint.
export function paintBackdrop(ctx,index,width,offset,room,top,height){
  if(!districtArt.naturalWidth)return false;
  const w=districtArt.naturalWidth/3,h=districtArt.naturalHeight/3;
  const sx=(index%3)*w+2,sy=Math.floor(index/3)*h+2;
  const scale=Math.max(width/(w-4),height/(h-4))*(room?1.32:1.1);
  const cropW=width/scale,cropH=height/scale;
  const pan=room?.7:Math.min(.95,.12+offset/2200);
  ctx.drawImage(districtArt,sx+(w-4-cropW)*pan,sy+(h-4-cropH)*.46,cropW,cropH,0,top,width,height);
  return true;
}
