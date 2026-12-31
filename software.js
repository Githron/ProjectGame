'use strict';
// WebGL can be disabled in embedded Android browsers. Use the same geometry
// and camera, rasterized into a smaller depth buffer in that case.
function softwareRenderer(land) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const image=$('pano'),pan=document.createElement('canvas');
  const sw=pan.width=image.naturalWidth,sh=pan.height=image.naturalHeight;
  const sky=pan.getContext('2d');
  sky.drawImage(image,0,0);
  const skyPixels=new Uint32Array(sky.getImageData(0,0,sw,sh).data.buffer);
  const latitude=Float32Array.from({length:4097},(_,i)=>Math.atan(i/2048-1)*sh/1.18);
  let w,h,rgba,pixels,depth,cam,fx,fy,lightPass=false,hands=false,night=false;
  const mapSize=1152;
  const lightX=unit(cross([0,1,0],sun)),lightY=cross(sun,lightX);
  // shortcut: static software shadow map covers the Plaza; rebake per district when full-city combat is added.
  const lightScale=mapSize/276;
  const lightCamera=[[0,0,0],lightX,lightY,sun];
  const shadows=new Float32Array(mapSize*mapSize);
  shadows.fill(-Infinity);
  // Screen rays in light space for perspective-correct shadow lookup.
  let sx,sy,sz,tx,ty,tz,ox,oy,oz,ux,uy,uz;
  function shadowView() {
    const projectLight=v=>[dot(v,lightX)*lightScale,-dot(v,lightY)*lightScale,dot(v,sun)];
    [ox,oy,oz]=projectLight(cam[0]);
    ox+=mapSize/2;oy+=mapSize/2;
    [sx,sy,sz]=projectLight(mul(cam[1],1/fx));
    [tx,ty,tz]=projectLight(mul(cam[2],-1/fy));
    [ux,uy,uz]=projectLight(mul(cam[3],-1));
  }
  // Triangles are clipped to the eye plane before scan conversion.
  const near=.037;
  function clip(x,y,z,a,b,c,d,e,f,r,g,l,k) {
    const points=[[x,y,z],[a,b,c],[d,e,f]];
    const poly=[];
    for(let i=0;i<3;i++){
      const p=points[i],q=points[(i+1)%3];
      if(p[2]>=near)poly.push(p);
      if((p[2]>=near)!==(q[2]>=near)) {
        const t=(near-p[2])/(q[2]-p[2]);
        poly.push([mix(p[0],q[0],t),mix(p[1],q[1],t),near]);
      }
    }
    for(let j=2;j<poly.length;j++)
      triangle(...poly[0],...poly[j-1],...poly[j],r,g,l,k);
  }
  function triangle(x,y,z,a,b,c,d,e,f,r,g,l,k) {
    const halfW=w*.5,halfH=h*.5;
    if(!lightPass) {
      if(z<near||c<near||f<near){
        if(z>=near||c>=near||f>=near)clip(x,y,z,a,b,c,d,e,f,r,g,l,k);
        return;
      }
      z=1/z;c=1/c;f=1/f;
      x*=z;y*=z;a*=c;b*=c;d*=f;e*=f;
    }
    x=x*fx+halfW;a=a*fx+halfW;d=d*fx+halfW;
    y=halfH-y*fy;b=halfH-b*fy;e=halfH-e*fy;
    if(Math.max(x,a,d)<0||Math.min(x,a,d)>=w)return;
    let tmp;
    if(y>b){tmp=y;y=b;b=tmp;tmp=x;x=a;a=tmp;tmp=z;z=c;c=tmp;}
    if(b>e){tmp=b;b=e;e=tmp;tmp=a;a=d;d=tmp;tmp=c;c=f;f=tmp;}
    if(y>b){tmp=y;y=b;b=tmp;tmp=x;x=a;a=tmp;tmp=z;z=c;c=tmp;}
    const top=Math.max(0,Math.ceil(y-.5)),bottom=Math.min(h,Math.ceil(e-.5));
    if(top>=bottom)return;
    const area=(a-x)*(e-y)-(d-x)*(b-y);
    if(abs(area)<.035)return;
    const dx=((c-z)*(e-y)-(f-z)*(b-y))/area;
    const dy=((a-x)*(f-z)-(d-x)*(c-z))/area;
    const m=(d-x)/(e-y),m1=(a-x)/(b-y),m2=(d-a)/(e-b);
    let bright=0,dim=0;
    if(!lightPass) {
      const fog=clamp((3/(z+c+f)-6)/(night?105:225),0,.82);
      const direct=Math.max(0,k);
      const ar=r*159+7,ag=g*166+8,ab=l*197+10;
      let rr=ar+direct*(r*188+36),gg=ag+direct*(g*147+22),bb=ab+direct*(l*86+8);
      if(k>2){rr=r*255;gg=g*255;bb=l*255;}
      if(night){
        rr=mix(rr,30,fog);gg=mix(gg,47,fog);bb=mix(bb,72,fog);
        bright=0xff000000|Math.min(255,rr)|Math.min(255,gg)<<8|Math.min(255,bb)<<16;
      }else bright=0xff000000|Math.min(255,mix(rr,230,fog))|Math.min(255,mix(gg,203,fog))<<8|Math.min(255,mix(bb,175,fog))<<16;
      dim=0xff000000|mix(ar,230,fog)|mix(ag,203,fog)<<8|mix(ab,175,fog)<<16;
    }
    for(let v=top;v<bottom;v++){
      const row=v+.5;
      const left=x+(row-y)*m,right=row<b?x+(row-y)*m1:a+(row-b)*m2;
      const start=Math.max(0,Math.ceil(Math.min(left,right)-.5));
      const end=Math.min(w,Math.ceil(Math.max(left,right)-.5));
      let inv=z+dy*(row-y)+dx*(start+.5-x);
      const base=v*w,j=row-halfH;
      const rx=ux+j*tx,ry=uy+j*ty,rz=uz+j*tz;
      for(let u=start;u<end;u++,inv+=dx){
        const idx=base+u;
        if(inv<=depth[idx])continue;
        depth[idx]=inv;
        if(lightPass)continue;
        let col=bright;
        if(!night&&!hands&&k>0&&k<2){
          const i=u+.5-halfW,dd=1/inv;
          const ax=ox+(rx+i*sx)*dd,ay=oy+(ry+i*sy)*dd;
          if(ax>=0&&ax<mapSize&&ay>=0&&ay<mapSize&&shadows[(ay|0)*mapSize+(ax|0)]>oz+(rz+i*sz)*dd+.21)col=dim;
        }
        pixels[idx]=col;
      }
    }
  }
  function draw(data,start=0,end=data.length) {
    const [o,r,u,b]=cam;
    const sign=lightPass?1:-1;
    for(let i=start;i<end;i+=21) {
      const x=data[i]-o[0],y=data[i+1]-o[1],z=data[i+2]-o[2];
      const a=data[i+7]-o[0],c=data[i+8]-o[1],d=data[i+9]-o[2];
      const e=data[i+14]-o[0],f=data[i+15]-o[1],g=data[i+16]-o[2];
      const z1=(x*b[0]+y*b[1]+z*b[2])*sign,z2=(a*b[0]+c*b[1]+d*b[2])*sign,z3=(e*b[0]+f*b[1]+g*b[2])*sign;
      if(!lightPass&&Math.max(z1,z2,z3)<near)continue;
      triangle(x*r[0]+y*r[1]+z*r[2],x*u[0]+y*u[1]+z*u[2],z1,
        a*r[0]+c*r[1]+d*r[2],a*u[0]+c*u[1]+d*u[2],z2,
        e*r[0]+f*r[1]+g*r[2],e*u[0]+f*u[1]+g*u[2],z3,
        data[i+3],data[i+4],data[i+5],data[i+6]);
    }
  }
  // Nearby triangles are emitted together. Reject whole groups outside the view.
  const groups=[];
  for(let i=0;i<land.length;i+=64*21) {
    const end=Math.min(i+64*21,land.length);
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
    for(let j=i;j<end;j+=7){
      x0=Math.min(x0,land[j]);x1=Math.max(x1,land[j]);
      y0=Math.min(y0,land[j+1]);y1=Math.max(y1,land[j+1]);
      z0=Math.min(z0,land[j+2]);z1=Math.max(z1,land[j+2]);
    }
    groups.push({i,end,center:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],radius:.5*hypot(x1-x0,y1-y0,z1-z0)});
  }
  function drawTerrain(){
    const dx=hypot(1,viewX),dy=hypot(1,viewY);
    for(const {i,end,center,radius} of groups){
      if(hypot(center[0]-cam[0][0],center[2]-cam[0][2])-radius>(night?125:225))continue;
      const v=sub(center,cam[0]),z=-dot(v,cam[3]);
      if(z+radius<near||abs(dot(v,cam[1]))*viewX>z+radius*dx||abs(dot(v,cam[2]))*viewY>z+radius*dy)continue;
      draw(land,i,end);
    }
  }
  function skybox(){
    const yaw=Math.atan2(-cam[3][0],cam[3][2]),pitch=Math.asin(-cam[3][1]);
    for(let u=0;u<w;u++){
      const angle=Math.atan((u-w/2)/fx);
      let s=(sw*(.5+(angle+yaw)/TAU)|0)%sw;
      if(s<0)s+=sw;
      const k=cos(angle)*2048/fy;
      const middle=(.93-pitch)*sh/1.18;
      for(let v=0;v<h;v++){
        const idx=v*w+u;
        if(depth[idx])continue;
        const t=clamp(middle-latitude[Math.round(2048+(h/2-v)*k)]|0,0,sh-1);
        pixels[idx]=skyPixels[t*sw+s];
      }
    }
  }
  // Shade only visible pixels, with lamp pools projected back onto world geometry.
  function lightStreet(){
    const lamps=nearbyLights(cam),[o,right,up,back]=cam;
    for(let v=0;v<h;v++){
      const y=(h/2-v)/fy,ax=o[0],az=o[2],rx=y*up[0]-back[0],rz=y*up[2]-back[2];
      for(let u=0,i=v*w;u<w;u++,i++){
        const c=pixels[i],r=c&255,g=c>>8&255,b=c>>16&255;
        if(!depth[i]){
          pixels[i]=0xff000000|(r*.08+4)|(g*.14+7)<<8|(b*.25+18)<<16;
          continue;
        }
        const d=1/depth[i],x=(u-w/2)/fx;
        const beam=Math.max(0,Math.min(1,(.16-x*x-y*y)*8))*Math.max(0,1-d/38);
        let pool=0;
        if(d<45){
          const px=ax+(rx+x*right[0])*d,pz=az+(rz+x*right[2])*d;
          for(let j=0;j<12;j+=3){
            const dx=px-lamps[j],dz=pz-lamps[j+1];
            pool+=lamps[j+2]*Math.max(0,1-(dx*dx+dz*dz)*.01);
          }
        }
        pixels[i]=0xff000000|Math.min(255,6+r*(.28+beam*.78+pool*.68))|
          Math.min(255,10+g*(.39+beam*.66+pool*.47))<<8|Math.min(255,18+b*(.58+beam*.42+pool*.12))<<16;
      }
    }
  }
  lightPass=true;
  cam=lightCamera;w=h=mapSize;fx=fy=lightScale;depth=shadows;
  for(const {i,end,center,radius} of groups){
    if(hypot(center[0],center[2])-radius<195)draw(land,i,end);
  }
  lightPass=false;
  let still,background,distances;
  return function paintSoftware(view,fov,actors,gun) {
    if(!rgba||w!==canvas.width||h!==canvas.height){
      w=canvas.width;h=canvas.height;
      rgba=ctx.createImageData(w,h);pixels=new Uint32Array(rgba.data.buffer);
      depth=new Float32Array(w*h);
      background=new Uint32Array(w*h);distances=new Float32Array(w*h);
      still=null;
    }
    cam=camera=view;
    viewY=1/Math.tan(fov/2);viewX=viewY*h/w;
    fx=fy=viewY*h*.5;
    // Reuse terrain and its depth while stationary, even as actors move.
    night=nightScene();
    const pose=`${view},${fov},${night}`;
    if(still!==pose){
      shadowView();depth.fill(0);
      drawTerrain();skybox();
      background.set(pixels);distances.set(depth);
      still=pose;
    } else {
      pixels.set(background);depth.set(distances);
    }
    draw(actors);
    if(night)lightStreet();
    if(gun){
      cam=world;hands=true;fx=fy=.815*h;
      depth.fill(0);draw(gun);
      hands=false;
    }
    ctx.putImageData(rgba,0,0);
  };
}
