'use strict';
// WebGL can be disabled in embedded Android browsers. Use the same geometry
// and camera, rasterized into a smaller depth buffer in that case.
function softwareRenderer(canvas,image,land) {
  const ctx=canvas.getContext('2d',{alpha:false});
  const pan=document.createElement('canvas');
  const sw=pan.width=image.naturalWidth,sh=pan.height=image.naturalHeight;
  const sky=pan.getContext('2d');
  sky.drawImage(image,0,0);
  const skyPixels=new Uint32Array(sky.getImageData(0,0,sw,sh).data.buffer);
  pan.width=pan.height=0;
  const layer=detailLayer/4;
  const detail=new Uint8Array(layer*2);
  // Average 2×2 blocks once and keep only the smaller maps in software mode.
  {
    const source=surfaceMaps();
    for(let y=0,k=0;y<512;y+=2)for(let x=0;x<256;x+=2){
      const p=(y*256+x)*4;
      for(let j=p;j<p+4;j++)detail[k++]=(source[j]+source[j+4]+source[j+1024]+source[j+1028]+2)>>2;
    }
  }
  const latitude=Float32Array.from({length:4097},(_,i)=>Math.atan(i/2048-1)*sh/1.18);
  let w,h,rgba,pixels,depth,cam,fx,fy,viewX,viewY,flash,lightPass=false,hands=false,night=false,terrain=false;
  const tone=Float32Array.from({length:768},(_,v)=>v<186?v:186+(v-186)/(1+(v-186)*.0135));
  const mapSize=1152;
  const lightX=unit(cross([0,1,0],sun)),lightY=cross(sun,lightX);
  // shortcut: static software shadow map covers the Plaza; rebake per district when full-city combat is added.
  const lightScale=mapSize/276;
  // At a low sun angle the ground spans more depth within one shadow texel.
  const bias=.5*hypot(sun[0],sun[2])/(lightScale*sun[1])+.04;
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
    if(Math.max(x,a,d)<0||Math.min(x,a,d)>=w||Math.max(y,b,e)<0||Math.min(y,b,e)>=h)return;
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
    let bright=0,dim=0,shadowed=false;
    if(!lightPass) {
      const m=(k+.5)*.25|0;
      k-=m*4;
      const far=clamp((3/(z+c+f)-6)/(night?112:180),0,1),fog=far*far*(3-2*far)*.85;
      // Terrain keeps the material in alpha only until the visible surface pass.
      const textured=(m>=mat.road&&m<=mat.leaf)||m===mat.wood||m===mat.paver||m===mat.stone;
      const code=terrain&&textured?m<<24:night&&m===mat.glow&&!hands?0:0xff000000;
      if(m===mat.glow){
        bright=code|(r*255)|(g*255)<<8|(l*255)<<16;
      }else{
        const direct=Math.max(0,k-.07);
        const side=clamp(k*2,-.32,.26);
        const gloss=m===mat.metal||m===mat.paint||m===mat.glass;
        const gleam=gloss?Math.max(0,k)*58+(m===mat.glass?31:7):0;
        const fire=hands?flash*860:0;
        const ar=r*(112+side*82)+4+gleam*.65,ag=g*(128+side*81)+6+gleam*.83,ab=l*(157+side*80)+9+gleam;
        const red=night?40:204,green=night?64:193,blue=night?84:177;
        const rr=tone[ar+direct*(r*337+15)+fire|0],gg=tone[ag+direct*(g*242+10)+fire*.48|0],bb=tone[ab+direct*(l*141+6)+fire*.17|0];
        bright=code|mix(rr,red,fog)|mix(gg,green,fog)<<8|mix(bb,blue,fog)<<16;
        shadowed=!night&&!hands&&direct>0;
        if(shadowed)dim=code|mix(tone[ar|0],red,fog)|mix(tone[ag|0],green,fog)<<8|mix(tone[ab|0],blue,fog)<<16;
      }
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
        if(shadowed){
          const i=u+.5-halfW,dd=1/inv;
          const ax=ox+(rx+i*sx)*dd,ay=oy+(ry+i*sy)*dd;
          if(ax>=0&&ax<mapSize&&ay>=0&&ay<mapSize&&shadows[(ay|0)*mapSize+(ax|0)]>oz+(rz+i*sz)*dd+bias)col=dim;
        }
        pixels[idx]=col;
      }
    }
  }
  function draw(data,start=0,end=data.length) {
    const [o,r,u,b]=cam;
    const sign=lightPass?1:-1;
    for(let i=start;i<end;i+=24) {
      const x=data[i]-o[0],y=data[i+1]-o[1],z=data[i+2]-o[2];
      const a=data[i+8]-o[0],c=data[i+9]-o[1],d=data[i+10]-o[2];
      const e=data[i+16]-o[0],f=data[i+17]-o[1],g=data[i+18]-o[2];
      const z1=(x*b[0]+y*b[1]+z*b[2])*sign,z2=(a*b[0]+c*b[1]+d*b[2])*sign,z3=(e*b[0]+f*b[1]+g*b[2])*sign;
      if(!lightPass&&Math.max(z1,z2,z3)<near)continue;
      triangle(x*r[0]+y*r[1]+z*r[2],x*u[0]+y*u[1]+z*u[2],z1,
        a*r[0]+c*r[1]+d*r[2],a*u[0]+c*u[1]+d*u[2],z2,
        e*r[0]+f*r[1]+g*r[2],e*u[0]+f*u[1]+g*u[2],z3,
        data[i+3],data[i+4],data[i+5],data[i+6]);
    }
  }
  const groups=terrainGroups(land);
  function drawTerrain(){
    const dx=hypot(1,viewX),dy=hypot(1,viewY);
    for(const {i,end,center,radius} of groups){
      if((center[0]-cam[0][0])**2+(center[2]-cam[0][2])**2>((night?125:215)+radius)**2)continue;
      const v=sub(center,cam[0]),z=-dot(v,cam[3]);
      if(z+radius<near||abs(dot(v,cam[1]))*viewX>z+radius*dx||abs(dot(v,cam[2]))*viewY>z+radius*dy)continue;
      draw(land,i,end);
    }
  }
  function skybox(){
    const yaw=Math.atan2(-cam[3][0],cam[3][2]),pitch=Math.asin(-cam[3][1]);
    const moonX=sw*(.5+Math.atan(.28)/TAU),moonY=(.93-Math.atan(.38/hypot(1,.28)))*sh/1.18;
    for(let u=0;u<w;u++){
      const angle=Math.atan((u-w/2)/fx);
      let s=(sw*(.5+(angle+yaw)/TAU)|0)%sw;
      if(s<0)s+=sw;
      const k=cos(angle)*2048/fy;
      const middle=(.93-pitch)*sh/1.18;
      const dx=(s-moonX)*TAU/sw;
      for(let v=0;v<h;v++){
        const idx=v*w+u;
        if(depth[idx])continue;
        const t=clamp(middle-latitude[Math.round(2048+(h/2-v)*k)]|0,0,sh-1);
        const color=skyPixels[t*sw+s];
        if(!night){pixels[idx]=color;continue;}
        const dy=(t-moonY)*1.18/sh,d=dx*dx+dy*dy;
        const glow=d<.00076?233:Math.max(0,1-d*10)**3*67;
        pixels[idx]=0xff000000|Math.min(255,3+(color&255)*.05+glow*.88)|
          Math.min(255,6+(color>>8&255)*.11+glow)<<8|Math.min(255,14+(color>>16&255)*.24+glow*1.24)<<16;
      }
    }
  }
  function stripLight(room,x,y,z){
    const dx=abs(x-room.x),dz=z-room.z,below=room.h-y;
    if(dx>room.w-.12||abs(dz)>room.l-.12||below<-.01)return 0;
    const offset=Math.max(0,abs(dx-room.w*.52)-.87);
    return room.fade/(1+(offset*offset+dz*dz)*.24+below*below*.075);
  }
  function textureTerrain(room){
    const [o,r,t,b]=cam;
    for(let y=0,i=0;y<h;y++){
      const v=(h*.5-y-.5)/fy,ax=t[0]*v-b[0],ay=t[1]*v-b[1],az=t[2]*v-b[2];
      for(let x=0;x<w;x++,i++){
        const color=pixels[i],m=color>>>24;
        if(m===255||m===0)continue;
        if(depth[i]<.032){pixels[i]=color|0xff000000;continue;}
        const d=1/depth[i],u=(x+.5-w*.5)/fx;
        const px=o[0]+(ax+r[0]*u)*d,pz=o[2]+(az+r[2]*u)*d;
        let a=px,b=pz,ch=0;
        if(m===mat.slab)ch=1;
        else if(m===mat.road)ch=3;
        else if(m===mat.leaf)ch=2;
        else if(m===mat.turf)ch=layer+2;
        else if(m===mat.paver){ch=layer+1;a*=1.6;b*=1.6;}
        else if(m===mat.stone){ch=layer+3;a=(px+pz)*.6;b=o[1]+(ay+r[1]*u)*d;}
        else if(m===mat.wood){ch=layer;b=pz+o[1]+(ay+r[1]*u)*d;}
        if(m===mat.masonry||m===mat.leaf){
          const py=o[1]+(ay+r[1]*u)*d;
          a+=py*.64;b+=py;
        }
        const index=((Math.floor(a*32)&127)+(Math.floor(b*32)&127)*128)*4+ch;
        const f=1+(detail[index]-128)*(ch===0?.0014:ch>=layer?.0028:.0022)*Math.min(1,7/d);
        const light=room?stripLight(room,px,o[1]+(ay+r[1]*u)*d,pz):0;
        const shade=light?f*(1-room.fade*.2):f;
        pixels[i]=0xff000000|Math.min(255,(color&255)*(shade+light))|Math.min(255,(color>>8&255)*(shade+light*.7))<<8|Math.min(255,(color>>16&255)*(shade+light*.35))<<16;
      }
    }
  }
  function drawSpots(groundSpots){
    const [o,r,t,b]=cam;
    for(const {x,y,z,w:width,l,c,s,strength} of groundSpots){
      const v=[x-o[0],y-o[1],z-o[2]],d=-dot(v,b),span=Math.max(width,l);
      if(d+span<.05||v[1]>=0)continue;
      const a=dot(v,r),q=dot(v,t);
      const near=Math.max(.05,d-span),far=d+span;
      const x0=Math.max(0,Math.floor(w/2+fx*(a-span)/(a<span?near:far)));
      const x1=Math.min(w,Math.ceil(w/2+fx*(a+span)/(a>-span?near:far)));
      const rise=span*hypot(t[0],t[2]);
      const y0=Math.max(0,Math.floor(h/2-fy*(q+rise)/(q>-rise?near:far)));
      const y1=Math.min(h,Math.ceil(h/2-fy*(q-rise)/(q<rise?near:far)));
      for(let j=y0;j<y1;j++){
        const sy=(h/2-j-.5)/fy;
        for(let i=x0;i<x1;i++){
          const u=(i+.5-w/2)/fx,inv=(r[1]*u+t[1]*sy-b[1])/v[1],idx=j*w+i;
          if(inv<depth[idx]||!depth[idx])continue;
          const dx=(r[0]*u+t[0]*sy-b[0])/inv-v[0],dz=(r[2]*u+t[2]*sy-b[2])/inv-v[2];
          const a=(dx*c+dz*s)/width,bx=(dz*c-dx*s)/l;
          const xx=a*a,zz=bx*bx;
          if(xx>=1||zz>=1)continue;
          const f=strength<0?1-xx-zz:(1-xx)*(1+.55*xx)*(1-zz)*(1+.55*zz);
          if(f<=0)continue;
          const weight=f*f*abs(strength),color=pixels[idx],light=strength<0;
          pixels[idx]=0xff000000|mix(color&255,light?255:5,weight)|mix(color>>8&255,light?183:8,weight)<<8|mix(color>>16&255,light?101:16,weight)<<16;
        }
      }
    }
  }
  // Shade only visible pixels, with lamp pools projected back onto world geometry.
  function lightStreet(lamps,room){
    const [o,right,up,back]=cam;
    for(let v=0;v<h;v++){
      const y=(h/2-v)/fy,ax=o[0],az=o[2],rx=y*up[0]-back[0],rz=y*up[2]-back[2];
      for(let u=0,i=v*w;u<w;u++,i++){
        const c=pixels[i],r=c&255,g=c>>8&255,b=c>>16&255;
        if((c>>>24)===0){pixels[i]=c|0xff000000;continue;}
        if(!depth[i])continue;
        const d=1/depth[i],x=(u-w/2)/fx;
        const beam=Math.max(0,Math.min(1,(.16-x*x-y*y)*8))*Math.max(0,1-d/38);
        let pool=0,light=0;
        if(d<45){
          const px=ax+(rx+x*right[0])*d,pz=az+(rz+x*right[2])*d;
          if(room)light=stripLight(room,px,o[1]+(up[1]*y-back[1]+x*right[1])*d,pz);
          for(let j=0;j<12;j+=3){
            const dx=px-lamps[j],dz=pz-lamps[j+1];
            const f=Math.max(0,1-(dx*dx+dz*dz)*.008);
            pool+=lamps[j+2]*f*f;
          }
          if(light)pool*=1-room.fade;
        }
        pixels[i]=0xff000000|Math.min(255,5+r*(.17+beam*.83+pool*1.18+light))|
          Math.min(255,9+g*(.3+beam*.71+pool*.62+light*.7))<<8|Math.min(255,16+b*(.52+beam*.5+pool*.21+light*.35))<<16;
      }
    }
  }
  lightPass=true;
  cam=lightCamera;w=h=mapSize;fx=fy=lightScale;depth=shadows;
  for(const {i,end,center,radius} of groups){
    if(hypot(center[0],center[2])-radius<195)draw(land,i,end);
  }
  lightPass=false;
  // Buildings and trees occlude the large, overlapping layers of terrain.
  groups.reverse();
  let still,background,distances;
  return function paintSoftware(view) {
    const {actors,gun,weaponLens}=view;
    if(!rgba||w!==canvas.width||h!==canvas.height){
      w=canvas.width;h=canvas.height;
      rgba=ctx.createImageData(w,h);pixels=new Uint32Array(rgba.data.buffer);
      depth=new Float32Array(w*h);
      background=new Uint32Array(w*h);distances=new Float32Array(w*h);
      still=null;
    }
    ({cam,viewX,viewY,night,flash}=view);
    fx=fy=viewY*h*.5;
    // Reuse terrain and its depth while stationary, even as actors move.
    const pose=`${cam},${viewY},${night}`;
    if(still!==pose){
      shadowView();depth.fill(0);
      terrain=true;drawTerrain();terrain=false;
      skybox();textureTerrain(night?null:view.room);
      background.set(pixels);distances.set(depth);
      still=pose;
    } else {
      pixels.set(background);depth.set(distances);
    }
    drawSpots(view.spots);draw(actors);
    if(night)lightStreet(view.lights,view.room);
    if(gun){
      cam=world;hands=true;fx=fy=weaponLens*h*.5;
      depth.fill(0);draw(gun);
      hands=false;
    }
    ctx.putImageData(rgba,0,0);
  };
}
