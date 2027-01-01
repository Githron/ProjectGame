'use strict';
// Right-handed world. Y is up, north is -Z, yaw increases clockwise.
const $ = id => document.getElementById(id);
const TAU = 2*Math.PI, {sin,cos,abs,hypot} = Math;
const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
const mix = (a,b,f) => a+(b-a)*f;
const add = (a,b) => [a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul = (a,k) => [a[0]*k,a[1]*k,a[2]*k];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit = a => mul(a,1/(Math.sqrt(dot(a,a))||1));
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sun = unit([.18,.51,-1]);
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

// The high byte selects a finish. Keep the original seven floats per vertex:
// each material gets a range of four in the existing baked-light channel.
const mat={glow:1,road:2,slab:3,masonry:4,turf:5,leaf:6,metal:7,glass:8,paint:9,wood:10,fabric:11,water:12};
const finish=(rgb,kind)=>(rgb&0xffffff)|kind<<24;

// Four seamless detail maps in one tile: mineral grain, paving, foliage and asphalt.
// Local noise must never advance the map/mission random sequence.
function surfaceMaps(){
  const pixels=new Uint8Array(256*256*4),field=new Float32Array(256*256);
  let state=657;
  const noise=()=>((state=Math.imul(1664525,state)+1013904223|0)>>>8)/16777216;
  for(let step=64;step>=2;step/=2){
    const n=256/step,grid=Float32Array.from({length:n*n},noise);
    for(let y=0;y<256;y++){
      const row=(y/step|0)*n,next=(row+n)%(n*n),v=y%step/step;
      for(let x=0;x<256;x++){
        const a=x/step|0,b=(a+1)%n,u=x%step/step;
        field[y*256+x]+=(mix(mix(grid[row+a],grid[row+b],u),mix(grid[next+a],grid[next+b],u),v)-.5)*(step>8?65:43);
      }
    }
  }
  for(let i=0;i<field.length;i++){
    const x=i&255,y=i>>8,grain=noise()-.5,d=field[i];
    const seam=Math.min(x%64,y%64),joint=seam===0?-87:seam===1?30:seam===63?-27:0;
    pixels[4*i]=clamp(128+d+grain*89,0,255);
    pixels[4*i+1]=clamp(128+d*.72+grain*48+joint+(x>>6)*3-(y>>6)*3,0,255);
    pixels[4*i+2]=clamp(122+d*1.72+grain*121,0,255);
    pixels[4*i+3]=clamp(133+d*.68+grain*116-(noise()<.048?72:0),0,255);
  }
  // Fractures and the thin pale aggregate beside them.
  for(let i=0;i<8;i++){
    let x=noise()*256,y=noise()*256,a=noise()*TAU;
    for(let j=0;j<49;j++){
      const k=(((y&255)<<8)+(x&255))*4+3;
      pixels[k]>>=1;pixels[k^1024]=Math.min(255,pixels[k^1024]+24);
      a+=noise()-.5;x+=cos(a);y+=sin(a);
    }
  }
  return pixels;
}

// Batch the whole landscape once, and only rebuild the actors that move.
let vertices=new Float32Array(262144),cursor=0;
function face(a,b,c,color,d=null,back=false) {
  const n=unit(cross(sub(b,a),sub(c,a)));
  const light=back?abs(dot(n,sun)):Math.max(0,dot(n,sun));
  const r=(color>>16&255)/255, g=(color>>8&255)/255, blue=(color&255)/255;
  const shade=(color>>>24)*4+light+.12*n[1]+.13*n[0];
  if(cursor+42>vertices.length) {
    const larger=new Float32Array(vertices.length*2);
    larger.set(vertices);vertices=larger;
  }
  function vertex(p) {
    vertices[cursor++]=p[0];vertices[cursor++]=p[1];vertices[cursor++]=p[2];
    vertices[cursor++]=r;vertices[cursor++]=g;vertices[cursor++]=blue;vertices[cursor++]=shade;
  }
  vertex(a);vertex(b);vertex(c);
  if(d) {vertex(c);vertex(d);vertex(a);}
}
function box(t,x,y,z,w,h,l,color) {
  const a=point(t,x-w/2,y-h/2,z-l/2),dx=mul(t[1],w),dy=mul(t[2],h),dz=mul(t[3],l);
  const b=add(a,dx),c=add(b,dy),d=add(a,dy);
  const e=add(a,dz),f=add(b,dz),g=add(c,dz),j=add(d,dz);
  face(a,d,c,color,b);face(e,f,g,color,j);
  face(d,j,g,color,c);face(a,b,f,color,e);
  face(a,e,j,color,d);face(b,c,g,color,f);
}
function beam(a,b,w,h,color) {
  box(between(a,b),0,0,0,w,hypot(...sub(b,a)),h,color);
}
function tube(a,b,r,s,color,sides=6,caps=true) {
  const [,u,,v]=between(a,b);
  let p=add(a,mul(u,r)),q=add(b,mul(u,s));
  for(let i=1;i<=sides;i++) {
    const angle=i*TAU/sides;
    const offset=add(mul(u,cos(angle)),mul(v,sin(angle)));
    const next=add(a,mul(offset,r)),top=add(b,mul(offset,s));
    if (s===0) face(p,b,next,color);
    else face(p,q,top,color,next);
    if(caps) {face(a,p,next,color);if(s) face(b,top,q,color);}
    p=next;q=top;
  }
}
function barrel(t,x,y,z,r,h,c,n=8) {
  tube(point(t,x,y-h/2,z),point(t,x,y+h/2,z),r,r,c,n);
}
function stone(t,x,y,z,w,h,l,col,n=7) {
  const tip=point(t,x,y+h,z),base=point(t,x,y-h,z);
  let a,b;
  for(let i=0;i<=n;i++) {
    const angle=i*TAU/n;
    const next=point(t,x+w*cos(angle),y-h*.31,z+l*sin(angle));
    const top=point(t,x+w*.8*cos(angle+.34),y+h*.52,z+l*.8*sin(angle+.34));
    if(i) {face(a,b,top,col,next);face(b,tip,top,col);face(base,a,next,col);}
    a=next;b=top;
  }
}
function mesh() {
  const data=vertices.slice(0,cursor);
  cursor=0;
  return data;
}

let canvas=$('scene');
const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
let camera,viewX,viewY;
const weaponLens=1.63;
const nightScene=()=>mission?.mode==='zombies'&&(screenName==='play'||screenName==='defeat');
function nearbyLights(cam){
  const lights=lamps.filter(l=>hypot(l.x-cam[0][0],l.z-cam[0][2])<55);
  lights.sort((a,b)=>distance(a,player)-distance(b,player));
  const data=new Float32Array(12);
  for(let i=0;i<Math.min(4,lights.length);i++){
    const l=lights[i];
    data[i*3]=l.x;data[i*3+1]=l.z;
    data[i*3+2]=!reduced&&sin(mission.time*3+l.z)>.964?.48:1;
  }
  return data;
}
function project(p) {
  const d=sub(p,camera[0]),depth=-dot(d,camera[3]);
  if(depth<.1)return null;
  return [innerWidth*(.5+.5*dot(d,camera[1])*viewX/depth),
          innerHeight*(.5-.5*dot(d,camera[2])*viewY/depth),depth];
}
// Depth-tested ellipses ground the moving models even outside the shadow map.
const groundSpots=[];
function groundSpot(x,y,z,w,l,yaw=0,strength=.65){
  groundSpots.push({x,y:y+(y>.1?.016:.054),z,w,l,c:cos(yaw),s:sin(yaw),strength});
}
function renderer(land) {
  const shadowSize=1024;
  const shadowX=unit(cross([0,1,0],sun)), shadowY=cross(sun,shadowX);
  function program(vs,fs) {
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+src);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(p,shader);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    return p;
  }
  const common=`
    uniform mat3 basis;
    uniform vec2 lens;
    uniform mat3 light;
    uniform vec3 shadowCenter;
    vec3 shadowPos(vec3 p){return ((p-shadowCenter)*light)*vec3(.016,.016,-.008);}
    vec4 projectView(vec3 p){return vec4(p.xy*lens,-p.z*1.00026-.09,-p.z);}
  `;
  const shadow=program(common+`
    layout(location=0) in vec3 pos;
    void main(){gl_Position=vec4(shadowPos(pos),1.);}
  `,`void main(){}`);
  const scene=program(common+`
    layout(location=0) in vec3 pos;
    layout(location=1) in vec4 paint;
    uniform vec3 eye;
    out vec3 shadePos;
    flat out vec4 col;
    out vec3 local;
    out vec3 wp;
    void main(){
      local=(pos-eye)*basis;
      gl_Position=projectView(local);
      col=paint;
      wp=pos;
      shadePos=shadowPos(pos)*.5+.5;
    }
  `,`
    flat in vec4 col;
    in vec3 local;
    in vec3 wp;
    in vec3 shadePos;
    uniform mat3 basis;
    uniform highp sampler2DShadow shadows;
    uniform sampler2D detail;
    uniform vec3 keyLight;
    uniform float flash;
    uniform float softRange;
    uniform float weapon;
    uniform float night;
    uniform vec3 lamps[4];
    out vec4 pixel;
    ${Object.entries(mat).map(([name,id])=>`const int ${name.toUpperCase()}=${id};`).join('\n')}
    float sunlight(float range){
      float border=max(abs(shadePos.x-.5),abs(shadePos.y-.5));
      if(border>.495)return 1.;
      vec3 p=shadePos-vec3(0.,0.,.00046);
      float value;
      if(range<softRange){
        vec2 d=vec2(.76,.32)/${shadowSize}.;
        value=.25*(texture(shadows,p+vec3(d,0.))+texture(shadows,p-vec3(d,0.))+
                    texture(shadows,p+vec3(-d.y,d.x,0.))+texture(shadows,p+vec3(d.y,-d.x,0.)));
      }else value=texture(shadows,p);
      return mix(value,1.,smoothstep(.42,.495,border));
    }
    vec3 film(vec3 rgb){
      vec3 bright=max(rgb-.73,0.);
      return min(rgb,.73)+bright/(1.+bright*3.45);
    }
    void main(){
      int m=int((col.w+.5)*.25);
      float range=length(local);
      vec3 V=-normalize(basis*local);
      vec3 N=normalize(cross(dFdx(wp),dFdy(wp)));
      float up=N.y;
      float edge=1.-clamp(dot(N,V),0.,1.);
      float rim=edge*edge*edge;
      vec3 base=col.rgb;
      vec3 R=reflect(-V,N);
      bool metal=m==METAL||m==PAINT;
      bool polished=metal||m==GLASS||m==WATER;
      vec2 uv=abs(up)>.65?wp.xz:vec2(abs(N.x)>abs(N.z)?wp.z:wp.x,wp.y);
      if(m==WOOD)uv*=vec2(.5,6.);
      else if(m==METAL||m==FABRIC)uv*=weapon>.5?13.:3.;
      else if(m==LEAF)uv*=1.6;
      vec4 tex=texture(detail,uv*.25)-.5;
      float gloss=0.;
      if(m==ROAD){
        base*=1.+tex.a*.79+tex.r*.35;
        gloss=(night>.5?.36:.095)*clamp(.72-tex.r*1.7,.12,1.);
      }else if(m==SLAB){
        base*=1.+tex.g*.88;
        gloss=.1+tex.g*.14;
      }else if(m==MASONRY){
        float wear=(1.-smoothstep(.0,1.35,wp.y+tex.r*.4))*(1.-abs(up));
        base*=1.+tex.r*.48-wear*.26;
      }else if(m==TURF||m==LEAF){
        base*=1.+tex.b*vec3(.7,.56,.47)+tex.r*.29;
      }else if(m==WOOD){
        base*=1.+tex.r*.81;
      }else if(m==FABRIC){
        base*=.87+.29*smoothstep(-.06,.06,tex.b)+tex.r*.38;
      }else if(polished){
        gloss=m==METAL?.72:m==PAINT?.48:.85;
        if(m==METAL)base*=1.+tex.r*.48;
        if(m==WATER)R.y+=tex.a*.46;
      }
      float sky=up*.5+.5;
      float direct=max(0.,dot(keyLight,N));
      if(m==LEAF)direct=abs(dot(keyLight,N))*.64+.11;
      vec3 result;
      if(night>.5&&weapon<.5){
        float cone=1.-smoothstep(.11,.41,length(local.xy)/max(.1,-local.z));
        float beam=cone*(1.-smoothstep(4.,38.,range));
        float pool=0.;
        float wet=0.;
        for(int i=0;i<4;i++){
          vec2 delta=wp.xz-lamps[i].xy;
          float d=dot(delta,delta);
          float energy=lamps[i].z*max(0.,1.-d/125.);
          pool+=energy*energy*max(0.,1.-abs(wp.y-1.)*.19);
          if(gloss>0.&&energy>0.){
            vec3 L=normalize(vec3(-delta.x,4.8-wp.y,-delta.y));
            wet+=energy*pow(max(dot(R,L),0.),12.);
          }
        }
        result=base*(vec3(.19,.33,.53)*(.68+sky*.44)+vec3(1.,.91,.73)*beam+vec3(1.62,.89,.29)*pool);
        result+=vec3(.025,.05,.09)+vec3(.08,.16,.24)*(rim+.46*direct);
        result+=vec3(1.,.57,.21)*wet*gloss;
        if(m==GLASS&&wp.y>3.8&&fract(floor((wp.x+wp.z)*.31)*.61+floor(wp.y*.26)*.38)<.38)
          result+=vec3(.68,.39,.13);
      }else{
        float lit=1.;
        if(weapon<.5&&direct>0.)lit=sunlight(range);
        vec3 ambient=mix(vec3(.34,.29,.27),vec3(.55,.68,.81),sky);
        ambient+=vec3(.09,.095,.10)*N.x+.038;
        float hot=pow(max(dot(R,keyLight),0.),polished?54.:15.);
        result=base*(ambient+vec3(1.09,.84,.54)*direct*lit)+vec3(.012,.022,.03);
        result+=vec3(1.,.76,.46)*lit*(gloss*hot+.04*direct);
        if(m==LEAF)result+=vec3(.105,.09,.012)*lit*max(-dot(V,keyLight),0.);
        if(m==FABRIC)result+=vec3(.25,.21,.15)*rim+vec3(.027,.038,.048);
        if(metal)result+=rim*vec3(.18,.21,.25);
        if(weapon>.5){
          float fill=max(dot(N,vec3(-.51,.75,.42)),0.);
          result+=vec3(.19,.24,.29)*(gloss+.08)*fill*fill;
          result+=vec3(1.,.43,.085)*flash*(.28+.6*max(0.,-N.z));
          if(night>.5)result*=vec3(.7,.86,1.);
        }
      }
      if(polished){
        // The bright horizon rolls across glass, paint and metal as the camera turns.
        float horizon=max(0.,1.-abs(R.y-.08)*3.);
        vec3 env=mix(vec3(.07,.12,.16),vec3(.22,.49,.68),smoothstep(-.12,.4,R.y));
        env+=vec3(.83,.69,.49)*horizon*horizon;
        if(night>.5)env*=vec3(.26,.44,.66);
        if(m==GLASS||m==WATER)result=mix(result,env,.45+.4*rim);
        else result+=env*gloss*(.21+.64*rim);
      }
      result=m==GLOW?base:film(result);
      if(weapon<.5){
        if(night>.5)result=mix(result,vec3(.045,.105,.18),smoothstep(10.,117.,range));
        else{
          float glare=max(-dot(V,keyLight),0.);
          vec3 haze=mix(vec3(.52,.72,.8),vec3(1.,.78,.59),glare*glare);
          result=mix(result,haze,smoothstep(6.,210.,range)*.83);
          result+=vec3(.085,.049,.018)*pow(glare,12.)*smoothstep(1.,40.,range);
        }
      }
      pixel=vec4(result,1.);
    }
  `);
  const sky=program(common+`
    out vec3 ray;
    void main(){
      vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
      gl_Position=vec4(p,1.,1.);
      ray=basis*vec3(p/lens,-1.);
    }
  `,`
    in vec3 ray;
    uniform sampler2D pano;
    uniform float night;
    out vec4 pixel;
    void main(){
      vec3 d=normalize(ray);
      vec2 uv=vec2(.5+atan(d.x,-d.z)/6.283185,(.93-asin(d.y))/1.18);
      pixel=texture(pano,uv);
      if(night>.5){
        float moon=dot(d,normalize(vec3(.28,.38,-1.)));
        pixel.rgb=pixel.rgb*vec3(.048,.107,.24)+vec3(.009,.022,.054);
        pixel.rgb+=vec3(.34,.53,.79)*pow(max(moon,0.),58.)*.39+vec3(.77,.82,.82)*smoothstep(.99958,.99969,moon);
      }else pixel.rgb=mix(vec3(.46,.55,.64),pixel.rgb,1.13)*vec3(1.03,1.,.97);
    }
  `);
  const spot=program(common+`
    layout(location=0) in vec3 pos;
    layout(location=1) in vec4 paint;
    uniform vec3 eye;
    out vec3 mark;
    void main(){
      gl_Position=projectView((pos-eye)*basis);
      mark=paint.xyz;
    }
  `,`
    in vec3 mark;
    out vec4 pixel;
    void main(){
      float weight=max(0.,1.-dot(mark.xy,mark.xy));
      pixel=vec4(mark.z<0.?vec3(1.,.73,.39):vec3(.018,.027,.049),abs(mark.z)*weight*weight);
    }
  `);
  function uniforms(p,keys) {
    gl.useProgram(p);
    for(const k of keys)p[k]=gl.getUniformLocation(p,k);
    if(p===shadow||p===scene)gl.uniformMatrix3fv(gl.getUniformLocation(p,'light'),false,[...shadowX,...shadowY,...sun]);
  }
  uniforms(shadow,['shadowCenter']);
  uniforms(sky,['basis','lens','night']);
  uniforms(spot,['basis','lens','eye']);
  uniforms(scene,['basis','lens','eye','weapon','shadowCenter','night','lamps[0]','keyLight','flash','softRange']);
  gl.uniform1i(gl.getUniformLocation(scene,'shadows'),1);
  gl.uniform1i(gl.getUniformLocation(scene,'detail'),2);
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,surfaceMaps());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,$('pano'));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.activeTexture(gl.TEXTURE1);
  const depth=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,depth);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,shadowSize,shadowSize,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  const buffer=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error('Shadow buffer unavailable');

  // Keep the dense downtown blocks out of both passes when they're off camera.
  const buckets=new Map(),floors=new Map(),city=gl.createBuffer();
  const moving=gl.createBuffer(),hands=gl.createBuffer(),marks=gl.createBuffer();
  for(let i=0;i<land.length;i+=21){
    const cx=(land[i]+land[i+7]+land[i+14])/3,cz=(land[i+2]+land[i+9]+land[i+16])/3;
    // Wide ground quads would inflate building bounds and submit whole blocks offscreen.
    const floor=Math.max(land[i+1],land[i+8],land[i+15])<.06;
    const group=floor?floors:buckets,size=floor?112:48;
    const key=Math.floor(cx/size)*1024+Math.floor(cz/size);
    let list=group.get(key);
    if(!list)group.set(key,list=[]);
    list.push(i);
  }
  const chunks=[];
  // Reuse the landscape's scratch space for one packed upload, ground last.
  let offset=0;
  for(const group of [buckets,floors])for(const list of group.values()){
    const first=offset/7;
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity,y0=Infinity,y1=-Infinity;
    for(const s of list){
      for(let j=0;j<21;j++)vertices[offset++]=land[s+j];
      for(let j=0;j<21;j+=7){
        x0=Math.min(x0,land[s+j]);x1=Math.max(x1,land[s+j]);
        y0=Math.min(y0,land[s+j+1]);y1=Math.max(y1,land[s+j+1]);
        z0=Math.min(z0,land[s+j+2]);z1=Math.max(z1,land[s+j+2]);
      }
    }
    chunks.push({first,count:list.length*3,floor:group===floors,center:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],radius:.5*hypot(x1-x0,y1-y0,z1-z0)});
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,city);
  gl.bufferData(gl.ARRAY_BUFFER,vertices.subarray(0,offset),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  function bind(data) {
    gl.bindBuffer(gl.ARRAY_BUFFER,data);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);
    gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);
  }
  function drawChunks(origin,limit,cam){
    bind(city);
    const dx=hypot(1,viewX),dy=hypot(1,viewY);
    for(const {first,count,center,radius,floor} of chunks){
      if(!cam&&floor)break;
      const v=sub(center,origin);
      if(dot(v,v)>(limit+radius)**2)continue;
      if(cam){
        const z=-dot(v,cam[3]);
        if(z+radius<0||abs(dot(v,cam[1]))*viewX>z+radius*dx||abs(dot(v,cam[2]))*viewY>z+radius*dy)continue;
      }else if(abs(dot(v,shadowX))>63+radius||abs(dot(v,shadowY))>63+radius)continue;
      gl.drawArrays(gl.TRIANGLES,first,count);
    }
  }
  function setView(p,basis,x,y) {
    gl.useProgram(p);
    gl.uniformMatrix3fv(p.basis,false,[...basis[1],...basis[2],...basis[3]]);
    gl.uniform2f(p.lens,x,y);
  }
  const corners=[-1,-1,1,-1,1,1,-1,-1,1,1,-1,1];
  function drawSpots(cam){
    if(!groundSpots.length)return;
    let i=0;
    for(const {x,y,z,w,l,c,s,strength} of groundSpots){
      for(let j=0;j<12;j+=2){
        const a=corners[j],b=corners[j+1];
        vertices[i++]=x+a*w*c-b*l*s;vertices[i++]=y;vertices[i++]=z+a*w*s+b*l*c;
        vertices[i++]=a;vertices[i++]=b;vertices[i++]=strength;vertices[i++]=0;
      }
    }
    setView(spot,cam,viewX,viewY);
    gl.uniform3fv(spot.eye,cam[0]);
    bind(marks);
    gl.bufferData(gl.ARRAY_BUFFER,vertices.subarray(0,i),gl.DYNAMIC_DRAW);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLES,0,i/7);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  return function paint(cam,fov,actors,gun) {
    camera=cam;
    const night=nightScene();
    viewY=1/Math.tan(fov/2);
    viewX=viewY*canvas.height/canvas.width;
    const scx=Math.round(cam[0][0]/2)*2,scz=Math.round(cam[0][2]/2)*2;
    bind(moving);
    gl.bufferData(gl.ARRAY_BUFFER,actors,gl.DYNAMIC_DRAW);
    if(!night){
      gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
      gl.viewport(0,0,shadowSize,shadowSize);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shadow);
      gl.uniform3f(shadow.shadowCenter,scx,0,scz);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.1,2);
      gl.drawArrays(gl.TRIANGLES,0,actors.length/7);
      drawChunks([scx,0,scz],140);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(scene);
    gl.uniform1f(scene.night,night?1:0);
    // Reserve the nearest depth slice for hands; skip shading the city behind them.
    if(gun) {
      gl.depthRange(0,.08);
      setView(scene,world,weaponLens*canvas.height/canvas.width,weaponLens);
      gl.uniform3f(scene.eye,0,0,0);
      gl.uniform1f(scene.weapon,1);
      gl.uniform3f(scene.keyLight,dot(sun,cam[1]),dot(sun,cam[2]),dot(sun,cam[3]));
      gl.uniform1f(scene.flash,reduced?0:player.flash*4.5);
      bind(hands);
      gl.bufferData(gl.ARRAY_BUFFER,gun,gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES,0,gun.length/7);
      gl.depthRange(.08,1);
    }
    setView(scene,cam,viewX,viewY);
    if(night)gl.uniform3fv(scene['lamps[0]'],nearbyLights(cam));
    gl.uniform1f(scene.softRange,qualityStep?0:26);
    gl.uniform3f(scene.shadowCenter,scx,0,scz);
    gl.uniform3fv(scene.eye,cam[0]);
    gl.uniform3fv(scene.keyLight,sun);
    gl.uniform1f(scene.weapon,0);
    bind(moving);
    gl.drawArrays(gl.TRIANGLES,0,actors.length/7);
    drawChunks(cam[0],night?125:225,cam);
    setView(sky,cam,viewX,viewY);
    gl.uniform1f(sky.night,night?1:0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    drawSpots(cam);
    if(gun)gl.depthRange(0,1);
  };
}
