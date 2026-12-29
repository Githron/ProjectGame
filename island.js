'use strict';
const blocks=[];
const sand=0xc39762,ash=0x3a4444,wood=0x81492f,iron=0x39474b,black=0x141c23;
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
function container(x,z,color,turn=0) {
  const t=frame(world,x,0,z,turn*Math.PI/2);
  wall(x,z,turn?3:7,turn?7:3,3);
  box(t,0,1.5,0,6.94,3,2.94,color);
  for(const a of [-1,1]) {
    for(let i=-3.1;i<=3.2;i+=.34)box(t,i,1.5,a*1.49,.145,2.74,.065,color);
    for(const y of [.09,2.91])box(t,0,y,a*1.5,7,.18,.09,color);
    for(const b of [-1,1]) {
      box(t,3.46*a,1.5,1.46*b,.16,3.02,.16,color);
      box(t,3.49*a,1.5,.69*b,.05,2.74,1.29,color);
      for(const k of [.22,1.09]) box(t,3.55*a,1.5,k*b,.05,2.85,.045,0xa0a19a);
      box(t,3.56*a,1.22,.42*b,.07,.09,.53,ash);
      for(const y of [.31,1.46,2.61])box(t,3.535*a,y,b*1.32,.08,.08,.31,iron);
    }
    for(let i=0;i<3;i++)box(t,-2.65,2.48-.11*i,a*1.54,.76-i*.11,.05,.012,0xf6e7b9);
    box(t,2.62,.51,a*1.54,.36,.3,.02,0xffb422);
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
function shack(x,z,w,l,col,rot=0) {
  const t=frame(world,x,0,z,rot*Math.PI/2);
  function part(u,v,a,b,h,color) {
    const p=point(t,u,0,v);
    wall(p[0],p[2],rot%2?b:a,rot%2?a:b,h,color);
  }
  const roof=choose([0x8e3f2b,0x33616a,0x994329]);
  for(const s of [-1,1]) {
    part(s*w/2,0,.29,l,4.1,col);
    for(const k of [-1,1]) {
      part(k*(w+2.6)/4,s*l/2,(w-2.6)/2,.29,4.1,col);
      const u=k*w*.32;
      box(t,u,2.1,s*(l/2+.16),1.74,1.42,.045,0x22353e);
      for(let i=0;i<4;i++)box(t,u,1.67+i*.28,s*(l/2+.22),1.57,.2,.1,roof);
      box(t,u,1.37,s*(l/2+.21),1.94,.14,.24,0xe0ceac);
      box(t,k*w*.5,2.01,s*(l/2+.13),.28,4.1,.29,wood);
      box(t,k*1.37,1.43,s*(l/2+.15),.16,2.86,.14,wood);
      box(t,u,.39,s*(l/2+.147),(w-2.6)/2,.76,.06,roof);
    }
    box(t,0,3.52,s*l/2,2.6,1.29,.32,col);
    box(t,0,2.88,s*l/2,2.95,.2,.6,wood);
    const a=point(t,-w*.5,4,s*l/2),b=point(t,w*.5,4,s*l/2),c=point(t,0,5.74,s*l/2);
    face(a,b,c,col,null,true);
    for(let i=0;i<3;i++)box(t,0,4.35+i*.22,s*(l/2+.04),1.13,.11,.07,wood);
    const r=frame(t,s*w*.25,4.91,0,0,0,-s*Math.atan(3.6/w));
    const side=hypot(w*.5,1.8)+.75;
    box(r,0,0,0,side,.17,l+1.38,roof);
    for(let i=-l/2-.58;i<l/2+.68;i+=.58)box(r,0,.099,i,side,.085,.075,roof);
    box(t,s*w*.5,.41,0,.36,.82,l,roof);
  }
  box(t,0,5.86,0,.37,.19,l+1.45,roof);
  box(t,0,.017,0,w,.034,l,0x706055);
}
function tower(x,z,h) {
  const t=frame(world,x,0,z);
  for(let k=0;k<4;k++) {
    const a=frame(t,0,0,0,k*TAU/4);
    const p=(u,y)=>point(a,u,y,2.1);
    wall(p(-2.1,0)[0],p(-2.1,0)[2],.38,.38,h,iron);
    for(let i=0;i<2;i++) {
      beam(p(-2.1,i*h/2),p(2.1,(i+1)*h/2),.135,.135,iron);
      beam(p(2.1,i*h/2),p(-2.1,(i+1)*h/2),.135,.135,iron);
      box(a,0,(i+1)*h/2,2.1,4.3,.17,.16,iron);
    }
    box(a,0,h+1.02,2.83,5.74,.07,.08,iron);
    for(let j=-2.76;j<=2.8;j+=1.38) box(a,j,h+.54,2.83,.08,1.12,.08,iron);
    box(a,-1.9,h+1.7,1.9,.2,3.3,.2,wood);
    box(a,0,h+2.3,1.95,.12,1.9,.11,wood);
  }
  box(t,0,h,0,6,.32,6,iron);
  box(t,0,h+.76,0,4,1.32,4,0xc7843d);
  box(t,0,h+2.17,0,3.86,1.65,3.86,0x1d333c);
  box(t,0,h+3.15,0,5,.29,5,0x8d3923);
  box(t,0,h+3.4,0,4.25,.25,4.25,0xb54f29);
  barrel(t,.9,h+5.48,0,.06,4.3,iron);
  barrel(t,.9,h+7.7,0,.13,.29,0x1ff4111);
  for(let i=0;i<4;i++) box(t,.9,h+6.2+i*.28,0,2-i*.34,.04,.08,iron);
  for(let i=0;i<h;i+=.47)box(t,0,i,2.24,.8,.065,.055,iron);
  for(const a of [-1,1])box(t,.4*a,h/2,2.24,.08,h,.08,iron);
  box(t,-2.65,h+2.9,2.47,.065,5.9,.065,black);
  for(let j=0;j<5;j++) {
    const f=frame(t,-2.91-j*.53,h+4.77+.16*sin(j*1.6),2.5+.16*cos(j),0,0,.23*cos(j*1.5));
    box(f,0,0,0,.59,1.42,.05,0xce3118);
    box(f,0,-.4,0,.59,.15,.06,0xffb31c);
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
function landscape() {
  box(world,0,-1,0,106,2,106,sand);
  box(world,0,-2.8,0,265,2,265,0x28939b);
  for(let i=0;i<300;i++){
    const x=rand(-94,94),z=rand(-94,94);
    if(abs(x)>53||abs(z)>53)box(world,x,-1.79,z,rand(.4,6),.03,.10,0x84d8cc);
  }
  // Sun-bleached road and a junction in the middle of the outpost.
  for(const a of [0,TAU/4]){
    const t=frame(world,0,0,0,a);
    box(t,0,.006,0,8,.014,102,0x827568);
    for(const s of [-1,1]) {
      box(t,0,.009,s*27,8.99,.011,46,0x857565);
      for(let i=6;i<49;i+=2.9)box(t,0,.019,i*s,.14,.012,1.52,0xdfbb6d);
      for(const k of [-1,1])box(t,4.13*k,.022,s*27,.106,.01,45,0xe3d6b8);
    }
  }
  for(let i=0;i<510;i++){
    const x=rand(-50,50),z=rand(-50,50);
    if(abs(x)>4.8 && abs(z)>4.8) {
      const t=frame(world,x,.011,z,rand(0,TAU));
      const size=rand(.2,2.6);
      face(point(t,-size,0,0),point(t,0,0,size*.5),point(t,size,0,.4),choose([0xbd8856,0xdfab6a,0xcca16b,0xa49a50]));
    }
  }
  for(const s of [-1,1]){
    for(const a of [0,TAU/4]){
      const t=frame(world,0,0,0,a);
      for(let i=-49;i<=49;i+=4.9){
        box(t,i,.9,s*50.7,4.84,1.8,.35,0x8b8473);
        box(t,i+2.44,1.16,s*50.7,.24,2.32,.46,iron);
        box(t,i,2.18,s*50.7,5,.047,.05,iron);
      }
    }
  }
  tower(4,-9,10.4);tower(-33,19,8.2);tower(38,-40,9.2);
  shack(-14,15,12,10,0xffd295,1);
  shack(20,7,13,9,0xc7d7c7);
  shack(32,31,13,10,0xf5c589,3);
  shack(-31,-13,11,15,0xb2c9b5);
  shack(-12,-34,14,11,0xf4c489,1);
  shack(18,-29,11,10,0xf3d5a0,2);
  shack(-32,39,12,9,0xf9ca8c);
  const rust=0xb74122,blue=0x226679,green=0x446252;
  for(const [x,z,c,k] of [[9,22,rust,1],[13,25,blue],[23,21,green,1],[-9,29,blue],[-21,27,rust,1],
    [-31,7,green],[-17,-6,rust],[-8,-14,green,1],[14,-11,blue],[28,-7,rust,1],[-28,-32,blue,1],[6,-38,rust],[39,11,blue,1],[39,-20,green]])container(x,z,c,k);
  for(const params of [[-5.5,24,1,2],[6,19,2],[23,29,2,2],[-19,31,2],[-5,8,2,2],
    [11,10],[19,-6,2,2],[8,-24,2],[-20,-22,1,2],[-13,-19,2],[-30,12,2],[-34,-28,1,2],[28,-31,2],[26,15,1,2]])crates(...params);
  for(const [x,z,w,l] of [[-12,38,9,.6],[10,37,6,.6],[7,7,6,.6],[-9,-4,5,.6],[35,-13,.6,9],[-25,18,.6,7],[0,-24,6,.6],[23,-17,5,.6],[-37,25,7,.6],[-21,4,.6,6]]) {
    wall(x,z,w,l,1.09,0xcbbaa1);
    box(world,x,1.09,z,w+.11,.13,l+.11,0x78654f);
    for(const s of [-1,1])box(world,x+s*(w-.6)*.39,.59,z+s*(l-.6)*.39,.76,1.19,.75,0x9d8b76);
  }
  for(let i=0;i<5;i++) {
    const t=frame(world,-6.5,0,35-i*17);
    wall(-6.5,35-i*17,.3,.3,7,wood);
    box(t,0,6.67,0,2.48,.14,.14,wood);
    for(const a of [-1,1]) {
      barrel(t,a,6.88,0,.1,.46,black);
      if(i===4) continue;
      for(let k=0;k<8;k++) {
        const p=j=>point(t,a,7-.8*sin(j*Math.PI/8),-17*j/8);
        beam(p(k),p(k+1),.042,.042,black);
      }
    }
  }
  for(const [x,z,h] of [[-15,26,10],[15,16,9],[37,24,10],[-27,28,12],[-22,7,7],[12,-4,10],[-18,-14,10],[33,-25,12],[-32,-37,7],[17,-20,7],[28,34,8],[-42,13,11],[45,4,9]])palm(x,0,z,h,true);
  for(let i=0;i<33;i++){
    const a=i*TAU/33;
    const k=54/Math.max(abs(cos(a)),abs(sin(a)));
    palm(cos(a)*k,-1.8,sin(a)*k,rand(6.8,15.5));
    stone(world,cos(a)*k,-.4,sin(a)*k,rand(2,5),rand(2,6),rand(2,5),0x756359);
  }
  for(let i=0;i<630;i++) {
    const x=rand(-50,50),z=rand(-50,50);
    if(abs(x)<4.5||abs(z)<4.5)continue;
    if(i%3===0) stone(world,x,.018,z,.26,rand(.06,.29),.32,0x97785a,5);
    else tuft(x,0,z,rand(.11,.62));
  }
}
function tuft(x,y,z,h) {
  for(let j=0;j<9;j++){
    const u=x+rand(-h,h)*.5,v=z+rand(-h,h)*.5;
    face([u-h*.1,y,v],[u+h*.1,y,v+.04],[u+rand(-.37,.37)*h,y+rand(.45,1.3)*h,v+.17],choose([0x99973d,0x808531,0xb8ab46,0x63702f]),null,true);
  }
}
function lookout() {
  box(world,0,6.5,47,13,3,5,0x967557);
  for(let i=0;i<48;i++){
    const x=rand(-6,6);
    stone(world,x,7.89,rand(44.3,45.5),rand(.35,1),rand(.16,.41),.72,choose([0x735239,0x504439,0x79583c]),6);
    tuft(x,8,rand(44.8,46),rand(.24,.69));
  }
  palm(4.6,6,42,7);palm(-4.7,7,43,7.9);
  for(let i=0;i<70;i++) {
    const x=rand(-4,4);
    if(abs(x)>1.35)tuft(x,7.99,rand(45,47.7),rand(.32,1.08));
  }
}
