import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseOBJ,exportOBJ} from './engine.mjs';
import {makeHumanBodyPreview} from './sample.mjs';
import {makeHumanBaseHeights} from './comparison.mjs';
import {previewKneeFit} from './knee-fit.mjs';
import {legFits,makeLegBaselines,legFitPlan,applyLegFit} from './leg-fit.mjs';
const mesh=parseOBJ(await readFile(process.argv[2],'utf8')),body=makeHumanBodyPreview(mesh);
const joints=makeHumanBaseHeights(mesh,body.fitVertices),bases=makeLegBaselines(mesh,body,joints);
assert.equal(legFits.flatMap(f=>f.marks).length,12);
assert.deepEqual(makeLegBaselines(mesh,body,{}),{});
const sample=(f,b,ratio,shift=0,uneven=1,skew=0)=>{
 const size=b.width*ratio,pts=f.view?[.5-size/2,.5+size/2]:[.31-size/2,.31+size/2,.69-size*uneven/2,.69+size*uneven/2];
 const sy=900,h=800;
 return {anchors:[{y:sy-h},{y:sy}],marks:Object.fromEntries(f.marks.map((key,i)=>[key,{x:20+pts[i]*h,y:sy-h*(b.level+shift+(i===1?skew:0))/100}]))};
};
const first=bases.thighWidth,floor=first.y-first.level*first.height/100;
const knees=previewKneeFit(mesh,{shift:3,base:joints.Knee,hip:joints.Hip},floor,floor+first.height);
let installed=knees;const original=exportOBJ(mesh);
for(const f of legFits){
 const b=bases[f.id];
 assert.ok(b&&b.width>.055&&b.width<.105);
 assert.ok(f.region==='thigh'?b.level>39&&b.level<41:b.level>16&&b.level<19);
 assert.match(legFitPlan(f,null,b).reason,/aligned/);
 assert.match(legFitPlan(f,sample(f,b,1),b).reason,/matches/);
 assert.match(legFitPlan(f,sample(f,b,1.4,8),b).reason,/guide/);
 assert.match(legFitPlan(f,sample(f,b,1.2,0,1,3),b).reason,/level/);
 const reversed=sample(f,b,1.3);reversed.marks[f.marks[0]].x=reversed.marks[f.marks[1]].x+1;
 assert.match(legFitPlan(f,reversed,b).reason,/order/);
 if(!f.view)assert.match(legFitPlan(f,sample(f,b,1.2,0,1.5),b).reason,/differ too much/);
 const prior=installed;
 for(const ratio of [.75,1.4]){
  const plan=legFitPlan(f,sample(f,b,ratio),b),axis=f.axis;
  assert.equal(plan.relative,Math.sign(ratio-1)*f.limit);
  const fitted=applyLegFit(f,prior,plan,mesh.v);
  let count=0;
  for(let i=0;i<mesh.v.length;i++){
   const rest=mesh.v[i],old=prior.v[i],now=fitted.v[i];
   for(let j=0;j<3;j++)if(j!==axis)assert.equal(now[j],old[j]);
   if(Math.abs(rest[1]-b.y)>=b.height*f.span)assert.equal(now,old);
   if(axis===0&&rest[0]!==0)assert.equal(Math.sign(now[0]),Math.sign(rest[0]));
   if(now[axis]!==old[axis])count++;
  }
  assert.ok(count>600&&count<mesh.v.length/3,f.id);
  assert.equal(fitted.f,mesh.f);assert.equal(fitted.vt,mesh.vt);
  installed=fitted;
 }
}
// No X fold-over at the thigh/calf split, even at maximum change.
for(const f of legFits.filter(f=>f.axis===0)){
 const b=bases[f.id],row=Array.from({length:321},(_,i)=>[(i-160)*.0015*b.height,b.y,0]);
 for(const relative of [-f.limit,f.limit]){
  const v=applyLegFit(f,{v:row},{...b,relative}).v;
  assert.ok(v.slice(1).every((p,i)=>p[0]>v[i][0]));
 }
}
assert.equal(exportOBJ(mesh),original);
console.log('PASS: 12 leg marks, separated legs, capped local X/Z fits, preserved knee height, monotonic width, exact topology/UVs');
