import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {parseOBJ} from './engine.mjs';
import {makeHumanBodyPreview} from './sample.mjs';
import {makeHumanBaseHeights} from './comparison.mjs';
import {previewKneeFit} from './knee-fit.mjs';
import {exportFitNOM} from './nomad-export.mjs';
import {armFits,makeArmBaselines,applyArmFit} from './arm-fit.mjs';
import {legFits,makeLegBaselines,applyLegFit} from './leg-fit.mjs';
import {makeHipBaseline,applyHipWidth,makeWaistBaseline,applyWaistWidth,torsoFits,makeTorsoBaselines,applyTorsoFit} from './hip-fit.mjs';

function read(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 assert.equal(new TextDecoder().decode(bytes.subarray(0,12)),'Nomad Sculpt');
 assert.equal(v.getUint32(12,true),7);
 const [size,jo,jl,bo,bl,thumb,width]=Array.from({length:7},(_,i)=>Number(v.getBigUint64(16+i*8,true)));
 assert.equal(size,bytes.length);assert.equal(bo+bl,size);assert.equal(jo,72);assert.equal(thumb,0);assert.equal(width,0);
 assert.equal(bo%4,0);assert.ok(bo>=jo+jl);
 return {metadata:JSON.parse(new TextDecoder().decode(bytes.subarray(jo,jo+jl))),bin:bytes.subarray(bo)};
}
function field(bin,desc){
 assert.ok(desc.offset>=0&&desc.offset+desc.length<=bin.length);
 const bytes=bin.subarray(desc.offset,desc.offset+desc.length);
 assert.equal(desc.lz4,false);
 return new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
}

function check(base,fit){
 const bytes=exportFitNOM(base,fit),{metadata,bin}=read(bytes);
 const [mesh]=metadata.meshes,[node]=metadata.scene,[layer]=mesh.layers;
 assert.equal(metadata.meshes.length,1);assert.equal(metadata.scene.length,1);
 assert.equal(node.mesh,0);assert.equal(mesh.active_layer,0);assert.equal(mesh.mesh_type,'mesh');assert.equal(mesh.layers.length,1);
 assert.equal(layer.name,'FIT');assert.equal(layer.visible,true);assert.equal(layer.visible_offset,true);
 assert.equal(layer.factor,1);assert.equal(layer.factor_offset,1);assert.equal(layer.offsets.count,base.v.length);
 assert.equal(mesh.count_face,base.f.length);assert.equal(mesh.count_uv,base.vt.length);
 const xyz=field(bin,mesh.vertices),delta=field(bin,layer.offsets),face=field(bin,mesh.faces),uvface=field(bin,mesh.faces_uv),uvs=field(bin,mesh.uvs),group=field(bin,mesh.faces_group);
 for(let i=0;i<base.v.length;i++)for(let j=0;j<3;j++){
  const k=(3*i+j)*4,saved=xyz.getFloat32(k,true),offset=delta.getFloat32(k,true);
  assert.equal(saved,Math.fround(fit.v[i][j]));
  for(const intensity of [0,.5,1]){
   const actual=saved-(1-intensity)*offset,want=base.v[i][j]+intensity*(fit.v[i][j]-base.v[i][j]);
   assert.ok(Math.abs(actual-want)<2e-6);
  }
 }
 for(let i=0;i<base.f.length;i++){
  const {corners,group:name}=base.f[i],q=corners.length===3?[...corners,[-1,-1]]:corners;
  assert.equal(mesh.groups[group.getUint16(2*i,true)].name,name);
  for(let j=0;j<4;j++){assert.equal(face.getInt32(i*16+j*4,true),q[j][0]);assert.equal(uvface.getInt32(i*16+j*4,true),q[j][1]);}
 }
 for(let i=0;i<base.vt.length;i++)for(let j=0;j<2;j++)assert.equal(uvs.getFloat32(i*8+j*4,true),Math.fround(j===1?1-base.vt[i][j]:base.vt[i][j]));
 return bytes;
}
const tiny=parseOBJ('v 0 0 0\nv 1 0 0\nv 0 1 0\nvt 0 0\nvt 1 0\nvt 0 1\ng Face\nf 1/1 2/2 3/3');
const moved={...tiny,v:[[0,0,0],[1,0,0],[0,1.25,0]]};
check(tiny,moved);
assert.throws(()=>exportFitNOM(tiny,tiny),/nonempty/);
assert.throws(()=>exportFitNOM(tiny,{...moved,f:[...tiny.f]}),/identical topology/);
const incomplete={...tiny,vt:[]};
assert.throws(()=>exportFitNOM(incomplete,{...moved,vt:incomplete.vt}),/complete indexed UV/);

const base=parseOBJ(await readFile(process.argv[2],'utf8')),body=makeHumanBodyPreview(base).fitVertices;
const {Knee, Hip}=makeHumanBaseHeights(base,body),lo=Math.min(...body.map(p=>p[1])),hi=Math.max(...body.map(p=>p[1]));
for(const shift of [-3,3]){
 const fit=previewKneeFit(base,{shift,base:Knee,hip:Hip},lo,hi),bytes=check(base,fit);
 if(process.argv[3]&&shift>0)await writeFile(process.argv[3],bytes);
}
const bodyMesh=makeHumanBodyPreview(base);
const hip=makeHipBaseline(base,bodyMesh,Hip),waist=makeWaistBaseline(base,bodyMesh,makeHumanBaseHeights(base,body));
for(const relative of [-.15,.15]){
 const fit=applyHipWidth(base,{...hip,relative});
 check(base,fit);
 const knees=previewKneeFit(base,{shift:3,base:Knee,hip:Hip},lo,hi);
 const combined=applyHipWidth(knees,{...hip,relative},base.v);
 check(base,combined);
 check(base,applyWaistWidth(base,{...waist,relative}));
 check(base,applyWaistWidth(combined,{...waist,relative:-relative},base.v));
}
const torso=makeTorsoBaselines(base,bodyMesh,makeHumanBaseHeights(base,body));
const legs=makeLegBaselines(base,bodyMesh,makeHumanBaseHeights(base,body)),arms=makeArmBaselines(base,bodyMesh);
for(const sign of [-1,1]){
 let all=previewKneeFit(base,{shift:sign*3,base:Knee,hip:Hip},lo,hi);
 all=applyWaistWidth(applyHipWidth(all,{...hip,relative:.15*sign},base.v),{...waist,relative:-.15*sign},base.v);
 for(const fit of torsoFits){
  const plan={...torso[fit.id],relative:sign*fit.limit};
  check(base,applyTorsoFit(fit,base,plan,base.v));
  all=applyTorsoFit(fit,all,plan,base.v);
 }
 check(base,all);
 const torsoAndKnees=all;
 for(const fit of legFits){
   const plan={...legs[fit.id],relative:-sign*fit.limit};
   check(base,applyLegFit(fit,base,plan));
   all=applyLegFit(fit,all,plan,base.v);
 }
 check(base,all);
 let stylised=torsoAndKnees;
 for(const fit of legFits){
   const b=legs[fit.id];
   const relative=sign<0?-.35:Math.min(.65,b.gapLimit);
   stylised=applyLegFit(fit,stylised,{...b,relative,stylised:true},base.v);
 }
 check(base,stylised);
 for(const fit of armFits){
  const plan={...arms[fit.id],relative:sign*fit.limit};
  check(base,applyArmFit(fit,base,plan,base.v));
  stylised=applyArmFit(fit,stylised,plan,base.v);
 }
 check(base,stylised);
}
console.log('PASS: NOM v7 header, FIT data, exact topology and UV indices, 0/50/100% and both directions on HM08');
