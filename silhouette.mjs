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

// Look for an isolated central outline, not an exact count of foreground runs.
function torsoSection(runs,first,last,limits){
  const {mid,gap,minWidth,maxWidth}=limits;
  if(first<1||last>=runs.length-1)return null;
  const left=runs[first][0],right=runs[last][1],w=right-left;
  if(w<minWidth||w>maxWidth||mid<left+w*.22||mid>right-w*.22||
      left-runs[first-1][1]<gap||runs[last+1][0]-right<gap)return null;
  const total=(lo,hi)=>runs.slice(lo,hi).reduce((n,[a,b])=>n+b-a,0);
  if(total(0,first)<gap||total(last+1)<gap)return null;
  return [left,right];
}

function bandEdges(rows,row,limits){
  const {band,drift,mid,hole,totalHoles}=limits;
  const near=rows.slice(row-band,row+band+1);
  if(near.length!==2*band+1)return null;
  const cleanSection=runs=>{
    const c=runs.findIndex(([l,r])=>l<=mid&&mid<=r);
    return torsoSection(runs,c,c,limits);
  };
  const clean=near.map(cleanSection);
  const matches=(a,b)=>a&&b&&Math.abs(a[0]-b[0])<=drift&&Math.abs(a[1]-b[1])<=drift;
  // Nearby intact rows must agree on both outside contours. The wider band
  // can corroborate a short shadow crossing the guide, but cannot supply
  // missing outside edges at the guide itself.
  const wider=rows.slice(Math.max(0,row-2*band),row+2*band+1).map(cleanSection);
  const seed=clean.find(p=>p&&clean.filter(c=>matches(c,p)).length>=Math.max(1,band-1)&&
    wider.filter(c=>matches(c,p)).length>=2*band+1);
  if(!seed)return null;
  const repaired=near.map((runs,k)=>{
    if(matches(clean[k],seed))return clean[k];
    const first=runs.findIndex(([l])=>Math.abs(l-seed[0])<=drift);
    const last=runs.findIndex(([,r])=>Math.abs(r-seed[1])<=drift);
    if(first<0||last<=first)return null;
    let missing=0;
    for(let j=first+1;j<=last;j++){
      const width=runs[j][0]-runs[j-1][1];
      if(width>hole)return null;
      missing+=width;
    }
    if(missing>totalHoles||missing>(seed[1]-seed[0])*.24)return null;
    return torsoSection(runs,first,last,limits);
  });
  const center=repaired[band];
  return center&&repaired.every(p=>matches(p,center))?center:null;
}

function legSplit(rows,row,{span,mid,gap}){
  // Require a sustained central opening with both thighs beside it. An
  // isolated chest shadow or a hand touching the hip isn't a leg split.
  const at=row+Math.round(span*.02),count=Math.max(3,Math.round(span*.01));
  for(let y=at;y<at+count;y++){
    const runs=rows[y]??[],left=runs.filter(([,r])=>r<=mid).at(-1),right=runs.find(([l])=>l>=mid);
    if(runs.some(([l,r])=>l<mid&&r>mid)||!left||!right||right[0]-left[1]<gap||
       mid-left[1]>span*.09||right[0]-mid>span*.09||
       left[1]-left[0]<span*.035||right[1]-right[0]<span*.035)return false;
  }
  return true;
}

export function frontTorsoPair(mask,anchors,level,{hip=false}={}){
  if(!Number.isFinite(level)||level<=0||level>=100)return null;
  const [top,bottom]=anchors,height=bottom.y-top.y;
  if(!(height>0))return null;
  const span=height/mask.scaleY,mid=(top.x+bottom.x)/2/mask.scaleX;
  const limits={span,mid,gap:Math.max(2,span*.007),band:Math.max(1,Math.round(span*.008)),
    drift:Math.max(2,span*.012),hole:Math.max(2,span*.022),totalHoles:Math.max(2,span*.035),minWidth:span*.085,maxWidth:height*.45/mask.scaleX};
  const rowAt=pp=>Math.floor((bottom.y-height*pp/100)/mask.scaleY);
  const offsets=hip&&legSplit(mask.rows,rowAt(level),limits)?[0,1,2,3,4]:[0];
  for(const offset of offsets){
    const y=bottom.y-height*(level+offset)/100;
    const edges=bandEdges(mask.rows,rowAt(level+offset),limits);
    if(edges)return edges.map(x=>({x:x*mask.scaleX,y}));
  }
  return null;
}
