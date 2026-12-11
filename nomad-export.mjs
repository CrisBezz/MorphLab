import {nomadGeometry} from './nomad-geometry.mjs?v=0.1.19';

const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const enc=new TextEncoder(),align4=n=>Math.ceil(n/4)*4;

// Match the native mesh writer's raw-array profile: explicit editable mesh,
// no compressed layer blocks, and no saved normals or thumbnail.
export function exportFitNOM(base,fitted){
  const g=nomadGeometry(base,fitted),count=g.vertices.length;
  let offset=0;const parts=[];
  function field(rows,type,channels,write,width){
    const bytes=new Uint8Array(rows.length*channels*width),dv=new DataView(bytes.buffer);
    rows.forEach((p,i)=>p.forEach((n,j)=>dv[write]((i*channels+j)*width,n,true)));
    const desc={count:rows.length,type,offset,length:bytes.length,lz4:false};
    parts.push([offset,bytes]);offset+=align4(bytes.length);return desc;
  }
  const f3=v=>field(v,'f32vec3',3,'setFloat32',4);
  const i4=v=>field(v,'i32vec4',4,'setInt32',4);
  const layer={name:'FIT',factor:1,factor_offset:1,visible:true,visible_offset:true,offsets:f3(g.offsets)};
  // NOM v7 stores the evaluated shape plus offsets at the current factor.
  const mesh={mesh_type:'mesh',count_vertex:count,count_uv:g.uvs.length,count_face:g.faces.length,
    vertices:f3(fitted.v),uvs:field(g.uvs,'f32vec2',2,'setFloat32',4),faces:i4(g.faces),faces_uv:i4(g.facesUV),
    faces_group:field(g.faceGroup,'u16',1,'setUint16',2),
    groups:g.groups.map(name=>({name,color:[.65,.65,.65]})),material:0,active_layer:0,layers:[layer]};
  const bounds=[[Infinity,Infinity,Infinity],[-Infinity,-Infinity,-Infinity]];
  for(const v of g.vertices)for(let j=0;j<3;j++){
    bounds[0][j]=Math.min(bounds[0][j],v[j]);bounds[1][j]=Math.max(bounds[1][j],v[j]);
  }
  const [lo,hi]=bounds;
  const project={meshes:[mesh],materials:[{version:1,material_type:'opaque',color:[.64,.64,.64],
    opacity:1,roughness:.6,metalness:0,smooth_shading:1}],
    scene:[{name:'MorphLab FIT',mesh:0,matrix:identity,selected:true,selected_main:true,children:[]}],
    settings:{camera_pivot:lo.map((v,j)=>(v+hi[j])/2),camera_rotation:[0,0,0,1],
      camera_translation:[0,0,1.5*Math.hypot(...lo.map((v,j)=>hi[j]-v))]}};
  const jsonAt=72,json=enc.encode(JSON.stringify(project)),binAt=align4(jsonAt+json.length),size=binAt+offset;
  const out=new Uint8Array(size),header=new DataView(out.buffer);
  out.set(enc.encode('Nomad Sculpt'));header.setUint32(12,7,true);
  [size,jsonAt,json.length,binAt,offset,0,0].forEach((n,i)=>header.setBigUint64(16+8*i,BigInt(n),true));
  out.set(json,jsonAt);out.fill(32,jsonAt+json.length,binAt);
  for(const [at,data] of parts)out.set(data,binAt+at);
  return out;
}
