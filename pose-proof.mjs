// A deliberately limited pose check using MakeHuman's pinned CC0 default rig.
const rigRoot='https://raw.githubusercontent.com/makehumancommunity/makehuman/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/rigs/';
const assets=[
  ['default.mhskel','99f179bce0aa850b45d4191a1d0d234c5851f881c057439470ded3bddf729a24'],
  ['default_weights.mhw','0f3641d651ae3d00ad6b4ccee43142edb109d3bd909d27d9e4139ef1beed8625']
];
export async function loadPoseRig(fetcher=fetch,signal){
  return Promise.all(assets.map(async ([name,hash])=>{
    const res=await fetcher(rigRoot+name,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!res.ok)throw Error('Could not download the pinned MakeHuman rig.');
    const bytes=await res.arrayBuffer();
    const dig=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    if(Array.from(dig,n=>n.toString(16).padStart(2,'0')).join('')!==hash)throw Error('Rig file did not match the pinned version.');
    return JSON.parse(new TextDecoder().decode(bytes));
  }));
}
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,n)=>a.map(x=>x*n);
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const norm=a=>Math.hypot(...a);
const unit=a=>{const n=norm(a);if(n<1e-9)throw Error('Degenerate proof joint.');return mul(a,1/n);};
const I=[1,0,0,0];
const conjugate=([w,x,y,z])=>[w,-x,-y,-z];
function qmul([a,b,c,d],[w,x,y,z]){
  return [a*w-b*x-c*y-d*z,a*x+b*w+c*z-d*y,a*y-b*z+c*w+d*x,a*z+b*y-c*x+d*w];
}
function rot(q,v){
  const [w,...xyz]=q,t=mul(cross(xyz,v),2);
  return add(v,add(mul(t,w),cross(xyz,t)));
}
const qAxis=(axis,angle)=>[Math.cos(angle/2),...mul(axis,Math.sin(angle/2))];
const pivot=(q,p,target=p)=>[q,mul(qmul([0,...sub(target,rot(q,p))],q),.5)];
const sides=['L','R'];
const primary=['upperarm01','lowerarm01','wrist','upperleg01','lowerleg01','foot'];
const animated=['lowerarm01','upperleg01','lowerleg01','foot'].flatMap(k=>sides.map(s=>k+'.'+s));
const keys=['root',...animated],keySet=new Set(keys);

export function buildPoseRig(mesh,proof,skeleton,weightFile){
  const kept=[...new Set(mesh.f.filter(f=>f.group==='body').flatMap(f=>f.corners.map(c=>c[0])))].sort((a,b)=>a-b);
  if(kept.length!==proof.base.v.length||kept.some((k,i)=>mesh.v[k]!==proof.base.v[i]))throw Error('Pose weights require the pinned HM08 body in source order.');
  const index=new Map(kept.map((k,i)=>[k,i])),weights=kept.map(()=>new Float64Array(keys.length));
  const {bones,joints}=skeleton;
  for(const [name,entries] of Object.entries(weightFile.weights)){
    let bone=name, hops=0;
    while(!keySet.has(bone)){
      const entry=bones[bone];if(!entry||++hops>100)throw Error('Invalid bone hierarchy.');
      bone=entry.parent??'root';
    }
    const b=keys.indexOf(bone);
    for(const [k,w] of entries){const i=index.get(k);if(i!==undefined)weights[i][b]+=w;}
  }
  const packed=weights.map(w=>{
    const total=w.reduce((a,b)=>a+b,0);
    if(total<.9||total>1.1)throw Error('Body vertex weights do not match the pinned rig.');
    return Array.from(w,(x,i)=>[i,x/total]).filter(([,x])=>x>0);
  });
  const neutral={},fitted={};
  for(const name of ['root',...primary.flatMap(k=>sides.map(s=>k+'.'+s))]){
    const ids=joints[bones[name].head];
    if(!ids.length||ids.some(id=>!mesh.v[id]))throw Error('Proof bone is missing its anchor.');
    neutral[name]=mul(ids.reduce((v,id)=>add(v,mesh.v[id]),[0,0,0]),1/ids.length);
    fitted[name]=proof.mapPoint(neutral[name]);
  }
  return {packed,neutral,fitted};
}
const lerp=(a,b,t)=>add(a,mul(sub(b,a),t));
function skin(v,weights,transforms){
  const q=[0,0,0,0],d=[0,0,0,0];
  for(const [i,w] of weights){
    const [r,s]=transforms[i];
    for(let k=0;k<4;k++){q[k]+=w*r[k];d[k]+=w*s[k];}
  }
  const n=norm(q),qr=mul(q,1/n),qd=mul(d,1/n);
  return add(rot(qr,v),mul(qmul(qd,conjugate(qr)).slice(1),2));
}
export function poseProof(proof,rig,{fit=1,elbow=0,crouch=0}={}){
  if(![fit,elbow,crouch].every(x=>Number.isFinite(x)&&x>=0&&x<=1))throw Error('Pose proof controls must be in the 0–1 range.');
  const j=Object.fromEntries(Object.entries(rig.neutral).map(([k,p])=>[k,lerp(p,rig.fitted[k],fit)]));
  const relaxed=fit===0?proof.base.v:fit===1?proof.fitted.v:proof.base.v.map((v,i)=>lerp(v,proof.fitted.v[i],fit));
  const x=[1,0,0],rad=Math.PI/180;
  const upper=qAxis(x,-23*rad*crouch),lower=qAxis(x,29*rad*crouch),torso=qAxis(x,17*rad*crouch);
  const feet={}, knees={}, shift=[0,0,0];
  for(const s of sides){
    const hip=j['upperleg01.'+s],knee=j['lowerleg01.'+s],foot=j['foot.'+s];
    knees[s]=add(hip,rot(upper,sub(knee,hip)));
    feet[s]=add(knees[s],rot(lower,sub(foot,knee)));
    const delta=mul(sub(foot,feet[s]),.5);for(let i=0;i<3;i++)shift[i]+=delta[i];
  }
  const tx={root:pivot(torso,j.root,add(j.root,shift))},posed={root:add(j.root,shift)};
  const body=p=>add(add(j.root,shift),rot(torso,sub(p,j.root)));
  for(const s of sides){
    const hip=j['upperleg01.'+s],knee=j['lowerleg01.'+s],foot=j['foot.'+s];
    posed['upperleg01.'+s]=add(hip,shift);posed['lowerleg01.'+s]=add(knees[s],shift);posed['foot.'+s]=add(feet[s],shift);
    tx['upperleg01.'+s]=pivot(upper,hip,posed['upperleg01.'+s]);
    tx['lowerleg01.'+s]=pivot(lower,knee,posed['lowerleg01.'+s]);
    tx['foot.'+s]=pivot(I,foot,posed['foot.'+s]);
    const shoulder=j['upperarm01.'+s],e=j['lowerarm01.'+s],wrist=j['wrist.'+s];
    const flex=qAxis(unit(cross(sub(wrist,e),[0,0,1])),elbow*43*rad);
    posed['upperarm01.'+s]=body(shoulder);posed['lowerarm01.'+s]=body(e);
    posed['wrist.'+s]=body(add(e,rot(flex,sub(wrist,e))));
    tx['lowerarm01.'+s]=pivot(qmul(torso,flex),e,posed['lowerarm01.'+s]);
  }
  const transforms=keys.map(k=>tx[k]);
  const v=elbow||crouch?relaxed.map((p,i)=>skin(p,rig.packed[i],transforms)):relaxed;
  const standing=Object.fromEntries(Object.keys(posed).map(k=>[k,j[k]]));
  return {relaxed,posed:v,standingJoints:standing,posedJoints:posed};
}
