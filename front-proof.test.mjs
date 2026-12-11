import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseOBJ} from './engine.mjs';
import {frontWarp,applyFrontProof} from './front-proof.mjs';

const affine=(x,y)=>[1.35*x+10,.9*y-5];
const recipe={kind:'morphlab-front-proof-v1',centerX:0,floorY:0,height:100,smoothing:10,
  points:[[-30,-100],[0,-100],[30,-100],[-30,0],[0,0],[30,0],[0,-50]].map(p=>[p,affine(...p)])};
const warp=frontWarp(recipe);
for(const [x,y] of [[0,-.5],[.2,-.7],[-.5,.5]]){
  const {xy,minDet}=warp(x,y);
  assert.ok(Math.abs(xy[0]-(x*1.35+.1))<1e-7&&Math.abs(xy[1]-(y*.9-.05))<1e-7);
  assert.ok(minDet>.99);
}
const mesh=parseOBJ(await readFile(process.argv[2],'utf8'));
const {base,fitted}=applyFrontProof(mesh,recipe);
assert.equal(base.v.length,13380);
assert.equal(base.f.length,13378);
assert.equal(base.f,fitted.f);
assert.equal(base.vt,fitted.vt);
assert.ok(base.v.every((p,i)=>p[2]===fitted.v[i][2]));
assert.throws(()=>applyFrontProof(mesh,{...recipe,points:recipe.points.map(([p])=>[p,[-p[0],p[1]]])}),/fold/);
assert.throws(()=>frontWarp({...recipe,points:recipe.points.map(([p])=>[p,[Infinity,0]])}),/invalid/);
console.log('PASS: affine precision, body-only topology, immutable depth, invalid recipe and folding refusal');
