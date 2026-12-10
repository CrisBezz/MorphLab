import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadMakeHumanSample, makeHumanBodyPreview} from './sample.mjs';
import {parseOBJ,morph,exportOBJ} from './engine.mjs';

const [obj, target] = await Promise.all(process.argv.slice(2,4).map(path=>readFile(path)));
const asset = url => url.endsWith('.obj') ? obj : target;
const fetchAsset = async url => new Response(asset(url));
const {base, target:t} = await loadMakeHumanSample(fetchAsset);
assert.equal(base.v.length,19158);
assert.equal(base.f.length,18486);
assert.equal(t.weight,0);
const preview = makeHumanBodyPreview(base);
assert.equal(preview.faces.length,13378);
assert.ok(preview.faces.every(face=>face.group==='body'));
assert.equal(base.f.filter(face=>face.group==='helper-skirt').length,684);
assert.equal(base.f.filter(face=>face.group==='helper-tights').length,2650);
assert.ok(preview.fitVertices.length < base.v.length);
assert.throws(()=>makeHumanBodyPreview({f:[]}),/missing the body/);
const changed = morph(base,[{...t,weight:1}]);
assert.equal(changed.v.filter((p,i)=>p.some((x,j)=>x!==base.v[i][j])).length,11115);
assert.deepEqual(morph(base,[t]),base);
assert.deepEqual(parseOBJ(exportOBJ(changed)),changed);
await assert.rejects(loadMakeHumanSample(async()=>new Response('',{status:503})),/HTTP 503/);
await assert.rejects(loadMakeHumanSample(async url=>new Response(
  url.endsWith('.obj') ? Buffer.concat([obj,Buffer.from('\n')]) : target)),/expected version/);
console.log('PASS: verified HM08, exact reset, OBJ round-trip, failure and tamper guards');
