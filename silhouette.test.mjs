import assert from 'node:assert/strict';
import {findSilhouette,frontTorsoPair} from './silhouette.mjs';

const w=160,h=240;
function figure({giant=false,alpha=false,overlap=false,crop=false,clutter=false,gradient=false,empty=false}={}){
  const raster=new Uint8ClampedArray(w*h*4);
  const pixel=(x,y,color)=>raster.set(color,(y*w+x)*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const tone=gradient?95+(x%110):195+((x*y)%9);
    pixel(x,y,[tone,tone,tone,alpha?0:255]);
  }
  const rect=(x,y,z,b)=>{for(let j=y;j<b;j++)for(let i=x;i<z;i++)pixel(i,j,[45,85,110,255]);};
  if(empty)return raster;
  rect(71,18,89,47); // crown
  rect(75,40,85,68); // neck
  const a=giant?42:57;
  rect(a,61,160-a,123);
  rect(a+5,118,155-a,151);
  rect(a-17,63,a,69);rect(160-a,63,177-a,69); // shoulder connections
  rect(a-17,66,a-7,145);rect(167-a,66,177-a,145);
  rect(a+5,146,77,214);rect(83,146,155-a,214);
  if(overlap)rect(a-8,102,a+3,119);
  if(crop)rect(a+5,198,77,240);
  if(clutter)rect(4,158,35,205);
  return raster;
}
for(const giant of [false,true]){
  const silhouette=findSilhouette(figure({giant,alpha:giant}),w,h,w*2,h*2);
  assert.ok(silhouette);
  assert.deepEqual(silhouette.anchors,[{x:160,y:36},{x:160,y:428}]);
  assert.deepEqual(frontTorsoPair(silhouette,silhouette.anchors,68).map(p=>p.x),giant?[84,236]:[114,206]);
  assert.ok(frontTorsoPair(silhouette,silhouette.anchors,42));
  assert.equal(frontTorsoPair(silhouette,silhouette.anchors,24),null,'legs and hips are not interchangeable');
}
const overlap=findSilhouette(figure({overlap:true}),w,h);
assert.ok(overlap);
assert.equal(frontTorsoPair(overlap,overlap.anchors,53),null,'a joined arm must leave chest/waist marks manual');
assert.ok(frontTorsoPair(overlap,overlap.anchors,68),'clear rows remain available');
for(const flag of ['crop','clutter','gradient','empty'])assert.equal(findSilhouette(figure({[flag]:true}),w,h),null,flag);
console.log('PASS: flat and transparent backdrops, ordinary and wide silhouettes, source scaling, joined arms, crop, clutter and blank refusal');
