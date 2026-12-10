import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseOBJ,exportOBJ} from './engine.mjs';
import {makeHumanBodyPreview} from './sample.mjs';
import {compareLandmarks,referenceHeight,makeHumanBaseHeights} from './comparison.mjs';

const ref=(crown,soles,shoulder)=>({anchors:[{y:crown},{y:soles}],marks:{Shoulder:{y:shoulder}}});
const front=ref(40,340,100),side=ref(50,250,110),base={Shoulder:75};
assert.equal(referenceHeight(front,'Shoulder'),80);
assert.equal(referenceHeight(side,'Shoulder'),70);
assert.equal(referenceHeight(ref(50,50,30),'Shoulder'),null);
assert.equal(referenceHeight(ref(50,40,30),'Shoulder'),null);
assert.equal(referenceHeight({marks:front.marks},'Shoulder'),null);
assert.equal(referenceHeight(front,'Hip'),null);
assert.deepEqual(compareLandmarks(front,side,base)[0],{
  label:'Shoulder',front:80,side:70,base:75,viewGap:10,baseGap:0
});
assert.equal(compareLandmarks(side,front,{Shoulder:80})[0].viewGap,-10);
assert.equal(compareLandmarks(side,front,{Shoulder:80})[0].baseGap,-5);
assert.equal(compareLandmarks(front,null,base)[0].viewGap,null);
assert.equal(compareLandmarks(front,null,base)[0].baseGap,null);
assert.equal(compareLandmarks(front,side,null)[0].base,null);
const mesh=parseOBJ(await readFile(process.argv[2],'utf8'));
const codeBefore=exportOBJ(mesh),body=makeHumanBodyPreview(mesh);
const real=makeHumanBaseHeights(mesh,body.fitVertices);
assert.deepEqual(Object.fromEntries(Object.entries(real).map(([k,v])=>[k,v.toFixed(1)])),
  {Shoulder:'80.5',Hip:'51.9',Knee:'26.8'});
assert.equal(exportOBJ(mesh),codeBefore);
assert.equal(makeHumanBaseHeights(mesh,[]),null);
assert.deepEqual(makeHumanBaseHeights({...mesh,f:[]},body.fitVertices),{});
console.log('PASS: paired heights, signed gaps, missing marks, and immutable HM08 baseline');
