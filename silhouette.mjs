// Conservative, local-only silhouette suggestions. No semantic pose inference.
const MAX_SIDE=384;
const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)];

export function readSilhouette(image,canvas){
  const scale=Math.min(1,MAX_SIDE/Math.max(image.width,image.height));
  canvas.width=Math.max(1,Math.round(image.width*scale));
  canvas.height=Math.max(1,Math.round(image.height*scale));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const {data,width,height}=ctx.getImageData(0,0,canvas.width,canvas.height);
  return findSilhouette(data,width,height,image.width,image.height);
}

export function findSilhouette(rgba,w,h,sourceW=w,sourceH=h){
  if(w<24||h<48||w>MAX_SIDE||h>MAX_SIDE||rgba.length!==4*w*h)return null;
  const border=[];
  // Sample the outer rim, but evaluate actual component bounds for cropping.
  for(let x=0;x<w;x++)border.push(x,(h-1)*w+x);
  for(let y=1;y<h-1;y++)border.push(y*w,y*w+w-1);
  const transparent=border.filter(p=>rgba[p*4+3]<32).length>=.96*border.length;
  const bg=transparent?null:[0,1,2].map(c=>median(border.map(p=>rgba[p*4+c])));
  const distance=p=>Math.max(Math.abs(rgba[p*4]-bg[0]),Math.abs(rgba[p*4+1]-bg[1]),Math.abs(rgba[p*4+2]-bg[2]));
  if(!transparent&&border.filter(p=>rgba[p*4+3]>=240&&distance(p)<=22).length<.96*border.length)return null;
  const pixels=new Uint8Array(w*h);
  for(let p=0;p<pixels.length;p++){
    if(transparent?rgba[p*4+3]>=128:rgba[p*4+3]>=224&&distance(p)>=39)pixels[p]=1;
  }

  const labels=new Int32Array(pixels.length),q=new Int32Array(pixels.length);
  let best=0,bestId=0,id=0,total=0;
  for(let p=0;p<pixels.length;p++){
    if(!pixels[p]||labels[p])continue;
    ++id;
    let head=0,tail=1;q[0]=p;labels[p]=id;
    const visit=v=>{if(pixels[v]&&!labels[v]){labels[v]=id;q[tail++]=v;}};
    while(head<tail){
      const t=q[head++],x=t%w;
      if(x)visit(t-1);
      if(x<w-1)visit(t+1);
      if(t>=w)visit(t-w);
      if(t<w*(h-1))visit(t+w);
    }
    total+=tail;
    if(tail>best){best=tail;bestId=id;}
  }
  if(!best||best<.024*w*h||best<.93*total)return null;

  const rows=Array.from({length:h},()=>[]);
  let top=h,bottom=-1,left=w,right=-1;
  for(let y=0;y<h;y++){
    let run=-1;
    for(let x=0;x<=w;x++){
      const hit=x<w&&labels[y*w+x]===bestId;
      if(hit&&run<0)run=x;
      if(!hit&&run>=0){
        rows[y].push([run,x]);top=Math.min(top,y);bottom=y;
        left=Math.min(left,run);right=Math.max(right,x);run=-1;
      }
    }
  }
  const span=bottom+1-top,wide=right-left;
  if(top<2||bottom>=h-2||left<2||right>w-2||span<h*.43||wide>span*.93||
      wide<span*.11||best>span*wide*.88)return null;
  const band=Math.max(2,Math.round(span*.025));
  const ends=(from,to)=>{
    const runs=rows.slice(from,to).flat();
    return [Math.min(...runs.map(r=>r[0])),Math.max(...runs.map(r=>r[1]))];
  };
  const crown=ends(top,top+band),soles=ends(bottom-band+1,bottom+1);
  const cx=(crown[0]+crown[1])/2,fx=(soles[0]+soles[1])/2;
  if(crown[1]-crown[0]>span*.20||soles[1]-soles[0]>span*.53||
      Math.abs(cx-fx)>span*.23)return null;
  return {rows,scaleX:sourceW/w,scaleY:sourceH/h,
    anchors:[{x:cx*sourceW/w,y:top*sourceH/h},{x:fx*sourceW/w,y:(bottom+1)*sourceH/h}]};
}

// The mesh guide supplies the level. Two visible air gaps certify an isolated
// central torso run. A joined arm or uncertain outline is left for manual input.
export function frontTorsoPair(mask,anchors,level){
  if(!Number.isFinite(level)||level<=0||level>=100)return null;
  const [top,bottom]=anchors,height=bottom.y-top.y;
  const y=bottom.y-height*level/100,pxY=Math.floor(y/mask.scaleY);
  const span=height/mask.scaleY,mid=(top.x+bottom.x)/2/mask.scaleX;
  const gap=Math.max(2,span*.007),band=Math.max(1,Math.round(span*.008));
  const pairs=[];
  for(let r=pxY-band;r<=pxY+band;r++){
    const runs=mask.rows[r];
    if(runs?.length!==3)return null;
    const [a,b,c]=runs,w=b[1]-b[0];
    if(b[0]+w*.22>mid||b[1]-w*.22<mid||w<span*.085||w*mask.scaleX>height*.45||
      b[0]-a[1]<gap||c[0]-b[1]<gap||a[1]-a[0]<gap||c[1]-c[0]<gap)return null;
    pairs.push(b);
  }
  const [left,right]=pairs[band],drift=Math.max(2,span*.012);
  if(pairs.some(([l,r])=>Math.abs(l-left)>drift||Math.abs(r-right)>drift))return null;
  return [{x:left*mask.scaleX,y},{x:right*mask.scaleX,y}];
}
