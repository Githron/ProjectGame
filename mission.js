'use strict';
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const angleTo=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
const wrapAngle=a=>Math.atan2(sin(a),cos(a));
const eyeHeight=p=>p.stance==='crawl'?.42:p.stance==='crouch'?.96:1.58;
const chestHeight=p=>p.stance==='crawl'?.26:p.stance==='crouch'?.71:1.23;
function bodyPoint(p,h){
  if(!p.lean)return [p.x,p.y+h,p.z];
  return [p.x+p.lean*cos(p.yaw),p.y+h,p.z+p.lean*sin(p.yaw)];
}
const eye=p=>bodyPoint(p,eyeHeight(p));
const chest=p=>bodyPoint(p,chestHeight(p));
const stats={
  pistol:{name:'Pistol',size:12,damage:48,rate:.27,reload:1.08},
  rifle:{name:'M4',size:30,damage:41,rate:.105,reload:1.52},
  shotgun:{name:'Shotgun',size:6,damage:35,rate:.78,reload:1.85},
  sniper:{name:'Sniper',size:5,damage:195,rate:1.08,reload:2.1}
};
function gun(kind){
  const spec=stats[kind];
  return {kind,...spec,ammo:spec.size,reserve:spec.size*(kind==='sniper'?3:4)};
}
const lootName=kind=>kind==='medkit'?'Medkit':kind==='grenade'?'Grenades':stats[kind].name;
const landingSites=[{x:16,z:21},{x:-42,z:3},{x:63,z:-1}];
// Tagalog radio.mp3 sprite: speaker, subtitle, start and length in seconds.
const lines={
  ready:['Wella','Tara, par!',.150,1.373],
  contact:['Scout','Nakita ko sila!',1.723,1.252],
  rescue:['Ron','Wella, tago! Papunta na ’ko!',3.175,2.960],
  thanks:['Wella','Salamat, par!',6.335,1.627],
  loading:['Wella','Bantay muna, magkakarga ako!',8.162,2.576],
  sniper:['Ron','May sniper sa tore!',10.937,1.610],
  flank:['Scout','Ikutan natin sila!',12.748,1.452],
  cover:['Scout','Tago muna!',14.400,1.053],
  drop:['Ron','Suplay sa pulang usok!',15.653,1.592],
  loot:['Wella','Nakuha ko na ang sniper!',17.445,1.809],
  help:['Wella','Ron, tulong!',19.454,1.611],
  hit:['Wella','Tinamaan ako!',21.265,1.168],
  hold:['Ron','Kapit lang, par!',22.633,1.635],
  guard:['Ron','Sagot kita, par!',24.468,1.846],
  close:['Ron','Dito ka lang sa tabi ko, par.',26.514,2.298],
  last:['Ron','Isa na lang, par!',29.013,1.633]
};
const input={x:0,z:0,shoot:false,aim:false,lean:0,preview:false,sprint:false,cameraSpeed:1,aimSpeed:1};
let player,romelo,enemies,actors,shots,fragments,mission;
function actor(role,x,z,hp) {
  return {role,x,z,y:0,yaw:0,hp,maxHP:hp,stride:0,phase:0,cool:0,flash:0,hurt:0,death:0,route:[],plan:0};
}
// Pets use the navigation grid, but are never combatants or obstacles.
function pet(kind,x,z,yaw,owner){
  return {kind,x,z,y:owner?.y||0,yaw,owner,ox:owner?.x,oz:owner?.z,phase:0,stride:0,plan:0,stop:0,wait:0};
}
const walks={
  black:[[9,69],[1,64],[-13,63],[-19,45],[-11,42],[2,39],[8,53],[10.3,64]],
  spotted:[[19,69],[29,63],[31,54],[24,51],[18,43],[19,29],[29,22],[37,39],[31,64]]
};
function openGround(a,b){
  const ay=a.y||0,by=b.y||0;
  if(abs(ay-by)>1.2)return false;
  const d=hypot(b.x-a.x,by-ay,b.z-a.z);
  return !d||trace([a.x,ay+.28,a.z],[(b.x-a.x)/d,(by-ay)/d,(b.z-a.z)/d],d)>=d;
}
function stepPets(dt){
  for(const p of mission.pets){
    const o=p.owner;
    if(o&&mission.driving){
      p.x=mission.car.x;p.z=mission.car.z;p.y=0;p.ox=o.x;p.oz=o.z;p.target=null;p.stride=0;
      continue;
    }
    const free=o&&!inField(o);
    if(o){
      if(hypot(o.x-p.ox,o.z-p.oz)>.48||abs((o.y||0)-(p.oy||0))>.6){
        p.ox=o.x;p.oz=o.z;p.oy=o.y||0;
        // Keep a flank while walking, and let Wella turn to look at her dog.
        const side=o===player?-.95:1,lead=o===player?2.85:-.6;
        const x=o.x+side*cos(o.yaw)+lead*sin(o.yaw),z=o.z+side*sin(o.yaw)-lead*cos(o.yaw);
        const y=o.y||0;
        p.target=(o.deck||o.climbing)?.ladder||
          ((free?clearCity(x,z,.6,y):clearSpace(x,z,.6,y))&&openGround(o,{x,z,y})?{x,z,y}:o);
      }
    }else if(!p.target&&(p.wait-=dt)<=0){
      const route=walks[p.kind],[x,z]=route[p.stop++%route.length];
      p.target={x,z,y:0};
    }
    const t=p.target;
    if(!t||(distance(p,t)<(t===o?1:.24)&&abs((p.y||0)-(t.y||0))<1.2)){
      if(t){p.target=null;p.wait=1.3+Math.random()*1.8;}
      p.stride=Math.max(0,p.stride-dt*5);
      continue;
    }
    const d=distance(p,t),a=angleTo(p,t);
    const speed=o?clamp(Math.max(d,abs((p.y||0)-(t.y||0)))*3.4,2,8.5):1.65;
    if(free){
      const step=Math.min(speed*dt,d);
      if(clearCity(p.x+sin(a)*step,p.z,.39,p.y||0))p.x+=sin(a)*step;
      if(clearCity(p.x,p.z-cos(a)*step,.39,p.y||0))p.z-=cos(a)*step;
      p.y=floorAt(p.x,p.z,p.y||0);
      p.phase+=step*2.66;p.stride=mix(p.stride,1,.26);
      p.yaw+=wrapAngle(a-p.yaw)*Math.min(1,dt*12);
    }else if(p.plan<=0&&openGround(p,t)){
      const step=Math.min(speed*dt,d);
      if(move(p,sin(a)*step,-cos(a)*step)<step*.5)approach(p,t,speed,dt);
      else p.yaw+=wrapAngle(a-p.yaw)*Math.min(1,dt*12);
    }else approach(p,t,speed,dt);
  }
}
function begin() {
  const pistol=gun('pistol');
  player=Object.assign(actor('Wella',spawn.x,spawn.z,100),{
    pitch:-.018,vel:0,gun:pistol,guns:[pistol],grenades:0,kits:0,stance:'stand',lean:0,
    reload:0,kick:0,ads:0,shield:0,armor:0,switching:0
  });
  romelo=null;
  const west=towers[1];
  enemies=[[14.65,36],[9,47],[39,40],[-10,51],[west.x+2.25,west.z+1.12],
    [-38,5],[51,-4],[-65,-37],[89,29],[28,-62]].map(([x,z],i)=>{
    const elite=i===0||i===4;
    const bot=actor(elite?'elite':'scout',x,z,elite?280:185);
    if(i===4){bot.tower=west;bot.y=west.height;}
    bot.yaw=angleTo(bot,player);
    bot.wake=[0,0,3,6,9,22,30,41,52,65][i];
    bot.cool=i?i===1?6:1.65:4.1;
    bot.flank=i%2?1:-1;
    bot.coverAt=0;
    return bot;
  });
  actors=[...enemies];
  shots=[];fragments=[];
  mission={time:0,kills:0,left:enemies.length,hit:0,hurt:0,side:0,started:null,finish:0,step:0,
    toast:'',toastTime:0,radio:'',radioTime:0,revive:0,coverUntil:0,drop:null,nextDrop:14,drops:0,
    car:{...carSpawn,speed:0,steer:0},driving:false,district:districts[0].name,building:'',
    loot:scatterLoot(),grenade:null,pets:[
      pet('terrier',spawn.x-.96,spawn.z-4.55,2.45,player),
      pet('black',9.8,69.7,Math.PI),
      pet('spotted',18.55,72.3,-2.8)
    ]};
  radio('ready');
}
function tell(text,duration=2) {
  mission.toast=text;
  mission.toastTime=duration;
}
function radio(id,interrupt=false) {
  if(mission.radioTime&&!interrupt)return;
  const [speaker,text,,length]=lines[id];
  mission.speaker=speaker;
  mission.radio=text;
  mission.radioTime=Math.max(1.6,length+.55);
  sound('voice',id);
}
// 32 m spatial hash keeps collision and raycasts fast across the expanded corridor.
const bucketSize=32;
const bCols=Math.ceil((cityBounds.right-cityBounds.left)/bucketSize);
const bRows=Math.ceil((cityBounds.bottom-cityBounds.top)/bucketSize);
let spatial=null,rayStamp=0;
function buildSpatial(){
  spatial=Array.from({length:bCols*bRows},()=>[]);
  for(const b of blocks){
    const x0=clamp(Math.floor((b.x0-cityBounds.left)/bucketSize),0,bCols-1);
    const x1=clamp(Math.floor((b.x1-cityBounds.left)/bucketSize),0,bCols-1);
    const z0=clamp(Math.floor((b.z0-cityBounds.top)/bucketSize),0,bRows-1);
    const z1=clamp(Math.floor((b.z1-cityBounds.top)/bucketSize),0,bRows-1);
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)spatial[z*bCols+x].push(b);
  }
}
function buildingAt(x,z){
  for(const b of buildings){
    if(x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1)return b;
    for(const s of b.slabs)if(x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1)return b;
  }
  return null;
}
function inBuilding(x,z,pad=0){
  return buildings.some(b=>x>b.x0-pad&&x<b.x1+pad&&z>b.z0-pad&&z<b.z1+pad);
}
function floorAt(x,z,y=0){
  let best=0;
  for(const b of buildings){
    for(const r of b.ramps){
      if(x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1){
        const t=r.axis==='x'?(x-r.x0)/(r.x1-r.x0):(z-r.z0)/(r.z1-r.z0);
        const fy=mix(r.y0,r.y1,r.dir>0?t:1-t);
        if(fy<=y+.85&&fy>best)best=fy;
      }
    }
    for(const s of b.slabs){
      if(x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1&&s.y<=y+.85&&s.y>best)best=s.y;
    }
  }
  return best;
}
function hitBlock(x,z,pad,y=0){
  const bot=y>0?y+.45:0,top=y>0?y+1.8:2;
  if(!spatial)return blocks.some(b=>b.h>bot&&b.y<top&&x>b.x0-pad&&x<b.x1+pad&&z>b.z0-pad&&z<b.z1+pad);
  const x0=clamp(Math.floor((x-pad-cityBounds.left)/bucketSize),0,bCols-1);
  const x1=clamp(Math.floor((x+pad-cityBounds.left)/bucketSize),0,bCols-1);
  const z0=clamp(Math.floor((z-pad-cityBounds.top)/bucketSize),0,bRows-1);
  const z1=clamp(Math.floor((z+pad-cityBounds.top)/bucketSize),0,bRows-1);
  for(let gz=z0;gz<=z1;gz++)for(let gx=x0;gx<=x1;gx++){
    for(const b of spatial[gz*bCols+gx]){
      if(b.h>bot&&b.y<top&&x>b.x0-pad&&x<b.x1+pad&&z>b.z0-pad&&z<b.z1+pad)return true;
    }
  }
  return false;
}
function clearSpace(x,z,pad=.39,y=0) {
  if(x<field.left+pad||x>field.right-pad||z<field.top+pad||z>field.bottom-pad)return false;
  return !hitBlock(x,z,pad,y);
}
function clearCity(x,z,pad=.39,y=0) {
  if(x<cityBounds.left+pad||x>cityBounds.right-pad||z<cityBounds.top+pad||z>cityBounds.bottom-pad)return false;
  return !hitBlock(x,z,pad,y);
}
const inField=p=>p.x>=field.left&&p.x<=field.right&&p.z>=field.top&&p.z<=field.bottom;
function carClear(x,z,yaw){
  const fx=sin(yaw),fz=-cos(yaw);
  for(const d of [-1.35,0,1.35]){
    const px=x+fx*d,pz=z+fz*d;
    if(!clearCity(px,pz,1.05)||inBuilding(px,pz,1))return false;
  }
  return true;
}
function updateDistrict(){
  const b=!mission.driving&&!player.deck?buildingAt(player.x,player.z):null;
  const label=b?b.name+(b.floors>1&&player.y>=b.floorHeight-.8?' · 2F':''):'';
  if(label!==mission.building){
    mission.building=label;
    if(label)tell(label,2.2);
  }
  for(const d of districts){
    if(distance(player,d)<=d.r){
      if(mission.district!==d.name){mission.district=d.name;if(!label)tell(d.name,2.8);}
      return;
    }
  }
  mission.district='';
}
function nearCar(){
  return !!mission&&(mission.driving||(player.hp>0&&player.y<1.5&&!player.climbing&&!player.deck&&!mission.finish&&distance(player,mission.car)<4.4));
}
function toggleCar(){
  const c=mission.car,p=player;
  if(!nearCar())return;
  if(!mission.driving){
    mission.driving=true;
    p.stance='stand';p.lean=0;p.ads=0;p.vel=0;p.reload=0;
    input.aim=input.preview=input.shoot=false;
    p.x=c.x;p.z=c.z;p.yaw=c.yaw;
    tell('Drive · E to exit',2.4);
    sound('click');
    return;
  }
  mission.driving=false;c.speed=0;c.steer=0;p.y=0;
  const spots=[[-cos(c.yaw),-sin(c.yaw)],[cos(c.yaw),sin(c.yaw)],[-sin(c.yaw),cos(c.yaw)],[sin(c.yaw),-cos(c.yaw)]];
  for(const [ox,oz] of spots){
    const ex=c.x+ox*2.35,ez=c.z+oz*2.35;
    if(clearCity(ex,ez,.45)){p.x=ex;p.z=ez;break;}
  }
  if(romelo){
    const rx=p.x+(p.x>c.x?1.2:-1.2),rz=p.z;
    romelo.x=clearCity(rx,rz,.45)?rx:p.x;romelo.z=rz;romelo.plan=0;
  }
  for(const pet of mission.pets){
    if(!pet.owner)continue;
    pet.x=pet.owner.x;pet.z=pet.owner.z;pet.ox=pet.owner.x;pet.oz=pet.owner.z;pet.target=null;
  }
  sound('click');
}
function stepCar(dt){
  const c=mission.car,p=player;
  const throttle=clamp(input.z,-1,1),steerInput=clamp(input.x,-1,1);
  c.steer=mix(c.steer,steerInput,Math.min(1,dt*9));
  if(throttle){
    const accel=throttle*c.speed<0?24:16;
    c.speed=clamp(c.speed+throttle*accel*dt,-9,24);
  }else{
    const drag=11*dt;
    c.speed=abs(c.speed)<=drag?0:c.speed-Math.sign(c.speed)*drag;
  }
  if(abs(c.speed)>.15){
    const turn=steerInput*1.85*Math.sign(c.speed)*clamp(abs(c.speed)/7,0,1)*dt;
    if(carClear(c.x,c.z,c.yaw+turn))c.yaw=wrapAngle(c.yaw+turn);
  }
  const dx=sin(c.yaw)*c.speed*dt,dz=-cos(c.yaw)*c.speed*dt;
  let moved=false;
  if(carClear(c.x+dx,c.z,c.yaw)){c.x+=dx;moved=true;}
  if(carClear(c.x,c.z+dz,c.yaw)){c.z+=dz;moved=true;}
  if(!moved&&abs(c.speed)>.1)c.speed=0;
  p.x=c.x;p.z=c.z;p.yaw=c.yaw;p.y=0;p.stride=0;p.lean=0;p.ads=0;
}
function scatterLoot(){
  // Don't use the fixed terrain seed: even a fresh page load gets a new loadout.
  const sign=Math.random()<.5?-1:1,rifleFirst=Math.random()<.5;
  const loot=[
    {kind:rifleFirst?'rifle':'shotgun',x:spawn.x+sign*(1.75+Math.random()*.19),z:spawn.z-8.5+Math.random()*.85},
    {kind:'grenade',x:spawn.x-sign*(1.75+Math.random()*.19),z:spawn.z-8.5+Math.random()*.85},
    {kind:rifleFirst?'shotgun':'rifle',x:gate.x-sign*(2+Math.random()),z:gate.z-7.5+Math.random()*3}
  ];
  for(const b of buildings)for(const s of b.lootSpots)loot.push({...s});
  // One reachable case per district, with room to walk around it.
  const kinds=['rifle','shotgun','grenade','medkit','sniper','grenade'];
  const offset=Math.floor(Math.random()*kinds.length);
  for(let x=field.left;x<field.right;x+=25)for(let z=field.top;z<field.bottom;z+=24){
    for(let i=0;i<32;i++){
      const spot={x:x+2+Math.floor(Math.random()*21),z:z+2+Math.floor(Math.random()*20)};
      if(!clearSpace(spot.x,spot.z,1)||distance(player,spot)<14||loot.some(l=>distance(l,spot)<8)||
        landingSites.some(d=>distance(d,spot)<4.5)||!path(player,spot).length)continue;
      loot.push({...spot,kind:kinds[(loot.length+offset)%kinds.length]});
      break;
    }
  }
  return loot;
}
function equip(weapon){
  player.gun=weapon;
  player.reload=0;
  player.switching=.37;
  player.ads=0;
  input.aim=false;
  sound('load');
}
function collect(kind){
  if(kind==='medkit'){
    player.kits++;
    sound('click');
    tell('Medkit  +1  /  Use at 40 HP or less');
    return;
  }
  if(kind==='grenade'){
    player.grenades+=2;
    sound('click');
    tell('Grenades  +2');
    return;
  }
  const owned=player.guns.find(g=>g.kind===kind);
  if(owned){
    owned.reserve+=owned.size*2;
    sound('click');
    tell(`${owned.name} ammo  +${owned.size*2}`);
    return;
  }
  const found=gun(kind);
  player.guns.push(found);
  equip(found);
  tell(`${found.name} equipped`);
}
function canHeal(){
  return player.kits>0&&player.hp>0&&player.hp<=40&&!player.climbing&&!mission.driving&&!mission.finish;
}
function heal(){
  if(!canHeal())return;
  player.kits--;
  player.hp+=50;
  tell('Medkit  /  +50 HP');
  sound('heal');
}
function move(p,dx,dz) {
  const a=p.x,b=p.z,y=p.y||0;
  if(p.deck){
    p.x=clamp(p.x+dx,p.deck.x-2.5,p.deck.x+2.5);
    p.z=clamp(p.z+dz,p.deck.z-2.5,p.deck.z+2.5);
  }else{
    const clear=p===player?clearCity:clearSpace;
    if(clear(p.x+dx,p.z,.39,y))p.x+=dx;
    if(clear(p.x,p.z+dz,.39,y))p.z+=dz;
    if(p!==player&&!p.tower)p.y=floorAt(p.x,p.z,y);
  }
  const step=hypot(p.x-a,p.z-b);
  p.phase+=step*2.66;
  p.stride=mix(p.stride,step>.0001?1:0,.26);
  return step;
}
// Slab intersections stepped through the 32 m spatial hash for cover and visibility.
function trace(origin,dir,limit=95) {
  const [x,y,z]=origin,ix=1/(dir[0]||1e-8),iy=1/(dir[1]||1e-8),iz=1/(dir[2]||1e-8);
  if(dir[1]<0)limit=Math.min(limit,-y*iy);
  function check(b){
    const a=(b.x0-x)*ix,c=(b.x1-x)*ix,d=(b.z0-z)*iz,e=(b.z1-z)*iz;
    const f=(b.y-y)*iy,g=(b.h-y)*iy;
    const near=Math.max(Math.min(a,c),Math.min(d,e),Math.min(f,g),0);
    const far=Math.min(Math.max(a,c),Math.max(d,e),Math.max(f,g));
    if(near<=far&&near<limit)limit=near;
  }
  if(!spatial||x<cityBounds.left||x>cityBounds.right||z<cityBounds.top||z>cityBounds.bottom){
    for(const b of blocks)check(b);
    return limit;
  }
  const stamp=++rayStamp;
  let gx=clamp(Math.floor((x-cityBounds.left)/bucketSize),0,bCols-1);
  let gz=clamp(Math.floor((z-cityBounds.top)/bucketSize),0,bRows-1);
  const stepX=dir[0]>0?1:dir[0]<0?-1:0,stepZ=dir[2]>0?1:dir[2]<0?-1:0;
  const dx=stepX?bucketSize*abs(ix):Infinity,dz=stepZ?bucketSize*abs(iz):Infinity;
  let tx=stepX?(cityBounds.left+(gx+(stepX>0?1:0))*bucketSize-x)*ix:Infinity;
  let tz=stepZ?(cityBounds.top+(gz+(stepZ>0?1:0))*bucketSize-z)*iz:Infinity;
  while(gx>=0&&gx<bCols&&gz>=0&&gz<bRows){
    for(const b of spatial[gz*bCols+gx]){
      if(b._ray===stamp)continue;
      b._ray=stamp;
      check(b);
    }
    if(tx<tz){if(tx>=limit)break;tx+=dx;gx+=stepX;}
    else{if(tz>=limit)break;tz+=dz;gz+=stepZ;}
  }
  return limit;
}
function sees(a,b) {
  const delta=sub(chest(b),eye(a)),range=hypot(...delta);
  return trace(eye(a),unit(delta),range)>=range-.01;
}
// Two-metre cells, with four edge bits. A clear pair of cell centres can
// still straddle a thin wall, so check the midpoint once at load time.
const cols=(field.right-field.left)/2,rows=(field.bottom-field.top)/2;
const grid=new Uint8Array(cols*rows);
const cell=(x,z)=>clamp(Math.floor((z-field.top)/2),0,rows-1)*cols+
  clamp(Math.floor((x-field.left)/2),0,cols-1);
const waypoint=i=>({x:field.left+1+2*(i%cols),z:field.top+1+2*Math.floor(i/cols)});
function buildGrid() {
  buildSpatial();
  // Mark the occupied metres once instead of testing every cell against
  // every building, tree, fence and vehicle on the expanded map.
  const stride=2*cols,solid=new Uint8Array(stride*2*rows);
  for(const b of blocks){
    if(b.y>=2)continue;
    const left=Math.max(1,Math.floor(b.x0-.47-field.left)+1);
    const right=Math.min(stride,b.x1+.47-field.left);
    const top=Math.max(1,Math.floor(b.z0-.47-field.top)+1);
    const bottom=Math.min(2*rows,b.z1+.47-field.top);
    for(let z=top;z<bottom;z++)for(let x=left;x<right;x++)solid[z*stride+x]=1;
  }
  for(let i=0;i<grid.length;i++) {
    const {x,z}=waypoint(i);
    const j=(z-field.top)*stride+x-field.left;
    if(solid[j])continue;
    if(i%cols&&!solid[j-1]&&!solid[j-2]){
      grid[i]|=2;grid[i-1]|=1;
    }
    if(i>=cols&&!solid[j-stride]&&!solid[j-2*stride]){
      grid[i]|=8;grid[i-cols]|=4;
    }
  }
}
function nearestCell(p) {
  const i=cell(p.x,p.z);
  if(grid[i]&&openGround(p,waypoint(i)))return i;
  let nearest=i,d=6;
  for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++){
    const j=i+z*cols+x;
    if(!grid[j])continue;
    const q=waypoint(j),r=distance(p,q);
    if(r<d&&openGround(p,q)){nearest=j;d=r;}
  }
  return nearest;
}
const queue=new Int32Array(grid.length),prev=new Int32Array(grid.length);
const directions=[1,-1,cols,-cols];
function path(p,target) {
  const start=nearestCell(p),goal=nearestCell(target);
  let head=0,tail=1;
  prev.fill(-1);prev[start]=start;
  queue[0]=start;
  while(head<tail && prev[goal]===-1) {
    const i=queue[head++];
    for(let k=0;k<4;k++) {
      if(!(grid[i]&(1<<k)))continue;
      const j=i+directions[k];
      if(prev[j]===-1) {prev[j]=i;queue[tail++]=j;}
    }
  }
  const route=[];
  if(prev[goal]===-1)return route;
  for(let j=goal;j!==start;j=prev[j])route.push(waypoint(j));
  if(!openGround(p,route.at(-1)||target))route.push(waypoint(start));
  return route;
}
function rampGoal(p,to){
  const py=p.y||0,ty=to.y||0;
  if(p.tower||p.deck)return null;
  if(abs(py-ty)<=1.2){
    if(py<2)return null;
    const b=buildingAt(p.x,p.z),r=b?.ramps[0];
    if(!r)return to;
    const pNorth=p.z<=r.z1&&p.x>=r.x0-.5,tNorth=to.z<=r.z1&&to.x>=r.x0-.5;
    if(pNorth!==tNorth&&r.landing)return r.landing;
    return to;
  }
  const b=buildingAt(py>ty?p.x:to.x,py>ty?p.z:to.z);
  const r=b?.ramps[0];
  if(!r)return null;
  const nearLow=r.axis==='x'?r.dir>0?p.x>=r.x0-1.15&&p.x<=r.x1+.25:p.x>=r.x0-.25&&p.x<=r.x1+1.15
    :r.dir>0?p.z>=r.z0-1.15&&p.z<=r.z1+.25:p.z>=r.z0-.25&&p.z<=r.z1+1.15;
  const nearHigh=r.axis==='x'?r.dir>0?p.x>=r.x0-.25&&p.x<=r.x1+1.15:p.x>=r.x0-1.15&&p.x<=r.x1+.25
    :r.dir>0?p.z>=r.z0-.25&&p.z<=r.z1+1.15:p.z>=r.z0-1.15&&p.z<=r.z1+.25;
  const inLane=r.axis==='x'?p.z>=r.z0-.2&&p.z<=r.z1+.2:p.x>=r.x0-.2&&p.x<=r.x1+.2;
  if(ty>py){
    if(inLane&&nearLow)return r.top;
    if(py>=r.y1-.5)return to;
    return null;
  }
  if(inLane&&nearHigh)return r.bottom;
  if(py>=r.y1-.5){
    if(p.x<r.x0&&p.z<=r.z1)return {x:p.x,y:py,z:r.z1+1.5};
    if(r.landing&&p.x<r.x1&&p.z>r.z1)return r.landing;
    return r.top;
  }
  return to;
}
function approach(p,to,speed,dt) {
  const direct=rampGoal(p,to);
  if(direct){
    const a=angleTo(p,direct),d=distance(p,direct),step=Math.min(d,dt*speed);
    move(p,sin(a)*step,-cos(a)*step);
    p.yaw+=wrapAngle(a-p.yaw)*Math.min(1,dt*12);
    return;
  }
  const py=p.y||0,ty=to.y||0;
  const dest=(!p.tower&&ty-py>1.2&&buildingAt(to.x,to.z)?.ramps[0]?.bottom)||to;
  p.plan-=dt;
  if(p.plan<=0 || p.goal!==dest) {
    p.goal=dest;
    p.route=path(p,dest);
    p.plan=1.25;
  }
  while(p.route.length&&distance(p,p.route.at(-1))<.12)p.route.pop();
  const next=p.route.at(-1)||dest,angle=angleTo(p,next),step=Math.min(distance(p,next),dt*speed);
  const walked=move(p,sin(angle)*step,-cos(angle)*step);
  if(walked<step*.3) p.plan=0;
  p.yaw+=wrapAngle(angle-p.yaw)*Math.min(1,dt*12);
}
function callAlly() {
  mission.started=mission.time;
  const py=player.y||0;
  let pos;
  for(const turn of [.27,-.27,1.16,-1.16,2.3,-2.3,Math.PI]) {
    const a=player.yaw+turn;
    pos={x:player.x+sin(a)*5,z:player.z-cos(a)*5,y:py};
    if(clearCity(pos.x,pos.z,.39,py)&&sees(player,pos))break;
    pos=null;
  }
  if(!pos)pos=py<.5&&inField(player)?{...waypoint(nearestCell(player)),y:0}:{x:player.x,z:player.z,y:py};
  romelo=actor('Ron',pos.x,pos.z,100);
  romelo.y=pos.y||0;
  romelo.cool=2.9;
  romelo.lastShot=mission.time;
  mission.revive=2.3;
  player.shield=4;
  actors.push(romelo);
  const x=pos.x-.95*cos(player.yaw),z=pos.z-.95*sin(player.yaw);
  const cat=clearCity(x,z,.39,romelo.y)?{x,z}:pos;
  mission.pets.push(pet('cat',cat.x,cat.z,angleTo(cat,player),romelo));
  radio('rescue',true);
}
function hurt(amount,source) {
  const blast=source===mission.grenade;
  if(!player.hp||(!blast&&player.shield>0))return;
  const blocked=Math.min(player.armor,amount);
  player.armor-=blocked;
  amount-=blocked;
  player.hp=Math.max(0,player.hp-amount);
  mission.hurt=.53;
  mission.side=wrapAngle(angleTo(player,source)-player.yaw);
  sound('ouch');
  if(!player.hp){
    mission.driving=false;mission.car.speed=0;mission.car.steer=0;
    mission.cause=blast?'Caught in the blast':source.role==='elite'?'Hit by a marksman':'Hit by a scout';
    mission.finish=.72;
    mission.revive=0;
    mission.radioTime=0;
    sound('voice',null);
  }else if(!romelo)callAlly();
  else if(player.hp<=30&&!mission.critical){
    mission.critical=true;
    mission.coverUntil=mission.time+6;
    tell('Low health  /  Take cover');
    sound('critical');
    radio('help',true);
  }else if(!mission.radioTime&&mission.time>(mission.hitCall||0)){
    radio('hit');mission.hitCall=mission.time+16;
  }
}
function damage(enemy,n,byPlayer) {
  if(enemy.hp<=0)return;
  enemy.hurt=.22;
  enemy.hp=Math.max(0,enemy.hp-n);
  enemy.wake=0;
  if(byPlayer){
    mission.hit=.18;
    enemy.focusUntil=mission.time+6;
  }
  if(enemy.hp){
    if(enemy.role==='scout'&&mission.time>=enemy.coverAt)seekCover(enemy,byPlayer?player:romelo);
    return;
  }
  enemy.death=.68;
  mission.left--;
  if(byPlayer) mission.kills++;
  const name=enemy.role==='elite'?'Marksman':'Scout';
  tell(`${byPlayer?'Wella':'Ron'}  /  ${name} down`,1.65);
  sound('down');
  if(mission.left===1)radio('last');
  if(!mission.left&&player.hp){
    mission.finish=1.65;
    mission.radioTime=0;
    sound('voice',null);
  }
}
function reload() {
  const p=player,g=p.gun;
  if(mission.driving||p.reload||p.switching||g.ammo===g.size)return;
  if(!g.reserve){
    if(!g.ammo){
      const backup=p.guns.find(w=>w.ammo||w.reserve);
      if(backup)equip(backup);
      else tell('Out of ammo  /  Find supplies');
    }
    return;
  }
  p.reload=g.reload;
  sound('load');
  if(romelo&&mission.time>(mission.reloadCall||0)){
    radio('loading');mission.reloadCall=mission.time+20;
  }
}
function swap() {
  const p=player;
  if(mission.driving||p.switching>0)return;
  if(p.guns.length===1){tell('Walk up to a gold case');return;}
  equip(p.guns[(p.guns.indexOf(p.gun)+1)%p.guns.length]);
}
function ladderAt(p){
  if(p.climbing)return p.climbing;
  if(p.vel)return;
  if(p.deck)return distance(p,p.deck.ladder)<2.35?p.deck:null;
  return towers.find(t=>distance(p,t.ladder)<1.85);
}
function stance(name){
  const p=player;
  if(mission.driving||p.climbing||p.vel||!p.hp||mission.finish)return;
  p.stance=p.stance===name?'stand':name;
  p.lean=0;
}
function lean(p){
  p.lean=0;
  if(!input.lean||mission.driving||p.climbing||p.vel)return;
  // Keep both the view and the exposed target on this side of solid cover.
  const side=Math.sign(input.lean),dir=[side*cos(p.yaw),0,side*sin(p.yaw)];
  const reach=abs(input.lean)*.68+.12;
  p.lean=side*Math.max(0,Math.min(trace(eye(p),dir,reach),trace(chest(p),dir,reach))-.12);
}
function jump() {
  const p=player,t=ladderAt(p);
  if(mission.driving)return;
  p.stance='stand';p.lean=0;
  if(t){
    p.direction=p.climbing?-p.direction:p.deck?-1:1;
    p.stickDirection=abs(input.z)>.35?Math.sign(input.z):0;
    p.climbing=t;
    p.deck=null;
    input.aim=input.preview=false;
    sound('step');
  }else if(!p.vel){p.vel=5.6;sound('step');}
}
function climb(p,dt){
  const t=p.climbing;
  const direction=abs(input.z)>.35?Math.sign(input.z):0;
  if(direction&&direction!==p.stickDirection)p.direction=direction;
  p.stickDirection=direction;
  p.y=clamp(p.y+dt*p.direction*3.8,0,t.height);
  p.x=mix(p.x,t.x,Math.min(1,dt*14));
  p.z=t.ladder.z-1.4*clamp((p.y-t.height+1.2)/1.2,0,1);
  p.stride=.6;p.phase+=dt*8;
  mission.step+=dt*5;
  if(p.y===t.height||p.y===0){
    p.deck=p.y?t:null;
    p.climbing=null;
    if(p.deck)tell('Watchtower  /  High ground');
  }
}
function tracer(a,b,team) {
  shots.push({a,b,team,life:.103});
  for(let i=0;i<4;i++)fragments.push({pos:b,v:[rand(-1,1),rand(0,2),rand(-1,1)],life:rand(.14,.3)});
}
function look(x,y) {
  const f=(1-player.ads*(player.gun.kind==='sniper'?.78:.53))*mix(input.cameraSpeed,input.aimSpeed,player.ads);
  player.yaw+=x*f;
  if(x&&player.lean)lean(player);
  player.pitch=clamp(player.pitch-y*f,-1.13,1.07);
}
function playerFire() {
  const p=player,g=p.gun;
  if(mission.driving||input.preview||p.climbing||mission.finish||!p.hp)return;
  if(!g.ammo){reload();return;}
  g.ammo--;
  p.cool=g.rate;p.flash=.068;p.kick=Math.min(1,p.kick+(g.kind==='shotgun'?1:.62));
  sound(g.kind);
  bullet(p.yaw,p.pitch);
  if(g.kind==='shotgun'){
    const spread=.065-.022*p.ads;
    for(let i=0;i<7;i++){
      const a=i*TAU/7;
      bullet(p.yaw+spread*cos(a),p.pitch+spread*sin(a));
    }
  }
  if(!g.ammo)reload();
}
function bullet(yaw,pitch) {
  const p=player,g=p.gun,a=eye(p);
  const dir=[sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)];
  let best=trace(a,dir,g.kind==='shotgun'?28:g.kind==='sniper'?220:95),hit=null,part=0;
  for(const e of enemies) {
    if(!e.hp)continue;
    const rel=sub([e.x,0,e.z],a);
    const d=dot([rel[0],0,rel[2]],dir)/(1-dir[1]**2);
    if(d<=0||d>best+.22)continue;
    const lateral=abs(rel[0]*cos(yaw)+rel[2]*sin(yaw));
    const y=a[1]+d*dir[1]-e.y;
    const allowance=g.kind==='shotgun'?.46:.41+Math.min(.72,d*.021);
    if(lateral<=allowance && y>-.05 && y<2+allowance*.45 && sees(p,e)) {
      hit=e;best=d;part=y;
    }
  }
  const end=hit?[hit.x,hit.y+clamp(part,.33,1.8),hit.z]:add(a,mul(dir,best));
  tracer(add(a,[.22*cos(p.yaw),-.19,.22*sin(p.yaw)]),end,'player');
  if(hit)damage(hit,part>1.58?g.damage*1.65:g.damage,true);
}
function canThrow(){
  return player.grenades>0&&!mission.grenade&&!mission.driving&&!player.climbing&&player.hp>0&&!mission.finish;
}
function grenadeLaunch(){
  const p=player;
  const angle=clamp(p.pitch+.29,-1,1.25),speed=19*cos(angle);
  const pos=eye(p),hand=[.8*cos(p.yaw),-.6,.8*sin(p.yaw)];
  return {pos:add(pos,mul(hand,Math.max(0,trace(pos,hand,.39)-.09))),
    v:[speed*sin(p.yaw),19*sin(angle),-speed*cos(p.yaw)],fuse:1.65};
}
function throwGrenade(){
  if(!canThrow())return;
  const p=player;
  p.grenades--;
  mission.grenade=grenadeLaunch();
  input.aim=false;
  p.switching=.37;p.reload=0;
  sound('load');
}
// The preview advances a disposable copy with the same gravity and collisions.
function flyGrenade(g,dt){
  if(!g.v)return;
  g.v[1]-=16*dt;
  const step=hypot(...g.v)*dt,dir=unit(g.v),hit=trace(g.pos,dir,step+.09);
  g.pos=add(g.pos,mul(dir,Math.max(0,hit-.09)));
  if(hit<step+.09){
    // Drop down a wall rather than hanging in midair.
    g.v=g.v[0]||g.v[2]?[0,0,0]:null;
  }
}
function stepGrenade(dt){
  const g=mission.grenade;
  g.fuse-=dt;
  if(g.fuse<=-.4){mission.grenade=null;return;}
  if(g.exploded)return;
  flyGrenade(g,dt);
  if(g.fuse>0)return;
  g.exploded=true;
  [g.x,g.y,g.z]=g.pos;
  sound('boom',distance(player,g));
  for(const e of [...enemies,player]){
    const delta=sub(chest(e),g.pos),range=hypot(...delta);
    if(!e.hp||range>=8||trace(g.pos,unit(delta),range)<range-.01)continue;
    const amount=Math.round(315*(1-range/8));
    if(e===player)hurt(amount,g);
    else damage(e,amount,true);
  }
}
function stepPlayer(dt) {
  const p=player;
  if(mission.driving){
    stepCar(dt);
    updateDistrict();
    p.cool=Math.max(0,p.cool-dt);
    p.flash=Math.max(0,p.flash-dt);
    p.kick=Math.max(0,p.kick-dt*4.3);
    p.shield=Math.max(0,p.shield-dt);
    p.switching=Math.max(0,p.switching-dt);
    return;
  }
  if(p.climbing)climb(p,dt);
  else{
    const len=Math.max(1,hypot(input.x,input.z));
    const running=input.sprint&&p.stance==='stand'&&!input.aim&&!input.shoot&&!input.preview&&!input.lean;
    const speed=dt*(p.ads>0.5?3.35:running?8:5.65)*(p.stance==='crawl'?.29:p.stance==='crouch'?.62:1)/len;
    mission.step+=move(p,(input.x*cos(p.yaw)+input.z*sin(p.yaw))*speed,(input.x*sin(p.yaw)-input.z*cos(p.yaw))*speed);
    const floor=p.deck?.height||floorAt(p.x,p.z,p.y);
    const wasGrounded=p.vel<=0&&p.y>=floor&&p.y-floor<=.4;
    p.vel-=16*dt;p.y=Math.max(floor,p.y+p.vel*dt);
    if(wasGrounded&&p.y>floor)p.y=floor;
    if(p.y===floor)p.vel=0;
  }
  updateDistrict();
  lean(p);
  if(mission.step>2.05&&!p.vel) {sound('step');mission.step=0;}
  p.cool=Math.max(0,p.cool-dt);
  p.flash=Math.max(0,p.flash-dt);
  p.kick=Math.max(0,p.kick-dt*4.3);
  p.shield=Math.max(0,p.shield-dt);
  p.switching=Math.max(0,p.switching-dt);
  const zoom=input.aim&&!input.preview&&!p.reload&&!p.climbing?1:0;
  p.ads=abs(p.ads-zoom)<.001?zoom:mix(p.ads,zoom,Math.min(1,dt*12));
  if(p.reload){
    p.reload=Math.max(0,p.reload-dt);
    if(!p.reload) {
      const g=p.gun,n=Math.min(g.size-g.ammo,g.reserve);
      g.ammo+=n;g.reserve-=n;
      sound('click');
    }
  }
  if(!p.climbing){
    const i=mission.loot.findIndex(l=>abs(p.y-(l.y||0))<1.35&&distance(p,l)<1.7&&sees(p,{...l,y:(l.y||0)-.86}));
    if(i>=0)collect(mission.loot.splice(i,1)[0].kind);
  }
  if(!p.climbing&&!input.preview&&(input.shoot||input.aim)){
    const [x,y,z]=eye(p);
    let best=.122,target;
    for(const e of enemies){
      if(!e.hp)continue;
      const yaw=wrapAngle(Math.atan2(e.x-x,z-e.z)-p.yaw);
      const pitch=Math.atan2(e.y+1.27-y,hypot(e.x-x,e.z-z))-p.pitch;
      const d=hypot(yaw,pitch);
      if(d<best&&sees(p,e)){best=d;target={yaw,pitch};}
    }
    if(target){
      p.yaw+=target.yaw*dt*4;p.pitch+=target.pitch*dt*4;
      if(p.lean)lean(p);
    }
  }
  if(input.shoot&&!p.cool&&!p.reload&&!p.switching)playerFire();
}
function seekCover(bot,source){
  if((bot.y||0)>1)return;
  bot.coverAt=mission.time+8;
  let nearest=8;
  const x0=spatial?clamp(Math.floor((bot.x-11-cityBounds.left)/bucketSize),0,bCols-1):0;
  const x1=spatial?clamp(Math.floor((bot.x+11-cityBounds.left)/bucketSize),0,bCols-1):0;
  const z0=spatial?clamp(Math.floor((bot.z-11-cityBounds.top)/bucketSize),0,bRows-1):0;
  const z1=spatial?clamp(Math.floor((bot.z+11-cityBounds.top)/bucketSize),0,bRows-1):0;
  const stamp=++rayStamp;
  function check(b){
    if(b.y||b.h<1.55||distance(bot,b)>11)return;
    const dx=b.x-source.x,dz=b.z-source.z;
    const side=abs(dx)>abs(dz);
    const spot={x:b.x+(side?Math.sign(dx)*(b.w/2+.85):0),y:0,
      z:b.z+(side?0:Math.sign(dz)*(b.l/2+.85))};
    const d=distance(bot,spot);
    if(d<nearest&&clearSpace(spot.x,spot.z)&&!sees(source,spot)){
      nearest=d;bot.cover=spot;
    }
  }
  if(!spatial){for(const b of blocks)check(b);}
  else for(let gz=z0;gz<=z1;gz++)for(let gx=x0;gx<=x1;gx++){
    for(const b of spatial[gz*bCols+gx]){if(b._ray!==stamp){b._ray=stamp;check(b);}}
  }
  if(bot.cover){
    bot.hideUntil=mission.time+2.9;
    if(mission.time>(mission.warning||0)){
      radio('cover');mission.warning=mission.time+18;
    }
  }
}
function stepEnemy(bot,dt) {
  const elite=bot.role==='elite';
  if(bot.wake>mission.time)return;
  bot.cool-=dt;
  // Firing back draws individual scouts away from Ron.
  const protects=romelo&&!(bot.focusUntil>mission.time)&&(mission.time<mission.coverUntil||
    bot.flank<0&&distance(bot,romelo)<distance(bot,player)+3&&sees(bot,romelo));
  const target=protects?romelo:player;
  const d=distance(bot,target);
  const visible=sees(bot,target);
  const drop=mission.drop;
  if(bot.cover&&mission.time<bot.hideUntil){
    approach(bot,bot.cover,4.6,dt);
    return;
  }
  bot.cover=null;
  if(drop?.scout===bot&&distance(bot,drop)>1.6){
    approach(bot,drop,3.5,dt);
    return;
  }
  if(!visible||d>(elite?62:23)) {
    if(bot.tower||!inField(target)){bot.stride=0;return;}
    if(!elite&&d>12&&(bot.y||0)<1&&abs((bot.y||0)-(target.y||0))<1.2){
      if(!bot.wing||mission.time>=bot.rethink){
        const a=angleTo(bot,target);
        const x=target.x+bot.flank*10*cos(a),z=target.z+bot.flank*10*sin(a);
        bot.wing=clearSpace(x,z)?{x,z}:target;
        bot.rethink=mission.time+4;
      }
      if(distance(bot,bot.wing)>2){
        approach(bot,bot.wing,3.5,dt);
        return;
      }
    }
    approach(bot,target,elite?2.9:3.6,dt);
    return;
  }
  bot.yaw=angleTo(bot,target);
  const k=elite?0:sin(mission.time*1.55+bot.flank)*dt*2.15;
  const retreat=d<5?dt*2.8:0;
  if(!bot.tower)move(bot,k*cos(bot.yaw)-retreat*sin(bot.yaw),k*sin(bot.yaw)+retreat*cos(bot.yaw));
  bot.plan=0;
  if(bot.cool>0||!sees(bot,target))return;
  if(elite)bot.cool=3.2;
  else{
    bot.burst=(bot.burst||0)+1;
    bot.cool=bot.burst%3?.18:rand(2.3,3.2);
  }
  bot.flash=.091;
  const from=eye(bot);from[1]-=.19;
  const to=chest(target);
  const hit=elite||random()<(d<13?.78:.6);
  if(!hit){to[0]+=rand(-1.6,1.6);to[1]+=1.2;}
  tracer(from,to,'enemy');
  sound(elite?'sniper':'enemy',d);
  if(hit&&target===player)hurt(elite?38:13,bot);
}
function stepDrop(dt){
  const m=mission;
  if(!m.drop&&m.time>=m.nextDrop){
    m.drop={...landingSites[m.drops++%landingSites.length],y:16,age:0};
    tell('Airdrop inbound',3);
  }
  const d=m.drop;
  if(!d)return;
  d.age+=dt;
  if(!d.called&&!m.radioTime&&!m.revive&&d.age<10){
    radio('drop');d.called=true;
  }
  d.y=16*clamp((13-d.age)/9,0,1);
  if(d.y)return;
  if(!d.landed){
    d.landed=true;
    tell('Airdrop  /  Follow the red smoke',3);
    for(const e of enemies){
      if(e.hp&&e.role==='scout'&&(!d.scout||distance(e,d)<distance(d.scout,d)))d.scout=e;
    }
    if(d.scout)d.scout.wake=0;
    sound('down');
  }
  if(distance(player,d)<2.45&&player.y<1.5){
    player.hp=100;player.armor=75;
    const sniper=player.guns.find(g=>g.kind==='sniper');
    if(sniper)equip(sniper);
    else collect('sniper');
    for(const g of player.guns){
      g.ammo=g.size;
      g.reserve=Math.max(g.reserve,g.size*(g.kind==='sniper'?3:4));
    }
    tell('Sniper  /  Armor  /  Ammo',3);
    radio('loot',true);
    sound('heal');
  }else if(d.age>=26&&d.scout?.hp&&distance(d.scout,d)<2.45){
    d.scout.maxHP+=50;
    d.scout.hp=d.scout.maxHP;
    tell('Scout claimed the airdrop',3);
  }else if(d.age<54)return;
  m.drop=null;
  m.nextDrop=m.time+22;
}
function stepEvents(dt,prevTime){
  const m=mission;
  if(!romelo&&m.time>=18)callAlly();
  if(m.time>=2.25&&prevTime<2.25)radio('contact');
  if(m.time>=10&&prevTime<10&&enemies[4].hp&&romelo)radio('sniper');
  if(m.time>=19&&prevTime<19)radio('flank');
  if(!m.plaza&&distance(player,plaza)<9){
    m.plaza=m.time;
    sound('boom');
  }
  stepDrop(dt);
}
// Get a clear angle if a chase stalls, e.g. directly under the sniper's deck.
function reposition(ally,target){
  for(const radius of [18,12,7,3,1])for(let i=0;i<16;i++){
    const a=i*TAU/16;
    const pos={x:target.x+radius*sin(a),y:0,z:target.z-radius*cos(a)};
    if(clearSpace(pos.x,pos.z)&&sees(pos,target)){
      ally.x=pos.x;ally.z=pos.z;ally.plan=0;
      return;
    }
  }
}
function stepAlly(dt) {
  const ally=romelo;
  ally.cool-=dt;
  if(mission.driving){
    ally.x=mission.car.x;ally.z=mission.car.z;ally.stride=0;
    return;
  }
  if(mission.revive>0) {
    mission.revive=Math.max(0,mission.revive-dt);
    // Run down the flank instead of crossing the player's line of fire.
    if(!inField(ally)||!inField(player)){
      ally.yaw=angleTo(ally,player);ally.stride=0;
    }else if(!sees(ally,player))approach(ally,player,7.5,dt);
    else if(distance(ally,player)>3.45) {
      ally.yaw=angleTo(ally,player);
      move(ally,sin(ally.yaw)*dt*5,-cos(ally.yaw)*dt*5);
    } else {
      ally.stride=0;
      ally.yaw+=wrapAngle(player.yaw-ally.yaw)*Math.min(1,dt*8);
    }
    if(!mission.revive) {
      player.hp=100;
      for(const g of player.guns)g.reserve=Math.max(g.reserve,g.size*3);
      mission.coverUntil=mission.time+10;
      tell('Health & ammo restored',2.2);
      sound('heal');
      mission.thanks=true;
    }
    return;
  }
  if(mission.thanks&&!mission.radioTime){mission.thanks=false;radio('thanks');}
  const coverLeft=mission.coverUntil-mission.time;
  if(coverLeft>0&&coverLeft<4&&!mission.radioTime&&mission.coverCall!==mission.coverUntil){
    radio(mission.critical?'hold':distance(ally,player)<4?'close':'guard');
    mission.coverCall=mission.coverUntil;
  }
  // Finish one pursuit before switching, even when two targets trade places.
  let target=ally.target;
  if(!target?.hp) {
    let best=Infinity;
    target=null;
    for(const e of enemies) {
      if(!e.hp) continue;
      const score=distance(ally,e)+.55*distance(player,e)+(sees(ally,e)?0:18)+(e.wake>mission.time?70:0);
      if(score<best){best=score;target=e;}
    }
    ally.target=target;
  }
  if(!target)return;
  if(mission.time-ally.lastShot>16&&inField(target)&&(target.y||0)<1&&(!sees(ally,target)||distance(ally,target)>64))reposition(ally,target);
  const d=distance(ally,target);
  if(!sees(ally,target)||d>64) {
    if(!inField(ally)){ally.stride=0;return;}
    approach(ally,target.tower?target.tower.ladder:target,6.1,dt);
    return;
  }
  const a=angleTo(ally,target);
  ally.yaw+=wrapAngle(a-ally.yaw)*Math.min(1,dt*13);
  const lateral=(ally.x-player.x)*cos(player.yaw)+(ally.z-player.z)*sin(player.yaw);
  if(distance(ally,player)<4&&abs(lateral)<.8) {
    const step=(lateral<0?-1:1)*dt*3;
    move(ally,cos(player.yaw)*step,sin(player.yaw)*step);
  } else if(ally.cool>.8&&d<33&&distance(ally,player)>5&&sees(ally,player)) {
    const back=angleTo(ally,player);
    move(ally,sin(back)*dt*2.8,-cos(back)*dt*2.8);
  } else ally.stride=0;
  if(ally.cool>0||!sees(ally,target))return;
  ally.yaw=a;
  ally.lastShot=mission.time;
  ally.cool=mission.left<=2?3.65:5.85;
  ally.flash=.105;
  const start=eye(ally);start[1]-=.19;
  tracer(start,chest(target),'ally');
  sound('sniper',distance(ally,player));
  damage(target,90,false);
}
function simulate(dt) {
  const m=mission,prevTime=m.time;
  m.time+=dt;
  for(const key of ['hurt','hit','toastTime','radioTime'])m[key]=Math.max(0,m[key]-dt);
  for(const p of actors) {
    p.hurt=Math.max(0,p.hurt-dt);
    p.flash=Math.max(0,p.flash-dt);
    if(!p.hp)p.death=Math.max(0,p.death-dt);
  }
  if(m.finish>0) {
    m.finish-=dt;
    player.flash=0;player.kick=0;
    if(m.finish<=0){
      if(player.hp)win();
      else lose();
    }
  } else {
    stepPlayer(dt);
    if(m.grenade&&!m.finish)stepGrenade(dt);
    if(!m.finish)stepEvents(dt,prevTime);
    for(const bot of enemies)if(bot.hp&&!m.finish)stepEnemy(bot,dt);
    if(romelo&&!m.finish)stepAlly(dt);
    if(!m.finish)stepPets(dt);
  }
  for(const s of shots)s.life-=dt;
  shots=shots.filter(s=>s.life>0);
  for(const s of fragments){
    s.life-=dt;s.v[1]-=dt*7;s.pos=add(s.pos,mul(s.v,dt));
  }
  fragments=fragments.filter(s=>s.life>0);
}
