// Editable NOM fields follow CrisBezz/BoxLab's src/nomad-export-core.js.
// Keep indexed OBJ geometry and UVs in order. Do not weld or triangulate.
const floatOK=n=>Number.isFinite(n)&&Number.isFinite(Math.fround(n));
const vectorOK=(v,n)=>v?.length===n&&v.every(floatOK);

export function nomadGeometry(base,fitted){
  const {v,vt,f}=base;
  if(!v.length||!f.length||v.length!==fitted.v.length||fitted.f!==f||fitted.vt!==vt)
    throw Error('NOM requires the original and fitted mesh to share identical topology and UVs.');
  if(v.some(p=>!vectorOK(p,3))||fitted.v.some(p=>!vectorOK(p,3))||vt.some(p=>!vectorOK(p,2)||!floatOK(1-p[1])))
    throw Error('NOM requires finite 32-bit vertex and UV coordinates.');
  const offsets=v.map((p,i)=>fitted.v[i].map((value,j)=>Math.fround(value)-Math.fround(p[j])));
  if(offsets.some(p=>!vectorOK(p,3))||!offsets.some(p=>p.some(n=>Math.fround(n)!==0)))
    throw Error('NOM requires a finite, nonempty sculpt layer.');
  const slot=new Map(),faces=[],facesUV=[],faceGroup=[];
  for(const {group,corners} of f){
    if(corners.length!==3&&corners.length!==4)throw Error('NOM export requires triangles or quads.');
    if(corners.some(([a,b])=>!Number.isInteger(a)||a<0||a>=v.length||
      !Number.isInteger(b)||b<0||b>=vt.length)||new Set(corners.map(c=>c[0])).size!==corners.length)
      throw Error('NOM export requires valid face indices and a complete indexed UV map.');
    if(!slot.has(group)){
      if(slot.size===32768)throw Error('NOM supports at most 32,768 face groups.');
      slot.set(group,slot.size);
    }
    const quad=corners.length===3?[...corners,[-1,-1]]:corners;
    faces.push(quad.map(c=>c[0]));facesUV.push(quad.map(c=>c[1]));faceGroup.push([slot.get(group)]);
  }
  return {vertices:v,uvs:vt.map(([u,v])=>[u,1-v]),faces,facesUV,faceGroup,groups:[...slot.keys()],offsets};
}
