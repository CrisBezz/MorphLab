import assert from 'node:assert/strict';
import {centeredReference,referencePoint,alignReference} from './alignment.mjs';
const fit=centeredReference(200,400,450,300);
assert.deepEqual(fit,{x:150,y:0,scale:.75});
const crown=referencePoint({x:225,y:30},fit,200,400);
const soles=referencePoint({x:240,y:255},fit,200,400);
assert.deepEqual(crown,{x:100,y:40});
assert.deepEqual(soles,{x:120,y:340});
assert.equal(referencePoint({x:100,y:25},fit,200,400),null);
for(const projection of [{centerX:225,top:30,bottom:270},{centerX:320,top:60,bottom:540}]){
  const {x,y,scale}=alignReference(crown,soles,projection);
  assert.equal(y+crown.y*scale,projection.top);
  assert.equal(y+soles.y*scale,projection.bottom);
  assert.equal(x+(crown.x+soles.x)/2*scale,projection.centerX);
}
assert.equal(alignReference(soles,crown,{centerX:225,top:30,bottom:270}),null);
assert.equal(alignReference(crown,crown,{centerX:225,top:30,bottom:270}),null);
assert.equal(alignReference(crown,soles,{centerX:225,top:30,bottom:30}),null);
console.log('PASS: reference hit-testing, uniform scale, translation, resize and invalid anchors');
