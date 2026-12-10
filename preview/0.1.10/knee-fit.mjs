// Reference heights are percentages of standing height, not world units.
export const maxViewGap=2;
export const maxKneeShift=3;

export function kneeFit(row,hip){
  const {front,side,base}=row??{};
  if(![base,hip].every(Number.isFinite)||!(0<base&&base<hip&&hip<=100))
    return {reason:'The sample knee and hip levels are unavailable.'};
  if(front==null||side==null)return {reason:'Mark the knee in both aligned standing views.'};
  if(![front,side].every(h=>Number.isFinite(h)&&h>0&&h<100))
    return {reason:'Both knee marks must be between the crown and soles.'};
  if(Math.abs(front-side)>maxViewGap)
    return {reason:'Knee marks differ by more than 2 pp. Check the pose and adjust the marks.'};
  const requested=(front+side)/2-base;
  if(Math.abs(requested)<.1)return {reason:'The average knee height already matches the sample within 0.1 pp.'};
  // Smoothstep peaks at slope 1.5; a third of the shorter interval
  // bounds the derivative of the offset to 0.5 and keeps Y strictly ordered.
  const cap=Math.min(maxKneeShift,base/3,(hip-base)/3);
  return {shift:Math.max(-cap,Math.min(cap,requested)),requested,base,hip};
}

const ease=t=>t*t*(3-2*t);

export function previewKneeFit(mesh,plan,floor,crown){
  const height=crown-floor;
  if(!Number.isFinite(height)||height<=0)return mesh;
  const knee=floor+height*plan.base/100,hip=floor+height*plan.hip/100;
  const offset=height*plan.shift/100;
  return {...mesh,v:mesh.v.map(p=>{
    const y=p[1];
    if(y<=floor||y>=hip)return p;
    const t=y<=knee?(y-floor)/(knee-floor):(hip-y)/(hip-knee);
    return [p[0],y+offset*ease(t),p[2]];
  })};
}
