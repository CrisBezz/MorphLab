import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseOBJ,exportOBJ} from './engine.mjs';
import {makeHumanBodyPreview} from './sample.mjs';
import {makeHumanBaseHeights} from './comparison.mjs';
import {kneeFit,previewKneeFit} from './knee-fit.mjs';

const plan=(front,side)=>kneeFit({front,side,base:27},52);
assert.equal(plan(29,28).shift,1.5);
assert.equal(plan(36,35).shift,3);
assert.equal(plan(17,18).shift,-3);
assert.equal(plan(28,30).shift,2);
for(const args of [[28,30.1],[28,null],[-1,1],[99,101],[27.01,27.05],[NaN,28]])
  assert.ok(plan(...args).reason);
assert.ok(kneeFit({front:28,side:28,base:52},52).reason);
assert.equal(kneeFit({front:2,side:2,base:1},100).shift,1/3);
const mesh={v:[-1,0,10,27,40,52,100].map(y=>[1,y,2]),vt:[],f:[]};
const adjusted=previewKneeFit(mesh,plan(36,35),0,100);
assert.deepEqual(adjusted.v.map(v=>v[1]).filter((_,i)=>[0,1,3,5,6].includes(i)),[-1,0,30,52,100]);
assert.equal(mesh.v[3][1],27);

const base=parseOBJ(await readFile(process.argv[2],'utf8'));
const {fitVertices}=makeHumanBodyPreview(base);
const baseHeights=makeHumanBaseHeights(base,fitVertices);
const floor=Math.min(...fitVertices.map(v=>v[1])),crown=Math.max(...fitVertices.map(v=>v[1]));
const original=exportOBJ(base);
for(const shift of [-3,3]){
  const fit=kneeFit({front:baseHeights.Knee+shift*2,side:baseHeights.Knee+shift*2,base:baseHeights.Knee},baseHeights.Hip);
  assert.equal(fit.shift,shift);
  const warped=previewKneeFit(base,fit,floor,crown);
  assert.equal(warped.f,base.f);assert.equal(warped.vt,base.vt);
  assert.equal(warped.v.length,base.v.length);
  const hip=floor+(crown-floor)*baseHeights.Hip/100;
  let changed=0;
  for(const [i,[x,y,z]] of base.v.entries()){
    const [a,b,c]=warped.v[i];
    assert.equal(a,x);assert.equal(c,z);
    if(y<=floor||y>=hip)assert.equal(b,y);
    if(b!==y){changed++;assert.equal(Math.sign(b-y),Math.sign(shift));}
  }
  assert.ok(changed>1000);
  const ordered=base.v.map((p,i)=>[p[1],warped.v[i][1]]).sort((a,b)=>a[0]-b[0]);
  for(let i=1;i<ordered.length;i++){
    if(ordered[i][0]>ordered[i-1][0])assert.ok(ordered[i][1]>ordered[i-1][1]);
  }
  const heights=makeHumanBaseHeights(warped,makeHumanBodyPreview(warped).fitVertices);
  assert.ok(Math.abs(heights.Knee-baseHeights.Knee-shift)<.03);
  assert.equal(exportOBJ(base),original);
}
console.log('PASS: paired marks, limit and refusal rules, real HM08 knee shift, fixed anchors, topology and immutable source');
