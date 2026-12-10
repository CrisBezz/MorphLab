import {nomadGeometry} from './nomad-geometry.mjs?v=0.1.9';

const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const enc=new TextEncoder();
const align=(n,a)=>Math.ceil(n/a)*a;

function normals(v,faces){
  const ns=v.map(()=>[0,0,0]);
  for(const q of faces){
    const polygon=q[2]===q[3]?q.slice(0,3):q,n=[0,0,0];
    for(let i=0;i<polygon.length;i++){
      const a=v[polygon[i]],b=v[polygon[(i+1)%polygon.length]];
      for(let j=0;j<3;j++){
        const y=(j+1)%3,z=(j+2)%3;
        n[j]+=(a[y]-b[y])*(a[z]+b[z]);
      }
    }
    for(const i of polygon)for(let j=0;j<3;j++)ns[i][j]+=n[j];
  }
  return ns.map(n=>{const length=Math.hypot(...n);return length?n.map(x=>x/length):[0,0,0];});
}

// Native NOM v7 uses {raw bytes, packed bytes} followed by a raw LZ4 block.
// A literal-only block is valid LZ4. No third-party encoder or mutable state
// is needed and the file stays small for the single HM08 mesh.
function layerBlocks(bytes){
  const blockSize=65520,parts=[];
  for(let start=0;start<bytes.length;start+=blockSize){
    const data=bytes.subarray(start,start+blockSize),len=data.length;
    const extra=len<15?0:1+Math.floor((len-15)/255);
    const part=new Uint8Array(9+extra+len),dv=new DataView(part.buffer);
    dv.setUint32(0,len,true);dv.setUint32(4,part.length-8,true);
    part[8]=Math.min(len,15)<<4;
    if(extra){part.fill(255,9,8+extra);part[8+extra]=(len-15)%255;}
    part.set(data,9+extra);parts.push(part);
  }
  const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));
  let at=0;for(const p of parts){out.set(p,at);at+=p.length;}
  return out;
}

export function exportFitNOM(base,fitted){
  const g=nomadGeometry(base,fitted),count=g.vertices.length;
  let offset=0;const parts=[];
  function field(rows,type,channels,write,width,compressed=false){
    const raw=new Uint8Array(rows.length*channels*width),dv=new DataView(raw.buffer);
    rows.forEach((p,i)=>p.forEach((n,j)=>dv[write]((i*channels+j)*width,n,true)));
    const bytes=compressed?layerBlocks(raw):raw;
    offset=align(offset,4);
    const desc={count:rows.length,type,offset,length:bytes.length,lz4:compressed,only_zeros:false};
    parts.push([offset,bytes]);offset+=bytes.length;return desc;
  }
  const f3=(v,lz4=false)=>field(v,'f32vec3',3,'setFloat32',4,lz4);
  const i4=v=>field(v,'i32vec4',4,'setInt32',4);
  // Nomad's own fixtures store the displayed vertices (FIT at 1) and
  // the offsets separately. The loader subtracts offsets to recover Base.
  const mesh={
    name:'MorphLab',count_vertex:count,count_uv:g.uvs.length,count_face:g.faces.length,
    vertices:f3(fitted.v),normals:f3(normals(fitted.v,g.faces)),
    uvs:field(g.uvs,'f32vec2',2,'setFloat32',4),faces:i4(g.faces),faces_uv:i4(g.facesUV),
    faces_group:field(g.faceGroup,'u16',1,'setUint16',2),
    groups:g.groups.map((name,i)=>({name,color:[.30+(i%7)*.08,.33+(i%5)*.09,.42+(i%4)*.10]})),
    index_group:0,keep_order:0,material:0,active_layer:0,
    symmetry_frame:identity,symmetry_x:false,symmetry_y:false,symmetry_z:false,
    layers:[{name:'FIT',factor:1,factor_offset:1,visible:true,visible_offset:true,lattice_offset:false,
      offsets:f3(g.offsets,true)}]
  };
  const layer=mesh.layers[0];
  for(const channel of ['color','roughness','metalness','opacity']){
    layer['blend_'+channel]='normal';layer['factor_'+channel]=1;layer['visible_'+channel]=true;
    layer['opacity_'+channel]={count,only_zeros:true};
    layer[channel==='color'?'colors':channel]={count,only_zeros:true};
  }
  const project={meshes:[mesh],materials:[{material_type:'opaque',color:[.64,.64,.64],factorColor:[1,1,1],
    factorOpacity:1,opacity:1,roughness:.6,metalness:0,smooth_shading:true,cast_shadow:true,receive_shadow:true}],
    scene:[{name:'MorphLab',mesh:0,matrix:identity,pivot_delta:identity,mask_delta:identity,
      transform_reset:false,visible:true,selected:true,selected_main:true,children:[],node_collapse:true,lock:false}],
    settings:{project_name:'MorphLab FIT'}};
  const width=128,thumbAt=72,jsonAt=thumbAt+4*width*width;
  const json=enc.encode(JSON.stringify(project)),binAt=align(jsonAt+json.length,8),size=binAt+align(offset,4);
  const out=new Uint8Array(size),header=new DataView(out.buffer);
  out.set(enc.encode('Nomad Sculpt'));header.setUint32(12,7,true);
  [size,jsonAt,json.length,binAt,size-binAt,thumbAt,width].forEach((n,i)=>header.setBigUint64(16+8*i,BigInt(n),true));
  for(let i=thumbAt;i<jsonAt;i+=4){out[i]=out[i+1]=out[i+2]=47;out[i+3]=255;}
  out.set(json,jsonAt);for(const [at,data] of parts)out.set(data,binAt+at);
  return out;
}
