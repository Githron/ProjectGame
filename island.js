'use strict';
const blocks=[],towers=[],buildings=[];
// © OpenStreetMap contributors (ODbL https://www.openstreetmap.org/copyright).
// Plaza 1:1 east/south of 10.6693668, 122.9464208 rotated -22.5°; outer hubs compressed 1:3.
const field={left:-112,right:108,top:-82,bottom:80};
const cityBounds={left:-190,right:970,top:-435,bottom:235};
const plaza={x:8,z:2.6},gate={x:14,z:58.5},spawn={x:gate.x,z:78.5};
const carSpawn={x:24,z:75.5,yaw:Math.PI/2};
const districts=[
  {name:'Bacolod Public Plaza',label:'P',x:8,z:2.6,r:92},
  {name:'Araneta Ave · Downtown',label:'D',x:12,z:128,r:52},
  {name:'Bacolod Central Market',label:'M',x:148,z:141,r:56},
  {name:'San Sebastian Cathedral',label:'C',x:28.5,z:-129,r:42},
  {name:'Capitol Park & Lagoon · Lacson St',label:'L',x:169,z:-362,r:82},
  {name:'Old Bacolod City Hall',label:'H',x:-60,z:135,r:42},
  {name:'Bacolod City Government Center',label:'NGC',x:880,z:134,r:84}
];
const park=[[-91.4,58.2],[-69,-56.5],[87.2,-56.4],[86.5,53.1],[78,61.7],[75.3,62.6],[28.2,61.9]];
const stage=[[4.4,6.4],[3,3.9],[3.2,.9],[5.5,-1.8],[8.5,-2.4],[11.7,-.8],[13.1,2.6],[12.2,5.6],[9.4,7.6],[6.7,7.6]];
const tiles=[[-46.9,8],[-47.6,16.6],[-33.4,17.1],[-22.8,14.8],[-8.8,16.2],[4.4,14.9],
  [12.4,20.8],[39.9,18.2],[52.9,15.4],[58.8,4.1],[53,-5.5],[41.3,-6.5],[36.1,-13.1],
  [20.8,-12.1],[11.2,-10.3],[-22.6,-12.5],[-32.9,-6.9],[-45.1,-5.9],[-47.4,-.1]];
const fountains=[[-22.9,31.8],[42.5,35.3],[-19.9,-32.5],[52.6,-30.1]];
const streets=[
  [[-71.9,-71.4],[-25.9,-69.5],[-.5,-68.3],[28.4,-67.1],[99.7,-65.4],[148.9,-59.6],[201.6,-54.6],[302.6,-48.4],[381.4,-42.6],[493,-29.7]], // Rizal
  [[111.5,-391.5],[111.2,-331.9],[109,-189],[102,-100.1],[99.7,-65.4],[99.9,-43.3],[99.1,-12.8],[99.1,2.5],[97.3,55.9],[95.3,62.1],[92.8,65.4],[88.5,70.2],[80.8,75.4]], // Gatuslao
  [[-107.1,66.6],[-83.6,69.7],[-16.3,72.6],[-4.3,73.3],[7.4,73.4],[77,75.3],[80.8,75.4],[109.6,81.8],[201.8,80.7],[302.6,82.4],[492,82.7],[591.6,83],[646.2,105.1],[705,148],[764,195]], // Gonzaga
  [[-124.1,132.5],[-107.1,66.6],[-100.1,44],[-88.7,-3.3],[-84.7,-19.6],[-80.2,-39.6],[-76.6,-54.8],[-71.9,-71.4],[-55.7,-142.4]], // San Juan
  [[-4.3,73.3],[-15.3,197.3]],[[99.1,-12.8],[189.8,-9.6]],[[-71.9,-71.4],[-135,-73]],
  [[80.8,75.4],[88.6,77],[96,81.8],[100.4,86.7],[104.3,96.7],[103.3,160]],
  [[97.3,55.9],[101.3,67.2],[105.2,76.7],[112.7,85.5],[190,84]],
  [[198.8,-428],[199.1,-392.4],[199.4,-332.6],[200.6,-187.1],[201.6,-54.6],[201.8,80.7],[203.5,198]], // Lacson
  [[-120,-189.7],[109,-189],[200.6,-187.1],[358,-184.8],[495.5,-182.6],[702.9,-178.2],[861.9,-175.5]], // Burgos & Ext
  [[-115,-389.7],[111.5,-391.5],[199.1,-392.4]], // North Capitol
  [[-112,-331.3],[111.2,-331.9],[199.4,-332.6]], // South Capitol
  [[542.3,-133.5],[706.8,-123.6],[860.8,-126]], // Upper East Ave
  [[864.3,-333.8],[861.9,-175.5],[860.7,-120.1],[853.6,-7],[844.3,106.8],[844.6,120.6],[858.4,154.4],[875.9,192.5]], // Carlos Hilado Hwy
  [[845.3,101.9],[886,108.6],[928.2,115.6],[957.1,120.5]], // NGC north loop
  [[858.4,154.4],[878.3,156.1],[910.9,162.1],[947.9,167.3]] // NGC south loop
];
const ash=0x3a4444,wood=0x81492f,iron=0x39474b,black=0x141c23;
const limestone=0xf1e3c4,trimStone=0xb6a485,teal=0x215471,bronze=0xaf6529;
let seed=1987;
function random() {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
}
function rand(a,b) {return mix(a,b,random());}
function choose(list) {return list[Math.floor(list.length*random())];}
function wall(x,z,w,l,h,color,y=0) {
  blocks.push({x,z,w,l,h:h+y,y,x0:x-w/2,x1:x+w/2,z0:z-l/2,z1:z+l/2});
  if(color)box(world,x,y+h/2,z,w,h,l,color);
}
function jeepney(x,z,color,turn=0) {
  const t=frame(world,x,0,z,turn*Math.PI/2);
  wall(x,z,turn?3:7,turn?7:3,2.68);
  const chrome=0xb2c5c3;
  box(t,0,.94,0,7,1.14,2.94,color);
  box(t,-.62,1.94,0,5.76,1.02,2.86,0x223c48);
  box(t,-.62,2.56,0,5.99,.22,3.04,chrome);
  box(t,-.62,2.67,0,5.6,.12,2.74,color);
  box(t,3.53,1,0,.1,.73,1.25,iron);
  for(let i=-4;i<=4;i++)box(t,3.61,1,i*.14,.08,.7,.055,chrome);
  box(t,3.59,.46,0,.27,.19,3.07,chrome);
  for(const a of [-1,1]) {
    for(let j=0;j<=5;j++)box(t,-3.42+j*1.12,1.96,1.43*a,.11,.99,.11,chrome);
    for(const y of [1.12,1.43,2.39])box(t,-.62,y,a*1.48,5.8,.088,.06,y===1.12?0xffcf37:chrome);
    box(t,3.54,1.14,a,.08,.34,.51,0x1ffdc88);
    for(const u of [-2.29,2.4]){
      const axle=v=>point(t,u,.51,a*v);
      tube(axle(1.16),axle(1.56),.52,.52,black,10);
      tube(axle(1.56),axle(1.58),.28,.28,chrome,8);
    }
  }
}
function crates(x,z,stack=1,wide=1) {
  wall(x,z,1.65*wide,1.65,1.64*stack);
  for(let i=0;i<wide;i++)for(let j=0;j<stack;j++) {
    const t=frame(world,x+(i-wide/2+.5)*1.65,j*1.64,z);
    box(t,0,.81,0,1.6,1.6,1.6,0x8f613a);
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
  for(const s of [-1,1]){
    for(const u of [2.35,4.9,7.45]){
      wall(x+s*u,z,.78,.86,5.6,limestone);
      box(t,s*u,.6,0,1.02,1.2,1.04,trimStone);
      for(const y of [1.2,5.25,5.5])box(t,s*u,y,0,1.06,.17,1.09,limestone);
    }
    wall(x+s*8.85,z,2.3,2.7,7.1,limestone);
    for(const y of [.35,4.3,5.8,7.08])box(t,8.85*s,y,0,2.59,.19,2.95,trimStone);
    const peak=point(t,0,9,s*1.1);
    for(const k of [-1,1]){
      const end=point(t,k*7.9,7.26,s*1.1);
      face(end,peak,point(t,0,7.2,s*1.1),limestone,null,true);
      beam(peak,end,.22,.26,trimStone);
    }
    stone(t,0,7.96,s*1.19,.55,.55,.1,teal,10);
    stone(t,0,7.96,s*1.27,.34,.34,.1,0xf3b53a,8);
  }
  wall(x,z,16,2.2,1.72,limestone,5.54);
  for(const y of [5.61,7.23])box(t,0,y,0,16.55,.22,2.5,trimStone);
  for(const s of [-1,1])box(t,0,6.42,s*1.12,15.42,1.32,.09,0x1183646);
}
// Bake the local poster type into the mesh so both renderers can occlude it.
function bannerLetters(){
  const c=document.createElement('canvas');
  c.width=550;c.height=44;
  const ctx=c.getContext('2d'),text='BACOLOD PUBLIC PLAZA';
  ctx.font='40px Anton, sans-serif';
  ctx.fillText(text,0,40);
  const alpha=ctx.getImageData(0,0,c.width,c.height).data;
  const width=ctx.measureText(text).width,split=ctx.measureText('BACOLOD ').width;
  for(const s of [-1,1]){
    const p=(x,y)=>[gate.x+s*(x/width-.5)*12,7.05-y*.028,gate.z+s*1.19];
    for(let y=0;y<c.height;y++){
      let start=-1;
      for(let x=0;x<c.width;x++){
        if(alpha[(y*c.width+x)*4+3]>110){
          if(start<0)start=x;
        }else if(start>=0){
          face(p(start,y),p(start,y+1),p(x,y+1),x>split?0x1fff3d6:0x1ffc43a,p(x,y));
          start=-1;
        }
      }
    }
  }
}
function palm(x,y,z,h,inside=false) {
  const t=frame(world,x,y,z,random()*TAU);
  const p=(a,b,c)=>point(t,a*h,b*h,c*h);
  if(inside) wall(x,z,.62,.62,h);
  let last=p(0,0,0);
  for(let i=1;i<=8;i++) {
    const v=i/8,q=p(.13*v*v,v,0);
    tube(last,q,(.038-.017*v)*h,(.033-.017*v)*h,i<3?0x67412a:0x936039,7,false);
    last=q;
  }
  for(let k=0;k<17;k++) {
    const a=k*2.4;
    const size=rand(.38,.64),lift=rand(.07,.5);
    const green=choose([0x4d772b,0x3d6d33,0x577f34,0x849932,0x29583c]);
    const d=(v,w,down=0)=>p(.13+v*size*cos(a)-w*sin(a),1+lift*v-.27*v*v-down,v*size*sin(a)+w*cos(a));
    for(let j=0;j<6;j++) {
      const v=j/6, width=.068*sin((v+.1)*Math.PI);
      for(const sign of [-1,1]) {
        const end=j===5?d(1.08,0):d(v+.25,sign*width,.043);
        face(d(v,0),d(v+.18,0),end,green,d(v+.083,sign*width,.034),true);
      }
    }
  }
}
// Split at polygon vertices, then at tile boundaries. Both renderers see
// the same concave edges without a texture, map service or stencil pass.
function surface(outline,y,color,checker=false){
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
        const c=checker&&(x/2+Math.floor(mid/2))%2?0x666c71:color;
        face(p(x,a),p(x,b),p(x+step,b),c,p(x+step,a));
      }
    }
  }
}
function paving(){
  for(let x=-200;x<1060;x+=96)for(let z=-480;z<260;z+=96){
    box(world,x+48,-.56,z+48,96,1,96,0xbaac95);
  }
  for(const [i,street] of streets.entries()){
    for(let j=1;j<street.length;j++){
      const [ax,az]=street[j-1],[bx,bz]=street[j];
      const total=hypot(bx-ax,bz-az),parts=Math.max(1,Math.ceil(total/52));
      const width=i<4||i===9||i===10||i===13||i===14?13:8.5;
      for(let k=0;k<parts;k++){
        const x=mix(ax,bx,k/parts),z=mix(az,bz,k/parts);
        const u=mix(ax,bx,(k+1)/parts),v=mix(az,bz,(k+1)/parts);
        const t=frame(world,(x+u)/2,0,(z+v)/2,Math.atan2(v-z,u-x));
        const length=hypot(u-x,v-z);
        box(t,0,-.05,0,length+2.2,.06,width,0x515761);
        for(const s of [-1,1])box(t,0,-.016,s*(width/2-.35),length,.01,.15,limestone);
        for(let d=2;d<length-1;d+=5.5)box(t,d-length/2,-.016,0,2.35,.01,.19,0xf8c161);
      }
    }
  }
  for(const [x,z,a] of [[14,73.6,.026],[-83.6,69.7,.07],[28.4,-67.1,.031],[99,-12.8,1.58],[-88.7,-3.3,1.8]]){
    const t=frame(world,x,0,z,a);
    for(let i=-6;i<=6;i++)box(t,0,-.009,i*.9,4,.012,.46,0xe0d8ba);
  }
  surface(park,0,0xc6b799);
  // OSM woods 507868030–32/34. The gaps form the garden paths.
  for(const grove of [
    [[-22.2,58],[-28.6,60],[-44.7,60],[-53.1,55.8],[-72.8,58],[-84.9,57.1],[-86.5,43.9],[-85.1,33.9],[-79.8,22],[-76.8,8.6],[-69.5,2.4],[-59.3,15.1],[-47.6,16.6],[-33.4,17.1],[-22.8,14.8],[-8.8,16.2],[4.4,14.9],[12.4,20.8],[12.7,28.6],[9,36.3],[10.5,45.7],[9.3,54.5],[1,56],[-24,52.2]],
    [[11.2,-10.3],[20.8,-12.1],[36.1,-13.1],[38.2,-22.2],[32.1,-24.6],[31.2,-30],[39,-37.4],[46.8,-31],[66.4,-28.4],[81.4,-24.4],[84.3,-31.9],[83.6,-41],[67,-48.8],[55.4,-52.8],[40.2,-48.5],[34.5,-45],[25.7,-50.7],[8.1,-47.3],[7.4,-35.5],[10.2,-29.5]],
    [[-55.6,7.1],[-46.9,8],[-47.4,-.1],[-54.8,.4],[-45.1,-5.9],[-32.9,-6.9],[-22.6,-12.5],[-16.7,-18.6],[-14.4,-27.7],[-2.3,-30.9],[3.9,-40.6],[-12,-49],[-25.4,-53.2],[-69,-56.4],[-78.6,-7]],
    [[35.6,34.6],[26.3,33.4],[18.4,37],[17.7,43.3],[19.1,51.5],[9.3,54.5],[28.2,61.9],[35.9,58.5],[55.6,60.6],[70.1,60],[86.5,53.1],[83.7,32.6],[86.1,10.3],[85.2,-10.5],[77.3,-17.8],[65.8,-22],[45.6,-21.2],[41.3,-6.5],[53,-5.5],[58.8,4.1],[52.9,15.4],[39.9,18.2],[39.6,27.8],[50.7,37.3],[45.8,46.3],[36.8,45.1]]
  ])surface(grove,.012,0x718646);
  for(const [x,z] of fountains)barrel(world,x,0,z,7.4,.054,0xc2ad87,24);
  surface(tiles,.035,0xe2d9c4,true);
  // Western service drive and the southern approach.
  box(frame(world,-70,.018,-.6,.145),0,0,0,37,.025,5.6,0xad9e87);
  box(world,gate.x,.02,39.9,6,.025,40,0xd0b694);
}
function bandstand(){
  const {x,z}=plaza,peak=[x,9.38,z];
  const corner=(i,y,r=1)=>{
    const [u,v]=stage[i%stage.length];
    return [mix(x,u,r),y,mix(z,v,r)];
  };
  wall(x,z,9.8,5,1.08);
  wall(x,z,6.1,9.6,1.08);
  wall(x,z,10,10,1.06,null,5.91);
  for(let i=0;i<stage.length;i++){
    const [u,,v]=corner(i,0,.92);
    wall(u,v,.52,.52,6);
    barrel(world,u,3.49,v,.29,5.12,limestone);
    for(const y of [1.39,5.75])barrel(world,u,y,v,.45,.52,limestone);
    for(const [y,h,r,c] of [[0,1,1,trimStone],[1,.15,1.035,limestone],[5.9,1,1.16,limestone]]){
      face(corner(i,y,r),corner(i+1,y,r),corner(i+1,y+h,r),c,corner(i,y+h,r),true);
      face(corner(i,y+h,r),corner(i+1,y+h,r),[x,y+h,z],c,null,true);
    }
    face(corner(i,5.9,1.16),corner(i+1,5.9,1.16),[x,5.9,z],limestone);
    for(const y of [5.95,6.82,7.04])beam(corner(i,y,1.17),corner(i+1,y,1.17),.22,.2,y===6.82?trimStone:limestone);
    const a=corner(i,7.09,1.1),b=corner(i+1,7.09,1.1);
    face(a,peak,b,i%2?0x236e8c:0x2e7f9c,null,true);
    beam(a,peak,.1,.12,0x163f58);
    if(i%2===0)barrel(world,a[0],7.38,a[2],.095,.91,limestone,6);
  }
  barrel(world,x,9.59,z,.088,.91,bronze);
  stone(world,x,10.1,z,.2,.28,.2,0xffbf41);
  for(const s of [-1,1]){
    for(let i=0;i<5;i++)box(world,x+s*(5.93-i*.28),.12+i*.21,z,.3,.25,3.46,limestone);
    wall(x+5.45*s,z,1.6,3.46,.91);
  }
}
function monument(x,z,h){
  const t=frame(world,x,h,z),gold=0xca8332;
  stone(t,0,.24,0,.98,.52,.86,0x84634b);
  for(const s of [-1,1]){
    tube(point(t,.19*s,.55,0),point(t,.25*s,1.55,0),.091,.19,bronze);
    tube(point(t,.25*s,2.09,0),point(t,.69*s,2.7,.13),.15,.079,gold);
  }
  stone(t,0,1.84,0,.44,.65,.32,bronze);
  stone(t,0,2.51,0,.24,.28,.24,gold);
  tube(point(t,0,2.78,0),point(t,0,3.02,0),.28,1.09,gold,12);
}
function fountain(x,z){
  // Three overlapping strips keep the corners of the round basin clear.
  for(const [w,l] of [[9.6,3.6],[7.5,7.5],[3.6,9.6]])wall(x,z,w,l,.85);
  wall(x,z,1.38,1.38,3.12,null,.84);
  barrel(world,x,.37,z,4.83,.69,trimStone,24);
  barrel(world,x,.76,z,4.95,.19,limestone,24);
  barrel(world,x,.86,z,4.52,.056,0x22adc0,24);
  monument(x,z,.9);
  for(let i=0;i<14;i++){
    const t=frame(world,x,0,z,i*TAU/14);
    for(let j=0;j<5;j++){
      const p=k=>point(t,.98+k*.63,3.89-.121*k*k,0);
      beam(p(j),p(j+1),.037,.037,0x1b3f2f4);
    }
    stone(t,4.13,.91,0,.16,.13,.18,0xd6f6f7,4);
  }
}
function cathedral(){
  // Axis-aligned nave so perimeter colliders match the open doors and twin bell towers.
  const cx=28.5,z1=-91.5,l=76,z0=z1-l,w=24,x0=cx-w/2,x1=cx+w/2,h=14,wt=.55;
  const t=frame(world,cx,0,z1),stonework=0x99755a;
  const opening=(x,y,ow,oh,z,open=false)=>{
    for(const s of [-1,1])box(t,x+s*(ow/2+.16),y+oh/2,z,.32,oh,.38,trimStone);
    const edge=a=>point(t,x+(ow/2+.16)*cos(a),y+oh+(ow/2+.16)*sin(a),z);
    for(let i=0;i<8;i++)beam(edge(i*TAU/16),edge((i+1)*TAU/16),.34,.41,trimStone);
    if(!open){
      box(t,x,y+oh*.5,z,ow,oh,.1,0x24252b);
      tube(point(t,x,y+oh,z-.05),point(t,x,y+oh,z+.05),ow/2,ow/2,0x24252b,12);
    }
  };
  box(world,cx,.02,(z0+z1)/2,w-.2,.04,l-.2,0xd8cdb8);
  wallSpan(x0,z1-wt/2,x1,z1-wt/2,0,h,wt,stonework,[{a:cx-2.2,b:cx+2.2,bot:0,top:4.5}],trimStone);
  wallSpan(x0,z0+wt/2,x1,z0+wt/2,0,h,wt,stonework,[{a:cx-1.9,b:cx+1.9,bot:0,top:3.8}],trimStone);
  wallSpan(x0+wt/2,z0,x0+wt/2,z1,0,h,wt,stonework,[{a:-131,b:-127,bot:0,top:3.4},{a:-114,b:-108,bot:2.4,top:6.2}],trimStone);
  wallSpan(x1-wt/2,z0,x1-wt/2,z1,0,h,wt,stonework,[{a:-131,b:-127,bot:0,top:3.4},{a:-114,b:-108,bot:2.4,top:6.2}],trimStone);
  wall(cx,(z0+z1)/2,w+.6,l+.6,.35,stonework,h-.35);
  // Interior pews (wide central aisle at x=cx) and north sanctuary altar.
  for(let z=-106;z>=-146;z-=6.5)for(const s of [-1,1])wall(cx+s*6.2,z,6.8,.75,.82,0x6e432c);
  wall(cx,-160,4.8,1.9,1.15,limestone);
  box(world,cx,1.2,-160,5,.14,2.1,trimStone);
  face(point(t,-9,14,1),point(t,9,14,1),point(t,0,21,1),stonework,null,true);
  for(const s of [-1,1]){
    beam(point(t,s*9,14,1.22),point(t,0,21,1.22),.43,.39,trimStone);
    for(const y of [1,6.6,13.9,18.5])box(t,s*9.4,y,3,6.9,.39,.8,trimStone);
    wall(cx+9.4*s,z1,6.13,6.1,18.34,stonework);
    for(const u of [6.68,12.14])box(t,u*s,9,3.17,.52,18,.46,trimStone);
    for(const y of [0,15.21])opening(s*9.4,y,2.28,y?2:3.5,3.16);
    for(const r of [1.37,1.08])tube(point(t,s*9.4,10.6,3.1),point(t,s*9.4,10.6,3.4-r*.1),r,r,r>1.1?trimStone:black,16);
    barrel(t,9.4*s,21.56,0,2.43,6.22,trimStone);
    opening(9.4*s,19.4,1.82,3.02,2.48);
    barrel(t,9.4*s,24.8,0,2.86,.52,stonework);
    stone(t,9.4*s,25.09,0,2.7,2.91,2.7,0xcca257,10);
    barrel(t,9.4*s,28.12,0,.13,1.92,bronze);
    box(t,9.4*s,28.56,0,.97,.18,.18,bronze);
  }
  for(const u of [-4.5,0,4.5])opening(u,0,u?2.8:4.4,u?3.6:4.5,1.09,u===0);
  opening(0,8.2,3.5,2.45,1.09);
  opening(0,14.32,1.84,1.84,1.09);
  for(const y of [6.91,13.64])box(t,0,y,1.24,14,.44,.6,trimStone);
  box(t,0,21.9,1,.22,2.8,.22,bronze);
  box(t,0,22.28,1,1.65,.2,.22,bronze);
  for(const x of [43.5,45.3]){
    wall(x,-79.1,1.74,1.74,.72,trimStone);
    tube([x,.72,-79.1],[x,2.2,-79.1],.88,.49,bronze,10);
    barrel(world,x,.79,-79.1,.95,.2,bronze);
  }
  registerBuilding({
    id:'cathedral',name:'San Sebastian Cathedral',kind:'landmark',
    x:cx,z:(z0+z1)/2,w,l,floors:1,floorHeight:h,slabs:[],ramps:[],
    doors:[{x:cx,z:z1},{x:cx,z:z0},{x:x0,z:-129},{x:x1,z:-129}],
    lootSpots:[{x:cx,y:0,z:-154,kind:'medkit'}]
  });
}
// Street-facing edges of surrounding blocks; always emit solid colliders so none are ghost walls.
function frontage(x,z,u,v,depth,floors,color){
  const length=hypot(u-x,v-z),t=frame(world,(x+u)/2,0,(z+v)/2,Math.atan2(v-z,u-x));
  const h=floors*3.65+.6,n=Math.round(length/4),w=length/n;
  const front=point(t,0,0,-depth/2);
  box(t,0,h/2,-depth/2,length,h,depth,color);
  const alongX=abs(u-x)>abs(v-z);
  for(let i=0;i<n;i++){
    const p=point(t,(i+.5)*w-length/2,0,-depth/2);
    wall(p[0],p[2],alongX?w:depth,alongX?depth:w,h);
  }
  for(let j=0;j<floors;j++){
    const y=j*3.65;
    box(t,0,y+3.63,0,length+.14,.33,.72,limestone);
    for(let i=0;i<n;i++){
      const a=(i+.5)*w-length/2;
      box(t,a,y+(j?1.92:1.51),.08,w*.77,j?1.72:3,.18,j?0x365163:0x243541);
      if(!j){
        const awning=choose([0xac3c23,teal,0x247764,0xe99823]);
        box(t,a,3,.65,w-.08,.4,1.74,awning);
        box(t,a,1.42,.18,.096,2.84,.08,trimStone);
      }
    }
  }
  box(t,0,h,.03,length+.28,.28,.86,trimStone);
  if(floors>1)box(world,front[0],h+1,front[2],6,2,5,0x948675);
}
function wallSpan(x0,z0,x1,z1,y,h,thick,color,openings=[],trim=null){
  const alongX=abs(x1-x0)>=abs(z1-z0);
  const start=alongX?Math.min(x0,x1):Math.min(z0,z1);
  const end=alongX?Math.max(x0,x1):Math.max(z0,z1);
  const fixed=alongX?z0:x0;
  const emit=(a,b,by,bh)=>{
    if(b-a<.02||bh<.02)return;
    const mid=(a+b)/2,len=b-a;
    wall(alongX?mid:fixed,alongX?fixed:mid,alongX?len:thick,alongX?thick:len,bh,color,by);
  };
  let cur=start;
  const sorted=[...openings].sort((p,q)=>p.a-q.a);
  for(const o of sorted){
    if(o.a>cur)emit(cur,o.a,y,h);
    if(o.bot>0)emit(o.a,o.b,y,o.bot);
    if(o.top<h)emit(o.a,o.b,y+o.top,h-o.top);
    if(trim){
      const mid=(o.a+o.b)/2,len=o.b-o.a,d=thick+.12;
      if(o.bot>0)box(world,alongX?mid:fixed,y+o.bot,alongX?fixed:mid,alongX?len+.18:d,.11,alongX?d:len+.18,trim);
      box(world,alongX?mid:fixed,y+o.top,alongX?fixed:mid,alongX?len+.18:d,.11,alongX?d:len+.18,trim);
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
  buildings.push(def);
  return def;
}
function buildCommercial(cx,cz){
  // Two-story corner cafe / office with walkable stairs, shoot-through windows, and south balcony.
  const w=18,l=11,fh=3.4,t=.4,x0=cx-w/2,x1=cx+w/2,z0=cz-l/2,z1=cz+l/2;
  const cream=0xede0c5,woodFloor=0x9c6e46,tileFloor=0xd8cbb2,stairWood=0x8d5b34;
  // Ground floor tile base (visual only so collision stays at y=0).
  box(world,cx,.018,cz,w-.2,.04,l-.2,tileFloor);
  for(let i=-3;i<=3;i+=2)box(world,cx+i*2.2,.022,cz,1.8,.035,l-.6,i%4?0xc9ba9d:tileFloor);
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
    box(world,mix(sx0,sx1,f),f*fh/2,(sz0+sz1)/2,(sx1-sx0)/12+.04,f*fh,sz1-sz0,i%2?stairWood:0x9e6a3e);
  }
  beam([sx0,.95,sz1-.15],[sx1,fh+.95,sz1-.15],.09,.09,iron);
  // Low stair balustrades (1F side + 2F stairwell guardrail).
  wall((sx0+sx1)/2,sz1+.12,sx1-sx0,.24,1.02,limestone);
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
function buildShop(o){
  // Reusable low-poly enterable ground floor with front/back doors, shoot-through windows, and solid upper floors.
  const {id,name,x,z,w,l,h=3.6,floors=1,wallColor=0xeee3cd,trimColor=teal,awningColor=0xac3c23,floorColor=0xd3c7b0,doors=['n','s'],lootKind=null,kind='shop'}=o;
  const t=.38,x0=x-w/2,x1=x+w/2,z0=z-l/2,z1=z+l/2;
  const dw=Math.min(3.2,Math.max(2.6,Math.min(w,l)*.24));
  const winOpen=(span,mid)=>span>7?[{a:mid-span*.32,b:mid-span*.16,bot:1.12,top:2.38},{a:mid+span*.16,b:mid+span*.32,bot:1.12,top:2.38}]:[];
  const sideOps=(side,span,mid)=>{
    const ops=doors.includes(side)?[{a:mid-dw/2,b:mid+dw/2,bot:0,top:2.55}]:[];
    if(doors.includes(side)&&span>11){
      ops.push({a:mid-span*.37,b:mid-span*.22,bot:1.12,top:2.38},{a:mid+span*.22,b:mid+span*.37,bot:1.12,top:2.38});
    }else if(!doors.includes(side))ops.push(...winOpen(span,mid));
    return ops;
  };
  box(world,x,.02,z,w-.2,.04,l-.2,floorColor);
  wallSpan(x0,z1-t/2,x1,z1-t/2,0,h,t,wallColor,sideOps('s',w,x),trimColor);
  wallSpan(x0,z0+t/2,x1,z0+t/2,0,h,t,wallColor,sideOps('n',w,x),trimColor);
  wallSpan(x0+t/2,z0,x0+t/2,z1,0,h,t,wallColor,sideOps('w',l,z),trimColor);
  wallSpan(x1-t/2,z0,x1-t/2,z1,0,h,t,wallColor,sideOps('e',l,z),trimColor);
  // Simple perimeter counter & shelves keeping cross-aisles between all doors clear.
  const cx=x-w*.28,cz=z-l*.24;
  if(w>=10&&l>=10){
    wall(cx,cz,Math.min(3.4,w*.2),1,1.02,0x79482e);
    box(world,cx,1.06,cz,Math.min(3.6,w*.22),.09,1.18,limestone);
    wall(x+w*.31,z+l*.24,Math.min(2.6,w*.16),.95,1.65,0x6e432c);
  }
  // Ceiling slab + optional solid upper floors.
  wall(x,z,w+.6,l+.6,.28,trimColor,h-.28);
  if(floors>1){
    const uh=(floors-1)*3.4;
    wall(x,z,w+.2,l+.2,uh,wallColor,h);
    box(world,x,h+uh+.16,z,w+.8,.32,l+.8,trimStone);
    for(let f=0;f<floors-1;f++){
      box(world,x,h+f*3.4+1.8,z,w+.42,1.15,l+.42,0x2f4b5e);
    }
  }else box(world,x,h+.08,z,w+.8,.18,l+.8,trimStone);
  if(doors.includes('n'))box(world,x,2.85,z0-.7,Math.min(w-1,9),.22,1.45,awningColor);
  if(doors.includes('s'))box(world,x,2.85,z1+.7,Math.min(w-1,9),.22,1.45,awningColor);
  const doorPts=doors.map(d=>d==='n'?{x,z:z0}:d==='s'?{x,z:z1}:d==='w'?{x:x0,z}:{x:x1,z});
  registerBuilding({
    id,name,kind,x,z,w,l,floors,floorHeight:h,slabs:[],ramps:[],
    doors:doorPts,
    lootSpots:lootKind?[{x:x+w*.16,y:0,z:z-l*.12,kind:lootKind}]:[]
  });
}
function city(){
  cathedral();
  // Rizal, Gatuslao, Gonzaga, San Juan (all frontages now carry solid collision).
  // South Gonzaga, BDO, Gonzaga Ancestral House, Central Market and Bays Center are replaced below with enterable buildings.
  for(const args of [
    [-55.8,-82,-40.2,-81.6,16,2,0xe5bf90],[-35.1,-96,10.3,-89.6,46,2,0xe7d6b4],
    [50.2,-81.2,91.1,-79.5,30,3,0x81baba],[105.5,-75.7,132,-74.9,53,1,0xf4bc79],
    [106.1,-37.1,105.7,-18.6,25,3,0xc7c2a8],
    [110,-6.7,109.9,11.1,26,5,0xc7ab8d],[108.4,13.2,107.8,33.2,53,4,0xc87856],
    [117.7,56.7,118,77.5,18,2,0xddd196],
    [-36.5,81,-103,78.5,34,4,0xf5d097],[-125.1,84,-181,81,61,3,0xb7c7bc],
    [-122.6,82,-114.9,49.8,20,2,0xb37048],[-112,43,-109.7,31,10,2,0xc99a76],
    [-113,31,-110.5,0,16,3,0x9bb9ae],[-110,21,-103.2,6.6,8,1,0xe1a851],
    [-108,-11,-105.3,-23.1,9,1,0xf6d3a3],
    [-100.2,-33.1,-93.2,-62.1,11,2,0xbe7854]
  ])frontage(...args);
  // Plaza enterable landmarks (Phase 1).
  buildCommercial(-1,-19);
  buildSari(65,62);
  buildHouse(-51,59);
  // Directly behind spawn along South Gonzaga St + BDO corner (enterable through to Downtown / Araneta Ave).
  buildShop({id:'gonzaga-arcade',name:'Gonzaga Arcade',x:14,z:92,w:16,l:12,floors:2,wallColor:0xe0af78,trimColor:teal,awningColor:0xac3c23,doors:['n','s'],lootKind:'rifle'});
  buildShop({id:'gonzaga-cafe',name:'Gonzaga Café',x:38,z:92,w:16,l:12,floors:2,wallColor:0xead8b8,trimColor:0x247764,awningColor:0xe99823,doors:['n','s','w'],lootKind:'medkit'});
  buildShop({id:'gonzaga-hardware',name:'Gonzaga Hardware',x:64,z:92,w:18,l:12,floors:2,wallColor:0xc7b299,trimColor:0x1f3b4d,awningColor:0x215471,doors:['n','s'],lootKind:'grenade'});
  buildShop({id:'bdo-gonzaga',name:'BDO Gonzaga',x:-26,z:89,w:18,l:12,floors:3,wallColor:0x436e9e,trimColor:limestone,awningColor:0x215471,doors:['n','s','e'],lootKind:'shotgun'});
  // East Gatuslao & West San Juan enterable OSM landmarks.
  buildShop({id:'gonzaga-ancestral',name:'Gonzaga Ancestral House',kind:'landmark',x:118,z:-48,w:18,l:14,floors:2,wallColor:0xdcc6a0,trimColor:0x6e432c,awningColor:0x81492f,doors:['w','s'],lootKind:'medkit'});
  buildShop({id:'bays-center',name:'Bays Center',kind:'landmark',x:-132,z:-24,w:24,l:22,floors:2,wallColor:0x9bafc4,trimColor:teal,awningColor:0x247764,doors:['e','s'],lootKind:'rifle'});
  // Bacolod Central Market & Lopue's Araneta (open Downtown anchors from OSM).
  buildShop({id:'central-market',name:'Bacolod Central Market',kind:'market',x:148,z:141,w:46,l:32,h:5.2,floors:1,wallColor:0xe0ad70,trimColor:0x247764,awningColor:0xac3c23,floorColor:0xc9bfb0,doors:['n','s','w','e'],lootKind:'grenade'});
  buildShop({id:'lopues-araneta',name:"Lopue's Araneta",kind:'landmark',x:14,z:178,w:42,l:22,h:4.2,floors:3,wallColor:0xe9e1cf,trimColor:0xac3c23,awningColor:0xe99823,doors:['n','w','e'],lootKind:'rifle'});
  for(const z of [-72,-36,0,36]){
    const h=rand(10,24);
    wall(-166,z,24,26,h,choose([0xad8771,0x88939c,0xc5b09a]));
  }
  // Handurawan, on the triangular island at the bend in Gatuslao.
  surface([[92,75],[97.4,70],[103.2,81.3]],.04,0x879744);
  wall(97.1,75.6,3,3,1.1,limestone);
  monument(97.1,75.6,1.1);
  wall(97.1,75.6,1.28,1.28,3.1,null,1.1);
}
function lowBlock(x,z,w,l,floors,color,accent=teal){
  const h=floors*3.8+.8;
  wall(x,z,w,l,h,color);
  box(world,x,h+.2,z,w+.6,.4,l+.6,trimStone);
  for(let f=0;f<floors;f++){
    const y=f*3.8+2;
    box(world,x,y,z,w+.2,1.1,l+.2,f?0x365163:0x243541);
  }
  box(world,x,3.2,z,w+.7,.38,l+.7,accent);
}
function capitolHub(){
  // Capitol Park and Lagoon (OSM 317092395 / 54069480), clipped west of Lacson St.
  surface([[135,-388],[192,-388],[192,-335.5],[145.6,-345.3],[135.4,-355.4],[135,-368.7]],.018,0x718646);
  box(world,169,.18,-362.2,18.8,.5,33,trimStone);
  box(world,169,.32,-362.2,17.2,.3,31.2,0x22adc0);
  wall(169,-362.2,18.6,32.8,.85);
  for(const z of [-381,-343.5]){
    wall(169,z,3.4,3.4,1.2,limestone);
    monument(169,z,1.2);
  }
  // Provincial Capitol of Occidental Negros (OSM 317092375) facing east across the lagoon.
  wall(126,-361,11.5,35,12.5,limestone);
  box(world,126,13.2,-361,12.4,1.5,35.8,0x236e8c);
  box(world,126,1.1,-361,13.2,2.2,36.2,trimStone);
  for(let z=-374;z<=-348;z+=4.3)barrel(world,132.1,6.5,z,.45,9.6,limestone,8);
  box(world,132.5,11.6,-361,1.6,.9,16,trimStone);
  face([133.2,12,-368.5],[133.2,12,-353.5],[133.2,14.8,-361],limestone,null,true);
  // Ayala Malls Capitol Central (OSM 53417515).
  lowBlock(10,-360,144,40,3,0xe9e1cf,0x2e7f9c);
  box(world,10,13.5,-360,110,2.2,26,0x8aa2ad);
  // Lacson St storefronts and palms along the east side of the strip.
  for(let z=-395;z<=125;z+=44){
    if(Math.abs(z+187)<22||Math.abs(z+55)<22||Math.abs(z-81)<22)continue;
    lowBlock(228,z,20,26,2+(Math.abs(z)%3),choose([0xe5bf90,0x81baba,0xf4bc79,0xc9996a,0xe0af78]),choose([0xac3c23,teal,0x247764,0xe99823]));
    palm(211,0,z+14,9,true);
  }
}
function oldCityHallHub(){
  // Old Bacolod City Hall (OSM 159447283) south of Gonzaga St — enterable ground floor.
  buildShop({id:'old-city-hall',name:'Old Bacolod City Hall',kind:'landmark',x:-60,z:135,w:40,l:13,h:4.2,floors:2,wallColor:limestone,trimColor:teal,awningColor:0x215471,doors:['n','s'],lootKind:'shotgun'});
  for(let x=-74;x<=-46;x+=7)box(world,x,5.5,128.3,.7,8,.6,trimStone);
  box(world,-60,10.5,127.6,12,1.1,1.8,trimStone);
}
function ngcHub(){
  // NGC Park (OSM 317079242), circular fountain (100236640), and main façade.
  surface([[851.5,111],[884,114.4],[880.2,139.3],[877.7,151],[861.2,149.8],[851.5,124]],.018,0x718646);
  const fx=868.5,fz=132.1;
  barrel(world,fx,.35,fz,6.9,.7,trimStone,24);
  barrel(world,fx,.72,fz,6.4,.2,0x22adc0,24);
  for(const [w,l] of [[13.2,5.6],[10.4,10.4],[5.6,13.2]])wall(fx,fz,w,l,.85);
  barrel(world,fx,2.4,fz,.75,3.4,limestone,10);
  stone(world,fx,4.2,fz,1.3,.7,1.3,0xd6f6f7,8);
  // Bacolod City Government Center facing west across the fountain.
  const t=frame(world,909,0,136,-.16);
  wall(909,136,16,38,15.5);
  box(t,0,.8,0,22,1.6,40,trimStone);
  box(t,0,7.5,0,15,12.2,37,0xf7f2e7);
  for(const s of [-1,1]){
    box(t,-2.8,7.2,s*12.5,10,11.6,10.5,0xf7f2e7);
    const wp=point(t,-2.8,0,s*12.5);
    wall(wp[0],wp[2],10.2,10.8,11.6);
  }
  for(let z=-15;z<=15;z+=3.75)barrel(t,-8.1,7.5,z,.4,11.2,limestone,8);
  for(const y of [4.8,9.2,13.8])box(t,-7.8,y,0,2.2,.45,38,trimStone);
  box(t,0,14.8,0,16.5,2.2,39,0xf1e3c4);
  face(point(t,-8.4,15.9,-10),point(t,-8.4,15.9,10),point(t,-8.4,19.4,0),limestone,null,true);
  barrel(t,0,18.2,0,3.8,4.6,0xf1e3c4,12);
  stone(t,0,21.2,0,4,1.9,4,0x215471,12);
  barrel(t,0,23.5,0,.22,2.4,bronze);
  for(const z of [118,150])palm(886,0,z,10,true);
}
function corridor(){
  capitolHub();
  oldCityHallHub();
  ngcHub();
  // Lightweight boulevard blocks between the Plaza, Lacson, Burgos and Carlos Hilado.
  for(const [x,z,w,l,f] of [
    [154,-115,32,26,3],[154,-255,34,30,2],[300,-125,44,28,2],[410,-120,42,26,3],
    [320,25,38,32,2],[440,25,38,30,3],[550,25,36,28,2],[650,-60,44,28,2],
    [760,-60,36,28,3],[790,50,28,26,2],[620,-240,42,28,2],[740,-240,40,28,3],
    [340,-255,44,28,2],[480,-255,44,30,3],[310,145,42,26,2]
  ])lowBlock(x,z,w,l,f,choose([0xdccbb2,0xc5b09a,0x9fb2ba,0xe2c79d]));
  for(const [x,z] of [[152,-15],[270,-60],[410,-58],[360,96],[510,96],[280,-198],[460,-195],[640,-190],[832,-20],[830,75]])palm(x,0,z,9,true);
}
function tree(x,z){
  const h=rand(6.2,10.1);
  wall(x,z,.84,.84,h);
  tube([x,0,z],[x,h,z],.54,.25,0x594132,7);
  for(let i=0;i<4;i++){
    const a=i*2.4+x,r=i?2.48:0;
    const tip=[x+r*cos(a),h+(i?0:2),z+r*sin(a)];
    if(i)tube([x,h*.5,z],tip,.234,.11,0x634632,5);
    stone(world,...tip,rand(3.3,4.65),rand(2.2,3.55),rand(3.2,4.6),choose([0x486837,0x426643,0x658239,0x779042,0x295c41]),7);
  }
  for(let i=0;i<5;i++)tuft(x+sin(i*2.4)*.61,.012,z+cos(i*2.4)*.61,rand(.24,.5));
}
function gardens(){
  for(const [x,z] of [[-68,48],[-57,51],[-39,52],[-18,48],[-6,51],[5,49],[24,49],[39,54],[57,52],[78,48],
    [-78,36],[-71,18],[-62,8],[-68,-12],[-66,-27],[-60,-49],[-43,-47],[-24,-45],[-9,-42],[6,-43],
    [19,-47],[45,-44],[63,-43],[79,-36],[77,-13],[77,2],[71,24],[58,38],[48,25],[61,-11],
    [-51,25],[-36,21],[-4,24],[1,36],[28,39],[-30,-18],[-45,-12],[23,-25],[41,-38],[-16,-78]])tree(x,z);
  for(const [x,z,h] of [[-53,14,10],[-54,-10,8],[61,11,11],[64,-7,8],[-10,19,8],[32,22,9],
    [3,56,9],[25,56,9],[-34,40,11],[38,-17,10],[-23,-18,9],[38,50,11]])palm(x,0,z,h,true);
  for(const [x,z,w,l] of [[8,43,6,.6],[23,46,6,.6],[31,35,.6,6],[-12,33,.6,7],[-31,9,8,.6],
    [-26,24,7,.6],[34,11,7,.6],[23,-6,6,.6],[2,-38,7,.6],[30,-42,.6,6],[-46,-26,.6,8],
    [61,27,9,.6],[72,-21,6,.6],[-67,26,7,.6],[-50,40,.6,8],[-10,56,7,.6],[-39,-53,9,.6],
    [57,-52,8,.6],[83,26,.6,9],[-69,-5,.6,7],[-25,-5,6,.6],[8,29,5,.6]]){
    wall(x,z,w,l,1.09,0xbfa686);
    box(world,x,1.09,z,w+.11,.12,l+.11,limestone);
    for(const s of [-1,1])box(world,x+s*(w-.6)*.39,.59,z+s*(l-.6)*.39,.76,1.19,.75,trimStone);
  }
  for(const [x,z] of [[-45,13],[-33,-8],[-16,16],[25,18],[46,-6],[53,14],[32,-13],[-21,-12],
    [-62,55],[-42,56],[0,59],[28,58],[55,58],[81,43],[82,-13],[-11,-52],[22,-52],[-63,-50]]){
    wall(x,z,.21,.21,4.48,iron);
    barrel(world,x,.52,z,.22,1.05,iron,6);
    stone(world,x,4.62,z,.33,.43,.33,0x1ffe097,6);
    barrel(world,x,4.98,z,.29,.14,teal,6);
    const u=x+(x<0?2.5:-2.5);
    wall(u,z,3.14,.67,.55,limestone);
    box(world,u,.55,z,3.27,.12,.81,wood);
    box(world,u,.86,z+(z<0?-.32:.32),3.28,.52,.12,wood);
  }
}
function landscape() {
  paving();
  bandstand();
  entrance();
  for(const [x,z] of fountains)fountain(x,z);
  for(const [x,z] of [[23.8,27.1],[14.8,-30.5]]){
    wall(x,z,2.6,2.6,1.35,trimStone);
    wall(x,z,1.3,1.3,2.6,limestone,1.35);
    stone(world,x,4.35,z,.82,.87,.78,bronze);
  }
  city();
  gardens();
  tower(54,-18,10.4);tower(-33,48.5,8.2);tower(-57,-29,9.2);
  for(const args of [[98,26,0xa43722,1],[95,-36,0x1b9393,1],[-87,-16,0xca3a1f,1],
    [-99,32,0x146983,1],[36,71,0xf4a328],[-25,70,0x138b78],[-42,-67,0xda8824],[62,-69,0x236594]])
    jeepney(...args);
  for(const args of [[4,62,1,2],[24,62,2],[-9,39,1,2],[44,9,2],[66,-34,1,2],[-43,24,2],
    [-64,-44,2],[-34,-4,1,2],[29,-17,2],[-76,36,2],[73,46,1,2],[-14,-55,2],[34,45,2]])
    crates(...args);
  corridor();
}
function tuft(x,y,z,h) {
  for(let j=0;j<9;j++){
    const u=x+rand(-h,h)*.5,v=z+rand(-h,h)*.5;
    face([u-h*.1,y,v],[u+h*.1,y,v+.04],[u+rand(-.37,.37)*h,y+rand(.45,1.3)*h,v+.17],choose([0x99973d,0x808531,0xb8ab46,0x63702f]),null,true);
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
