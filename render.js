'use strict';
function renderer(gl,panorama,{chunks,data},initialShadowSize) {
  const canvas=gl.canvas;
  let viewX,viewY;
  let shadowSize=0,maxShadowSize=gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const shadowX=unit(cross([0,1,0],sun)), shadowY=cross(sun,shadowX);
  function program(vs,fs) {
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+src);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(p,shader);
      gl.deleteShader(shader);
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
    vec3 shadowPos(vec3 p){return (p*light-shadowCenter)*vec3(.016,.016,-.008);}
    vec4 projectView(vec3 p){return vec4(p.xy*lens,-p.z*1.00026-.09,-p.z);}
  `;
  const shadow=program(common+`
    layout(location=0) in vec3 pos;
    void main(){gl_Position=vec4(shadowPos(pos),1.);}
  `,`void main(){}`);
  const scene=program(common+`
    layout(location=0) in vec3 pos;
    layout(location=1) in vec4 paint;
    layout(location=2) in vec3 norm;
    uniform vec3 eye;
    out vec3 shadePos;
    flat out vec4 col;
    out vec3 wp;
    out mediump vec3 vnorm;
    void main(){
      gl_Position=projectView((pos-eye)*basis);
      col=paint;
      wp=pos;
      vnorm=norm;
      shadePos=shadowPos(pos)*.5+.5;
    }
  `,`
    flat in vec4 col;
    in vec3 wp;
    in mediump vec3 vnorm;
    in vec3 shadePos;
    uniform mat3 basis;
    uniform vec3 eye;
    uniform highp sampler2DShadow shadows;
    uniform mediump sampler2DArray detail;
    uniform vec3 keyLight;
    uniform float flash;
    uniform float softRange;
    uniform float weapon;
    uniform float night;
    uniform vec3 lamps[4];
    uniform vec3 room;
    uniform vec3 roomSize;
    out vec4 pixel;
    ${Object.entries(mat).map(([name,id])=>`const int ${name.toUpperCase()}=${id};`).join('\n')}
    float sunlight(float range){
      float border=max(abs(shadePos.x-.5),abs(shadePos.y-.5));
      if(border>.495)return 1.;
      vec3 p=shadePos-vec3(0.,0.,.00015);
      float value;
      if(range<softRange){
        vec2 d=vec2(.64,.27)/float(textureSize(shadows,0).x);
        value=.25*(texture(shadows,p+vec3(d,0.))+texture(shadows,p-vec3(d,0.))+
                    texture(shadows,p+vec3(-d.y,d.x,0.))+texture(shadows,p+vec3(d.y,-d.x,0.)));
      }else value=texture(shadows,p);
      return mix(value,1.,smoothstep(.42,.495,border));
    }
    mediump vec3 film(mediump vec3 rgb){
      mediump vec3 bright=max(rgb-.73,0.);
      return min(rgb,.73)+bright/(1.+bright*3.45);
    }
    void main(){
      int m=int((col.w+.5)*.25);
      vec3 toEye=eye-wp;
      float range=length(toEye);
      mediump vec3 V=normalize(toEye);
      mediump vec3 N=normalize(vnorm);
      if(!gl_FrontFacing)N=-N;
      mediump float up=N.y;
      mediump float edge=1.-clamp(dot(N,V),0.,1.);
      mediump float rim=edge*edge*edge;
      // Keep world projection high precision; material colors fit in half precision.
      mediump vec3 base=col.rgb;
      mediump vec3 R=reflect(-V,N);
      bool metal=m==METAL||m==PAINT;
      bool polished=metal||m==GLASS||m==WATER;
      vec2 uv=abs(up)>.65?wp.xz:vec2(abs(N.x)>abs(N.z)?wp.z:wp.x,wp.y);
      bool secondLayer=m==WOOD||m==PAVER||m==TURF||m==STONE;
      if(m==PAVER)uv*=1.6;
      else if(m==STONE)uv.x*=.6;
      else if(m==METAL||m==FABRIC)uv*=weapon>.5?13.:3.;
      else if(m==LEAF)uv*=1.6;
      mediump vec4 tex=texture(detail,vec3(uv*.25,secondLayer?1.:0.))-.5;
      mediump float gloss=0.;
      if(m==ROAD){
        // Worn paint exposes the same aggregate as the road underneath.
        mediump float chips=smoothstep(.13,.32,-tex.a+tex.r*.5);
        base=mix(base,vec3(.24,.26,.28),chips*step(.6,base.r));
        base*=1.+tex.a*.87+tex.r*.3;
        gloss=(night>.5?.39:.13)*clamp(.65-tex.r*1.85+tex.a,.08,1.);
      }else if(m==SLAB||m==PAVER){
        base*=1.+tex.g*vec3(1.,1.1,1.23);
        gloss=(m==PAVER?.075:.17)*clamp(.9+tex.g*2.5,.08,1.);
      }else if(m==MASONRY||m==STONE){
        mediump float grain=m==STONE?tex.a:tex.r;
        float wear=(1.-smoothstep(.0,1.15,wp.y+grain*.85))*(1.-abs(up));
        base*=1.+grain*(m==STONE?.92:.64)-wear*vec3(.34,.29,.36);
      }else if(m==TURF){
        base*=1.+tex.b*vec3(1.16,.74,.48);
      }else if(m==LEAF){
        base*=1.+tex.b*vec3(.7,.56,.47)+tex.r*.29;
      }else if(m==WOOD){
        base*=1.+tex.r*vec3(.88,1.04,1.17);
      }else if(m==FABRIC){
        base*=.87+.29*smoothstep(-.06,.06,tex.b)+tex.r*.38;
      }else if(polished){
        gloss=m==METAL?.72:m==PAINT?.48:.85;
        if(m==METAL)base*=1.+tex.r*.48;
        if(m==WATER)R.y+=tex.a*.46;
      }
      mediump float sky=up*.5+.5;
      mediump float direct=max(0.,dot(keyLight,N));
      if(m==LEAF)direct=abs(dot(keyLight,N))*.64+.11;
      // One symmetric pair of strip lights. Clip at the shell and upper slab.
      mediump float inside=0.,poolLight=0.,corner=0.;
      if(room.z>0.&&weapon<.5){
        vec2 q=abs(wp.xz-room.xy);
        float wall=min(roomSize.x-q.x,roomSize.y-q.y);
        float below=roomSize.z-wp.y;
        if(wall>.12&&below>=-.01){
          inside=room.z;
          vec2 offset=vec2(max(abs(q.x-roomSize.x*.52)-.87,0.),q.y);
          poolLight=inside*(.68+.32*sky)/(1.+dot(offset,offset)*.24+below*below*.075);
          corner=inside*(1.-smoothstep(.35,1.32,wall))*(1.-smoothstep(.0,.84,min(wp.y,below)));
        }
      }
      mediump vec3 result;
      if(night>.5&&weapon<.5){
        mediump float cone=smoothstep(.92,.993,dot(V,basis[2]));
        mediump float beam=cone*(1.-smoothstep(3.,38.,range))*(1.-edge*.55);
        mediump float pool=0.,wet=0.;
        for(int i=0;i<4;i++){
          mediump vec2 delta=wp.xz-lamps[i].xy;
          mediump float energy=lamps[i].z*max(0.,1.-dot(delta,delta)/144.);
          if(energy>0.){
            mediump vec3 L=normalize(vec3(-delta.x,4.8-wp.y,-delta.y));
            pool+=energy*energy*(.61+.63*max(dot(N,L),0.));
            if(gloss>0.)wet+=energy*pow(max(dot(R,L),0.),12.);
          }
        }
        pool*=max(0.,1.-abs(wp.y-1.)*.19);
        result=base*(vec3(.16,.285,.49)*(.68+sky*.44)+vec3(1.,.91,.73)*beam+vec3(1.78,.94,.34)*pool*(1.-inside));
        result+=vec3(.016,.034,.074)+vec3(.08,.15,.24)*(rim+.46*direct);
        result+=vec3(1.,.57,.21)*wet*gloss*(1.-inside);
        if(m==GLASS&&wp.y>3.8&&fract(floor((wp.x+wp.z)*.31)*.61+floor(wp.y*.26)*.38)<.38)
          result+=vec3(.68,.39,.13);
      }else{
        float lit=1.;
        if(weapon<.5&&direct>0.)lit=sunlight(range);
        mediump vec3 ambient=mix(vec3(.43,.32,.255),vec3(.46,.59,.77),sky);
        ambient+=vec3(.09,.095,.10)*N.x+.025;
        ambient*=1.-inside*.28;
        mediump float hot=pow(max(dot(R,keyLight),0.),polished?54.:15.);
        result=base*(ambient+vec3(1.76,1.27,.74)*direct*lit)+vec3(.012,.022,.03);
        result+=vec3(1.,.74,.39)*lit*(gloss*hot+.05*direct);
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
      if(inside>0.){
        result+=base*vec3(1.,.72,.38)*poolLight*(night>.5?1.16:.93);
        result*=1.-corner*.32;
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
          float glare=max(-dot(V,normalize(vec3(.126,.17,-1.))),0.);
          vec3 haze=mix(vec3(.48,.665,.78),vec3(1.,.72,.49),glare*glare);
          result=mix(result,haze,smoothstep(8.,180.,range)*.85);
          result+=vec3(.16,.079,.026)*pow(glare,20.)*smoothstep(4.,46.,range);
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
      // Flatten the contact core under solid objects; keep headlights elliptical.
      vec2 q=mark.xy*mark.xy;
      vec2 falloff=(1.-q)*(1.+.55*q);
      float weight=mark.z<0.?max(0.,1.-q.x-q.y):falloff.x*falloff.y;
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
  uniforms(scene,['basis','lens','eye','weapon','shadowCenter','night','lamps[0]','room','roomSize','keyLight','flash','softRange']);
  gl.uniform1i(gl.getUniformLocation(scene,'shadows'),1);
  gl.uniform1i(gl.getUniformLocation(scene,'detail'),2);
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY,gl.createTexture());
  gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.RGBA8,256,256,2,0,gl.RGBA,gl.UNSIGNED_BYTE,surfaceMaps());
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,panorama);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  let depth=null;
  const buffer=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  function sizeShadows(size){
    size=Math.min(size,maxShadowSize);
    if(shadowSize===size)return;
    gl.activeTexture(gl.TEXTURE1);
    // Reallocation is rare (preset changes); keep the previous texture on failure.
    const next=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,next);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,size,size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,next,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
      gl.deleteTexture(next);
      if(shadowSize){
        gl.bindTexture(gl.TEXTURE_2D,depth);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
        maxShadowSize=shadowSize;
        return;
      }
      if(size>512){maxShadowSize=size/2;return sizeShadows(maxShadowSize);}
      throw Error('Shadow buffer unavailable');
    }
    if(depth)gl.deleteTexture(depth);
    depth=next;
    shadowSize=size;
  }
  sizeShadows(initialShadowSize);

  const city=gl.createBuffer();
  const moving=gl.createBuffer(),hands=gl.createBuffer(),marks=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,city);
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  function bind(data,stride=32) {
    gl.bindBuffer(gl.ARRAY_BUFFER,data);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,stride,0);
    gl.vertexAttribPointer(1,4,gl.FLOAT,false,stride,12);
    if(stride===32){
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2,3,gl.BYTE,true,32,28);
    }else gl.disableVertexAttribArray(2);
  }
  function drawChunks(origin,limit,cam){
    bind(city);
    const dx=hypot(1,viewX),dy=hypot(1,viewY);
    let start=0,end=0;
    const v=[0,0,0];
    for(const {first,count,center,radius,floor} of chunks){
      if(!cam&&floor)break;
      v[0]=center[0]-origin[0];v[1]=center[1]-origin[1];v[2]=center[2]-origin[2];
      if(dot(v,v)>(limit+radius)**2)continue;
      if(cam){
        const z=-dot(v,cam[3]);
        if(z+radius<0||abs(dot(v,cam[1]))*viewX>z+radius*dx||abs(dot(v,cam[2]))*viewY>z+radius*dy)continue;
      }else if(abs(dot(v,shadowX))>63+radius||abs(dot(v,shadowY))>63+radius)continue;
      // Adjacent visible buckets share one packed vertex buffer.
      if(first!==end){
        if(end>start)gl.drawArrays(gl.TRIANGLES,start,end-start);
        start=first;
      }
      end=first+count;
    }
    if(end>start)gl.drawArrays(gl.TRIANGLES,start,end-start);
  }
  function setView(p,basis,x,y) {
    gl.useProgram(p);
    gl.uniformMatrix3fv(p.basis,false,[...basis[1],...basis[2],...basis[3]]);
    gl.uniform2f(p.lens,x,y);
  }
  function drawSpots(cam,spots){
    if(!spots.length)return;
    const marksData=spotMesh(spots);
    setView(spot,cam,viewX,viewY);
    gl.uniform3fv(spot.eye,cam[0]);
    bind(marks,28);
    gl.bufferData(gl.ARRAY_BUFFER,marksData,gl.DYNAMIC_DRAW);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.drawArrays(gl.TRIANGLES,0,marksData.length/7);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  return function paint(view) {
    const {cam,actors,gun,night,weaponLens,room}=view;
    viewX=view.viewX;viewY=view.viewY;
    let scx,scy,scz;
    bind(moving);
    gl.bufferData(gl.ARRAY_BUFFER,actors,gl.DYNAMIC_DRAW);
    if(!night){
      gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
      sizeShadows(view.shadows);
      // Snap in light space so a moving camera cannot shift shadows by subtexels.
      const step=125/shadowSize;
      scx=Math.round(dot(cam[0],shadowX)/step)*step;
      scy=Math.round(dot(cam[0],shadowY)/step)*step;
      scz=dot(cam[0],sun);
      gl.viewport(0,0,shadowSize,shadowSize);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shadow);
      gl.uniform3f(shadow.shadowCenter,scx,scy,scz);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.1,2);
      gl.drawArrays(gl.TRIANGLES,0,actors.length/8);
      drawChunks(cam[0],140);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(scene);
    gl.uniform1f(scene.night,night?1:0);
    if(room){
      gl.uniform3f(scene.room,room.x,room.z,room.fade);
      gl.uniform3f(scene.roomSize,room.w,room.l,room.h);
    }else gl.uniform3f(scene.room,0,0,0);
    // Reserve the nearest depth slice for hands; skip shading the city behind them.
    if(gun) {
      gl.depthRange(0,.08);
      setView(scene,world,weaponLens*canvas.height/canvas.width,weaponLens);
      gl.uniform3f(scene.eye,0,0,0);
      gl.uniform1f(scene.weapon,1);
      gl.uniform3f(scene.keyLight,dot(sun,cam[1]),dot(sun,cam[2]),dot(sun,cam[3]));
      gl.uniform1f(scene.flash,view.flash*4.5);
      bind(hands);
      gl.bufferData(gl.ARRAY_BUFFER,gun,gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES,0,gun.length/8);
      gl.depthRange(.08,1);
    }
    setView(scene,cam,viewX,viewY);
    if(night)gl.uniform3fv(scene['lamps[0]'],view.lights);
    gl.uniform1f(scene.softRange,view.softRange);
    if(!night)gl.uniform3f(scene.shadowCenter,scx,scy,scz);
    gl.uniform3fv(scene.eye,cam[0]);
    gl.uniform3fv(scene.keyLight,sun);
    gl.uniform1f(scene.weapon,0);
    bind(moving);
    gl.drawArrays(gl.TRIANGLES,0,actors.length/8);
    drawChunks(cam[0],night?125:225,cam);
    setView(sky,cam,viewX,viewY);
    gl.uniform1f(sky.night,night?1:0);
    gl.drawArrays(gl.TRIANGLES,0,3);
    drawSpots(cam,view.spots);
    if(gun)gl.depthRange(0,1);
  };
}
