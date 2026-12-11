import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseOBJ} from './engine.mjs';
import {applyFrontProof} from './front-proof.mjs';
import {loadPoseRig,buildPoseRig,poseProof} from './pose-proof.mjs';
import {exportFitNOM} from './nomad-export.mjs';
const [obj,skeleton,weights,casePath]=process.argv.slice(2);
const fetcher=async url=>new Response(await readFile(url.endsWith('.mhskel')?skeleton:weights));
const [sk,w]=await loadPoseRig(fetcher);
await assert.rejects(loadPoseRig(async()=>new Response('{}')),/pinned version/);
const p0=[[-30,-100],[0,-100],[30,-100],[-30,0],[0,0],[30,0],[0,-50]];
const toy={kind:'morphlab-front-proof-v1',centerX:0,floorY:0,height:100,smoothing:10,points:p0.map(p=>[p,[1.25*p[0],p[1]]])};
const mesh=parseOBJ(await readFile(obj,'utf8'));
const delta=(a,b)=>a.map((x,i)=>x-b[i]),dist=(a,b)=>Math.hypot(...delta(a,b));
const area=(v,a,b,c)=>{
  const [u,k,j]=delta(v[b],v[a]),[x,y,z]=delta(v[c],v[a]);
  return Math.hypot(k*z-j*y,j*x-u*z,u*y-k*x);
};
for(const input of [toy,...(casePath?[JSON.parse(await readFile(casePath,'utf8'))]:[])]){
  const proof=applyFrontProof(mesh,input,{useDepth:true}),rig=buildPoseRig(mesh,proof,sk,w),initial=exportFitNOM(proof.base,proof.fitted);
  assert.deepEqual(poseProof(proof,rig).relaxed,proof.fitted.v);
  assert.deepEqual(poseProof(proof,rig,{fit:0}).posed,proof.base.v);
  if(input.depth){
    const old=applyFrontProof(mesh,input);
    assert.ok(proof.fitted.v.every((v,i)=>v[0]===old.fitted.v[i][0]&&v[1]===old.fitted.v[i][1]));
    assert.ok(proof.fitted.v.some((v,i)=>v[2]!==old.fitted.v[i][2]));
    assert.throws(()=>applyFrontProof(mesh,{...input,depth:{...input.depth,bands:[[0,-1,0],[1,1,0]]}},{useDepth:true}),/depth/);
  }
  let minRatio=1;
  for(const fit of [0,.5,1])for(const t of [0,.25,.5,.75,1]){
    const pose=poseProof(proof,rig,{fit,elbow:t,crouch:t});
    const {standingJoints:s,posedJoints:m,relaxed,posed}=pose;
    assert.ok(posed.every(p=>p.every(Number.isFinite)));
    assert.equal(posed.length,proof.base.v.length);
    for(const side of ['L','R']){
      for(const [a,b] of [['upperarm01','lowerarm01'],['lowerarm01','wrist'],['upperleg01','lowerleg01'],['lowerleg01','foot']]){
        const p=a+'.'+side,q=b+'.'+side;
        assert.ok(Math.abs(dist(s[p],s[q])-dist(m[p],m[q]))<1e-8,'bone length must be invariant');
      }
      assert.ok(dist(s['foot.'+side],m['foot.'+side])<.001,'ankle targets should stay planted');
    }
    if(!t)assert.deepEqual(relaxed,posed);
    if(t===1){
      assert.ok(dist(s['wrist.L'],m['wrist.L'])>1 && m.root[1]<s.root[1]);
    }
    for(const face of proof.base.f){
      const [a,b,c,d]=face.corners.map(x=>x[0]);
      for(const tri of [[a,b,c],[a,c,d]]){
        const a0=area(relaxed,...tri);
        if(a0>1e-9)minRatio=Math.min(minRatio,area(posed,...tri)/a0);
      }
    }
  }
  assert.ok(minRatio>.01,'preset sweep must not introduce collapsed faces');
  assert.deepEqual(exportFitNOM(proof.base,proof.fitted),initial,'the pose preview must not mutate the NOM');
  console.log('PASS: rig poses, invariant bone lengths and planted ankles, no near-zero triangles in sampled sweep, byte-identical standing NOM',minRatio.toFixed(4));
}
