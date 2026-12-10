export const landmarkNames=Object.freeze(['Shoulder','Hip','Knee']);

const jointGroups=Object.freeze({
  Shoulder:['joint-l-shoulder','joint-r-shoulder'],
  Hip:['joint-l-upper-leg','joint-r-upper-leg'],
  Knee:['joint-l-knee','joint-r-knee']
});

// Use each marker's unique vertices, not face-corner weights. Average the
// left and right centres because reference marks describe the joint level.
export function makeHumanBaseHeights(mesh,fitVertices){
  let floor=Infinity,crown=-Infinity;
  for(const p of fitVertices){floor=Math.min(floor,p[1]);crown=Math.max(crown,p[1]);}
  const span=crown-floor;
  if(!Number.isFinite(span)||span<=0)return null;
  const groups=new Map(Object.values(jointGroups).flat().map(name=>[name,new Set()]));
  for(const face of mesh.f){
    const indices=groups.get(face.group);
    if(indices)for(const [index] of face.corners)indices.add(index);
  }
  const result={};
  for(const [label,pair] of Object.entries(jointGroups)){
    const centers=pair.map(name=>{
      const indices=groups.get(name);if(!indices.size)return null;
      let sum=0;for(const index of indices)sum+=mesh.v[index][1];
      return sum/indices.size;
    });
    if(centers.every(Number.isFinite))result[label]=100*((centers[0]+centers[1])/2-floor)/span;
  }
  return result;
}

export function referenceHeight(ref,label){
  const point=ref?.marks?.[label],anchors=ref?.anchors;
  if(!point||!anchors)return null;
  const [crown,soles]=anchors,span=soles.y-crown.y;
  return Number.isFinite(point.y)&&Number.isFinite(span)&&span>0?100*(soles.y-point.y)/span:null;
}

export function compareLandmarks(front,side,base){
  return landmarkNames.map(label=>{
    const f=referenceHeight(front,label),s=referenceHeight(side,label),b=base?.[label]??null;
    const paired=f!==null&&s!==null;
    return {label,front:f,side:s,base:b,viewGap:paired?f-s:null,
      baseGap:paired&&b!==null?(f+s)/2-b:null};
  });
}
