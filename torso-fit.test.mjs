import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseOBJ,exportOBJ} from './engine.mjs';
import {makeHumanBodyPreview} from './sample.mjs';
import {makeHumanBaseHeights} from './comparison.mjs';
import {makeHipBaseline,makeWaistBaseline,makeTorsoBaselines,applyHipWidth,applyWaistWidth,torsoFits,torsoFitPlan,applyTorsoFit} from './hip-fit.mjs';
import {previewKneeFit} from './knee-fit.mjs';

const base=parseOBJ(await readFile(process.argv[2],'utf8')),body=makeHumanBodyPreview(base);
const heights=makeHumanBaseHeights(base,body.fitVertices),torso=makeTorsoBaselines(base,body,heights);
const hip=makeHipBaseline(base,body,heights.Hip),waist=makeWaistBaseline(base,body,heights);
const floor=hip.y-hip.height*hip.level/100;
const knee=previewKneeFit(base,{shift:3,base:heights.Knee,hip:heights.Hip},floor,floor+hip.height);
const legacy=applyWaistWidth(applyHipWidth(knee,{...hip,relative:.15},base.v),{...waist,relative:-.15},base.v);
const original=exportOBJ(base);
for(const f of torsoFits){
 const b=torso[f.id], [l,r]=f.marks;
 assert.ok(b&&b.width>.099&&b.width<.19,f.id);
 const ref=(scale,skew=0,offset=0)=>({anchors:[{y:10},{y:510}],marks:{
  [l]:{x:100,y:510-b.level*5+offset},[r]:{x:100+500*b.width*scale,y:510-b.level*5+skew+offset}
 }});
 assert.match(torsoFitPlan(f,ref(1),null).reason,/unavailable/); // planner requires a baseline
 assert.match(torsoFitPlan(f,ref(1),b).reason,/already matches/);
 assert.match(torsoFitPlan(f,ref(1.1,20),b).reason,/level/);
 assert.match(torsoFitPlan(f,ref(1.1,0,35),b).reason,/height/);
 assert.match(torsoFitPlan(f,ref(-1),b).reason,/opposite/);
 assert.match(torsoFitPlan(f,{...ref(1.1),picking:true},b).reason,new RegExp(f.view?'side':'front'));
 assert.ok(Math.abs(torsoFitPlan(f,ref(1.08),b).relative-.08)<1e-12);
 for(const scale of [.80,1.6]){
  const plan=torsoFitPlan(f,ref(scale),b),axis=f.axis;
  assert.ok(Math.abs(plan.relative-Math.sign(scale-1)*f.limit)<1e-12);
  const result=applyTorsoFit(f,legacy,plan,base.v);
  assert.equal(result.f,base.f);assert.equal(result.vt,base.vt);
  let changed=0;
  for(let i=0;i<base.v.length;i++){
   const p=base.v[i],q=legacy.v[i],r=result.v[i];
   for(let j=0;j<3;j++)if(j!==axis)assert.equal(r[j],q[j]);
   const lateral=Math.abs(axis===2?p[0]:p[0]-plan.center)/b.height;
   if(Math.abs(p[1]-b.y)>=b.height*f.span||lateral>=f.outer){assert.equal(q,r);continue;}
   if(r[axis]!==q[axis]){changed++;assert.ok((r[axis]-q[axis])*(p[axis]-b.center)*plan.relative>0);}
  }
  assert.ok(changed>250&&changed<base.v.length/3,f.id);
 }
}
// Horizontal mapping stays increasing across all region overlaps, including
// chest narrow + waist wide and the reverse at their maximum permitted shifts.
for(const sign of [-1,1])for(let j=0;j<141;j++){
 const rest=Array.from({length:101},(_,i)=>[(i-50)*.004*hip.height,floor+(.4+.003*j)*hip.height,.04*hip.height]);
 const old=applyWaistWidth(applyHipWidth({v:rest},{...hip,relative:sign*.15},rest),{...waist,relative:-sign*.15},rest);
 const f=torsoFits[0],out=applyTorsoFit(f,old,{...torso[f.id],relative:sign*f.limit},rest).v;
 assert.ok(out.slice(1).every((p,i)=>p[0]>out[i][0]));
}
assert.equal(exportOBJ(base),original);
console.log('PASS: eight marks, four calibrated torso baselines, measurement limits, local axes and combined width order');
