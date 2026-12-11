// Separate standing left/right leg cross-sections. Fit circumference axes
// without treating the gap between the legs as part of the measurement.
const limit=.12;
export const stylisedLegRange=Object.freeze({narrow:.35,widen:.65});
const clearance=.008; // minimum medial distance on either side of the fit plane
const smooth=t=>t*t*(3-2*t);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

function spec(region,view,span){
  const measure=view?'depth':'width';
  const id=region+measure[0].toUpperCase()+measure.slice(1);
  const marks=view?['Left '+region+' depth edge','Right '+region+' depth edge']:
    ['Left '+region+' outer edge','Left '+region+' inner edge','Right '+region+' inner edge','Right '+region+' outer edge'];
  return Object.freeze({id,name:region+' '+measure,region,view,measure,axis:view?2:0,span,limit,marks:Object.freeze(marks),leg:true});
}
export const legFits=Object.freeze([spec('thigh',0,.063),spec('thigh',1,.063),spec('calf',0,.069),spec('calf',1,.069)]);

function slices(mesh,body,y,height){
  const sections=Array.from({length:2},()=>({lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]}));
  for(const {corners} of body.faces)for(let i=0;i<corners.length;i++){
    const a=mesh.v[corners[i][0]],b=mesh.v[corners[(i+1)%corners.length][0]];
    if((a[1]<=y)===(b[1]<=y))continue;
    const t=(y-a[1])/(b[1]-a[1]),x=a[0]+t*(b[0]-a[0]),z=a[2]+t*(b[2]-a[2]);
    if(Math.abs(x)<height*.004)return null; // a split, two-leg slice is required
    const s=sections[x<0?0:1];
    for(const [axis,v] of [[0,x],[2,z]]){
      s.lo[axis]=Math.min(s.lo[axis],v);s.hi[axis]=Math.max(s.hi[axis],v);
    }
  }
  return sections;
}
export function makeLegBaselines(mesh,body,joints){
  let floor=Infinity,top=-Infinity;
  for(const [,y] of body.fitVertices){floor=Math.min(floor,y);top=Math.max(top,y);}
  const height=top-floor,knee=joints?.Knee,hip=joints?.Hip;
  if(!(height>0&&knee>0&&hip>knee&&hip<100))return {};
  const levels={thigh:knee+.51*(hip-knee),calf:knee*.65};
  const planes=Object.fromEntries(Object.entries(levels).map(([key,level])=>{
    const y=floor+height*level/100;
    return [key,{level,y,sections:slices(mesh,body,y,height)}];
  }));
  return Object.fromEntries(legFits.map(f=>{
    const {level,y,sections}=planes[f.region];
    if(!sections)return [f.id,null];
    const widths=sections.map(({hi,lo})=>(hi[f.axis]-lo[f.axis])/height);
    const centers=sections.map(({hi,lo})=>(hi[f.axis]+lo[f.axis])/2);
    const width=(widths[0]+widths[1])/2;
    const halfWidths=widths.map(w=>w*height/2);
    const gapLimit=f.view?Infinity:Math.min(...centers.map((center,i)=>
      (Math.abs(center)-height*clearance)/halfWidths[i]-1));
    return [f.id,widths.every(n=>n>.028&&n<.19)?{level,y,height,width,centers,halfWidths,gapLimit}:null];
  }));
}
export function legFitPlan(f,ref,base,range='realistic'){
  const stylised=range==='stylised'&&!f.arm,limb=f.arm?'arm':'leg';
  const view=f.view?'side':'front';
  if(!base)return {reason:'The sample '+f.name+' is unavailable.'};
  if(ref?.picking)return {reason:'Finish aligning the '+view+' reference first.'};
  const [crown,soles]=ref?.anchors??[],points=f.marks.map(k=>ref?.marks?.[k]);
  if(!crown||!soles||points.some(p=>!p))
    return {reason:f.view?'Mark both edges of the same visible '+f.region+' on the aligned side reference.':
      'Mark both edges of each '+f.region+' on the aligned front reference.'};
  const h=soles.y-crown.y,x=points.map(p=>p.x),y=points.map(p=>(soles.y-p.y)/h*100);
  if(!(h>0)||![...x,...y].every(Number.isFinite))return {reason:'Align crown and soles first.'};
  const ordered=x.slice(1).every((v,i)=>stylised&&!f.view&&i===1?v>=x[i]:v>x[i]);
  if(!ordered||(!stylised&&!f.view&&(x[2]-x[1])/h<.008))
    return {reason:'Place points in image left-to-right order, without overlapping the '+limb+' outlines.'};
  if(Math.max(...y)-Math.min(...y)>2.5||y.some(v=>Math.abs(v-base.level)>4))
    return {reason:'Keep all '+f.region+' points level and close to the guide.'};
  const widths=[(x[1]-x[0])/h];
  if(!f.view)widths.push((x[3]-x[2])/h);
  const target=widths.reduce((a,b)=>a+b,0)/widths.length;
  if(widths.some(w=>w<(f.arm ? .012 : .025)||w>(f.arm ? .16 : .23)))return {reason:f.arm?'Mark each arm separately, not the span across the body.':'Mark the span of one leg, not the entire stance.'};
  if(!f.view&&Math.abs(widths[0]-widths[1])>target*.25)
    return {reason:'The '+limb+'s differ too much in width. Check the marks or use a straight-on reference.'};
  const requested=target/base.width-1;
  if(Math.abs(requested)<.005)return {reason:'The marked '+f.measure+' already matches the sample within 0.5%.'};
  const low=stylised?-stylisedLegRange.narrow:-f.limit;
  const high=stylised?Math.min(stylisedLegRange.widen,Math.max(0,base.gapLimit)):f.arm?Math.min(f.limit,base.gapLimit):f.limit;
  const relative=clamp(requested,low,high);
  const limitReason=relative===requested?null:
    stylised?(requested>high&&high<stylisedLegRange.widen?'keeps the thigh gap open':'Stylised range limit'):f.arm?'arm width limit':'Realistic range limit';
  return {...base,target,requested,relative,stylised,limitReason};
}

// Around each leg centre, scale the measured slice exactly. Blend the
// medial gap back to x=0 with a positive-slope rational curve; the value and
// slope agree at the inner edge even at large increases or decreases.
function stylisedWidth(x,center,half,factor){
  const r=Math.abs(x),c=Math.abs(center),inner=c-half,target=c-half*factor;
  if(r>=inner)return Math.sign(x)*(c+(r-c)*factor);
  const t=r/inner,q=factor*inner/target;
  return Math.sign(x)*target*t/(q+(1-q)*t);
}
export function applyLegFit(f,mesh,plan,restVertices=mesh.v){
  return {...mesh,v:mesh.v.map((p,i)=>{
    const rest=restVertices[i],x=rest[0];
    const dy=rest[1]-plan.y;
    // Stylised legs use a broader falloff within the space between joints;
    // knees, soles and pelvis remain outside those deformation bands.
    const span=plan.stylised?(f.region==='thigh'?(dy<0?.099:.070):(dy<0?.080:.071)):f.span;
    const longitudinal=1-Math.abs(dy)/(plan.height*span);
    if(longitudinal<=0||x===0)return p;
    // Fade at the split plane so helper geometry cannot flip across the gap.
    const split=smooth(clamp(Math.abs(x)/(.026*plan.height),0,1));
    const side=x<0?0:1,center=plan.centers[side],axis=f.axis;
    const gain=plan.relative*smooth(longitudinal);
    const delta=plan.stylised&&axis===0?stylisedWidth(x,center,plan.halfWidths[side],1+gain)-x:
      (rest[axis]-center)*plan.relative*split*smooth(longitudinal);
    return axis===0?[p[0]+delta,p[1],p[2]]:[p[0],p[1],p[2]+delta];
  })};
}
