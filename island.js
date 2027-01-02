'use strict';
// Generated collision, navigation and lighting records shared with the live game.
const blocks=[],towers=[],buildings=[],doors=[],windows=[],lamps=[],upperFloors=[],shadeSites=[];
// Fade the paired ceiling lights through doorways. Only one shop is near enough.
function shopLighting([x,y,z]){
  for(const b of buildings){
    if(!b.ceiling)continue;
    const distance=Math.max(abs(x-b.x)-b.w/2,abs(z-b.z)-b.l/2,y-b.ceiling);
    if(distance<3)return {x:b.x,z:b.z,w:b.w/2,l:b.l/2,h:b.ceiling,fade:1-Math.max(0,distance)/3};
  }
  return null;
}
let seed=1987;
function random() {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
}
function rand(a,b) {return mix(a,b,random());}

const {terrainPasses,bannerLetters,lookout,jeepney,bandstandFloor,onGrass}=(()=>{
  const grass=[],signs=[];
  function choose(list) {return list[Math.floor(list.length*random())];}
  function wall(x,z,w,l,h,color,y=0,yaw=0) {
    if(yaw){
      const ux=cos(yaw),uz=sin(yaw),hw=w/2,hl=l/2;
      const ex=abs(ux)*hw+abs(uz)*hl,ez=abs(uz)*hw+abs(ux)*hl;
      blocks.push({x,z,w,l,h:h+y,y,x0:x-ex,x1:x+ex,z0:z-ez,z1:z+ez,yaw,ux,uz,hw,hl});
      if(color)box(frame(world,x,0,z,yaw),0,y+h/2,0,w,h,l,color);
      return blocks.at(-1);
    }
    blocks.push({x,z,w,l,h:h+y,y,x0:x-w/2,x1:x+w/2,z0:z-l/2,z1:z+l/2});
    if(color)box(world,x,y+h/2,z,w,h,l,color);
    return blocks.at(-1);
  }
  function jeepney(x,z,color,turn=0,moving=false) {
    const t=frame(world,x,0,z,moving?turn:turn*Math.PI/2);
    if(!moving)wall(x,z,turn?3:7,turn?7:3,2.68);
    if(!moving)shadeSites.push([x,0,z,4.9,2.2,turn*Math.PI/2,.85]);
    color=finish(color,mat.paint);
    bevelBox(t,0,.94,0,7,1.14,2.94,color,.085);
    box(t,-.62,1.94,0,5.76,1.02,2.86,glazing);
    bevelBox(t,-.62,2.56,0,5.99,.22,3.04,chrome,.065);
    bevelBox(t,-.62,2.67,0,5.6,.12,2.74,color,.045);
    box(t,3.53,1,0,.1,.73,1.25,iron);
    for(let i=-4;i<=4;i++)box(t,3.61,1,i*.14,.08,.7,.055,chrome);
    bevelBox(t,3.59,.46,0,.27,.19,3.07,chrome,.04);
    box(t,-3.52,1.38,0,.11,2.05,1.24,chrome);
    box(t,-3.59,1.39,0,.08,1.93,1.06,0x121c23);
    bevelBox(t,-3.73,.42,0,.59,.12,1.42,iron,.03);
    box(t,-3.54,2.46,0,.11,.29,2.62,0xf3c146);
    box(t,2.3,2.26,0,.12,.22,2.65,0xf3c146);
    for(const a of [-1,1]) {
      box(t,-3.53,.93,a*1.14,.1,.36,.22,0x1ff3219);
      box(t,-3.54,1.17,a*1.14,.1,.09,.22,0x1ffb835);
      tube(point(t,-3.55,1.12,a*1.39),point(t,-3.55,2.72,a*1.39),.046,.046,chrome,6,false);
      tube(point(t,-3.64,1.12,a*.56),point(t,-3.64,2.72,a*.56),.04,.04,chrome,6,false);
      for(let j=0;j<=5;j++)box(t,-3.42+j*1.12,1.96,1.43*a,.11,.99,.11,chrome);
      for(const y of [1.12,1.43,2.39])box(t,-.62,y,a*1.48,5.8,.088,.06,y===1.12?0xffcf37:chrome);
      box(t,0,1.27,a*1.49,6.98,.15,.054,0x96351e);
      dome(t,3.52,1.14,a,.09,.17,.22,0x1ffdc88,8,3,true);
      for(const u of [-2.29,2.4]){
        const axle=v=>point(t,u,.51,a*v);
        tube(axle(1.16),axle(1.56),.52,.52,black,12,true);
        tube(axle(1.56),axle(1.59),.28,.26,chrome,10,true);
      }
    }
  }
  function crates(x,z,stack=1,wide=1) {
    shadeSites.push([x,0,z,1.47*wide,1.47]);
    wall(x,z,1.65*wide,1.65,1.64*stack);
    for(let i=0;i<wide;i++)for(let j=0;j<stack;j++) {
      const t=frame(world,x+(i-wide/2+.5)*1.65,j*1.64,z);
      box(t,0,.81,0,1.6,1.6,1.6,finish(0x8f613a,mat.wood));
      for(let k=0;k<4;k++) {
        const s=frame(t,0,0,0,k*TAU/4);
        for(const x of [-.72,.72])box(s,x,.81,.8,.15,1.61,.075,0xc59056);
        for(const y of [.09,1.53])box(s,0,y,.8,1.35,.15,.075,0xc59056);
        beam(point(s,-.59,.22,.81),point(s,.59,1.4,.81),.135,.06,0xc59056);
        box(s,-.43,1.23,.82,.26,.19,.03,0xede0c0);
      }
      for(const a of [-1,1])box(t,a*.55,1.63,0,.08,.03,1.63,iron);
    }
  }
  function tower(x,z,h) {
    const t=frame(world,x,0,z);
    towers.push({x,z,height:h+.16,ladder:{x,z:z+3.55}});
    for(let k=0;k<4;k++) {
      const a=frame(t,0,0,0,k*TAU/4);
      const p=(u,y)=>point(a,u,y,2.1);
      wall(p(-2.1,0)[0],p(-2.1,0)[2],.38,.38,h,iron);
      for(let i=0;i<2;i++) {
        beam(p(-2.1,i*h/2),p(2.1,(i+1)*h/2),.135,.135,iron);
        beam(p(2.1,i*h/2),p(-2.1,(i+1)*h/2),.135,.135,iron);
        box(a,0,(i+1)*h/2,2.1,4.3,.17,.16,iron);
      }
      if(k)box(a,0,h+1.02,2.83,5.74,.07,.08,iron);
      else for(const s of [-1,1])box(a,s*1.76,h+1.02,2.83,2.18,.07,.08,iron);
      for(let j=-2;j<=2;j++)if(k||j)box(a,j*1.38,h+.54,2.83,.08,1.12,.08,iron);
      box(a,-2.74,h+1.7,2.74,.16,3.3,.16,wood);
      if(k)box(a,0,h+.47,2.81,5.5,.62,.09,0xc7843d);
    }
    wall(x,z,6,6,.32,iron,h-.16);
    wall(x,z,6,6,.29,0x8d3923,h+3);
    box(t,0,h+3.4,0,4.25,.25,4.25,0xb54f29);
    barrel(t,.9,h+5.48,0,.06,4.3,iron);
    barrel(t,.9,h+7.7,0,.13,.29,0x1ff4111);
    for(let i=0;i<4;i++) box(t,.9,h+6.2+i*.28,0,2-i*.34,.04,.08,iron);
    for(let i=.28;i<h;i+=.41)box(t,0,i,3.08,1.26,.077,.11,0xffc641);
    for(const a of [-1,1]){
      box(t,.64*a,h/2+.53,3.08,.11,h+1.06,.13,0xffa21b);
      for(let i=.32;i<h;i+=2.05)box(t,.64*a,i,2.6,.075,.099,.96,iron);
    }
    box(t,-2.65,h+2.9,2.47,.065,5.9,.065,black);
    for(let j=0;j<5;j++) {
      const f=frame(t,-2.91-j*.53,h+4.77+.16*sin(j*1.6),2.5+.16*cos(j),0,0,.23*cos(j*1.5));
      box(f,0,0,0,.59,1.42,.05,0xce3118);
      box(f,0,-.4,0,.59,.15,.06,0xffb31c);
    }
  }
  function entrance(){
    const {x,z}=gate,t=frame(world,x,0,z);
    const plaster=finish(0xf4f2e8,mat.paint),ledge=finish(0xd5d4ca,mat.stone);
    for(const s of [-1,1]){
      for(const u of [2.35,4.9,7.45]){
        shadeSites.push([x+s*u,0,z,1.28,1.26,0,.58]);
        wall(x+s*u,z,1.02,1.04,5.6);
        bevelBox(t,s*u,2.8,0,1.02,5.6,1.04,plaster,.06);
        bevelBox(t,s*u,.6,0,1.055,1.2,1.075,ledge,.07);
        for(const y of [.16,1.2,5.25,5.5])box(t,s*u,y,0,1.23,.17,1.24,plaster);
        for(const k of [-1,1]){
          box(t,s*u,3.22,k*.526,.59,3.7,.022,ledge);
          box(t,s*u,3.22,k*.547,.47,3.56,.03,plaster);
        }
      }
      shadeSites.push([x+s*8.85,0,z,2.36,2.63,0,.65]);
      wall(x+s*8.85,z,2.3,2.7,7.1);
      bevelBox(t,s*8.85,3.55,0,2.3,7.1,2.7,ledge,.09);
      for(const y of [.35,4.3,5.8,7.08])bevelBox(t,8.85*s,y,0,2.59,.19,2.95,plaster,.04);
      for(const k of [-1,1]){
        box(t,8.85*s,2.4,k*1.36,1.72,3.32,.07,plaster);
        box(t,8.85*s,2.4,k*1.41,1.49,3.06,.04,ledge);
      }
      const peak=point(t,0,9.54,s*1.1);
      for(const k of [-1,1]){
        const end=point(t,k*7.9,7.26,s*1.1);
        face(end,peak,point(t,0,7.2,s*1.1),plaster,null,true);
        beam(peak,end,.25,.42,ledge);
        beam(add(peak,[0,.15,0]),add(end,[0,.15,0]),.1,.49,plaster);
      }
      tube(point(t,0,8.22,s*1.09),point(t,0,8.22,s*1.24),.72,.72,teal,20);
      tube(point(t,0,8.22,s*1.22),point(t,0,8.22,s*1.31),.55,.55,plaster,20);
      for(let i=0;i<4;i++)box(frame(t,0,8.22,s*1.34,0,0,i*TAU/8),0,0,0,.085,.97,.045,bronze);
      dome(t,0,8.22,s*1.4,.23,.23,.08,0xe5a634,10,3,true);
      signs.push({t:frame(t,0,6.41,s*1.07,s<0?Math.PI:0),
        text:s>0?'WELCOME TO THE CITY OF BACOLOD':'BACOLOD PUBLIC PLAZA',width:13.6,color:0x152e43});
    }
    wall(x,z,16,2.2,1.72,plaster,5.54);
    for(const y of [5.61,7.23])bevelBox(t,0,y,0,16.55,.22,2.5,ledge,.045);
    box(t,0,3.96,0,15.7,.28,1.58,ledge);
    box(t,0,4.97,0,15.6,.13,1.38,plaster);
    for(let i=-24;i<=24;i++)box(t,i*.3,4.5,0,.086,.82,.16,iron);
    for(let i=-12;i<=12;i++)box(t,i*.6,5.75,.99,.24,.23,.37,ledge);
  }
  // Bake the local poster type into the mesh so both renderers can occlude it.
  function bannerLetters(c){
    c.width=550;c.height=18;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    // Merge matching runs on successive rows, so a vertical stroke needs just one quad.
    ctx.font='16px Condensed, sans-serif';
    for(const {t,text,width,color=0x1fff0ce} of signs){
      ctx.clearRect(0,0,c.width,c.height);
      ctx.fillText(text,0,15);
      const w=Math.ceil(ctx.measureText(text).width)+1,scale=Math.min(.077,(width-.55)/w);
      const alpha=ctx.getImageData(0,0,w,18).data;
      const p=(x,y)=>point(t,(x-w/2)*scale,(8-y)*scale,.115);
      let active=new Map();
      for(let y=0;y<=18;y++){
        const next=new Map();
        for(let x=0;y<18&&x<w;){
          if(alpha[(y*w+x)*4+3]<=88){x++;continue;}
          const start=x;
          while(x<w&&alpha[(y*w+x)*4+3]>88)x++;
          const key=start*w+x;
          next.set(key,active.get(key)??[start,x,y]);
          active.delete(key);
        }
        for(const [a,b,top] of active.values())face(p(a,top),p(a,y),p(b,y),color,p(b,top));
        active=next;
      }
    }
    signs.length=0;
  }
  function shopSign(t,text,width,color=0x163743){
    box(t,0,0,0,width,1.49,.19,color);
    box(t,0,-.76,0,width,.09,.23,0xffb02a);
    signs.push({t,text:text.toUpperCase(),width});
  }
  function tintLeaf(rgb,d){
    const clamp=v=>Math.max(0,Math.min(255,v));
    return finish((clamp(((rgb>>16)&255)+d)<<16)|(clamp(((rgb>>8)&255)+d)<<8)|clamp((rgb&255)+(d>>1)),mat.leaf);
  }
  function palm(x,y,z,h,inside=false) {
    const t=frame(world,x,y,z,random()*TAU);
    const p=(a,b,c)=>point(t,a*h,b*h,c*h);
    if(inside){
      wall(x,z,.62,.62,h);
      shadeSites.push([x,0,z,1.42,1.38]);
    }
    let last=p(0,0,0);
    for(let i=1;i<=8;i++) {
      const v=i/8,pv=(i-1)/8,q=p(.13*v*v,v*.97,0);
      // Slight ring taper per segment mimics coconut palm leaf scars; base flares into soil.
      const r0=(i===1?.056:(.038-.017*pv)*1.07)*h;
      const r1=(.036-.017*v)*.96*h;
      tube(last,q,r0,r1,i<3?0x5c3923:i&1?0x8a5834:0x784c2d,7,false);
      last=q;
    }
    tube(p(.123,.94,0),p(.135,1.03,0),.027*h,.022*h,finish(0x52692e,mat.leaf),6,true);
    for(let c=0;c<4;c++){
      const ca=c*TAU/4+x*.3;
      dome(t,(.13+.026*cos(ca))*h,.972*h,.026*sin(ca)*h,.019*h,.023*h,.019*h,c&1?0x6c4d21:0x7a5c24,5,2,true);
    }
    for(let k=0;k<17;k++) {
      const a=k*2.4,ca=cos(a),sa=sin(a);
      const size=rand(.38,.64),lift=rand(.07,.5);
      const baseRgb=choose([0x4d772b,0x3d6d33,0x577f34,0x849932,0x29583c]);
      // Lower skirt droops wider and slightly drier; upper crown rises tighter and brighter.
      const tier=k<4?-.16:k<12?0:.17;
      const arch=lift+tier,span=size*(k<4?.96:k<12?1.04:.82);
      const d=(v,w,down=0)=>p(.13+v*span*ca-w*sa,1.01+arch*v-.31*v*v-down,v*span*sa+w*ca);
      const blade=tintLeaf(baseRgb,k<4?-10:k<12?0:8);
      const stem=tintLeaf(baseRgb,k<4?-22:-16);
      const tip=d(1.09,0,.05);
      for(const sign of [-1,1]) {
        const ln=unit([.22*ca-sign*.32*sa,.89,.22*sa+sign*.32*ca]);
        const wn=add(add(mul(t[1],ln[0]),mul(t[2],ln[1])),mul(t[3],ln[2]));
        const normals=[wn,wn,wn,wn];
        let spine=d(0,0),edge;
        for(let j=0;j<4;j++) {
          const v=j/5,nv=(j+1)/5,w=sign*.072*sin((v+.12)*Math.PI);
          const col=j<2?stem:blade,next=d(nv,0),base=d(v+.09,w,.042+.02*v);
          edge=d(nv+.07,w,.054+.028*v);
          if(sign<0)face(spine,next,edge,col,base,true,normals);
          else face(spine,base,edge,col,next,true,normals);
          spine=next;
        }
        // Close each half from its own outer edge to the shared tip.
        if(sign<0)face(spine,tip,edge,blade,null,true,normals);
        else face(spine,edge,tip,blade,null,true,normals);
      }
    }
  }
  function onGrass(p){
    return grass.some(poly=>{
      let inside=false;
      for(let i=0,j=poly.length-1;i<poly.length;j=i++){
        const [x,z]=poly[i],[u,v]=poly[j];
        if((z>p.z)!==(v>p.z)&&p.x<(u-x)*(p.z-z)/(v-z)+x)inside=!inside;
      }
      return inside;
    });
  }
  // Split at polygon vertices, then at tile boundaries.
  function surface(outline,y,color,checker=false){
    if(color===0x718646){
      grass.push(outline);
      color=finish(0x638144,mat.turf);
    }else if(!checker)color=finish(color,mat.paver);
    const rows=new Set(outline.map(p=>p[1]));
    if(checker)for(let i=-12;i<=20;i+=2)rows.add(i);
    const levels=[...rows].sort((a,b)=>a-b);
    for(let j=1;j<levels.length;j++){
      const a=levels[j-1],b=levels[j],mid=(a+b)/2,edges=[];
      for(let i=0;i<outline.length;i++){
        const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length];
        if((z>mid)!==(v>mid))edges.push(t=>mix(x,u,(t-z)/(v-z)));
      }
      edges.sort((l,r)=>l(mid)-r(mid));
      for(let i=0;i<edges.length;i+=2){
        const left=edges[i],right=edges[i+1];
        const first=Math.min(left(a),left(b)),end=Math.max(right(a),right(b));
        const p=(x,z)=>[clamp(x,left(z),right(z)),y,z];
        const step=checker?2:end-first;
        for(let x=checker?Math.floor(first/2)*2:first;x<end;x+=step){
          const c=checker?finish((x/2+Math.floor(mid/2))%2?0x56636a:color,mat.slab):color;
          // At a polygon tip one row can collapse. Shade from the surviving triangle.
          const l0=p(x,a),l1=p(x,b),r1=p(x+step,b),r0=p(x+step,a);
          const top=Math.fround(l0[0])!==Math.fround(r0[0]);
          if(Math.fround(l1[0])!==Math.fround(r1[0]))face(l0,l1,r1,c,top?r0:null);
          else if(top)face(r1,r0,l0,c);
        }
      }
    }
  }
  function paving(){
    for(let x=cityBounds.left;x<cityBounds.right;x+=96)for(let z=cityBounds.top;z<cityBounds.bottom;z+=96){
      face([x,-.06,z],[x,-.06,z+96],[x+96,-.06,z+96],finish(0xaaa597,mat.slab),[x+96,-.06,z]);
    }
    for(const [i,street] of streets.entries()){
      for(let j=1;j<street.length;j++){
        const [ax,az]=street[j-1],[bx,bz]=street[j];
        const total=hypot(bx-ax,bz-az),parts=Math.max(1,Math.ceil(total/52));
        const width=i<4||i===9||i===10||i===13||i===14||i>=17?13:8.5;
        for(let k=0;k<parts;k++){
          const x=mix(ax,bx,k/parts),z=mix(az,bz,k/parts);
          const u=mix(ax,bx,(k+1)/parts),v=mix(az,bz,(k+1)/parts);
          const t=frame(world,(x+u)/2,0,(z+v)/2,Math.atan2(v-z,u-x));
          const length=hypot(u-x,v-z);
          const stripe=(u,z,w,l,y,col)=>{
            const p=(a,b)=>point(t,u+a*w/2,y,z+b*l/2);
            face(p(-1,-1),p(-1,1),p(1,1),finish(col,mat.road),p(1,-1));
          };
          stripe(0,0,length+2.2,width,-.02,0x414852);
          for(const s of [-1,1]){
            stripe(0,s*(width/2-.44),length,.13,-.011,0xd3c9ac);
            stripe(0,s*(width/2-.16),length-.4,.31,-.015,0x34393f);
            stripe(0,s*(width/2+.09),length-.4,.23,-.008,0x938f85);
            for(const lane of [.16,.34])stripe(0,s*width*lane,length,.41,-.018,0x3b424b);
            if(i<4&&length>16){
              const edge=s*(width/2-.16),drain=s*length*.23;
              stripe(drain,edge,1.17,.31,-.009,0x171f26);
              for(let j=-3;j<=3;j++)stripe(drain+j*.143,edge,.055,.31,-.006,0x646965);
            }
          }
          for(let d=2;d<length-1;d+=5.5)stripe(d-length/2,0,2.35,.16,-.011,0xe5ae46);
        }
      }
    }
    for(const [x,z,a] of sites.crossings){
      const t=frame(world,x,0,z,a);
      for(let i=-6;i<=6;i++)box(t,0,-.009,i*.9,4,.012,.46,finish(0xccc7b9,mat.road));
    }
    surface(park,0,0xc6b799);
    // OSM woods 507868030–32/34. The gaps form the garden paths.
    for(const grove of [
      [[-22.2,58],[-28.6,60],[-44.7,60],[-53.1,55.8],[-72.8,58],[-84.9,57.1],[-86.5,43.9],[-85.1,33.9],[-79.8,22],[-76.8,8.6],[-69.5,2.4],[-59.3,15.1],[-47.6,16.6],[-33.4,17.1],[-22.8,14.8],[-8.8,16.2],[4.4,14.9],[12.4,20.8],[12.7,28.6],[9,36.3],[10.5,45.7],[9.3,54.5],[1,56],[-24,52.2]],
      [[11.2,-10.3],[20.8,-12.1],[36.1,-13.1],[38.2,-22.2],[32.1,-24.6],[31.2,-30],[39,-37.4],[46.8,-31],[66.4,-28.4],[81.4,-24.4],[84.3,-31.9],[83.6,-41],[67,-48.8],[55.4,-52.8],[40.2,-48.5],[34.5,-45],[25.7,-50.7],[8.1,-47.3],[7.4,-35.5],[10.2,-29.5]],
      [[-55.6,7.1],[-46.9,8],[-47.4,-.1],[-54.8,.4],[-45.1,-5.9],[-32.9,-6.9],[-22.6,-12.5],[-16.7,-18.6],[-14.4,-27.7],[-2.3,-30.9],[3.9,-40.6],[-12,-49],[-25.4,-53.2],[-69,-56.4],[-78.6,-7]],
      [[35.6,34.6],[26.3,33.4],[18.4,37],[17.7,43.3],[19.1,51.5],[9.3,54.5],[28.2,61.9],[35.9,58.5],[55.6,60.6],[70.1,60],[86.5,53.1],[83.7,32.6],[86.1,10.3],[85.2,-10.5],[77.3,-17.8],[65.8,-22],[45.6,-21.2],[41.3,-6.5],[53,-5.5],[58.8,4.1],[52.9,15.4],[39.9,18.2],[39.6,27.8],[50.7,37.3],[45.8,46.3],[36.8,45.1]]
    ])surface(grove,.012,0x718646);
    for(const [x,z] of fountains){
      barrel(world,x,0,z,7.4,.054,finish(0xceaf86,mat.paver),32);
      // Radial inlay stays below the adjacent checker court.
      for(let i=0;i<32;i++){
        const p=(k,r)=>[x+r*cos(k*TAU/32),.031,z+r*sin(k*TAU/32)];
        face(p(i,7.04),p(i+1,7.04),p(i+1,7.27),i%2?limestone:teal,p(i,7.27));
        face(p(i+1,5.15),p(i+.5,6.85),p(i,5.15),i%2?0xaa6243:0x997e57);
      }
    }
    surface(tiles,.035,0xcfc8b6,true);
    // Western service drive and the southern approach.
    box(frame(world,-70,.018,-.6,.145),0,0,0,37,.025,5.6,finish(0xad9e87,mat.slab));
    box(world,gate.x,.02,39.9,6,.025,40,finish(0xbba68a,mat.paver));
    for(const s of [-1,1]){
      box(world,gate.x+s*2.81,.03,39.9,.32,.018,40,finish(0x915e44,mat.paver));
      box(world,gate.x+s*2.52,.03,39.9,.09,.018,40,teal);
      for(let i=0;i<39;i++){
        const x=gate.x+s*2.81,z=21+i;
        face([x-.134,.044,z],[x,.044,z+.134],[x+.134,.044,z],limestone,[x,.044,z-.134]);
      }
    }
  }
  function bandstandFloor(x,z,y){
    if(x<1.8||x>14.2||z<-2.6||z>7.8)return 0;
    let best=0;
    if(abs(z-plaza.z)<=1.73){
      const d=abs(x-plaza.x);
      if(d>=4.66&&d<=6.08){
        const fy=1.15*(6.08-d)/1.42;
        if(fy<=y+.85)best=fy;
      }
    }
    let inside=false;
    for(let i=0,j=stage.length-1;i<stage.length;j=i++){
      const [xi,zi]=stage[i],[xj,zj]=stage[j];
      if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)inside=!inside;
    }
    if(inside&&1.15<=y+.85&&1.15>best)best=1.15;
    return best;
  }
  function bandstand(){
    const {x,z}=plaza,peak=[x,9.38,z];
    const inscriptions={0:'HAYDN',3:'WAGNER',5:'MOZART',8:'BEETHOVEN'};
    const corner=(i,y,r=1)=>{
      const [u,v]=stage[i%stage.length];
      return [mix(x,u,r),y,mix(z,v,r)];
    };
    const pillar=(u,v)=>{
      wall(u,v,.52,.52,6);
      shadeSites.push([u,1.15,v,.81,.81]);
      barrel(world,u,3.49,v,.29,5.12,limestone,12);
      for(const y of [1.39,5.75])barrel(world,u,y,v,.45,.52,limestone,12);
      for(const y of [1.62,5.49]){
        barrel(world,u,y,v,.47,.085,trimStone,12);
        barrel(world,u,y+(y<2?.096:-.096),v,.36,.094,bronze,12);
      }
      barrel(world,u,1.23,v,.5,.14,trimStone,12);
    };
    shadeSites.push([x,0,z,7.5,7.5,0,.87]);
    barrel(world,x,5.84,z,1.74,.14,teal,16);
    barrel(world,x,5.74,z,1.46,.09,bronze,16);
    barrel(world,x,5.68,z,1.4,.075,limestone,16);
    barrel(world,x,5.61,z,.46,.14,0x1ffe5ae,12);
    for(const a of [0,Math.PI/4,Math.PI/2,-Math.PI/4])wall(x,z,8.8,5.2,1.08,null,0,a);
    wall(x,z,10,10,1.06,null,5.91);
    for(let i=0;i<stage.length;i++){
      // Flank the east steps so both staircases lead straight onto the stage.
      if(i===6){
        pillar(mix(x,mix(11.7,13.1,1.9/3.4),.92),mix(z,1.1,.92));
        pillar(mix(x,mix(13.1,12.2,1.5/3),.92),mix(z,4.1,.92));
      }else{
        const [u,,v]=corner(i,0,.92);
        pillar(u,v);
      }
      for(const [y,h,r,c] of [[0,1,1,trimStone],[1,.15,1.035,limestone],[5.9,1,1.16,limestone]]){
        face(corner(i,y,r),corner(i+1,y,r),corner(i+1,y+h,r),c,corner(i,y+h,r),true);
        face(corner(i,y+h,r),corner(i+1,y+h,r),[x,y+h,z],y===1?finish(0xcaba9f,mat.slab):c,null,true);
      }
      face(corner(i,5.9,1.16),corner(i+1,5.9,1.16),[x,5.9,z],finish(0xa7875f,mat.wood));
      beam([x,5.85,z],corner(i,5.85,1.14),.14,.13,trimStone);
      beam(corner(i,5.85,1.075),corner(i+1,5.85,1.075),.2,.14,teal);
      const left=corner(i+1,6.39,1.17),right=corner(i,6.39,1.17),span=sub(right,left);
      const panel=frame(world,...mul(add(left,right),.5),Math.atan2(span[2],span[0]));
      const width=hypot(...span);
      box(panel,0,0,0,width,.69,.14,finish(0xf5e7ce,mat.paint));
      if(inscriptions[i])signs.push({t:panel,text:inscriptions[i],width:Math.min(3,width),color:0x193849});
      else{
        for(const s of [-1,1]){
          beam(point(panel,s*.19,0,.11),point(panel,s*width*.39,.16,.11),.063,.06,bronze);
          beam(point(panel,s*.19,0,.11),point(panel,s*width*.39,-.16,.11),.063,.06,bronze);
        }
        dome(panel,0,0,.16,.24,.24,.11,teal,10,4,true);
      }
      for(const s of [-1,1])box(panel,s*(width/2-.16),0,.12,.14,.74,.17,trimStone);
      for(let j=-2;j<=2;j++)box(panel,j*width*.18,-.58,0,.16,.25,.31,limestone);
      beam(corner(i,.87,1.005),corner(i+1,.87,1.005),.06,.12,trimStone);
      for(const y of [5.95,6.82,7.04])beam(corner(i,y,1.17),corner(i+1,y,1.17),.22,.2,y===6.82?trimStone:limestone);
      const a=corner(i,7.09,1.1),b=corner(i+1,7.09,1.1);
      face(a,peak,b,finish(i%2?0x347175:0x437f7d,mat.metal),null,true);
      beam(a,peak,.1,.12,0x163f58);
      if(i%2===0){
        barrel(world,a[0],7.35,a[2],.14,.6,limestone,8);
        dome(world,a[0],7.72,a[2],.21,.23,.21,limestone,8,3,true);
      }
    }
    barrel(world,x,9.59,z,.088,.91,bronze,10);
    dome(world,x,10.22,z,.29,.32,.29,0xffbf41,14,5,true);
    tube([x,10.45,z],[x,11.21,z],.14,0,bronze,10);
    for(const s of [-1,1]){
      for(let i=0;i<5;i++){
        const sx=x+s*(5.93-i*.28),top=.245+i*.21;
        box(world,sx,.12+i*.21,z,.3,.25,3.46,limestone);
        box(world,sx+.136*s,top-.024,z,.048,.044,3.46,trimStone);
        wall(sx,z,.3,3.46,top,null,0).tread=true;
      }
    }
  }
  function monument(x,z,h){
    const t=frame(world,x,h,z),gold=0xca8332;
    barrel(t,0,.24,0,.69,.52,finish(0x97775d,mat.stone),12);
    for(const s of [-1,1]){
      tube(point(t,.19*s,.55,0),point(t,.25*s,1.55,0),.091,.19,bronze,10);
      tube(point(t,.25*s,2.09,0),point(t,.69*s,2.7,.13),.15,.079,gold,10);
    }
    loft(t,[[.48,.49,.38],[1.37,.31,.26],[1.71,.24,.2],[2.08,.35,.21],[2.24,.13,.13]],bronze);
    dome(t,0,2.51,0,.24,.28,.24,gold,12,4,true);
    loft(t,[[2.73,.21,.21],[2.85,.71,.71],[3,1.09,1.09],[3.1,1.09,1.09]],gold,16);
  }
  function fountain(x,z){
    // Three overlapping strips keep the corners of the round basin clear.
    for(const [w,l] of [[9.6,3.6],[7.5,7.5],[3.6,9.6]])wall(x,z,w,l,.85);
    wall(x,z,1.38,1.38,3.12,null,.84);
    const basin=frame(world,x,0,z);
    loft(basin,[[.03,4.89,4.89],[.17,4.89,4.89],[.25,4.74,4.74],[.69,4.74,4.74]],finish(0x539492,mat.masonry),32,false);
    // Open lip leaves the water inset instead of covering the basin with a stone disc.
    loft(basin,[[.66,4.74,4.74],[.72,4.95,4.95],[.85,4.95,4.95],[.85,4.5,4.5],[.66,4.5,4.5]],limestone,32,false);
    barrel(world,x,.73,z,4.57,.056,finish(0x228ea4,mat.water),32);
    monument(x,z,.9);
    barrel(basin,0,4.01,0,1,.03,finish(0x4eb0b8,mat.water),16);
    for(let i=0;i<14;i++){
      const t=frame(world,x,0,z,i*TAU/14);
      for(let j=0;j<5;j++){
        const p=k=>point(t,.98+k*.63,4.01-.13*k*k,0);
        beam(p(j),p(j+1),.037,.037,0x1b3f2f4);
      }
      dome(t,4.13,.763,0,.24,.13,.21,0xd6f6f7,6,2);
      for(const k of [-1,1])face(point(t,4.08,.86,k*.11),point(t,4.18,.86,k*.15),point(t,4.19,.997,k*.15),0x1b3f2f4);
    }
  }
  function cathedral(){
    // Axis-aligned nave so perimeter colliders match the open doors and twin bell towers.
    const {x:cx,z:cz,w,l}=plazaBuildings.cathedral;
    const z1=cz+l/2,z0=cz-l/2,x0=cx-w/2,x1=cx+w/2,h=14,wt=.55;
    const t=frame(world,cx,0,z1),stonework=finish(0x948877,mat.stone);
    const basalt=finish(0x544f49,mat.masonry),coral=finish(0xd3c4a6,mat.stone);
    // Radial voussoirs share their boundaries instead of overlapping capped tubes.
    const opening=(x,y,ow,oh,z,open=false)=>{
      const r=ow/2,top=y+oh;
      const edge=(i,r,d)=>point(t,x+r*cos(i*Math.PI/13),top+r*sin(i*Math.PI/13),z+d);
      for(const s of [-1,1]){
        const u=x+s*(r+.16);
        box(t,u,y+oh/2,z,.32,oh,.38,coral);
        box(t,u,top,z,.53,.18,.55,limestone);
        box(t,u,y+.14,z,.46,.28,.49,trimStone);
      }
      for(let i=0;i<13;i++){
        const out=r+(i===6?.49:.32);
        face(edge(i,r,.19),edge(i,out,.19),edge(i+1,out,.19),i%2?trimStone:coral,edge(i+1,r,.19));
        face(edge(i,r,0),edge(i,r,.19),edge(i+1,r,.19),basalt,edge(i+1,r,0));
        face(edge(i,out,.19),edge(i,out,-.19),edge(i+1,out,-.19),trimStone,edge(i+1,out,.19));
        face(point(t,x,top,z),edge(i,r,0),edge(i+1,r,0),0x242328);
      }
      if(!open){
        box(t,x,y+oh*.5,z-.05,ow,oh,.1,0x242328);
        if(!y){
          for(const s of [-1,1]){
            box(t,x+s*r*.49,oh*.49,z+.04,r*.95,oh*.96,.06,finish(0x593a28,mat.wood));
            for(const h of [.25,.72])box(t,x+s*r*.49,oh*h,z+.08,r*.71,oh*.37,.055,0x39271e);
            box(t,x+s*.17,1.42,z+.13,.083,.51,.11,bronze);
          }
        }
      }
    };
    const rose=(x,y,z,r)=>{
      const disc=(d,k,c)=>tube(point(t,x,y,z+d-.1),point(t,x,y,z+d),k*r,k*r,c,24);
      disc(.08,1.15,coral);
      disc(.15,1,basalt);
      disc(.19,.88,finish(0x60809e,mat.glass));
      for(let i=0;i<12;i++){
        const spoke=frame(t,x,y,z+.22,0,0,i*TAU/12);
        box(spoke,0,r*.55,0,.066,r*.69,.07,iron);
        face(point(spoke,0,r*.29,.05),point(spoke,r*.12,r*.61,.05),
          point(spoke,0,r*.81,.05),i%2?0x1e8b864:0x19bcfd7,point(spoke,-r*.12,r*.61,.05));
      }
      disc(.3,.28,bronze);
      disc(.36,.18,0x1ffdfac);
    };
    box(world,cx,.02,(z0+z1)/2,w-.2,.04,l-.2,finish(0xd8cdb8,mat.slab));
    wallSpan(x0,z1-wt/2,x1,z1-wt/2,0,h,wt,stonework,[{a:cx-2.2,b:cx+2.2,bot:0,top:4.5}],trimStone);
    wallSpan(x0,z0+wt/2,x1,z0+wt/2,0,h,wt,stonework,[{a:cx-1.9,b:cx+1.9,bot:0,top:3.8}],trimStone);
    const sideZ=cz+.5;
    for(const x of [x0+wt/2,x1-wt/2])
      wallSpan(x,z0,x,z1,0,h,wt,stonework,[{a:sideZ-2,b:sideZ+2,bot:0,top:3.4},{a:sideZ+15,b:sideZ+21,bot:2.4,top:6.2}],trimStone);
    wall(cx,(z0+z1)/2,w+.6,l+.6,.35,stonework,h-.35);
    // Interior pews (wide central aisle at x=cx) and north sanctuary altar.
    for(let z=cz+23.5;z>=cz-16.5;z-=6.5)for(const s of [-1,1])wall(cx+s*6.2,z,6.8,.75,.82,0x6e432c);
    wall(cx,z0+7.5,4.8,1.9,1.15,limestone);
    box(world,cx,1.2,z0+7.5,5,.14,2.1,trimStone);
    // Raised sanctuary detail stays clear of the rear entrance and the central aisle.
    const altar=frame(world,cx,0,z0+.64);
    box(altar,0,8,0,6.8,7.8,.4,finish(0x643621,mat.wood));
    for(const s of [-1,1]){
      box(altar,s*3.25,8,.31,.29,8,.3,bronze);
      for(let j=0;j<6;j++){
        const rib=frame(t,0,0,-9-j*11);
        beam(point(rib,s*11.6,10,0),point(rib,s*7,13.5,0),.36,.4,wood);
        box(rib,s*5.83,13.45,0,11.66,.39,.39,wood);
        barrel(rib,s*5,12.29,0,.035,2.3,iron,5);
        barrel(rib,s*5,11.14,0,.32,.54,0x1ffdd90,8);
      }
    }
    box(altar,0,8,.41,.37,6,.26,0x1ebbd62);
    box(altar,0,9.31,.42,3.56,.35,.29,0x1ebbd62);
    face(point(t,-9,14,.33),point(t,9,14,.33),point(t,0,21,.33),basalt,null,true);
    box(t,0,9.25,.16,13,9.5,.34,stonework);
    for(const s of [-1,1]){
      beam(point(t,s*9,14,.48),point(t,0,21,.48),.43,.39,trimStone);
      for(const y of [1,6.6,13.9,18.5])box(t,s*9.4,y,3,6.9,.39,.8,trimStone);
      wall(cx+9.4*s,z1,6.13,6.26,18.34,stonework);
      box(t,s*9.4,10.26,3.14,5.66,6.96,.09,basalt);
      for(const u of [6.68,12.14]){
        box(t,u*s,9,3.17,.52,18,.46,coral);
        for(const y of [.63,6.31,13.46,17.94])box(t,u*s,y,3.27,.83,.52,.62,trimStone);
      }
      for(const y of [0,15.21])opening(s*9.4,y,2.28,y?2:3.5,3.19);
      rose(s*9.4,10.6,3.19,1.16);
      const belfry=frame(t,9.4*s,0,0);
      for(const y of [18.99,24.16])barrel(belfry,0,y,0,2.56,.45,coral,16);
      for(let i=0;i<8;i++){
        const pier=frame(belfry,0,0,0,(i+.5)*TAU/8);
        box(pier,0,21.56,2.04,.68,5.18,.74,basalt);
        for(const y of [19.55,23.72])box(pier,0,y,2.04,.85,.48,.93,coral);
      }
      barrel(belfry,0,23.66,0,.12,1.24,iron);
      loft(belfry,[[20.6,1.09,1.09],[20.83,1,1],[21.28,.73,.73],[22.69,.55,.55],[23,.28,.28]],bronze,12);
      dome(belfry,0,20.55,0,.25,.3,.25,iron,8,4,true);
      barrel(t,9.4*s,24.8,0,2.86,.52,stonework,16);
      dome(t,9.4*s,25.06,0,2.7,2.39,2.7,finish(0xd6ad5d,mat.metal),16,6);
      barrel(belfry,0,27.54,0,.56,.63,basalt);
      dome(belfry,0,27.86,0,.68,.54,.68,bronze,10,4);
      barrel(belfry,0,29,0,.11,2.13,iron);
      box(belfry,0,29.28,0,1.23,.15,.18,iron);
      opening(s*4.8,8.17,1.39,1.55,.42);
      opening(s*4.8,14.38,1.02,1.06,.42);
      for(const y of [7.92,14.16])box(t,s*4.8,y,.57,2.28,.28,.66,coral);
      for(const u of [2.65,6.07]){
        barrel(t,u*s,2.96,.38,.21,5.91,coral,10);
        for(const y of [.36,4.21,5.85])barrel(t,u*s,y,.38,.34,.36,trimStone,10);
      }
    }
    for(const u of [-4.5,0,4.5])opening(u,0,u?2.8:4.4,u?3.6:4.5,u?.15:.38,u===0);
    rose(0,11.16,.34,2.06);
    opening(0,15.65,1.32,1.58,.42);
    for(const y of [7.33,13.88])box(t,0,y,.68,14,.35,.84,coral);
    for(let j=-10;j<=10;j++)box(t,j*.59,13.59,.87,.23,.32,.41,trimStone);
    box(t,0,21.9,.45,.22,2.8,.22,bronze);
    box(t,0,22.28,.45,1.65,.2,.22,bronze);
    for(const x of [43.5,45.3]){
      wall(x,-79.1,1.74,1.74,.72,trimStone);
      tube([x,.72,-79.1],[x,2.2,-79.1],.88,.49,bronze,10);
      barrel(world,x,.79,-79.1,.95,.2,bronze);
    }
    registerBuilding({
      id:'cathedral',name:'San Sebastian Cathedral',kind:'landmark',
      x:cx,z:(z0+z1)/2,w,l,floors:1,floorHeight:h,slabs:[],ramps:[],
      doors:[{x:cx,z:z1},{x:cx,z:z0},{x:x0,z:sideZ},{x:x1,z:sideZ}],
      lootSpots:[{x:cx,y:0,z:z0+13.5,kind:'medkit'}]
    });
  }
  // Keep the street edge. The mesh and solid shell share the same local axes.
  function frontage(x,z,u,v,depth,floors,color){
    const length=hypot(u-x,v-z),yaw=Math.atan2(v-z,u-x);
    const street=z>77?'Gonzaga':z<-70?'Rizal':x<0?'San Juan':'Gatuslao';
    lowBlock((x+u)/2+sin(yaw)*depth/2,(z+v)/2-cos(yaw)*depth/2,length,depth,floors,color,
      choose([0xac3c23,teal,0x247764,0xb86718]),street+' · '+choose(['Panaderya','Botika','Carinderia','Pasalubong']),yaw);
  }
  function wallSpan(x0,z0,x1,z1,y,h,thick,color,openings=[],trim=null){
    if(!(color>>>24))color=finish(color,mat.masonry);
    const alongX=abs(x1-x0)>=abs(z1-z0);
    const start=alongX?Math.min(x0,x1):Math.min(z0,z1);
    const end=alongX?Math.max(x0,x1):Math.max(z0,z1);
    const fixed=alongX?z0:x0;
    const emit=(a,b,by,bh)=>{
      if(b-a<.02||bh<.02)return;
      const mid=(a+b)/2,len=b-a;
      return wall(alongX?mid:fixed,alongX?fixed:mid,alongX?len:thick,alongX?thick:len,bh,color,by);
    };
    let cur=start;
    const sorted=[...openings].sort((p,q)=>p.a-q.a);
    for(const o of sorted){
      if(o.a>cur)emit(cur,o.a,y,h);
      if(o.bot>0){
        const sill=emit(o.a,o.b,y,o.bot);
        if(sill&&o.bot<=1.2&&o.top-o.bot>=1.15)windows.push(sill);
      }
      if(o.top<h)emit(o.a,o.b,y+o.top,h-o.top);
      if(trim){
        const mid=(o.a+o.b)/2,len=o.b-o.a,d=thick+.12;
        for(const edge of [o.bot,o.top])if(edge>0)
          box(world,alongX?mid:fixed,y+edge,alongX?fixed:mid,alongX?len+.18:d,.11,alongX?d:len+.18,trim);
        for(const s of [o.a,o.b]){
          box(world,alongX?s:fixed,y+(o.bot+o.top)/2,alongX?fixed:s,alongX?.1:d,o.top-o.bot,alongX?d:.1,trim);
        }
      }
      cur=o.b;
    }
    if(cur<end)emit(cur,end,y,h);
  }
  function registerBuilding(def){
    def.x0=def.x-def.w/2;def.x1=def.x+def.w/2;
    def.z0=def.z-def.l/2;def.z1=def.z+def.l/2;
    for(const d of def.doors){
      const side=d.yaw===undefined&&(d.x===def.x0||d.x===def.x1);
      d.yaw??=side?Math.PI/2:0;
      d.width??=def.id==='cathedral'?(side?4:d.z===def.z1?4.4:3.8):def.id==='plaza-commercial'&&d.z===def.z1?2.8:2.6;
      d.height??=def.id==='cathedral'?(side?3.4:d.z===def.z1?4.5:3.8):2.45;
      d.ux=cos(d.yaw);d.uz=sin(d.yaw);
      wall(d.x,d.z,d.width,.22,d.height,null,0,d.yaw);
      d.panel=blocks.pop();
      doors.push(d);
    }
    if(def.slabs.length)upperFloors.push(def);
    buildings.push(def);
    return def;
  }
  function buildCommercial(cx,cz){
    // Two-story corner cafe / office with walkable stairs, shoot-through windows, and south balcony.
    const w=18,l=11,fh=3.4,t=.4,x0=cx-w/2,x1=cx+w/2,z0=cz-l/2,z1=cz+l/2;
    const cream=0xede0c5,woodFloor=finish(0x9c6e46,mat.wood),tileFloor=finish(0xd8cbb2,mat.slab),stairWood=finish(0x8d5b34,mat.wood);
    // Ground floor tile base (visual only so collision stays at y=0).
    box(world,cx,.018,cz,w-.2,.04,l-.2,tileFloor);
    for(let i=-3;i<=3;i+=2)box(world,cx+i*2.2,.022,cz,1.8,.035,l-.6,finish(0xc9ba9d,mat.slab));
    // 1F exterior walls: south/north/east doorways (>=2.6m) and shoot-through windows.
    wallSpan(x0,z1-.2,x1,z1-.2,0,fh,t,cream,[
      {a:cx-7,b:cx-3.2,bot:1.12,top:2.45},
      {a:cx-1.4,b:cx+1.4,bot:0,top:2.45},
      {a:cx+3.2,b:cx+7,bot:1.12,top:2.45}
    ],teal);
    wallSpan(x0,z0+.2,x1,z0+.2,0,fh,t,cream,[
      {a:cx-6.8,b:cx-4.2,bot:1.12,top:2.45},
      {a:cx-3.3,b:cx-.7,bot:0,top:2.45},
      {a:cx+3.2,b:cx+6.8,bot:1.12,top:2.45}
    ],teal);
    wallSpan(x0+.2,z0,x0+.2,z1,0,fh,t,cream,[{a:cz-2.2,b:cz+2.2,bot:1.12,top:2.45}],teal);
    wallSpan(x1-.2,z0,x1-.2,z1,0,fh,t,cream,[{a:cz-1.3,b:cz+1.3,bot:0,top:2.45}],teal);
    // 1F interior cafe counter & wall shelf cover (wide lanes kept clear for navigation).
    wall(cx-5.4,cz-1.8,4.2,.95,1.02,0x79482e);
    box(world,cx-5.4,1.06,cz-1.8,4.45,.1,1.15,limestone);
    wall(cx-8.05,cz,0.9,4.2,1.85,0x6e432c);
    box(world,cx-8.05,.95,cz,.95,1.8,.2,0xc59056);
    // 2F floor slab (with exact stairwell cutout x: cx+.7..cx+6.2, z: z0..cz-2.1).
    const sx0=cx+1,sx1=cx+6.2,sz0=cz-4.9,sz1=cz-2.1;
    wall(cx,cz+1.7,w,7.6,.24,woodFloor,fh-.24);
    wall((x0+sx0-.3)/2,cz-3.8,(sx0-.3)-x0,3.4,.24,woodFloor,fh-.24);
    wall((sx1+x1)/2,cz-3.8,x1-sx1,3.4,.24,woodFloor,fh-.24);
    // South balcony slab, support columns, and parapet railings overlooking the Bandstand.
    const bx0=x0,bx1=cx+3,bz0=z1,bz1=z1+2.2;
    wall((bx0+bx1)/2,(bz0+bz1)/2,bx1-bx0,bz1-bz0,.24,limestone,fh-.24);
    for(const colX of [bx0+.5,cx-3.6,bx1-.5]){
      wall(colX,bz1-.3,.36,.36,fh-.24,limestone);
      box(world,colX,.2,bz1-.3,.52,.4,.52,trimStone);
    }
    wallSpan(bx0,bz1-.15,bx1,bz1-.15,fh,1.02,.3,cream);
    box(world,(bx0+bx1)/2,fh+1.06,bz1-.15,bx1-bx0+.16,.12,.42,teal);
    wallSpan(bx0+.15,bz0,bx0+.15,bz1,fh,1.02,.3,cream);
    wallSpan(bx1-.15,bz0,bx1-.15,bz1,fh,1.02,.3,cream);
    // Walkable staircase (12 visual timber treads, smooth ramp math in mission.js) + handrails.
    for(let i=0;i<12;i++){
      const f=(i+.5)/12;
      wall(mix(sx0,sx1,f),(sz0+sz1)/2,(sx1-sx0)/12+.04,sz1-sz0,f*fh,i%2?stairWood:0x9e6a3e).tread=true;
    }
    beam([sx0,.95,sz1-.15],[sx1,fh+.95,sz1-.15],.09,.09,iron);
    // Low stair balustrades (1F side + 2F stairwell guardrail).
    wall((sx0+sx1)/2,sz1+.12,sx1-sx0,.24,1.02,limestone).walkTop=fh+1.02;
    wall((sx0+sx1)/2,sz1+.12,sx1-sx0,.24,1.02,limestone,fh);
    box(world,(sx0+sx1)/2,fh+1.06,sz1+.12,sx1-sx0+.12,.1,.32,teal);
    // 2F exterior walls with balcony door and shoot-through windows overlooking Plaza & Cathedral.
    wallSpan(x0,z1-.2,x1,z1-.2,fh,fh,t,cream,[
      {a:cx-7,b:cx-4,bot:1,top:2.45},
      {a:cx-2.8,b:cx-.2,bot:0,top:2.45},
      {a:cx+3.4,b:cx+6.8,bot:1,top:2.45}
    ],teal);
    wallSpan(x0,z0+.2,x1,z0+.2,fh,fh,t,cream,[{a:cx-6.6,b:cx-2.6,bot:1,top:2.45}],teal);
    wallSpan(x0+.2,z0,x0+.2,z1,fh,fh,t,cream,[{a:cz-1.2,b:cz+2.8,bot:1,top:2.45}],teal);
    wallSpan(x1-.2,z0,x1-.2,z1,fh,fh,t,cream,[{a:cz-.8,b:cz+2.8,bot:1,top:2.45}],teal);
    // 2F interior low desk cover & shelf + decorative bay stub.
    wall(cx-5.4,cz+.6,3,.95,.9,0x79482e,fh);
    wall(cx-7.9,cz-3.1,1.1,2.4,1.8,0x6e432c,fh);
    wall(cx-1.2,cz-.2,.3,2.4,fh,cream,fh);
    // Roof slab, fascia trim & simple sign bar above south awning.
    wall(cx,cz,w+.7,l+.7,.24,0x2a566e,fh*2-.24);
    box(world,cx,fh*2+.06,cz,w+1,.22,l+1,trimStone);
    box(world,(bx0+bx1)/2,fh+.08,bz1+.12,bx1-bx0+.2,.32,.26,teal);
    box(world,cx-3.5,fh+.18,bz1+.22,6.2,.44,.08,0x1f3b4d);
    box(world,cx-3.5,fh+.18,bz1+.27,5.4,.12,.06,0x1ffbd29);
    registerBuilding({
      id:'plaza-commercial',name:'Plaza Commercial',kind:'commercial',
      x:cx,z:cz,w,l,floors:2,floorHeight:fh,
      slabs:[
        {x0,x1,z0:sz1,z1,y:fh},
        {x0,x1:sx0-.3,z0,z1:sz1,y:fh},
        {x0:sx1,x1,z0,z1:sz1,y:fh},
        {x0:bx0,x1:bx1,z0:bz0,z1:bz1,y:fh}
      ],
      ramps:[{
        x0:sx0,x1:sx1,z0:sz0,z1:sz1,axis:'x',dir:1,y0:0,y1:fh,
        bottom:{x:sx0-1,y:0,z:(sz0+sz1)/2},
        top:{x:sx1+1,y:fh,z:(sz0+sz1)/2},
        landing:{x:sx1+1,y:fh,z:cz+2.2}
      }],
      doors:[{x:cx,z:z1},{x:cx-2,z:z0},{x:x1,z:cz}],
      lootSpots:[
        {x:cx-6,y:0,z:cz+2.2,kind:'shotgun'},
        {x:cx+4,y:fh,z:cz+2.8,kind:'rifle'}
      ]
    });
  }
  function buildSari(cx,cz){
    // Single-story neighborhood sari-sari store along Gonzaga St with wide service window.
    const w=10,l=8,h=3.4,t=.36,x0=cx-w/2,x1=cx+w/2,z0=cz-l/2,z1=cz+l/2;
    const plaster=0xf2c86b,trim=0x247764,awning=0xac3c23;
    box(world,cx,.018,cz,w-.2,.04,l-.2,0xcfc4ac);
    wallSpan(x0,z1-.18,x1,z1-.18,0,h,t,plaster,[
      {a:cx-4.3,b:cx-1.8,bot:1.12,top:2.35},
      {a:cx-1.3,b:cx+1.3,bot:0,top:2.45},
      {a:cx+1.8,b:cx+4.3,bot:1.12,top:2.35}
    ],trim);
    wallSpan(x0,z0+.18,x1,z0+.18,0,h,t,plaster,[{a:cx-1.3,b:cx+1.3,bot:0,top:2.45}],trim);
    wallSpan(x0+.18,z0,x0+.18,z1,0,h,t,plaster,[{a:cz-1.5,b:cz+1.5,bot:1.12,top:2.35}],trim);
    wallSpan(x1-.18,z0,x1-.18,z1,0,h,t,plaster,[{a:cz-1.5,b:cz+1.5,bot:1.12,top:2.35}],trim);
    // Counter & shelves stocked with colorful low-poly goods (wide central aisle at x=cx).
    wall(cx-2.8,cz,.9,3.4,1.02,0x81492f);
    box(world,cx-2.8,1.06,cz,1.1,.09,3.6,0xe5d6b7);
    wall(cx+4.2,cz,.8,3.8,1.75,0x6e432c);
    for(const [oy,c] of [[1.92,0xce3118],[1.92,0xffbd29],[1.92,0x215471]]){
      box(world,cx+4.2,oy,cz+(c===0xce3118?-1:c===0xffbd29?0:1),.45,.3,.65,c);
    }
    // Roof overhang & street awning facing Gonzaga St.
    wall(cx,cz,w+.8,l+.8,.22,trim,h-.22);
    box(world,cx,h+.08,cz,w+1,.16,l+1,0x1c5c4d);
    box(world,cx,2.78,z1+.85,w-.4,.22,1.65,awning);
    box(world,cx,2.92,z1+.85,w-.4,.08,1.72,0xffbd29);
    registerBuilding({
      id:'sari-sari',name:'Sari-Sari Store',kind:'sari',
      x:cx,z:cz,w,l,floors:1,floorHeight:h,slabs:[],ramps:[],
      doors:[{x:cx,z:z1},{x:cx,z:z0}],
      lootSpots:[{x:cx+2.2,y:0,z:cz,kind:'medkit'}]
    });
  }
  function buildHouse(cx,cz){
    // Single-story Filipino bungalow with two connected rooms, porch trim and pitched roof.
    const w=12,l=8,h=3.3,t=.36,x0=cx-w/2,x1=cx+w/2,z0=cz-l/2,z1=cz+l/2;
    const stucco=0xefe3ce,roof=0x9d432c,frameCol=0x2e6478;
    box(world,cx,.018,cz,w-.2,.04,l-.2,0xd4cec0);
    wallSpan(x0,z1-.18,x1,z1-.18,0,h,t,stucco,[
      {a:cx-3.3,b:cx-.7,bot:0,top:2.45},
      {a:cx+1.8,b:cx+4.6,bot:1.12,top:2.3}
    ],frameCol);
    wallSpan(x0,z0+.18,x1,z0+.18,0,h,t,stucco,[
      {a:cx-4.2,b:cx-1.4,bot:1.12,top:2.3},
      {a:cx+2.7,b:cx+5.3,bot:0,top:2.45}
    ],frameCol);
    wallSpan(x0+.18,z0,x0+.18,z1,0,h,t,stucco,[{a:cz-1.6,b:cz+1.6,bot:1.12,top:2.3}],frameCol);
    wallSpan(x1-.18,z0,x1-.18,z1,0,h,t,stucco,[{a:cz-1.6,b:cz+1.6,bot:1.12,top:2.3}],frameCol);
    // Interior divider with wide doorway connecting living room and bedroom.
    wallSpan(cx+.6,z0+.36,cx+.6,z1-.36,0,h,.3,stucco,[{a:cz-1.3,b:cz+1.3,bot:0,top:2.45}],0x6f432c);
    // Furniture cover: dining table, sofa, bed.
    wall(cx-4,cz-2,1.8,1.1,.78,0x6f432c);
    wall(cx-4.6,cz+2.5,1.4,1,.85,0x355c6e);
    wall(cx+4.2,cz+2.6,2,1.3,.65,0x8c5a3f);
    box(world,cx+4.2,.68,cz+2.6,1.9,.12,1.2,0xf4ebd9);
    // Ceiling slab + pitched gable roof ridge & south entry canopy.
    wall(cx,cz,w+.8,l+.8,.22,trimStone,h-.22);
    const peakA=[x0-.4,h+1.35,cz],peakB=[x1+.4,h+1.35,cz];
    face([x0-.5,h,z1+.5],[x1+.5,h,z1+.5],peakB,roof,peakA,true);
    face([x1+.5,h,z0-.5],[x0-.5,h,z0-.5],peakA,roof,peakB,true);
    face([x0-.4,h,z0-.4],[x0-.4,h,z1+.4],peakA,stucco,null,true);
    face([x1+.4,h,z1+.4],[x1+.4,h,z0-.4],peakB,stucco,null,true);
    box(world,cx-2,2.65,z1+.7,3.4,.18,1.35,roof);
    registerBuilding({
      id:'bacolod-house',name:'Bacolod House',kind:'house',
      x:cx,z:cz,w,l,floors:1,floorHeight:h,slabs:[],ramps:[],
      doors:[{x:cx-2,z:z1},{x:cx+4,z:z0}],
      lootSpots:[{x:cx+3.2,y:0,z:cz,kind:'grenade'}]
    });
  }
  // Shade the sidewalk without adding obstacles at doors or vaultable windows.
  function canopy(t,width,color){
    const edge=frame(t,0,0,.83,0,.18);
    box(edge,0,0,0,width,.12,1.66,color);
    const panels=Math.round(width/.53);
    for(let i=0;i<panels;i++){
      const x=width*((i+.5)/panels-.5),w=width/panels;
      const p=(u,v)=>point(edge,x+w*u,.063,v);
      if(i%2)face(p(-.5,-.83),p(-.5,.83),p(.5,.83),limestone,p(.5,-.83));
      face(p(-.5,.83),point(edge,x-w*.5,-.18,.83),point(edge,x+w*.5,-.18,.83),i%2?limestone:color,p(.5,.83));
    }
    box(t,0,-.14,.49,width*.67,.08,.13,0x1ffdc97);
  }
  function rooftop(t,w,h,l){
    const u=w*.27;
    box(t,u,h+.57,0,3.05,1.14,1.8,trimStone);
    box(t,u,h+1.19,0,3.2,.15,1.92,iron);
    for(const s of [-1,1])for(let j=-1;j<=1;j++)box(t,u,h+.58+j*.21,s*.92,2.72,.11,.05,iron);
    if(w<19||l<10)return;
    const v=l*.25;
    barrel(t,-u,h+1.18,v,1.08,2.36,finish(0x356275,mat.metal),10);
    for(const y of [.16,1.13,2.25])barrel(t,-u,h+y,v,1.12,.102,chrome,10);
    barrel(t,-u,h+2.42,v,.53,.16,iron);
  }
  function gonzagaFront(t,id,w,trim){
    const arcade=id==='gonzaga-arcade',cafe=id==='gonzaga-cafe';
    const paint=finish(trim,mat.paint),cream=finish(0xffe5b9,mat.paint);
    for(const s of [-1,1]){
      const end=s*(w/2-.42);
      box(t,end,2.26,.13,.69,4.52,.36,paint);
      box(t,end,.47,.2,.87,.93,.41,trimStone);
      box(t,end,3.07,.31,.92,.21,.52,cream);
      // Shop lights and enamel side panels occupy solid piers, outside the windows.
      const u=s*(w*.185-.14);
      box(t,u,1.63,.12,.66,1.98,.15,paint);
      for(let j=-2;j<=2;j++)box(t,u,1.63+j*.31,.22,.49,.12,.09,cream);
      box(t,s*5.25,3.97,.52,.18,1.16,.09,0x1f9b049);
      const light=frame(t,s*6.3,2.64,.69);
      box(light,0,.1,0,.22,.21,.27,iron);
      barrel(light,0,-.16,0,.16,.33,0x1ffdf94);
      if(arcade||cafe){
        box(t,end,5.89,.12,.51,3.46,.38,paint);
        box(t,end,7.55,.13,.88,.35,.6,cream);
        for(const k of [-1,1]){
          const louver=frame(t,s*w*.24+k*w*.106,5.36,.18);
          box(louver,0,0,0,.64,1.6,.14,paint);
          for(let j=-3;j<=3;j++)box(louver,0,j*.19,.09,.51,.062,.11,cream);
        }
        box(t,s*w*.24,6.57,.17,w*.27,.18,.52,cream);
      }
    }
    if(arcade){
      for(let i=0;i<3;i++){
        box(t,0,7.38+i*.41,.08,9.7-i*2.48,.44,.57,cream);
        box(t,0,7.56+i*.41,.19,9.78-i*2.48,.093,.54,paint);
      }
      box(t,0,6.01,.22,3.86,2.99,.34,paint);
      for(let j=-4;j<=4;j++){
        const ray=frame(t,0,5.34,.44,0,0,j*.337);
        box(ray,0,1.04,0,.097,1.31,.066,0xe9ae49);
      }
      dome(t,0,5.34,.46,.58,.58,.16,0x1ffc254,12,4,true);
      for(const s of [-1,1])box(t,s*1.97,6.46,.48,.18,3.68,.19,cream);
    }else if(cafe){
      for(let i=-2;i<=2;i++)box(t,i*.51,5.63,.14,.3,1.72,.31,paint);
      for(const y of [7.44,7.79])box(t,0,y,.08,w,.16,.65,paint);
    }else{
      for(let j=-8;j<=8;j++)box(t,j*.91,4.19,.055,.19,.96,.15,paint);
      box(t,0,4.72,.09,w+.13,.14,.32,paint);
    }
  }
  function buildShop(o){
    // Reusable low-poly enterable ground floor with front/back doors, shoot-through windows, and solid upper floors.
    const {id,name,x,z,w,l,h=3.6,floors=1,wallColor=0xeee3cd,trimColor=teal,awningColor=0xac3c23,floorColor=0xd3c7b0,doors=['n','s'],lootKind=null,kind='shop'}=o;
    const t=.38,x0=x-w/2,x1=x+w/2,z0=z-l/2,z1=z+l/2;
    const dw=Math.min(3.8,Math.max(3.2,Math.min(w,l)*.3));
    const winOpen=(span,mid)=>span>7?[{a:mid-span*.32,b:mid-span*.16,bot:1.12,top:2.38},{a:mid+span*.16,b:mid+span*.32,bot:1.12,top:2.38}]:[];
    const sideOps=(side,span,mid)=>{
      const ops=doors.includes(side)?[{a:mid-dw/2,b:mid+dw/2,bot:0,top:2.55}]:[];
      if(doors.includes(side)&&span>11){
        ops.push({a:mid-span*.37,b:mid-span*.22,bot:1.12,top:2.38},{a:mid+span*.22,b:mid+span*.37,bot:1.12,top:2.38});
      }else if(!doors.includes(side))ops.push(...winOpen(span,mid));
      return ops;
    };
    box(world,x,.02,z,w-.2,.04,l-.2,finish(floorColor,mat.slab));
    wallSpan(x0,z1-t/2,x1,z1-t/2,0,h,t,wallColor,sideOps('s',w,x),trimColor);
    wallSpan(x0,z0+t/2,x1,z0+t/2,0,h,t,wallColor,sideOps('n',w,x),trimColor);
    wallSpan(x0+t/2,z0,x0+t/2,z1,0,h,t,wallColor,sideOps('w',l,z),trimColor);
    wallSpan(x1-t/2,z0,x1-t/2,z1,0,h,t,wallColor,sideOps('e',l,z),trimColor);
    // Simple perimeter counter & shelves keeping cross-aisles between all doors clear.
    const cx=x-w*.28,cz=z-l*.24;
    if(w>=10&&l>=10){
      const span=Math.min(3.4,w*.2);
      wall(cx,cz,span,1,1.02,finish(0x79482e,mat.wood));
      shadeSites.push([cx,0,cz,span,.98]);
      shadeSites.push([x+w*.31,0,z+l*.24,2.24,1.16]);
      for(const s of [-1,1]){
        box(world,cx,.52,cz+s*.51,span-.17,.72,.04,trimColor);
        for(let i=-2;i<=2;i++)box(world,cx+i*span*.177,.52,cz+s*.54,span*.155,.61,.024,wood);
        box(world,x+w*.31,.98,z+l*.24+s*.48,2.24,1.21,.04,wood);
        for(let i=0;i<4;i++)box(world,x+w*.31,.39+i*.4,z+l*.24+s*.51,2.38,.059,.075,trimStone);
      }
      box(world,cx,1.06,cz,Math.min(3.6,w*.22),.09,1.18,limestone);
      wall(x+w*.31,z+l*.24,Math.min(2.6,w*.16),.95,1.65,0x6e432c);
      for(let i=-2;i<=2;i++){
        box(world,cx+i*.46,1.23,cz,.36,.3,.54,[0xb94922,0xe8ab32,0x428965,0xede5cc,0xb15931][i+2]);
        box(world,cx+i*.46,1.25,cz,.365,.077,.548,limestone);
        box(world,x+w*.31+i*.43,1.84,z+l*.24,.37,.36,.6,i%2?0xdd9b2b:0x448a80);
      }
    }
    const slabs=[],ramps=[],roof=id==='gonzaga-hardware'||id==='bays-center';
    const lootSpots=o.lootSpots??(lootKind?[{x:x+w*.16,y:0,z:z-l*.12,kind:lootKind}]:[]);
    if(floors>1){
      const a=x+.6,b=x1-1.75,c=z0+.5,d=c+2.2;
      const deck=(x0,z0,x1,z1)=>{
        slabs.push({x0,x1,z0,z1,y:h});
        wall((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,.22,finish(0xb68b5a,mat.wood),h-.22);
      };
      deck(x0,d,x1,z1);deck(x0,z0,a,d);deck(b,z0,x1,d);
      ramps.push({x0:a,x1:b,z0:c,z1:d,axis:'x',dir:1,y0:0,y1:h,
        bottom:{x:a-1,y:0,z:(c+d)/2},top:{x:b+.85,y:h,z:(c+d)/2},landing:{x:b+.85,y:h,z:d+1}});
      const n=Math.ceil(h/.3);
      for(let i=0;i<n;i++){
        const rise=h*(i+1)/n;
        wall(mix(a,b,(i+.5)/n),(c+d)/2,(b-a)/n,d-c,rise,i%2?wood:0xb67c44).tread=true;
      }
      wall((a+b)/2,d+.11,b-a,.22,1.04,trimColor).walkTop=h+1.04;
      wall((a+b)/2,d+.11,b-a,.22,1.04,trimColor,h);
      beam([a,.95,d],[b,h+.95,d],.1,.1,iron);
      for(const s of [-1,1]){
        const height=roof?1.13:3.4,edge=s===1?z1-.19:z0+.19;
        wallSpan(x0,edge,x1,edge,h,height,t,wallColor,roof?[]:winOpen(w,x),trimColor);
        wall(x+s*(w/2-.19),z,t,l,height,finish(wallColor,mat.masonry),h);
      }
      if(!roof){
        wall(x,z,w+.5,l+.5,.25,trimColor,h+3.4);
        if(floors>2)wall(x,z,w,l,(floors-2)*3.4,wallColor,h+3.65);
      }
      wall(x-w*.28,z+1,3,.95,1.02,wood,h);
      lootSpots.push({x:x-w*.29,z:z+3,y:h,kind:roof?'sniper':'medkit'});
    }else wall(x,z,w+.6,l+.6,.28,trimColor,h-.28);
    const ceiling=floors>1?h-.22:h-.28;
    for(const s of [-1,1]){
      const u=x+w*.26*s;
      box(world,u,ceiling-.06,z,2.23,.115,.47,iron);
      box(world,u,ceiling-.124,z,2.1,.034,.33,0x1fff0c9);
      box(world,x,ceiling-.055,z+s*l*.23,w-.76,.11,.18,wood);
      box(world,x+s*(w/2-.39),ceiling-.12,z,.12,.24,l-.76,wood);
      const t=frame(world,x,0,s<0?z0:z1,s<0?Math.PI:0);
      if(doors.includes(s<0?'n':'s'))canopy(frame(t,0,2.98,0),Math.min(w-.3,13),awningColor);
      for(const a of [-1,1]){
        box(t,a*(w/2-.23),h*.5,.02,.43,h,.15,trimColor);
        box(t,a*(w+dw)*.25,.35,.018,(w-dw)*.5-.18,.59,.16,trimStone);
      }
      if(!roof)box(t,0,floors>1?h+3.67:h,.17,w+.57,.21,.55,trimColor);
      if(floors>1&&!roof){
        box(t,0,h,.03,w+.12,.17,.3,trimStone);
        for(const a of [-1,1])box(t,a*w*.24,h+2.58,.19,w*.18,.118,.83,trimColor);
        // Vents and rain pipes on the blank upper side walls, above the vaulting space.
        const side=frame(world,x+s*w/2,h,z,-s*TAU/4);
        box(side,0,0,.05,l+.16,.17,.28,trimStone);
        box(side,-l*.27,1.25,.29,1.78,1.07,.57,limestone);
        box(side,-l*.27,1.25,.59,1.59,.89,.04,iron);
        for(let j=-2;j<=2;j++)box(side,-l*.27,1.25+j*.175,.63,1.6,.07,.084,chrome);
        barrel(side,l*.42,-.04,.073,.082,6.92,iron,6);
        for(const y of [-2.7,0,2.8])barrel(side,l*.42,y,.073,.12,.084,chrome,6);
      }
    }
    if(!roof&&id!=='old-city-hall')rooftop(frame(world,x,0,z),w,floors>1?h+3.65+(floors-2)*3.4:h,l);
    if(doors.includes('n')&&id!=='old-city-hall'){
      const row=kind==='shop'&&id.startsWith('gonzaga-');
      if(row)gonzagaFront(frame(world,x,0,z0,Math.PI),id,w,trimColor);
      shopSign(frame(world,x,3.82,z0-.39,Math.PI),name.replace('Bacolod ',''),Math.min(w-.8,11),
        row?(id==='gonzaga-arcade'?0x84352a:trimColor):undefined);
    }
    const doorPts=doors.map(d=>d==='n'?{x,z:z0}:d==='s'?{x,z:z1}:d==='w'?{x:x0,z}:{x:x1,z});
    for(const d of doorPts){d.width=dw;d.height=2.55;}
    registerBuilding({
      id,name,kind,x,z,w,l,floors,floorHeight:h,slabs,ramps,roof,ceiling,
      doors:doorPts,lootSpots
    });
  }
  function city(){
    cathedral();
    // Rizal, Gatuslao, Gonzaga, San Juan (all frontages now carry solid collision).
    // South Gonzaga, BDO, Gonzaga Ancestral House, Central Market and Bays Center are replaced below with enterable buildings.
    for(const args of sites.frontages)frontage(...args);
    // Plaza enterable landmarks (Phase 1).
    buildCommercial(...sites.commercial);
    buildSari(...sites.sari);
    buildHouse(...sites.house);
    for(const shop of sites.shops)buildShop(shop);
    for(const z of [-97,-36,0,36])lowBlock(-166,z,24,26,3,choose([0xad8771,0x88939c,0xc5b09a]),teal,'Reclamation shops');
    // Handurawan, on the triangular island at the bend in Gatuslao.
    surface(sites.handurawan,.04,0x879744);
    wall(97.1,75.6,3,3,1.1,limestone);
    monument(97.1,75.6,1.1);
    wall(97.1,75.6,1.28,1.28,3.1,null,1.1);
  }
  function lowBlock(x,z,w,l,floors,color,accent=teal,name='Bacolod shops',yaw=0,gap=0){
    const t=frame(world,x,0,z,yaw),h=floors*3.8+.8;
    color=finish(color,mat.masonry);
    const local=(u,v)=>{
      const [x,,z]=point(t,u,0,v);
      return {x,z};
    };
    function solid(u,v,width,depth,height,tint,y=0){
      const p=local(u,v);
      wall(p.x,p.z,width,depth,height,tint,y,yaw);
    }
    const entries=[],width=3.8;
    box(t,0,.018,0,w,.04,l,finish(0xd8c8ab,mat.slab));
    for(const s of [-1,1]){
      const v=s*(l/2-.18);
      solid(s*(w/2-.18),0,.36,l,3.8,color);
      for(const dir of [-1,1]){
        const span=(w-width)/2-dir*gap,u=gap+dir*(width+span)/2;
        solid(u,v,span,.36,3.8,color);
        box(t,u,1.9,v+s*.2,span*.78,1.55,.1,glazing);
        const panes=Math.ceil(span*.78/2.1);
        for(let j=1;j<panes;j++)box(t,u+(j/panes-.5)*span*.78,1.9,v+s*.26,.09,1.55,.11,iron);
        box(t,u,1.06,v+s*.24,span*.81,.14,.2,limestone);
      }
      solid(gap,v,width,.36,1,color,2.8);
      entries.push({...local(gap,s*l/2),yaw,width,height:2.8});
      box(t,gap,3.1,s*(l/2+.55),Math.min(w,8),.24,1.6,accent);
      box(t,gap,2.92,v,2.25,.12,.62,0x1ffdf9a);
      for(const a of [-1,1])box(t,gap+a*2.02,1.4,v,.2,2.8,.5,accent);
      if(l>7){
        const u=s*w*.31,bay=Math.min(5,w*.23);
        solid(u,s*l*.23,bay,1.05,1.05,wood);
        box(t,u,1.08,s*l*.23,bay+.17,.13,1.2,limestone);
        for(let j=-1;j<=1;j++)box(t,u+j*bay*.28,1.34,s*l*.23,bay*.2,.4,.56,[0xb74220,0xf5af27,0x368367][j+1]);
      }
    }
    if(w>50)for(let u=-w/2+8;u<w/2;u+=12)if(abs(u)>4)for(const s of [-1,1]){
      solid(u,s*l*.28,1,1,3.8,accent);
      solid(u,s*l*.17,6,1.2,1.1,wood);
    }
    solid(0,0,w,l,h-3.8,color,3.8);
    for(let f=1;f<floors;f++){
      box(t,0,f*3.8+2,0,w+.2,1.55,l+.2,glazing);
      box(t,0,f*3.8+1.18,0,w+.44,.12,l+.44,trimStone);
    }
    if(floors>1)for(const s of [-1,1]){
      for(let u=-w/2+.4;u<w/2;u+=3.8)box(t,u,1.9+h/2,s*(l/2+.11),.29,h-3.8,.31,color);
      for(let v=-l/2+.4;v<l/2;v+=4.5)box(t,s*(w/2+.11),1.9+h/2,v,.32,h-3.8,.3,color);
    }
    if(w>13&&w<50&&name!=='Provincial Capitol'&&name!=='Bacolod City Government Center')rooftop(t,w,h+.4,l);
    box(t,0,h+.2,0,w+.6,.4,l+.6,trimStone);
    box(t,0,3.8,0,w+.6,.26,l+.6,accent);
    if(!['Bacolod shops','Lacson · Shops','Reclamation shops'].includes(name)&&!yaw){
      const s=z<-70||z===-10||z===-60?1:-1;
      shopSign(frame(t,0,4.43,s*(l/2+.46),s>0?0:Math.PI),name.replace(' · ','  '),Math.min(w-1,14));
      if(w>=40)for(const sign of [-1,1]){
        for(let u=7;u<w/2-3;u+=6){
          const bay=sign*u;
          box(t,bay,1.58,s*(l/2+.08),.35,3.16,.48,limestone);
          box(t,bay,3.25,s*(l/2+.94),5.94,.28,2.05,accent);
          for(let j=-2;j<=2;j++)box(t,bay+j*1.15,3.14,s*(l/2+1.94),.55,.36,.19,limestone);
        }
      }
    }
    registerBuilding({id:`block-${x.toFixed(0)}-${z.toFixed(0)}`,name,x,z,w,l,yaw,kind:'arcade',floors,floorHeight:3.8,
      doors:entries,ramps:[],slabs:[],lootSpots:[{...local(w*.26,0),y:0,kind:choose(['rifle','shotgun','grenade','medkit'])}]});
  }
  function capitolHub(){
    // Capitol Park and Lagoon (OSM 317092395 / 54069480), clipped west of Lacson St.
    surface(sites.capitolPark,.018,0x718646);
    box(world,169,.18,-362.2,18.8,.5,33,trimStone);
    box(world,169,.32,-362.2,17.2,.3,31.2,finish(0x208699,mat.water));
    wall(169,-362.2,18.8,33,.85);
    for(const z of [-381,-343.5]){
      wall(169,z,3.4,3.4,1.2,limestone);
      monument(169,z,1.2);
    }
    // Provincial Capitol of Occidental Negros (OSM 317092375) facing east across the lagoon.
    lowBlock(126,-361,35,11.5,3,limestone,teal,'Provincial Capitol',Math.PI/2,1.9);
    box(world,126,13.2,-361,12.4,1.5,35.8,0x236e8c);
    for(let z=-374;z<=-348;z+=4.3){
      wall(132.1,z,.9,.9,9.6);
      barrel(world,132.1,6.5,z,.45,9.6,limestone,12);
    }
    box(world,132.5,11.6,-361,1.6,.9,16,trimStone);
    face([133.2,12,-368.5],[133.2,12,-353.5],[133.2,14.8,-361],limestone,null,true);
    // Ayala Malls Capitol Central (OSM 53417515).
    lowBlock(10,-360,144,40,3,0xe9e1cf,0x2e7f9c,'Ayala Malls Capitol Central');
    box(world,10,13.5,-360,110,2.2,26,0x8aa2ad);
    // Lacson St storefronts and palms along the east side of the strip.
    for(let z=-395;z<=125;z+=44){
      if(Math.abs(z+187)<22||Math.abs(z+55)<22||Math.abs(z-81)<22)continue;
      lowBlock(228,z,26,20,2+(Math.abs(z)%3),choose([0xe5bf90,0x81baba,0xf4bc79,0xc9996a,0xe0af78]),choose([0xac3c23,teal,0x247764,0xe99823]),'Lacson · Shops',Math.PI/2);
      palm(211,0,z+14,9,true);
    }
  }
  function oldCityHallHub(){
    // Old Bacolod City Hall (OSM 159447283) south of Gonzaga St — enterable ground floor.
    buildShop(sites.oldCityHall);
    for(const x of [-74,-67,-53,-46]){
      wall(x,128.3,.7,.6,9.5);
      bevelBox(world,x,4.75,128.3,.7,9.5,.6,trimStone,.06);
    }
    box(world,-60,10.5,127.6,12,1.1,1.8,trimStone);
  }
  function ngcHub(){
    // NGC Park (OSM 317079242), circular fountain (100236640), and main façade.
    surface(sites.ngcPark,.018,0x718646);
    const fx=868.5,fz=132.1;
    barrel(world,fx,.35,fz,6.9,.7,trimStone,24);
    barrel(world,fx,.72,fz,6.4,.2,0x22adc0,24);
    for(const [w,l] of [[13.2,5.6],[10.4,10.4],[5.6,13.2]])wall(fx,fz,w,l,.85);
    barrel(world,fx,2.4,fz,.75,3.4,limestone,16);
    dome(world,fx,3.95,fz,1.3,.9,1.3,0xd6f6f7,14,4);
    // Bacolod City Government Center facing west across the fountain (exact OBBs matching -.16 rad).
    const yaw=-.16,t=frame(world,909,0,136,yaw);
    lowBlock(909,136,37,15,3,0xf7f2e7,trimStone,'Bacolod City Government Center',yaw+Math.PI/2,1.875);
    box(t,0,13.2,0,15,1.4,37,0xf7f2e7);
    for(let z=-15;z<=15;z+=3.75){
      const cp=point(t,-8.1,0,z);
      wall(cp[0],cp[2],.8,.8,11.2,null,0,yaw);
      barrel(t,-8.1,6.8,z,.4,13.6,limestone,12);
    }
    for(const y of [4.8,9.2,13.8])box(t,-7.8,y,0,2.2,.45,38,trimStone);
    box(t,0,14.8,0,16.5,2.2,39,0xf1e3c4);
    face(point(t,-8.4,15.9,-10),point(t,-8.4,15.9,10),point(t,-8.4,19.4,0),limestone,null,true);
    barrel(t,0,18.2,0,3.8,4.6,0xf1e3c4,16);
    dome(t,0,20.5,0,4,2.6,4,0x215471,16,6);
    barrel(t,0,23.5,0,.22,2.4,bronze,10);
    for(const z of [118,150])palm(886,0,z,10,true);
  }
  function corridor(){
    // Lightweight boulevard blocks between the Plaza, Lacson, Burgos and Carlos Hilado.
    for(const [x,z,w,l,f] of sites.boulevardBlocks)lowBlock(x,z,w,l,f,choose([0xdccbb2,0xc5b09a,0x9fb2ba,0xe2c79d]));
    for(const [x,z] of sites.boulevardPalms)palm(x,0,z,9,true);
    for(const [name,x,z,w,l,f,accent] of sites.outerBlocks)lowBlock(x,z,w,l,f,choose([0xe5bf90,0x81baba,0xe9e1cf]),accent,name);
    for(let z=-620;z<520;z+=64){
      box(world,-561,-.33,z,162,.28,66,finish(0x287e93,mat.water));
      wall(-478,z,.6,64,.74,trimStone);
      box(world,-468,0,z,19,.08,64,0xd4c0a1);
      for(let j=-2;j<=2;j++){
        box(world,-504-j*6,-.16,z+j*9,1,.03,8,0x7fbfbf);
        box(world,-467,.05,z+j*10,19,.035,.18,trimStone);
      }
      for(const x of [-462,-405])if(!buildings.some(b=>abs(x-b.x)<b.w/2+2&&abs(z+4-b.z)<b.l/2+2))palm(x,0,z+4,9,true);
    }
    for(const [z,color] of sites.boats){
      box(world,-502,.85,z,9,2.4,33,color);
      box(world,-502,2.1,z,9.3,.33,33.5,limestone);
      box(world,-502,4,z-4,7,3.8,17,limestone);
      box(world,-502,5.3,z-4,7.2,.85,17.2,teal);
      box(world,-502,6,z-4,7.5,.2,18,limestone);
      barrel(world,-502,7,z,.18,5,iron);
      for(const a of [-1,1])beam([-502,8,z],[-502+a*3,6,z-5],.12,.12,iron);
    }
    for(const [x,z] of sites.planters){
      palm(x,0,z,8,true);
      wall(x,z,2.4,2.4,.54);
      bevelBox(world,x,.27,z,2.4,.54,2.4,trimStone,.05);
      bevelBox(world,x,.52,z,2.52,.1,2.52,limestone,.03);
      box(world,x,.56,z,2.04,.06,2.04,finish(0x4a3a26,mat.turf));
      for(let i=0;i<8;i++){
        const a=i*TAU/8+x*.2,ca=cos(a),sa=sin(a),col=finish(i&1?0x3d692d:0x537f34,mat.leaf);
        const n=unit([ca*.32,.95,sa*.32]);
        const b0=[x+.36*ca-.09*sa,.59,z+.36*sa+.09*ca];
        const b1=[x+.36*ca+.09*sa,.59,z+.36*sa-.09*ca];
        const m0=[x+.74*ca-.13*sa,.88+(i&1)*.08,z+.74*sa+.13*ca];
        const m1=[x+.74*ca+.13*sa,.88+(i&1)*.08,z+.74*sa-.13*ca];
        const tip=[x+1.06*ca,.69+(i&1)*.1,z+1.06*sa];
        face(b1,b0,m0,col,m1,true,[n,n,n,n]);
        face(m1,m0,tip,col,null,true,[n,n,n]);
      }
    }
    for(const [x,z] of sites.streetLights){
      lamps.push({x,z,y:5});
      wall(x,z,.2,.2,5,iron);
      box(world,x,5,z,.8,.28,.8,0x1ffe3ab);
      box(world,x,5.2,z,1,.13,1,teal);
    }
  }
  function tree(x,z){
    const h=rand(6.2,10.1);
    shadeSites.push([x,0,z,2.58,2.43]);
    wall(x,z,.84,.84,h);
    const leanX=sin(x*.37)*.22,leanZ=cos(z*.29)*.22;
    const p0=[x,0,z],p1=[x+leanX*.35,h*.34,z+leanZ*.35],p2=[x+leanX*.8,h*.66,z+leanZ*.8],p3=[x+leanX,h*.98,z+leanZ];
    tube(p0,p1,.76,.46,0x4c3629,7,false);
    tube(p1,p2,.46,.34,0x594132,7,false);
    tube(p2,p3,.34,.2,0x634632,7,false);
    for(let r=0;r<3;r++){
      const ra=r*TAU/3+x*.4;
      tube([x+.16*cos(ra),h*.14,z+.16*sin(ra)],[x+.88*cos(ra),-.03,z+.88*sin(ra)],.22,.08,0x4a3427,5,false);
    }
    const pad=(ft,rx,ry,rz,col,sides,main)=>{
      loft(ft,main?[
        [-ry*.58,0,0],
        [-ry*.36,rx*.84,rz*.84],
        [-ry*.02,rx*1.02,rz*1.02],
        [ry*.42,rx*.78,rz*.78],
        [ry*.76,0,0]
      ]:[
        [-ry*.54,0,0],
        [-ry*.14,rx,rz],
        [ry*.38,rx*.78,rz*.78],
        [ry*.70,0,0]
      ],col,sides,false);
    };
    for(let i=0;i<4;i++){
      const a=i*2.4+x,r=i?2.56:0;
      const tip=[x+leanX+r*cos(a),h+(i?.25:2.15),z+leanZ+r*sin(a)];
      if(i){
        const fork=[x+leanX*.65,h*.54,z+leanZ*.65];
        const mid=[fork[0]+(tip[0]-fork[0])*.52,fork[1]+(tip[1]-fork[1])*.62,fork[2]+(tip[2]-fork[2])*.52];
        tube(fork,mid,.24,.16,0x5c4230,5,false);
        tube(mid,tip,.16,.09,0x634632,5,false);
        const ta=a+.65;
        tube(mid,[tip[0]+1.35*cos(ta),tip[1]-.25,tip[2]+1.35*sin(ta)],.11,.05,0x634632,4,false);
      }
      const w=rand(3.3,4.65),height=rand(2.2,3.55),l=rand(3.2,4.6);
      const green=choose([0x395d31,0x2e593b,0x527237,0x637d39,0x25543c]);
      const mainFt=frame(world,...tip,a*.3,.08*sin(a),-.08*cos(a));
      pad(mainFt,w*.88,height*.92,l*.88,tintLeaf(green,i?0:10),10,true);
      for(let k=0;k<3;k++){
        const angle=a+k*2.1+.45,b=k===1?.58:.48;
        const crown=frame(world,tip[0]+w*.68*cos(angle),tip[1]+height*(k*.24-.26),tip[2]+l*.68*sin(angle),angle,.14*sin(angle),-.14*cos(angle));
        pad(crown,w*b,height*.7,l*b,tintLeaf(green,k===0?-16:k===1?14:4),8,false);
      }
    }
    for(let i=0;i<5;i++)tuft(x+sin(i*2.4)*.61,.012,z+cos(i*2.4)*.61,rand(.24,.5));
  }
  function gardens(){
    for(const [x,z] of sites.trees)tree(x,z);
    for(const [x,z,h] of sites.palms)palm(x,0,z,h,true);
    for(const [x,z,w,l] of sites.gardenWalls){
      shadeSites.push([x,0,z,w*.7+.6,l*.7+.6,0,.58]);
      wall(x,z,w,l,1.09,finish(0xbfa686,mat.stone));
      wall(x,z,w+.11,l+.11,.12,null,1.03);
      bevelBox(world,x,1.09,z,w+.11,.12,l+.11,limestone,.035);
      box(world,x,.127,z,w+.055,.233,l+.055,trimStone);
      // Keep the flower beds low and deterministic: dressing must not consume the mission seed.
      const border=frame(world,x,0,z,w>l?0:TAU/4);
      const length=Math.max(w,l);
      for(const s of [-1,1]){
        for(let i=0;i<7;i++){
          const u=(i-3)*length*.12;
          const plant=frame(border,u,.025,s*.49,i*2.4);
          for(let k=0;k<4;k++){
            const leaf=frame(plant,0,0,0,k*TAU/4);
            const h=.31+.1*sin(i*7+k*4);
            face(point(leaf,0,0,0),point(leaf,-.125,h,.17),point(leaf,0,h+.06,.42),
              finish(k%2?0x5f853e:0x346c44,mat.leaf),point(leaf,.125,h,.17),true);
          }
          if(i%2===0)dome(plant,0,.35,0,.155,.16,.155,(i+x)%3?0xe65536:0xffbd3a,5,1);
        }
      }
      for(const s of [-1,1]){
        const px=x+s*(w-.6)*.39,pz=z+s*(l-.6)*.39;
        wall(px,pz,.76,.75,1.19);
        bevelBox(world,px,.595,pz,.76,1.19,.75,trimStone,.055);
      }
    }
    for(const [x,z] of sites.parkLights){
      lamps.push({x,z,y:4.62});
      wall(x,z,.21,.21,4.48,iron);
      barrel(world,x,.52,z,.22,1.05,iron,10);
      dome(world,x,4.62,z,.31,.39,.31,0x1ffe097,12,5,true);
      barrel(world,x,4.98,z,.29,.14,teal,10);
      tube([x,5.03,z],[x,5.38,z],.39,.045,iron,8);
      for(const y of [1.09,4.25])tube([x,y-.055,z],[x,y+.055,z],.24,.24,bronze,6,false);
      for(const s of [-1,1])box(world,x+s*.28,4.62,z,.051,.76,.061,iron);
      const u=x+(x<0?2.5:-2.5);
      wall(u,z,3.14,.67,.55,limestone);
      bevelBox(world,u,.55,z,3.27,.12,.81,wood,.03);
      bevelBox(world,u,.86,z+(z<0?-.32:.32),3.28,.52,.12,wood,.03);
      for(const y of [.8,.98])box(world,u,y,z+(z<0?-.32:.32),3.28,.024,.14,iron);
      for(const s of [-1,1])box(world,u+s*1.47,.64,z,.1,.87,.79,iron);
    }
  }
  function memorial(x,z){
    const t=frame(world,x,0,z,z>0?0:Math.PI),patina=finish(0x547168,mat.metal);
    wall(x,z,2.6,2.6,1.35,trimStone);
    wall(x,z,1.3,1.3,2.6,limestone,1.35);
    for(const [y,w] of [[.17,2.68],[1.29,2.69],[1.51,1.65],[3.71,1.48],[3.92,1.72]])
      bevelBox(t,0,y,0,w,.18,w,limestone,.035);
    box(t,0,2.61,.68,.96,1.32,.08,bronze);
    box(t,0,2.61,.74,.87,1.22,.05,patina);
    for(let i=0;i<5;i++)box(t,0,2.37+i*.1,.774,i===4?.44:.59,.034,.02,0xe7c083);
    dome(t,0,3.02,.79,.13,.13,.04,bronze,8,3,true);
    // Cast portrait bust, with a folded collar and swept hair.
    loft(t,[[4,.46,.31],[4.3,.63,.29],[4.51,.51,.28],[4.65,.19,.17],[4.89,.16,.14]],patina,12);
    loft(t,[[4.73,.11,.1,.11],[4.9,.24,.22,.04],[5.15,.26,.23],[5.31,.19,.17],[5.36,0,0]],patina,12);
    dome(t,0,5.21,-.04,.277,.21,.26,finish(0x354b43,mat.metal),10,4);
    stone(t,0,4.98,.25,.054,.1,.064,patina);
    for(const s of [-1,1]){
      dome(t,s*.244,5,0,.044,.083,.056,patina,6,3,true);
      box(t,s*.101,5.073,.218,.118,.037,.045,iron);
      face(point(t,0,4.08,.34),point(t,s*.36,4.51,.28),point(t,s*.18,4.68,.19),bronze,null,true);
    }
  }
  function plazaCore() {
    bandstand();
    entrance();
    for(const [x,z] of fountains)fountain(x,z);
    for(const [x,z] of sites.statues)memorial(x,z);
  }
  function plazaCover(){
    gardens();
    for(const args of sites.towers)tower(...args);
    for(const args of sites.jeepneys)jeepney(...args);
    for(const args of sites.crates)crates(...args);
  }
  function tuft(x,y,z,h) {
    for(let j=0;j<9;j++){
      const u=x+rand(-h,h)*.5,v=z+rand(-h,h)*.5;
      const sway=rand(-.37,.37)*h,bh=rand(.45,1.3)*h,col=choose([0x99973d,0x808531,0xb8ab46,0x63702f]);
      const a=j*2.4+x*.7+z*.3,ca=cos(a),sa=sin(a),bw=h*.11;
      const n=unit([-ca*.35,.92,-sa*.35]);
      face([u+sa*bw,y,v-ca*bw],[u-sa*bw,y,v+ca*bw],[u+ca*(.2*h)-sa*sway*.5,y+bh,v+sa*(.2*h)+ca*sway*.5],col,null,true,[n,n,n]);
    }
  }
  function lookout() {
    const x=plaza.x,z=plaza.z+27;
    box(world,x,6.5,z-1,13,3,5,0x967557);
    for(let i=0;i<48;i++){
      const u=rand(-6,6);
      stone(world,x+u,7.89,z-rand(2.5,3.7),rand(.35,1),rand(.16,.41),.72,choose([0x735239,0x504439,0x79583c]),6);
      tuft(x+u,8,z-rand(2,3.2),rand(.24,.69)*(u>-.65&&u<2.25?.45:1));
    }
    palm(x+4.6,6,z-6,7);palm(x-4.7,7,z-5,7.9);
    for(let i=0;i<70;i++) {
      const u=rand(-4,4);
      if(abs(u)>1.35)tuft(x+u,7.99,z-rand(.3,3),rand(.32,1.08)*(u>0&&u<2.25?.52:1));
    }
  }

  // Keep registration and seeded decoration order stable across startup yields.
  const terrainPasses=[paving,plazaCore,city,plazaCover,capitolHub,oldCityHallHub,ngcHub,corridor];
  return {terrainPasses,bannerLetters,lookout,jeepney,bandstandFloor,onGrass};
})();
