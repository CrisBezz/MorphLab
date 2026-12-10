import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseOBJ,exportOBJ} from './engine.mjs';
import {makeHumanBodyPreview} from './sample.mjs';
import {makeHumanBaseHeights} from './comparison.mjs';
import {makeHipBaseline,makeWaistBaseline,waistEdgeNames,waistWidthPlan,applyHipWidth,applyWaistWidth} from './hip-fit.mjs';
import {previewKneeFit} from './knee-fit.mjs';

const base=parseOBJ(await readFile(process.argv[2],'utf8')),body=makeHumanBodyPreview(base),joints=makeHumanBaseHeights(base,body.fitVertices);
const hip=makeHipBaseline(base,body,joints.Hip),waist=makeWaistBaseline(base,body,joints);
assert.ok(waist.level>64&&waist.level<66&&waist.width>.13&&waist.width<.17);
assert.ok(waist.width<hip.width&&Math.abs(waist.center)<.001*waist.height);
assert.equal(makeWaistBaseline(base,body,{}),null);
function reference(widthFactor,dY=0,level=waist.level){
 const height=1000,y=height*(1-level/100),half=height*waist.width*widthFactor/2;
 return {anchors:[{x:500,y:0},{x:500,y:height}],marks:{
  [waistEdgeNames[0]]:{x:500-half,y},[waistEdgeNames[1]]:{x:500+half,y:y+dY*height}}};
}
assert.match(waistWidthPlan(null,waist).reason,/outer waist edges/);
assert.match(waistWidthPlan(reference(1.1,0,joints.Hip),waist).reason,/waist height/);
assert.match(waistWidthPlan(reference(1.1,.04),waist).reason,/level/);
assert.match(waistWidthPlan(reference(-1),waist).reason,/opposite/);
assert.match(waistWidthPlan(reference(1),waist).reason,/already matches/);
assert.ok(Math.abs(waistWidthPlan(reference(1.08),waist).relative-.08)<1e-12);
const floor=hip.y-hip.height*hip.level/100;
const knees=previewKneeFit(base,{shift:3,base:joints.Knee,hip:joints.Hip},floor,floor+hip.height);
const hips=applyHipWidth(knees,{...hip,relative:.15},base.v);
const original=exportOBJ(base);
for(const width of [.70,1.40]){
 const plan=waistWidthPlan(reference(width),waist);
 assert.equal(plan.relative,Math.sign(width-1)*.15);
 const only=applyWaistWidth(base,plan),all=applyWaistWidth(hips,plan,base.v);
 assert.equal(all.vt,base.vt);assert.equal(all.f,base.f);
 let changed=0;
 for(let i=0;i<base.v.length;i++){
  const [x,y,z]=base.v[i],p=only.v[i],q=hips.v[i],r=all.v[i];
  assert.ok(Math.abs(r[0]-(q[0]+(p[0]-x)))<1e-12);
  assert.equal(r[1],q[1]);assert.equal(r[2],z);
  if(Math.abs((y-waist.y)/waist.height)>=.105||Math.abs((x-waist.center)/waist.height)>=.165){
   assert.equal(r,q);continue;
  }
  if(p[0]!==x){changed++;assert.ok((p[0]-x)*(x-waist.center)*plan.relative>0);}
 }
 assert.ok(changed>500&&changed<base.v.length/3);
 // Sample the actual X mapping across the overlap at both width extremes.
 const probes=Array.from({length:141},(_,j)=>Array.from({length:81},(_,i)=>[(i-40)*.006*waist.height,hip.y+(.22*j/140)*waist.height,0]));
 for(const hipScale of [-.15,.15])for(const row of probes){
  const first=applyHipWidth({v:row},{...hip,relative:hipScale});
  const both=applyWaistWidth(first,plan,row).v;
  assert.ok(both.slice(1).every((p,i)=>p[0]>both[i][0]));
 }
}
assert.equal(exportOBJ(base),original);
console.log('PASS: waist marks/limits, unchanged hip plane and extremities, monotonic combined widths, exact axis/UV/topology insurance');
