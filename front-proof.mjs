// Experimental front-plane proof. Authored correspondences, not an automatic detector.
const kernel=r2=>r2>1e-16?.5*r2*Math.log(r2):0;
const finite=(p,n)=>Array.isArray(p)&&p.length===n&&p.every(Number.isFinite);
function solve(a){
  const n=a.length;
  for(let j=0;j<n;j++){
    let k=j;
    for(let i=j+1;i<n;i++)if(Math.abs(a[i][j])>Math.abs(a[k][j]))k=i;
    if(Math.abs(a[k][j])<1e-12)throw Error('Proof anchors are singular.');
    [a[j],a[k]]=[a[k],a[j]];
    for(let i=j+1;i<n;i++){
      const factor=a[i][j]/a[j][j];a[i][j]=0;
      for(let m=j+1;m<n+2;m++)a[i][m]-=factor*a[j][m];
    }
  }
  for(let j=n-1;j>=0;j--)for(let m=n;m<n+2;m++){
    for(let i=j+1;i<n;i++)a[j][m]-=a[j][i]*a[i][m];
    a[j][m]/=a[j][j];
  }
  return a.map(r=>[r[n],r[n+1]]);
}
export function bodyOnly(mesh){
  const selected=mesh.f.filter(f=>f.group==='body');
  if(!selected.length)throw Error('Use the pinned MakeHuman body.');
  const keep=[0,1].map(i=>[...new Set(selected.flatMap(f=>f.corners.map(c=>c[i])))].sort((a,b)=>a-b));
  const maps=keep.map(keys=>new Map(keys.map((v,i)=>[v,i])));
  return {v:keep[0].map(i=>mesh.v[i]),vt:keep[1].map(i=>mesh.vt[i]),
    f:selected.map(f=>({...f,corners:f.corners.map(c=>c.map((k,i)=>maps[i].get(k)))}))};
}
export function frontWarp(recipe){
  const {kind,centerX,floorY,height,smoothing,points} = recipe??{};
  if(kind!=='morphlab-front-proof-v1'||!finite([centerX,floorY,height,smoothing],4)||
    height<50||height>2048||smoothing<1||smoothing>1e5||!Array.isArray(points)||points.length<6||points.length>256)
    throw Error('Not a supported front proof recipe.');
  const center=[centerX,floorY];
  const normalized=p=>[(p[0]-center[0])/height,(p[1]-center[1])/height];
  const rows=points.map(pair=>{
    if(!Array.isArray(pair)||pair.length!==2||!pair.every(p=>finite(p,2)&&normalized(p).every(x=>Math.abs(x)<3)))
      throw Error('Proof contains invalid correspondences.');
    return pair.map(normalized);
  });
  // Normalizing the chart improves conditioning. The affine constraints make
  // the TPS solution invariant to the extra quadratic term in log scaling.
  const n=rows.length,A=Array.from({length:n+3},()=>new Float64Array(n+5));
  rows.forEach(([[x,y],[u,v]],i)=>{
    rows.forEach(([[a,b]],j)=>{A[i][j]=kernel((x-a)**2+(y-b)**2)});
    A[i][i]+=smoothing/(height*height);
    [1,x,y].forEach((p,k)=>{A[i][n+k]=A[n+k][i]=p});
    A[i][n+3]=u-x;A[i][n+4]=v-y;
  });
  const coeffs=solve(A),[c,dx,dy]=coeffs.slice(n);
  return (x,y)=>{
    let u=x+c[0]+dx[0]*x+dy[0]*y,v=y+c[1]+dx[1]*x+dy[1]*y;
    let a=1+dx[0],b=dy[0],d=dx[1],e=1+dy[1];
    for(let i=0;i<n;i++){
      const sx=x-rows[i][0][0],sy=y-rows[i][0][1],r2=sx*sx+sy*sy;
      if(r2<=1e-16)continue;
      const log=Math.log(r2),k=.5*r2*log,[cu,cv]=coeffs[i],gx=sx*(log+1),gy=sy*(log+1);
      u+=k*cu;v+=k*cv;a+=gx*cu;b+=gy*cu;d+=gx*cv;e+=gy*cv;
    }
    // det((1-t)I+tJ) is a quadratic. Check its minimum on the whole FIT sweep.
    const trace=a+e-2,q=(a-1)*(e-1)-b*d;
    const t=q>0?Math.min(1,Math.max(0,-trace/(2*q))):1;
    return {xy:[u,v],minDet:Math.min(1,1+trace+q,1+trace*t+q*t*t)};
  };
}
export function applyFrontProof(mesh,recipe){
  const base=bodyOnly(mesh),warp=frontWarp(recipe),lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];
  for(const p of base.v)for(let i=0;i<2;i++){lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i]);}
  const center=(lo[0]+hi[0])/2,span=hi[1]-lo[1];
  if(!(span>0))throw Error('Proof mesh is missing standing height.');
  let minDet=1;
  const v=base.v.map(([x,y,z])=>{
    const r=warp((x-center)/span,(lo[1]-y)/span);
    if(!finite(r.xy,2)||!Number.isFinite(r.minDet)||r.minDet<=.08)
      throw Error('The proof would fold or crush a section during the FIT sweep.');
    minDet=Math.min(minDet,r.minDet);
    return [center+span*r.xy[0],lo[1]-span*r.xy[1],z];
  });
  return {base,fitted:{...base,v},minDet};
}
