// Calibrate silhouette spans in fractions of standing height, not pixels.
export const hipEdgeNames=Object.freeze(['Left hip edge','Right hip edge']);
export const waistEdgeNames=Object.freeze(['Left waist edge','Right waist edge']);
const hip=Object.freeze({name:'hip',marks:hipEdgeNames,section:.16,baseMin:.10,span:.12,outer:.205,fade:.070});
const waist=Object.freeze({name:'waist',marks:waistEdgeNames,section:.12,baseMin:.09,span:.105,outer:.165,fade:.065});
function torsoFit(id,region,depth,fraction,span,outer,fade,limit=.15){
  const measure=depth?'depth':'width',name=region+' '+measure;
  const marks=Object.freeze(['Left '+name+' edge','Right '+name+' edge']);
  return Object.freeze({id,region,measure,name,marks,view:depth?1:0,axis:depth?2:0,
    fraction,span,outer,fade,limit,section:.105,baseMin:.075});
}
export const torsoFits=Object.freeze([
  torsoFit('chestWidth','chest',false,.74,.074,.122,.035,.10),
  torsoFit('chestDepth','chest',true,.74,.074,.122,.040),
  torsoFit('waistDepth','waist',true,.46,.079,.142,.045),
  torsoFit('hipDepth','hip',true,0,.105,.167,.052)
]);

const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const smooth=t=>t*t*(3-2*t);

function makeWidthBaseline(mesh,body,level,profile){
  let floor=Infinity,crown=-Infinity;
  for(const [,y] of body.fitVertices){floor=Math.min(floor,y);crown=Math.max(crown,y);}
  const height=crown-floor, y=floor+level*height/100;
  if(!Number.isFinite(y)||height<=0)return null;
  let left=Infinity,right=-Infinity;
  for(const {corners} of body.faces)for(let i=0;i<corners.length;i++){
    const a=mesh.v[corners[i][0]],b=mesh.v[corners[(i+1)%corners.length][0]];
    if((a[1]<=y)===(b[1]<=y))continue;
    const x=a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);
    // Measure the central HM08 torso cross-section, not the arms.
    if(Math.abs(x)>height*profile.section)continue;
    const value=profile.axis===2?a[2]+(b[2]-a[2])*(y-a[1])/(b[1]-a[1]):x;
    left=Math.min(left,value);right=Math.max(right,value);
  }
  const width=(right-left)/height;
  return width>profile.baseMin&&width<.30&&(profile.axis===2||(left<0&&right>0))?{height,y,level,width,center:(left+right)/2}:null;
}

export const makeHipBaseline=(mesh,body,level)=>makeWidthBaseline(mesh,body,level,hip);
export function makeWaistBaseline(mesh,body,joints){
  // Mid-torso guide derived from the pinned HM08 hip/shoulder levels. The
  // waist and hip influences reach zero before the other guide's peak.
  const {Hip,Shoulder}=joints??{};
  return makeWidthBaseline(mesh,body,Hip+.46*(Shoulder-Hip),waist);
}

export function makeTorsoBaselines(mesh,body,joints){
  const {Hip,Shoulder}=joints??{};
  return Object.fromEntries(torsoFits.map(profile=>[
    profile.id,makeWidthBaseline(mesh,body,Hip+profile.fraction*(Shoulder-Hip),profile)
  ]));
}

function widthPlan(ref,base,profile){
  const {marks}=profile,region=profile.region??profile.name,measure=profile.measure??'width';
  const view=profile.view===1?'side':'front';
  if(!base)return {reason:'The sample '+region+' '+measure+' is unavailable.'};
  if(ref?.picking)return {reason:'Finish aligning the '+view+' reference first.'};
  const [crown,soles]=ref?.anchors??[],[left,right]=marks.map(k=>ref?.marks?.[k]);
  if(!crown||!soles||!left||!right)return {reason:'Mark both outer '+region+' edges on the aligned '+view+' reference.'};
  const span=soles.y-crown.y;
  const target=(right.x-left.x)/span;
  const level=(soles.y-(left.y+right.y)/2)/span*100;
  if(![span,target,level].every(Number.isFinite)||span<=0||target<.08||target>.45)
    return {reason:'Place the left and right marks on opposite outer '+region+' edges.'};
  if(Math.abs(left.y-right.y)>span*.025||Math.abs(level-base.level)>(profile.region?4:6))
    return {reason:'Keep both marks level, near the sample’s '+region+' height.'};
  const requested=target/base.width-1;
  if(Math.abs(requested)<.005)return {reason:'The marked '+measure+' already matches the sample within 0.5%.'};
  const limit=profile.limit??.15;
  return {...base,target,requested,relative:clamp(requested,-limit,limit)};
}

export const hipWidthPlan=(ref,base)=>widthPlan(ref,base,hip);
export const waistWidthPlan=(ref,base)=>widthPlan(ref,base,waist);

export const torsoFitPlan=(profile,ref,base)=>widthPlan(ref,base,profile);

function applyWidth(mesh,plan,restVertices,profile){
  return {...mesh,v:mesh.v.map((p,i)=>{
    const [x,y,z]=restVertices[i],depth=profile.axis===2;
    const vertical=1-Math.abs(y-plan.y)/(plan.height*profile.span);
    const lateral=clamp((profile.outer-Math.abs(depth?x:x-plan.center)/plan.height)/profile.fade,0,1);
    if(vertical<=0||lateral<=0)return p;
    const delta=((depth?z:x)-plan.center)*plan.relative*smooth(vertical)*smooth(lateral);
    return depth?[p[0],p[1],p[2]+delta]:[p[0]+delta,p[1],p[2]];
  })};
}

export const applyHipWidth=(mesh,plan,restVertices=mesh.v)=>applyWidth(mesh,plan,restVertices,hip);
export const applyWaistWidth=(mesh,plan,restVertices=mesh.v)=>applyWidth(mesh,plan,restVertices,waist);

export const applyTorsoFit=(profile,mesh,plan,restVertices=mesh.v)=>applyWidth(mesh,plan,restVertices,profile);
