import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseOBJ,exportOBJ} from './engine.mjs';
import {makeHumanBodyPreview} from './sample.mjs';
import {makeHumanBaseHeights} from './comparison.mjs';
import {previewKneeFit} from './knee-fit.mjs';
import {hipEdgeNames,makeHipBaseline,hipWidthPlan,applyHipWidth} from './hip-fit.mjs';

const base=parseOBJ(await readFile(process.argv[2],'utf8')), body=makeHumanBodyPreview(base);
const {Hip,Knee}=makeHumanBaseHeights(base,body.fitVertices), b=makeHipBaseline(base,body,Hip);
assert.ok(b.width>.20&&b.width<.21);assert.ok(Math.abs(b.center)<.001*b.height);
const sample=(ratio,dY=0,level=b.level,offset=0,span=1000)=>{
 const y=offset+span*(1-level/100);
 return {anchors:[{x:20,y:offset},{x:20,y:offset+span}],marks:{
  [hipEdgeNames[0]]:{x:200,y},[hipEdgeNames[1]]:{x:200+span*b.width*ratio,y:y+dY*span}}};
};
assert.match(hipWidthPlan(null,b).reason,/both outer hip/);
assert.match(hipWidthPlan({...sample(1.1),picking:true},b).reason,/aligning/);
assert.match(hipWidthPlan(sample(-1),b).reason,/opposite/);
assert.match(hipWidthPlan(sample(1.1,.04),b).reason,/level/);
assert.match(hipWidthPlan(sample(1.1,0,40),b).reason,/hip height/);
assert.match(hipWidthPlan(sample(1),b).reason,/already matches/);
assert.ok(Math.abs(hipWidthPlan(sample(1.07,0,b.level,40,430),b).relative-.07)<1e-12);
const floor=b.y-b.level*b.height/100;
const knees=previewKneeFit(base,{shift:3,base:Knee,hip:Hip},floor,floor+b.height);
const before=exportOBJ(base);
for(const [ratio,bound] of [[1.45,.15],[.70,-.15]]){
 const plan=hipWidthPlan(sample(ratio),b);assert.equal(plan.relative,bound);
 const hips=applyHipWidth(base,plan),both=applyHipWidth(knees,plan,base.v);
 assert.equal(hips.f,base.f);assert.equal(both.vt,base.vt);
 let touched=0;
 for(let i=0;i<base.v.length;i++){
  const p=base.v[i],v=hips.v[i],k=knees.v[i],t=both.v[i];
  assert.deepEqual(t,[v[0],k[1],p[2]]);
  assert.equal(v[1],p[1]);assert.equal(v[2],p[2]);
  if(Math.abs(p[1]-b.y)>=b.height*.12||Math.abs(p[0]-b.center)>=b.height*.205)assert.equal(v,p);
  if(v[0]!==p[0]){
   touched++;
   const scale=(v[0]-b.center)/(p[0]-b.center);
   assert.ok(scale>=.85-1e-10&&scale<=1.15+1e-10);
   assert.equal(Math.sign(scale-1),Math.sign(bound));
  }
 }
 assert.ok(touched>1000&&touched<base.v.length/2);
}
assert.equal(exportOBJ(base),before);
console.log('PASS: real HM08 hip baseline, calibration, clamp, protected extremities, topology, and independent knee + hip axes');
