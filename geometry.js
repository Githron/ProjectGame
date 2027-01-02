'use strict';
// Right-handed world. Y is up, north is -Z, yaw increases clockwise.
const TAU = 2*Math.PI, {sin,cos,abs,hypot} = Math;
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
const mix = (a,b,f) => a+(b-a)*f;
const add = (a,b) => [a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul = (a,k) => [a[0]*k,a[1]*k,a[2]*k];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit = a => mul(a,1/(Math.sqrt(dot(a,a))||1));
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// Match the panorama's sun azimuth, with some elevation for playable street shadows.
const sun = unit([.126,.35,-1]);
const world = [[0,0,0],[1,0,0],[0,1,0],[0,0,1]];
function point(t,x,y,z) {
  const [o,a,b,c]=t;
  return [o[0]+a[0]*x+b[0]*y+c[0]*z,o[1]+a[1]*x+b[1]*y+c[1]*z,o[2]+a[2]*x+b[2]*y+c[2]*z];
}
function frame(t,x,y,z,yaw=0,pitch=0,roll=0) {
  let a=t[1],b=t[2],c=t[3];
  function rotate(u,v,r) {
    return [add(mul(u,cos(r)),mul(v,sin(r))),sub(mul(v,cos(r)),mul(u,sin(r)))];
  }
  if(yaw) [a,c]=rotate(a,c,yaw);
  if(pitch) [b,c]=rotate(b,c,pitch);
  if(roll) [a,b]=rotate(a,b,roll);
  return [point(t,x,y,z),a,b,c];
}
function between(a,b) {
  const up=unit(sub(b,a));
  const side=unit(cross(up,abs(up[2])>.96?[1,0,0]:[0,0,1]));
  return [mul(add(a,b),.5),side,up,cross(side,up)];
}

// Static meshes own a copy. Dynamic views are valid only until the next reset.
// 32-byte vertex: vec3 pos, vec4 color+material, snorm8x3 normal + zero pad byte (never NaN as float32).
const mesh=(()=>{
  let buffer=new ArrayBuffer(262144*4),vertices=new Float32Array(buffer),normals=new Int8Array(buffer),cursor=0;
  function grow(floats){
    const next=new ArrayBuffer(floats*4),larger=new Float32Array(next);
    larger.set(vertices.subarray(0,cursor));
    buffer=next;vertices=larger;normals=new Int8Array(next);
  }
  function face(a,b,c,color,d=null,back=false,norms=null) {
    // Dynamic models emit thousands of faces per frame. Keep the normal in scalars.
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
    const u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
    const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
    const inv=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
    const fx=nx*inv,fy=ny*inv,fz=nz*inv;
    const direct=fx*sun[0]+fy*sun[1]+fz*sun[2];
    const light=back?abs(direct):Math.max(0,direct);
    const r=(color>>16&255)/255, g=(color>>8&255)/255, blue=(color&255)/255;
    const shade=(color>>>24)*4+light+.12*fy+.13*fx;
    if(cursor+48>vertices.length) grow(vertices.length*2);
    function vertex(p,vn) {
      vertices[cursor]=p[0];vertices[cursor+1]=p[1];vertices[cursor+2]=p[2];
      vertices[cursor+3]=r;vertices[cursor+4]=g;vertices[cursor+5]=blue;vertices[cursor+6]=shade;
      const o=cursor*4+28;
      // Scale by 126 so unit normals never wrap Int8 at 128; pad byte 0 avoids float32 NaN/Inf.
      normals[o]=(vn?vn[0]:fx)*126;normals[o+1]=(vn?vn[1]:fy)*126;normals[o+2]=(vn?vn[2]:fz)*126;normals[o+3]=0;
      cursor+=8;
    }
    vertex(a,norms?norms[0]:null);vertex(b,norms?norms[1]:null);vertex(c,norms?norms[2]:null);
    if(d) {vertex(c,norms?norms[2]:null);vertex(d,norms?norms[3]:null);vertex(a,norms?norms[0]:null);}
  }
  function snapshot() {
    const data=vertices.slice(0,cursor);
    cursor=0;
    return data;
  }
  function reset(base){
    cursor=base?base.length:0;
    if(base){
      if(cursor>vertices.length){
        buffer=new ArrayBuffer(cursor*8);vertices=new Float32Array(buffer);normals=new Int8Array(buffer);
      }
      vertices.set(base);
    }
  }
  function release(){
    buffer=new ArrayBuffer(524288*4);vertices=new Float32Array(buffer);normals=new Int8Array(buffer);
    cursor=0;
  }
  function packTerrain(land){
    // Ground last, so the shadow pass can stop at the first floor chunk.
    const buildings=new Map(),floors=new Map();
    for(let i=0;i<land.length;i+=24){
      const cx=(land[i]+land[i+8]+land[i+16])/3,cz=(land[i+2]+land[i+10]+land[i+18])/3;
      const floor=Math.max(land[i+1],land[i+9],land[i+17])<.06;
      const group=floor?floors:buildings,size=floor?112:48;
      const key=Math.floor(cx/size)*1024+Math.floor(cz/size);
      let list=group.get(key);
      if(!list)group.set(key,list=[]);
      list.push(i);
    }
    // Reuse the landscape workspace for the upload; keep original order for software.
    if(vertices.length<land.length){
      buffer=new ArrayBuffer(land.length*4);vertices=new Float32Array(buffer);normals=new Int8Array(buffer);
    }
    const chunks=[];
    let offset=0;
    for(const group of [buildings,floors])for(const [key,list] of group){
      const start=offset;
      for(const s of list)for(let j=0;j<24;j++)vertices[offset++]=land[s+j];
      chunks.push({key,floor:group===floors,first:start/8,count:list.length*3,...bounds(vertices,start,offset)});
    }
    return {chunks,data:vertices.subarray(0,offset)};
  }
  return {face,snapshot,reset,release,packTerrain,view:(start=0)=>vertices.subarray(start,cursor)};
})();
const face=mesh.face;

function box(t,x,y,z,w,h,l,color) {
  const a=point(t,x-w/2,y-h/2,z-l/2),dx=mul(t[1],w),dy=mul(t[2],h),dz=mul(t[3],l);
  const b=add(a,dx),c=add(b,dy),d=add(a,dy);
  const e=add(a,dz),f=add(b,dz),g=add(c,dz),j=add(d,dz);
  face(a,d,c,color,b);face(e,f,g,color,j);
  face(d,j,g,color,c);face(a,b,f,color,e);
  face(a,e,j,color,d);face(b,c,g,color,f);
}
function bevelBox(t,x,y,z,w,h,l,color,bevel=.05) {
  const hx=w/2,hy=h/2,hz=l/2,c=Math.min(bevel,hx*.4,hy*.4,hz*.4);
  if(c<=0){box(t,x,y,z,w,h,l,color);return;}
  const ix=hx-c,iy=hy-c,iz=hz-c;
  const pt=(u,v,d)=>point(t,x+u,y+v,z+d);
  function emit(ps,ns,ref){
    const e1=sub(ps[1],ps[0]),e2=sub(ps[2],ps[0]);
    if(dot(cross(e1,e2),ref)<0){
      if(ps.length===4)face(ps[0],ps[3],ps[2],color,ps[1],false,[ns[0],ns[3],ns[2],ns[1]]);
      else face(ps[0],ps[2],ps[1],color,null,false,[ns[0],ns[2],ns[1]]);
    }else face(ps[0],ps[1],ps[2],color,ps[3]||null,false,ns);
  }
  const nx=[mul(t[1],-1),t[1]],ny=[mul(t[2],-1),t[2]],nz=[mul(t[3],-1),t[3]];
  for(const s of [-1,1]){
    const ux=nx[s>0?1:0],uy=ny[s>0?1:0],uz=nz[s>0?1:0];
    emit([pt(s*hx,-iy,-iz),pt(s*hx,iy,-iz),pt(s*hx,iy,iz),pt(s*hx,-iy,iz)],[ux,ux,ux,ux],ux);
    emit([pt(-ix,s*hy,-iz),pt(-ix,s*hy,iz),pt(ix,s*hy,iz),pt(ix,s*hy,-iz)],[uy,uy,uy,uy],uy);
    emit([pt(-ix,-iy,s*hz),pt(ix,-iy,s*hz),pt(ix,iy,s*hz),pt(-ix,iy,s*hz)],[uz,uz,uz,uz],uz);
  }
  // Edge bevels blend normals between adjacent faces so one chamfer reads as rounded.
  for(const a of [-1,1])for(const b of [-1,1]){
    const na=nx[a>0?1:0],nb=ny[b>0?1:0],nc=nz[b>0?1:0],nbx=ny[a>0?1:0];
    emit([pt(a*hx,b*iy,-iz),pt(a*hx,b*iy,iz),pt(a*ix,b*hy,iz),pt(a*ix,b*hy,-iz)],[na,na,nb,nb],add(na,nb));
    emit([pt(a*hx,-iy,b*iz),pt(a*hx,iy,b*iz),pt(a*ix,iy,b*hz),pt(a*ix,-iy,b*hz)],[na,na,nc,nc],add(na,nc));
    emit([pt(-ix,a*hy,b*iz),pt(ix,a*hy,b*iz),pt(ix,a*iy,b*hz),pt(-ix,a*iy,b*hz)],[nbx,nbx,nc,nc],add(nbx,nc));
  }
  for(const sx of [-1,1])for(const sy of [-1,1])for(const sz of [-1,1]){
    const ux=nx[sx>0?1:0],uy=ny[sy>0?1:0],uz=nz[sz>0?1:0];
    emit([pt(sx*hx,sy*iy,sz*iz),pt(sx*ix,sy*hy,sz*iz),pt(sx*ix,sy*iy,sz*hz)],[ux,uy,uz],add(add(ux,uy),uz));
  }
}
function beam(a,b,w,h,color) {
  box(between(a,b),0,0,0,w,hypot(...sub(b,a)),h,color);
}
function tube(a,b,r,s,color,sides=6,caps=true) {
  const [,u,up,v]=between(a,b);
  const slope=(r-s)/(hypot(...sub(b,a))||1);
  const sideN=dir=>unit(add(dir,mul(up,slope)));
  const nDown=mul(up,-1);
  let p=add(a,mul(u,r)),q=add(b,mul(u,s)),pn=sideN(u);
  for(let i=1;i<=sides;i++) {
    const angle=i*TAU/sides;
    const offset=add(mul(u,cos(angle)),mul(v,sin(angle)));
    const next=add(a,mul(offset,r)),top=add(b,mul(offset,s)),nn=sideN(offset);
    if (s===0) face(p,b,next,color,null,false,[pn,up,nn]);
    else face(p,q,top,color,next,false,[pn,pn,nn,nn]);
    if(caps) {face(a,p,next,color,null,false,[nDown,nDown,nDown]);if(s) face(b,top,q,color,null,false,[up,up,up]);}
    p=next;q=top;pn=nn;
  }
}
function barrel(t,x,y,z,r,h,c,n=8) {
  tube(point(t,x,y-h/2,z),point(t,x,y+h/2,z),r,r,c,n);
}
function dome(t,x,y,z,rx,ry,rz,color,segs=14,rings=5,full=false) {
  const phi0=full?-Math.PI/2:0,span=Math.PI/2-phi0;
  function ring(f){
    const phi=phi0+f*span,cp=cos(phi),sp=sin(phi),pts=[],ns=[];
    for(let i=0;i<=segs;i++){
      const a=i*TAU/segs,px=cp*cos(a),pz=cp*sin(a);
      pts.push(point(t,x+rx*px,y+ry*sp,z+rz*pz));
      const ln=unit([px/(rx||1),sp/(ry||1),pz/(rz||1)]);
      ns.push(add(add(mul(t[1],ln[0]),mul(t[2],ln[1])),mul(t[3],ln[2])));
    }
    return {pts,ns};
  }
  let prev=ring(0);
  for(let r=1;r<=rings;r++){
    const cur=ring(r/rings);
    for(let i=0;i<segs;i++){
      const a=prev.pts[i],b=cur.pts[i],c=cur.pts[i+1],d=prev.pts[i+1];
      const na=prev.ns[i],nb=cur.ns[i],nc=cur.ns[i+1],nd=prev.ns[i+1];
      if(r===rings)face(a,b,d,color,null,false,[na,nb,nd]);
      else if(full&&r===1)face(a,b,c,color,null,false,[na,nb,nc]);
      else face(a,b,c,color,d,false,[na,nb,nc,nd]);
    }
    prev=cur;
  }
}
// Slices: [y, rx, rz, cz=0] bottom to top. Smooth normals along height and around the ellipse.
function loft(t,slices,color,sides=10,caps=true) {
  const m=slices.length,rings=[];
  for(let r=0;r<m;r++){
    const [y,rx,rz,cz=0]=slices[r];
    const [py,prx,prz,pcz=0]=slices[Math.max(0,r-1)];
    const [ny,nrx,nrz,ncz=0]=slices[Math.min(m-1,r+1)];
    const dy=ny-py,drx=nrx-prx,drz=nrz-prz,dcz=ncz-pcz;
    const pts=[],ns=[];
    for(let i=0;i<=sides;i++){
      const a=i*TAU/sides,ca=cos(a),sa=sin(a);
      pts.push(point(t,rx*ca,y,cz+rz*sa));
      let n;
      if(rx<1e-4&&rz<1e-4)n=r===0?mul(t[2],-1):t[2];
      else{
        const tu=[-rx*sa,0,rz*ca];
        const tv=[drx*ca,dy,dcz+drz*sa];
        let ln=cross(tv,tu);
        if(dot(ln,ln)<1e-8)ln=[ca,0,sa];
        ln=unit(ln);
        n=add(add(mul(t[1],ln[0]),mul(t[2],ln[1])),mul(t[3],ln[2]));
      }
      ns.push(n);
    }
    rings.push({y,rx,rz,cz,pts,ns});
  }
  for(let r=0;r<m-1;r++){
    const a=rings[r],b=rings[r+1];
    const ap=a.rx<1e-4&&a.rz<1e-4,bp=b.rx<1e-4&&b.rz<1e-4;
    for(let i=0;i<sides;i++){
      if(ap)face(a.pts[i],b.pts[i],b.pts[i+1],color,null,false,[a.ns[i],b.ns[i],b.ns[i+1]]);
      else if(bp)face(a.pts[i],b.pts[i],a.pts[i+1],color,null,false,[a.ns[i],b.ns[i],a.ns[i+1]]);
      else face(a.pts[i],b.pts[i],b.pts[i+1],color,a.pts[i+1],false,[a.ns[i],b.ns[i],b.ns[i+1],a.ns[i+1]]);
    }
  }
  if(caps){
    const bot=rings[0],top=rings[m-1];
    if(bot.rx>1e-4||bot.rz>1e-4){
      const c=point(t,0,bot.y,bot.cz),n=mul(t[2],-1);
      for(let i=0;i<sides;i++)face(c,bot.pts[i],bot.pts[i+1],color,null,false,[n,n,n]);
    }
    if(top.rx>1e-4||top.rz>1e-4){
      const c=point(t,0,top.y,top.cz),n=t[2];
      for(let i=0;i<sides;i++)face(c,top.pts[i+1],top.pts[i],color,null,false,[n,n,n]);
    }
  }
}
function stone(t,x,y,z,w,h,l,col,n=7) {
  const tip=point(t,x,y+h,z),base=point(t,x,y-h,z);
  const smooth=n>=5;
  const sn=(px,py,pz)=>{
    const ln=unit([px/(w*w||1),py/(h*h||1),pz/(l*l||1)]);
    return add(add(mul(t[1],ln[0]),mul(t[2],ln[1])),mul(t[3],ln[2]));
  };
  const nTip=smooth?t[2]:null,nBase=smooth?mul(t[2],-1):null;
  let a,b,an,bn;
  for(let i=0;i<=n;i++) {
    const angle=i*TAU/n;
    const px=w*cos(angle),py=-h*.31,pz=l*sin(angle);
    const tx=w*.8*cos(angle+.34),ty=h*.52,tz=l*.8*sin(angle+.34);
    const next=point(t,x+px,y+py,z+pz);
    const top=point(t,x+tx,y+ty,z+tz);
    const nn=smooth?sn(px,py,pz):null,tn=smooth?sn(tx,ty,tz):null;
    if(i) {
      face(a,b,top,col,next,false,smooth?[an,bn,tn,nn]:null);
      face(b,tip,top,col,null,false,smooth?[bn,nTip,tn]:null);
      face(base,a,next,col,null,false,smooth?[nBase,an,nn]:null);
    }
    a=next;b=top;an=nn;bn=tn;
  }
}

function bounds(land,i,end){
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
  for(let j=i;j<end;j+=8){
    x0=Math.min(x0,land[j]);x1=Math.max(x1,land[j]);
    y0=Math.min(y0,land[j+1]);y1=Math.max(y1,land[j+1]);
    z0=Math.min(z0,land[j+2]);z1=Math.max(z1,land[j+2]);
  }
  return {center:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],radius:.5*hypot(x1-x0,y1-y0,z1-z0)};
}

function terrainGroups(land){
  const groups=[];
  for(let i=0;i<land.length;i+=64*24){
    const end=Math.min(i+64*24,land.length);
    groups.push({i,end,...bounds(land,i,end)});
  }
  return groups;
}

const spotMesh=(()=>{
  const corners=[-1,-1,1,-1,1,1,-1,-1,1,1,-1,1];
  let vertices=new Float32Array(42*64);
  return spots=>{
    if(vertices.length<spots.length*42)vertices=new Float32Array(spots.length*84);
    let i=0;
    for(const {x,y,z,w,l,c,s,strength} of spots){
      for(let j=0;j<12;j+=2){
        const a=corners[j],b=corners[j+1];
        vertices[i++]=x+a*w*c-b*l*s;vertices[i++]=y;vertices[i++]=z+a*w*s+b*l*c;
        vertices[i++]=a;vertices[i++]=b;vertices[i++]=strength;vertices[i++]=0;
      }
    }
    return vertices.subarray(0,i);
  };
})();
