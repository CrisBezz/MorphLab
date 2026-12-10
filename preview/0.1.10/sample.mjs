import {parseOBJ, parseTarget} from './engine.mjs';

const upstream = 'https://raw.githubusercontent.com/makehumancommunity/makehuman/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/';
const files = [
  ['3dobjs/base.obj', '8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c'],
  ['targets/macrodetails/universal-male-young-minmuscle-maxweight.target', '14580444f1480b1c6b396973f8c040cc36e5ca8914addf17d11c5a023a958de2']
];

async function verifiedText([path, hash], fetchAsset, signal) {
  const response = await fetchAsset(upstream + path, {signal, credentials: 'omit', referrerPolicy: 'no-referrer'});
  if (!response.ok) throw Error('MakeHuman download failed (HTTP ' + response.status + ').');
  const bytes = await response.arrayBuffer();
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const actual = Array.from(digest, n => n.toString(16).padStart(2, '0')).join('');
  if (actual !== hash) throw Error('MakeHuman sample file did not match the expected version.');
  return new TextDecoder().decode(bytes);
}

export async function loadMakeHumanSample(fetchAsset = fetch, signal) {
  const [obj, target] = await Promise.all(files.map(file => verifiedText(file, fetchAsset, signal)));
  const base = parseOBJ(obj);
  const rows = parseTarget(target, base.v.length);
  return {base, target: {name: 'Body shape (sample target)', rows, weight: 0}};
}

// The pinned HM08 file names its skin surface "body". Select it for display
// without renumbering a single corner or dropping helpers from the mesh.
export function makeHumanBodyPreview(mesh) {
  const faces = mesh.f.filter(face => face.group === 'body');
  if (!faces.length) throw Error('MakeHuman sample is missing the body surface.');
  const indices = new Set();
  for (const face of faces) for (const [index] of face.corners) indices.add(index);
  return {faces, fitVertices: Array.from(indices, index => mesh.v[index])};
}
