import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseOBJ,exportOBJ} from './engine.mjs';
import {makeHumanBodyPreview} from './sample.mjs';
import {makeHumanBaseHeights} from './comparison.mjs';
import {torsoFits,makeTorsoBaselines,applyTorsoFit} from './hip-fit.mjs';
import {armFits,makeArmBaselines,armFitPlan,applyArmFit} from './arm-fit.mjs';
const m=parseOBJ(await readFile(process.argv[2],'utf8')),body=makeHumanBodyPreview(m),heights=makeHumanBaseHeights(m,body.fitVertices);
const profiles=makeArmBaselines(m,body),chest=torsoFits[0],torso=makeTorsoBaselines(m,body,heights),start=exportOBJ(m);
assert.equal(armFits.flatMap(f=>f.marks).length,12);
assert.deepEqual(makeArmBaselines({...m,f:body.faces},body),{});
for(const fit of armFits){
 const b=profiles[fit.id];
 assert.ok(b&&b.level>=63&&b.level<=74&&b.width>.03&&b.width<.07);
 const ref=(ratio=1,uneven=1,dy=0)=>{
  const w=b.width*ratio,h=1000,center=.26,sy=800;
  const xs=[.5-center-w/2,.5-center+w/2,.5+center-w*uneven/2,.5+center+w*uneven/2];
  return {anchors:[{y:sy-h},{y:sy}],marks:Object.fromEntries(fit.marks.map((k,i)=>[k,{x:xs[i]*h,y:sy-b.level*h/100+(i===0?dy:0)}]))};
 };
 assert.match(armFitPlan(fit,null,b).reason,/aligned front/);
 assert.match(armFitPlan(fit,ref(),b).reason,/matches/);
 assert.match(armFitPlan(fit,ref(1.2,1.5),b).reason,/arms differ/);
 assert.match(armFitPlan(fit,ref(1.2,1,35),b).reason,/level/);
 const invalid=ref(1.2);invalid.marks[fit.marks[0]].x=invalid.marks[fit.marks[1]].x;
 assert.match(armFitPlan(fit,invalid,b).reason,/image left-to-right/);
 for(const ratio of [.6,1.6]){
  const plan=armFitPlan(fit,ref(ratio),b);
  assert.equal(plan.relative,Math.sign(ratio-1)*.25);
  const out=applyArmFit(fit,m,plan);let changed=0;
  for(let i=0;i<m.v.length;i++){
   assert.equal(out.v[i][1],m.v[i][1]);assert.equal(out.v[i][2],m.v[i][2]);
   const [x,y]=m.v[i];
   if(y<=b.rows[0].y||y>=b.rows.at(-1).y||Math.abs(x)<b.height*.075)assert.equal(out.v[i],m.v[i]);
   if(out.v[i][0]!==x)changed++;
  }
  assert.ok(changed>80&&changed<2000);
  assert.equal(out.vt,m.vt);assert.equal(out.f,m.f);
  for(const [side,a] of b.rows[5].arms.entries()){
   const sign=side?1:-1,pts=[a.inner,2*a.center-a.inner].map(x=>[sign*x,b.y,0]);
   const fitPts=applyArmFit(fit,{v:pts},plan).v;
   assert.ok(Math.abs((fitPts[1][0]-fitPts[0][0])/(pts[1][0]-pts[0][0])-1-plan.relative)<1e-12);
  }
 }
}
for(const sign of [-1,1])for(let i=0;i<=140;i++){
 const rest=Array.from({length:501},(_,j)=>[(j-250)*.0015*profiles.upperArm.height,
   profiles.wrist.rows[0].y+(profiles.upperArm.rows.at(-1).y-profiles.wrist.rows[0].y)*i/140,0]);
 let current=applyTorsoFit(chest,{v:rest},{...torso.chestWidth,relative:-sign*chest.limit},rest);
 for(const [j,fit] of armFits.entries())current=applyArmFit(fit,current,{...profiles[fit.id],relative:sign*(j%2?-1:1)*fit.limit},rest);
 assert.ok(current.v.slice(1).every((p,k)=>p[0]>current.v[k][0]));
}
assert.equal(exportOBJ(m),start);
console.log('PASS: arms/wrists plus existing chest fit preserve torso and axes, monotonic edge transitions and exact topology');
