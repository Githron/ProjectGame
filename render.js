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
const sun = unit([.32,.68,-1]);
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

// Batch the whole landscape once, and only rebuild the actors that move.
let vertices=new Float32Array(262144),cursor=0;
function face(a,b,c,color,d=null,back=false) {
  const n=unit(cross(sub(b,a),sub(c,a)));
  const light=back?abs(dot(n,sun)):Math.max(0,dot(n,sun));
  const r=(color>>16&255)/255, g=(color>>8&255)/255, blue=(color&255)/255;
  const shade=color>0xffffff?3:light+.12*n[1];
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
function renderer(land) {
  const shadowSize=1536;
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
    vec3 shadowPos(vec3 p){return ((p-shadowCenter)*light)*vec3(.011,.011,-.008);}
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
    out vec4 col;
    out vec3 local;
    out vec3 wp;
    void main(){
      local=(pos-eye)*basis;
      float z=-local.z;
      gl_Position=vec4(local.xy*lens,z*1.00016-.055,z);
      col=paint;
      wp=pos;
      shadePos=shadowPos(pos)*.5+.5;
    }
  `,`
    in vec4 col;
    in vec3 local;
    in vec3 wp;
    in vec3 shadePos;
    uniform highp sampler2DShadow shadows;
    uniform float weapon;
    uniform float night;
    uniform vec3 lamps[4];
    out vec4 pixel;
    float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    void main(){
      vec3 color=col.rgb;
      float lit=1.;
      if(max(abs(shadePos.x-.5),abs(shadePos.y-.5))<.499 && weapon<.5){
        lit=texture(shadows,vec3(shadePos.xy,shadePos.z-.00075));
      }
      float sunlit=lit*max(0.,col.w);
      vec3 result=color*(vec3(.61,.65,.79)+vec3(.73,.57,.33)*sunlit)+vec3(.035,.027,.045);
      result+=vec3(.14,.086,.025)*sunlit;
      if(col.w>2.) result=color;
      if(abs(wp.y)<.004){
        result+=(hash(floor(wp.xz*10.))-.5)*.04+(hash(floor(wp.xz*.9))-.5)*.022;
      }
      float fog=smoothstep(10.,225.,length(local))*.80;
      result=mix(result,vec3(.88,.78,.70),fog);
      if(night>.5){
        float range=length(local);
        float cone=1.-smoothstep(.11,.41,length(local.xy)/max(.1,-local.z));
        float beam=weapon>.5?.55:cone*(1.-smoothstep(4.,38.,range));
        float pool=0.;
        for(int i=0;i<4;i++){
          vec2 delta=wp.xz-lamps[i].xy;
          pool+=lamps[i].z*max(0.,1.-dot(delta,delta)/100.)*max(0.,1.-abs(wp.y-1.)*.2);
        }
        result=color*(vec3(.29,.4,.59)+vec3(.96,.88,.69)*beam+vec3(.99,.64,.21)*pool)+vec3(.026,.04,.075);
        if(col.w>2.)result=color;
        result=mix(result,vec3(.055,.11,.19),smoothstep(16.,118.,range));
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
      if(night>.5)pixel.rgb=pixel.rgb*vec3(.075,.125,.24)+vec3(.015,.03,.07);
    }
  `);
  function uniforms(p,keys) {
    gl.useProgram(p);
    for(const k of keys)p[k]=gl.getUniformLocation(p,k);
    gl.uniformMatrix3fv(gl.getUniformLocation(p,'light'),false,[...shadowX,...shadowY,...sun]);
  }
  uniforms(shadow,['shadowCenter']);
  uniforms(sky,['basis','lens','night']);
  uniforms(scene,['basis','lens','eye','weapon','shadowCenter','night','lamps[0]']);
  gl.uniform1i(gl.getUniformLocation(scene,'shadows'),1);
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

  // Bucket static triangles into 128 m chunks so distant hubs skip draw calls.
  const buckets=new Map(),moving=gl.createBuffer(),hands=gl.createBuffer();
  for(let i=0;i<land.length;i+=21){
    const cx=(land[i]+land[i+7]+land[i+14])/3,cz=(land[i+2]+land[i+9]+land[i+16])/3;
    const key=`${Math.floor(cx/128)},${Math.floor(cz/128)}`;
    let list=buckets.get(key);
    if(!list)buckets.set(key,list=[]);
    list.push(i);
  }
  const chunks=[];
  for(const list of buckets.values()){
    const data=new Float32Array(list.length*21);
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for(let k=0;k<list.length;k++){
      const s=list[k],o=k*21;
      for(let j=0;j<21;j++)data[o+j]=land[s+j];
      for(let j=0;j<21;j+=7){
        x0=Math.min(x0,land[s+j]);x1=Math.max(x1,land[s+j]);
        z0=Math.min(z0,land[s+j+2]);z1=Math.max(z1,land[s+j+2]);
      }
    }
    const buf=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    chunks.push({buf,count:data.length,cx:(x0+x1)/2,cz:(z0+z1)/2,radius:.5*hypot(x1-x0,z1-z0)});
  }
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  function draw(data,count) {
    gl.bindBuffer(gl.ARRAY_BUFFER,data);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);
    gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);
    gl.drawArrays(gl.TRIANGLES,0,count/7);
  }
  function drawChunks(ox,oz,limit){
    for(const c of chunks)if(hypot(c.cx-ox,c.cz-oz)-c.radius<limit)draw(c.buf,c.count);
  }
  function setView(p,basis,x,y) {
    gl.useProgram(p);
    gl.uniformMatrix3fv(p.basis,false,[...basis[1],...basis[2],...basis[3]]);
    gl.uniform2f(p.lens,x,y);
  }
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  return function paint(cam,fov,actors,gun) {
    camera=cam;
    const night=nightScene();
    viewY=1/Math.tan(fov/2);
    viewX=viewY*canvas.height/canvas.width;
    const scx=Math.round(cam[0][0]/2)*2,scz=Math.round(cam[0][2]/2)*2;
    gl.bindBuffer(gl.ARRAY_BUFFER,moving);
    gl.bufferData(gl.ARRAY_BUFFER,actors,gl.DYNAMIC_DRAW);
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
    gl.viewport(0,0,shadowSize,shadowSize);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(shadow);
    gl.uniform3f(shadow.shadowCenter,scx,0,scz);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.3,2);
    if(!night){drawChunks(scx,scz,120);draw(moving,actors.length);}
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    setView(sky,cam,viewX,viewY);
    gl.uniform1f(sky.night,night?1:0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    setView(scene,cam,viewX,viewY);
    gl.uniform1f(scene.night,night?1:0);
    if(night)gl.uniform3fv(scene['lamps[0]'],nearbyLights(cam));
    gl.uniform3f(scene.shadowCenter,scx,0,scz);
    gl.uniform3fv(scene.eye,cam[0]);
    gl.uniform1f(scene.weapon,0);
    drawChunks(cam[0][0],cam[0][2],night?125:240);draw(moving,actors.length);
    if(gun) {
      gl.clear(gl.DEPTH_BUFFER_BIT);
      setView(scene,world,1.63*canvas.height/canvas.width,1.63);
      gl.uniform3f(scene.eye,0,0,0);
      gl.uniform1f(scene.weapon,1);
      gl.bindBuffer(gl.ARRAY_BUFFER,hands);
      gl.bufferData(gl.ARRAY_BUFFER,gun,gl.DYNAMIC_DRAW);
      draw(hands,gun.length);
    }
  };
}
