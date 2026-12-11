import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseOBJ,exportOBJ} from './engine.mjs';
import {makeHumanBodyPreview} from './sample.mjs';
import {makeHumanBaseHeights} from './comparison.mjs';
import {makeHipBaseline,applyHipWidth} from './hip-fit.mjs';
import {legFits,makeLegBaselines,legFitPlan,applyLegFit,stylisedLegRange} from './leg-fit.mjs';
const mesh=parseOBJ(await readFile(process.argv[2],'utf8')),body=makeHumanBodyPreview(mesh);
const joints=makeHumanBaseHeights(mesh,body.fitVertices),bases=makeLegBaselines(mesh,body,joints);
const hip=makeHipBaseline(mesh,body,joints.Hip),original=exportOBJ(mesh);
const ref=(f,b,ratio,gap=.06)=>{
 const w=b.width*ratio,sy=900,h=800;
 const x=f.view?[.5-w/2,.5+w/2]:[.5-gap/2-w,.5-gap/2,.5+gap/2,.5+gap/2+w];
 return {anchors:[{y:sy-h},{y:sy}],marks:Object.fromEntries(f.marks.map((name,i)=>[name,{x:20+x[i]*h,y:sy-h*b.level/100}]))};
};
for(const f of legFits){
 const b=bases[f.id],measure=ref(f,b,1.62);
 const realistic=legFitPlan(f,measure,b),wide=legFitPlan(f,measure,b,'stylised');
 assert.equal(realistic.relative,.12);
 assert.equal(realistic.limitReason,'Realistic range limit');
 assert.ok(wide.relative>=.57&&wide.relative<=.63);
 assert.equal(wide.stylised,true);
 const extreme=legFitPlan(f,ref(f,b,1.90),b,'stylised');
 if(f.id==='thighWidth'){
  assert.ok(extreme.relative<stylisedLegRange.widen);
  assert.match(extreme.limitReason,/gap/);
  assert.match(legFitPlan(f,ref(f,b,1.62,0),b).reason,/without overlapping/);
  assert.ok(legFitPlan(f,ref(f,b,1.62,0),b,'stylised').relative>.5);
  assert.match(legFitPlan(f,ref(f,b,1.62,-.005),b,'stylised').reason,/without overlapping/);
 }else{
  assert.equal(extreme.relative,stylisedLegRange.widen);
  assert.equal(extreme.limitReason,'Stylised range limit');
 }
 const narrow=legFitPlan(f,ref(f,b,.5),b,'stylised');
 assert.equal(narrow.relative,-.35);
 for(const plan of [extreme,narrow]){
  const result=applyLegFit(f,mesh,plan);
  assert.equal(result.f,mesh.f);assert.equal(result.vt,mesh.vt);
  let changed=0;
  for(let i=0;i<mesh.v.length;i++){
   const p=mesh.v[i],q=result.v[i];
   for(let a=0;a<3;a++)if(a!==f.axis)assert.equal(p[a],q[a]);
   if(q[f.axis]!==p[f.axis])changed++;
   if(p[1]<b.y-.101*b.height||p[1]>b.y+.072*b.height)assert.equal(q,p);
  }
  assert.ok(changed>600&&changed<mesh.v.length*.45);
  // Exact requested/capped measurement at the guide plane.
  for(const [side,center] of b.centers.entries()){
   const centerX=f.view?(side===0?-1:1)*b.height*.11:center;
   const pair=[-1,1].map(sign=>f.view?[centerX,b.y,center+sign*b.halfWidths[side]]:
      [center+sign*b.halfWidths[side],b.y,0]);
   const moved=applyLegFit(f,{v:pair},plan).v;
   assert.ok(Math.abs((moved[1][f.axis]-moved[0][f.axis])/(2*b.halfWidths[side])-1-plan.relative)<1e-12);
   if(!f.view)assert.ok(moved.every(v=>Math.abs(v[0])>=b.height*.008-1e-10));
  }
  if(!f.view)for(const hipScale of [-.15,.15])for(let yi=0;yi<=120;yi++){
   const y=b.y+(yi-75)*.0015*b.height;
   const row=Array.from({length:501},(_,i)=>[(i-250)*.001*b.height,y,0]);
   const previous=applyHipWidth({v:row},{...hip,relative:hipScale});
   const v=applyLegFit(f,previous,plan,row).v;
   assert.ok(v.slice(1).every((p,i)=>p[0]>v[i][0]),f.id+' width must stay monotonic with hip fit');
  }
 }
}
assert.equal(exportOBJ(mesh),original);
console.log('PASS: bigger giant-like legs, explicit cap/clearance, unchanged height and topology, monotonic inside/outside edge transitions');
