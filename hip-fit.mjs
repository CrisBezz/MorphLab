// Frontal width only. Calibrate in fractions of standing height, not pixels.
export const hipEdgeNames=Object.freeze(['Left hip edge','Right hip edge']);
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const smooth=t=>t*t*(3-2*t);

export function makeHipBaseline(mesh,body,level){
  let floor=Infinity,crown=-Infinity;
  for(const [,y] of body.fitVertices){floor=Math.min(floor,y);crown=Math.max(crown,y);}
  const height=crown-floor, y=floor+level*height/100;
  if(!Number.isFinite(y)||height<=0)return null;
  let left=Infinity,right=-Infinity;
  for(const {corners} of body.faces)for(let i=0;i<corners.length;i++){
    const a=mesh.v[corners[i][0]],b=mesh.v[corners[(i+1)%corners.length][0]];
    if((a[1]<=y)===(b[1]<=y))continue;
    const x=a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);
    // This is the pinned HM08 pelvis cross-section, not the arms.
    if(Math.abs(x)>height*.16)continue;
    left=Math.min(left,x);right=Math.max(right,x);
  }
  const width=(right-left)/height;
  return width>.10&&width<.30&&left<0&&right>0?{height,y,level,width,center:(left+right)/2}:null;
}

export function hipWidthPlan(ref,base){
  if(!base)return {reason:'The sample hip width is unavailable.'};
  if(ref?.picking)return {reason:'Finish aligning the front reference first.'};
  const [crown,soles]=ref?.anchors??[],[left,right]=hipEdgeNames.map(k=>ref?.marks?.[k]);
  if(!crown||!soles||!left||!right)return {reason:'Mark both outer hip edges on the aligned front reference.'};
  const span=soles.y-crown.y;
  const target=(right.x-left.x)/span;
  const level=(soles.y-(left.y+right.y)/2)/span*100;
  if(![span,target,level].every(Number.isFinite)||span<=0||target<.08||target>.45)
    return {reason:'Place the left and right marks on opposite outer hip edges.'};
  if(Math.abs(left.y-right.y)>span*.025||Math.abs(level-base.level)>6)
    return {reason:'Keep both marks level, near the sample’s hip height.'};
  const requested=target/base.width-1;
  if(Math.abs(requested)<.005)return {reason:'The marked width already matches the sample within 0.5%.'};
  return {...base,target,requested,relative:clamp(requested,-.15,.15)};
}

export function applyHipWidth(mesh,plan,restVertices=mesh.v){
  return {...mesh,v:mesh.v.map((p,i)=>{
    const [x,y]=restVertices[i];
    const vertical=1-Math.abs(y-plan.y)/(plan.height*.12);
    const lateral=clamp((.205-Math.abs(x-plan.center)/plan.height)/.070,0,1);
    if(vertical<=0||lateral<=0)return p;
    const delta=(x-plan.center)*plan.relative*smooth(vertical)*smooth(lateral);
    return [p[0]+delta,p[1],p[2]];
  })};
}
