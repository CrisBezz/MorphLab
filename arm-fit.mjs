import {legFitPlan} from './leg-fit.mjs?v=0.1.18';

const ease=t=>t*t*(3-2*t);
function spec(id,region,initial){
  const marks=['Left '+region+' outer edge','Left '+region+' inner edge','Right '+region+' inner edge','Right '+region+' outer edge'];
  return Object.freeze({id,region,initial,name:region+' width',view:0,axis:0,measure:'width',limit:.25,arm:true,marks:Object.freeze(marks)});
}
export const armFits=Object.freeze([spec('upperArm','upper arm','U'),spec('forearm','forearm','F'),spec('wrist','wrist','W')]);

function jointLevels(mesh,floor,height){
  const names=['shoulder','elbow','hand'];
  const byGroup=new Map(names.flatMap(k=>['l','r'].map(s=>['joint-'+s+'-'+k,new Set()])));
  for(const {group,corners} of mesh.f){
    const ids=byGroup.get(group);
    if(ids)for(const [i] of corners)ids.add(i);
  }
  return names.map(k=>{
    const heights=['l','r'].map(s=>{
      const ids=byGroup.get('joint-'+s+'-'+k);
      if(!ids.size)return NaN;
      let y=0;for(const i of ids)y+=mesh.v[i][1];
      return (y/ids.size-floor)/height;
    });
    return (heights[0]+heights[1])/2;
  });
}
function extentsAt(mesh,body,y,height){
  const values=[[],[]];
  for(const {corners} of body.faces)for(let i=0;i<corners.length;i++){
    const a=mesh.v[corners[i][0]],b=mesh.v[corners[(i+1)%corners.length][0]];
    if((a[1]<=y)===(b[1]<=y))continue;
    const x=a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);
    values[x<0?0:1].push(Math.abs(x));
  }
  return values.map(v=>{
    v.sort((a,b)=>a-b);
    let split=-1,gap=height*.015;
    for(let i=1;i<v.length;i++){
      const a=v[i-1],b=v[i];
      if(a<height*.05||a>height*.12||b<height*.107||b-a<=gap)continue;
      gap=b-a;split=i;
    }
    if(split<0)return null;
    const limit=v[split-1]+height*.006, inner=v[split],outer=v.at(-1);
    if(outer-inner<height*.012||outer-inner>height*.11||limit>=inner)return null;
    return {limit,inner,center:(inner+outer)/2};
  });
}
export function makeArmBaselines(mesh,body){
  let floor=Infinity,top=-Infinity;
  for(const [,y] of body.fitVertices){floor=Math.min(floor,y);top=Math.max(top,y);}
  const height=top-floor;
  if(!(height>0))return {};
  const [s,e,w]=jointLevels(mesh,floor,height);
  if(!(s>e&&e>w))return {};
  const upper=e+.30*(s-e),fore=w+.55*(e-w);
  const bands=[[e+.003,upper,upper+.0125],[w+.010,fore,e-.003],[w-.016,w,w+.015]];
  return Object.fromEntries(armFits.map((fit,i)=>{
    const [lo,mid,hi]=bands[i];
    const levels=[...Array.from({length:5},(_,j)=>lo+(mid-lo)*j/5),
      ...Array.from({length:6},(_,j)=>mid+(hi-mid)*j/5)];
    const rows=levels.map(level=>{
      const y=floor+level*height;
      return {y,arms:extentsAt(mesh,body,y,height)};
    });
    if(rows.some(({arms})=>arms.some(a=>!a)))return [fit.id,null];
    const guide=rows[5];
    const width=guide.arms.reduce((sum,a)=>sum+(a.center-a.inner),0)/height;
    const gapLimit=Math.min(...rows.flatMap(({arms})=>arms.map(a=>.78*(a.inner-a.limit)/(a.center-a.inner))));
    return [fit.id,{width,height,level:mid*100,y:guide.y,rows,gapLimit}];
  }));
}
export const armFitPlan=(fit,ref,base)=>legFitPlan(fit,ref,base);
export function applyArmFit(fit,mesh,plan,rest=mesh.v){
  const {rows,y}=plan,lower=rows[0].y,upper=rows.at(-1).y;
  return {...mesh,v:mesh.v.map((p,i)=>{
    const [x,py]=rest[i],r=Math.abs(x);
    if(py<=lower||py>=upper)return p;
    const side=x<0?0:1;
    let j=1;while(rows[j].y<py)j++;
    const a=rows[j-1],b=rows[j],t=(py-a.y)/(b.y-a.y);
    const arm=key=>a.arms[side][key]+t*(b.arms[side][key]-a.arms[side][key]);
    const limit=arm('limit'),inner=arm('inner'),center=arm('center');
    if(r<=limit)return p;
    const longitudinal=py<y?(py-lower)/(y-lower):(upper-py)/(upper-y);
    const factor=1+plan.relative*ease(longitudinal),target=center+(inner-center)*factor;
    let moved=center+(r-center)*factor;
    if(r<inner){
      const t=(r-limit)/(inner-limit),q=factor*(inner-limit)/(target-limit);
      moved=limit+(target-limit)*t/(q+(1-q)*t);
    }
    return [p[0]+Math.sign(x)*(moved-r),p[1],p[2]];
  })};
}
