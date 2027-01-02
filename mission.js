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
  pistol:{name:'Pistol',size:12,damage:34,head:350,rate:.27,reload:1.08},
  rifle:{name:'M4',size:30,damage:32,head:350,rate:.105,reload:1.52},
  shotgun:{name:'Shotgun',size:6,damage:36,head:80,pairGap:.30,rate:1.26,reload:1.85,full:12,max:55,floor:.3},
  sniper:{name:'Sniper',size:5,damage:140,head:400,rate:1.08,reload:2.1},
  gatling:{name:'Gatling',size:0,damage:30,head:140,rate:.055,reload:0,unlimited:true}
};
const shotgunSpread=p=>.135-.07*p.ads;
function gun(kind){
  const spec=stats[kind];
  return {kind,...spec,cool:0,followUp:false,ammo:spec.size,reserve:spec.unlimited?0:spec.size*(kind==='sniper'?3:4)};
}
const lootName=kind=>kind==='medkit'?'Medkit':kind==='grenade'?'Grenades':stats[kind].name;
const landingSites=[{x:16,z:21},{x:-42,z:3},{x:63,z:-1}];
// Silent English callouts: speaker, text and display length in seconds.
const lines={
  ready:[["HQ","MOVE OUT",1.6],["HQ","CLEAR THE AREA",1.8]],
  contact:[["ALERT","CONTACT",1.6],["ALERT","ENEMY SPOTTED",1.6]],
  rescue:[["ALLY","COVERING YOU",1.9],["ALLY","STAY DOWN",1.8]],
  thanks:[["ALLY","CLEAR TO MOVE",1.7],["ALLY","GOOD TO GO",1.6]],
  loading:[["YOU","RELOADING",1.3],["YOU","COVERING RELOAD",1.4]],
  sniper:[["ALLY","SNIPER",1.8],["ALLY","TOWER SNIPER",1.9]],
  flank:[["ALERT","FLANKING",1.6],["ALERT","INCOMING",1.5]],
  cover:[["ALERT","ENEMY IN COVER",1.5],["ALERT","TAKING COVER",1.5]],
  drop:[["HQ","DROP",1.9],["HQ","SUPPLY DROP",1.9]],
  loot:[["YOU","SUPPLIED",1.5],["YOU","GEAR READY",1.5]],
  help:[["ALERT","LOW HEALTH",1.8],["ALERT","FIND COVER",1.7]],
  hit:[["ALERT","TAKING FIRE",1.5],["ALERT","HIT",1.4]],
  hold:[["ALLY","HOLD POSITION",1.7],["ALLY","HOLD COVER",1.6]],
  guard:[["ALLY","COVERING",1.6],["ALLY","MOVING UP",1.6]],
  close:[["ALLY","STAY CLOSE",1.6],["ALLY","ON YOU",1.5]],
  last:[["HQ","ONE LEFT",1.6],["HQ","FINAL TARGET",1.7]],
  behind:[["ALLY","BEHIND",1.7],["ALLY","BEHIND YOU",1.7]],
  horde:[["ALERT","WAVE INCOMING",1.8],["ALERT","MULTIPLE TARGETS",1.8]],
  saved:[["HQ","SURVIVOR SAFE",1.8],["HQ","RESCUE COMPLETE",1.8]]
};
const input={x:0,z:0,shoot:false,aim:false,lean:0,preview:false,sprint:false,touch:false,cameraSpeed:1,aimSpeed:1};
let gameMode='campaign',difficulty='normal';
const navBounds=cityBounds;
const inNav=p=>p.x>=navBounds.left&&p.x<=navBounds.right&&p.z>=navBounds.top&&p.z<=navBounds.bottom;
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
  return !d||trace([a.x,ay+.28,a.z],[(b.x-a.x)/d,(by-ay)/d,(b.z-a.z)/d],d,true)>=d;
}
const petOffset=(o,side,lead)=>({
  x:o.x+side*cos(o.yaw)+lead*sin(o.yaw),
  z:o.z+side*sin(o.yaw)-lead*cos(o.yaw),
  y:o.y||0
});
function stepPets(dt){
  for(const p of mission.pets){
    const o=p.owner;
    if(o&&mission.driving){
      p.x=mission.car.x;p.z=mission.car.z;p.y=0;p.ox=o.x;p.oz=o.z;p.target=null;p.stride=0;
      continue;
    }
    const free=o&&!inNav(o);
    if(o){
      if(hypot(o.x-p.ox,o.z-p.oz)>.48||abs((o.y||0)-(p.oy||0))>.6){
        p.ox=o.x;p.oz=o.z;p.oy=o.y||0;
        if(o.deck||o.climbing)p.target=(o.deck||o.climbing).ladder;
        else{
          // Trail behind the player so the dog stays out of sightlines and movement paths.
          const spots=o===player?[[1.2,-1.5],[-1.2,-1.5],[0,-1.5]]:[[1,-.6]];
          p.target=spots.map(([s,l])=>petOffset(o,s,l)).find(q=>
            (free?clearCity(q.x,q.z,.6,q.y):clearNav(q.x,q.z,.6,q.y))&&openGround(o,q))||
            (o!==player||distance(p,o)>2.5?o:null);
        }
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
const civShirts=[0x3e7fb5,0xe36d4f,0xf2c86b,0x529e6e,0xd65a8a,0xece5d8,0x7c62b5];
const civPants=[0x263242,0x4d4338,0x2f4858,0x3b3536];
const civSkins=[0xc28562,0xad6d4a,0xd19c77];
const civHairs=[0x1b171b,0x2f211c];
const civBags=[0xd9483b,0x2a8c7b,0xf0b83a,0x3d6aa3,0xe87b48];
function makeCivilians(){
  const defs=[
    // Window shoppers pausing toward store facades.
    ['shop',[[33,83.5,Math.PI],[38,92,-1.15],[42,83.5,Math.PI],[61,83.5,Math.PI],[67,83.5,Math.PI]]],
    ['shop',[[59,68.5,0],[65,62,-1.57],[69,68.5,0],[46,83.5,Math.PI]]],
    ['shop',[[10,83.5,Math.PI],[14,92,-1.4],[19,83.5,Math.PI],[34,83.5,Math.PI],[21,100.5,0]]],
    ['shop',[[-29,80.5,Math.PI],[-26,89,-1.5],[-14.5,88,-Math.PI/2],[-26,97.5,0]]],
    ['shop',[[-5,-10,0],[-2,-19,-1.4],[3,-10,0],[-12,-18,Math.PI/2]]],
    ['shop',[[-117,-20,-Math.PI/2],[-117,-29,-Math.PI/2],[-117,-34,-Math.PI/2]]],
    // Sidewalk & arcade travelers.
    ['travel',[[-40,67],[14,67],[64,67],[95,67],[95,30],[95,-20]]],
    ['travel',[[14,82],[14,92],[14,104],[-9,108],[-9,145],[14,162]]],
    ['travel',[[-9,82],[-9,120],[-9,156],[-35,123],[-60,123]]],
    ['travel',[[122,121],[148,121],[148,141],[148,159],[174,141]]],
    ['travel',[[-62,-68],[0,-68],[50,-68],[95,-68],[95,-25]]],
    ['travel',[[-94,45],[-90,10],[-84,-30],[-78,-66],[-40,-64]]],
    // Plaza, Cathedral & Downtown sightseers.
    ['sightsee',[[-15,30,Math.PI/2],[-23,23,Math.PI],[-31,31,-Math.PI/2],[-23,40,0]]],
    ['sightsee',[[35,34,Math.PI/2],[43,27,Math.PI],[51,35,-Math.PI/2],[43,43,0]]],
    ['sightsee',[[24,-80,0],[32,-80,0],[28.5,-85,0],[35,-76,-Math.PI/4]]],
    ['sightsee',[[0,6,Math.PI/2],[8,11,0],[16,4,-Math.PI/2],[8,-6,Math.PI]]],
    ['vendor',[[33.5,90.5,2],[33.5,91.3,2]]],
    ['vendor',[[10,90.5,2],[10,91.3,2]]],
    ['sightsee',[[36,34,-Math.PI/2],[44,27,-2],[52,35,-1.5],[44,43,0]]],
    ['travel',[[15.5,82],[15.5,92],[15.5,104],[-7,108],[-7,145],[15.5,162]]],
    ['shop',[[-285,-62,0],[-286,-115,-1.2],[-287,-62,Math.PI],[-289,-18,1.2]]],
    ['shop',[[36,334,Math.PI],[42,375,-1.3],[42,406,0],[72,410,0]]],
    ['sightsee',[[155,-340,0],[151,-360,1.57],[165,-387,Math.PI],[185,-356,-1.57]]],
    ['sightsee',[[855,129,1.57],[879,136,-1.57],[867,147,0],[861,120,2.2]]]
  ];
  return defs.map(([kind,route],i)=>{
    const [x,z,faceYaw]=route[0];
    return {
      id:i,kind,x,z,y:0,yaw:faceYaw??0,stops:route.map(([x,z,face])=>({x,z,face})),stop:1,
      plan:0,route:[],stall:0,
      wait:kind==='travel'?0:1.2+(i%3)*.9,phase:i*.7,stride:0,panic:0,fx:x,fz:z,
      speed:kind==='travel'?1.95:1.45,
      shirt:civShirts[i%civShirts.length],pants:civPants[i%civPants.length],
      skin:civSkins[i%civSkins.length],hair:civHairs[i%civHairs.length],bag:civBags[i%civBags.length]
    };
  });
}
function alertCivilians(origin,radius=38){
  if(!mission?.civilians)return;
  for(const c of mission.civilians){
    if(distance(c,origin)<=radius){
      if(!c.panic){
        c.flee=1.15;c.plan=0;c.shelter=null;
      }
      c.panic=Math.max(c.panic,7+Math.random()*4);
      c.fx=origin.x;c.fz=origin.z;c.wait=0;
    }
  }
}
function findShelter(c){
  let best=56,target;
  for(const b of buildings){
    if(inside(b,c.x,c.z))return {x:c.x,z:c.z};
    for(const d of b.doors){
      const dist=distance(c,d);
      if(d.hp||dist>=best)continue;
      const sign=Math.sign((b.z-d.z)*d.ux-(b.x-d.x)*d.uz);
      const x=d.x-sign*d.uz*1.9,z=d.z+sign*d.ux*1.9;
      if(clearCity(x,z,.5)){best=dist;target={x,z};}
    }
  }
  return target;
}
function stepCivilians(dt){
  for(const c of mission.civilians||[]){
    if(c.panic>0){
      c.panic=Math.max(0,c.panic-dt);
      c.flee-=dt;
      if(c.flee<=0&&c.shelter===null)c.shelter=findShelter(c);
      if(!c.panic){
        c.wait=1+Math.random();c.plan=0;c.stride=0;c.stall=0;
        continue;
      }
      if(c.shelter){
        if(distance(c,c.shelter)>.6)approach(c,c.shelter,5.2,dt);
        else c.stride=0;
        continue;
      }
      const base=angleTo({x:c.fx,z:c.fz},c);
      const speed=5.2*dt;
      let moved=0;
      for(const off of [0,1.25,-1.25,2.4]){
        const a=base+off,dx=sin(a)*speed,dz=-cos(a)*speed;
        const ax=c.x,az=c.z;
        if(clearCity(c.x+dx,c.z,.39,c.y)&&!trafficHit(c.x+dx,c.z,.4))c.x+=dx;
        if(clearCity(c.x,c.z+dz,.39,c.y)&&!trafficHit(c.x,c.z+dz,.4))c.z+=dz;
        moved=hypot(c.x-ax,c.z-az);
        if(moved>.005){c.yaw+=wrapAngle(a-c.yaw)*Math.min(1,dt*12);break;}
      }
      c.phase+=moved*3.2;c.stride=mix(c.stride,moved>.001?1:0,.3);
      continue;
    }
    if(c.wait>0){
      c.wait-=dt;
      c.stride=Math.max(0,c.stride-dt*5);
      const look=c.stops[(c.stop-1+c.stops.length)%c.stops.length].face;
      if(look!==undefined)c.yaw+=wrapAngle(look-c.yaw)*Math.min(1,dt*5);
      continue;
    }
    const t=c.stops[c.stop],d=distance(c,t);
    if(d<.55||c.stall>3){
      c.stop=(c.stop+1)%c.stops.length;c.stall=0;c.plan=0;
      c.wait=c.kind==='travel'?0:2.4+Math.random()*2.8;
      c.stride=Math.max(0,c.stride-dt*5);
      continue;
    }
    const friend=c.id===7?mission.civilians[19]:c.id===19?mission.civilians[7]:null;
    if(friend&&!friend.panic&&friend.stop!==c.stop&&c.stop===(friend.stop+1)%c.stops.length&&
      distance(c,friend)<7&&!c.waited){
      c.waited=true;c.wait=1.3;c.yaw=angleTo(c,friend);continue;
    }
    const x=c.x,z=c.z;
    approach(c,t,c.speed,dt);
    c.stall=hypot(x-c.x,z-c.z)<dt*.2?c.stall+dt:0;
    if(c.stall===0&&friend?.stop===c.stop)c.waited=false;
  }
}
// A lane pair forms a circuit; turns are taken at the ends of each street.
function makeTraffic(){
  return [
    ['jeep',9,[[145,79],[199,78],[302,80],[475,80],[480,85],[302,85],[199,84],[145,85]]],
    ['trike',6,[[46,77],[72,78],[78,73],[46,72]]],
    ['taxi',13,[[198,52],[197,-187],[196,-395],[193,-559],[199,-562],[202,-393],[204,-187],[204,52]]],
    ['jeep',11,[[-28,242],[-38,424],[-32,430],[-22,242]]],
    ['trike',7,[[-412,62],[-218,62],[-218,67],[-412,67]]],
    ['taxi',12,[[-349,-181],[128,-186],[134,-192],[-349,-187]]]
  ].map(([kind,speed,route])=>{
    const [x,z]=route[0],stops=route.map(([x,z])=>({x,z}));
    const v={kind,speed,x,z,stops,stop:1,hw:kind==='jeep'?1.54:1.1,hl:kind==='jeep'?3.7:kind==='taxi'?2.4:1.45};
    v.yaw=angleTo(v,stops[1]);
    return v;
  });
}
function inVehicle(v,x,z,pad){
  const dx=x-v.x,dz=z-v.z;
  return abs(dx)<6+pad&&abs(dz)<6+pad&&abs(dx*cos(v.yaw)+dz*sin(v.yaw))<v.hw+pad&&abs(dx*sin(v.yaw)-dz*cos(v.yaw))<v.hl+pad;
}
function trafficHit(x,z,pad){
  return mission?.traffic.some(v=>inVehicle(v,x,z,pad));
}
function vehicleAt(x,z,pad){
  if(inVehicle(mission.car,x,z,pad))return mission.car;
  return mission.traffic.find(v=>inVehicle(v,x,z,pad));
}
function vehicleTop(v,x,z){
  if(v.kind==='jeep')return 2.68;
  if(v.kind==='trike')return 1.93;
  const localZ=(z-v.z)*cos(v.yaw)-(x-v.x)*sin(v.yaw);
  return abs(localZ-.28)<=1.175?1.83:1.14;
}
function stepTraffic(dt){
  for(const v of mission.traffic){
    const t=v.stops[v.stop];
    if(distance(v,t)<.3){v.stop=(v.stop+1)%v.stops.length;continue;}
    const a=angleTo(v,t),step=Math.min(distance(v,t),v.speed*dt);
    const x=v.x+sin(a)*step,z=v.z-cos(a)*step;
    const next={...v,x,z,yaw:a};
    if(inVehicle(next,player.x,player.z,.9)||inVehicle(next,mission.car.x,mission.car.z,2.65)||
       mission.civilians.some(c=>inVehicle(next,c.x,c.z,.65))){
      if(mission.time>(v.horn||0)&&distance(player,v)<36){
        sound('horn',distance(player,v));v.horn=mission.time+7;
      }
      continue;
    }
    v.x=x;v.z=z;v.yaw=a;
    if(distance(player,v)<26&&mission.time>(v.engine||0)){
      sound('street',distance(player,v));v.engine=mission.time+.8;
    }
  }
}
function spawnWave(wave){
  const count=8+(wave-1)*4,list=[];
  const level=mission.level;
  // Expand the ring around the squad, including when they drive away from the Plaza.
  for(let ring=0;list.length<count&&ring<120;ring++){
    const n=12+ring*6,r=26+ring*5;
    for(let i=0;i<n&&list.length<count;i++){
      const a=(i/n+wave*.027+ring*.183)*TAU;
      const pos=waypoint(cell(player.x+r*cos(a),player.z+r*sin(a)));
      if(!grid[cell(pos.x,pos.z)]||distance(player,pos)<19||!clearCity(pos.x,pos.z,.55)||
        trafficHit(pos.x,pos.z,.5)||inBuilding(pos.x,pos.z,.5)||list.some(z=>distance(z,pos)<2))continue;
      const j=list.length,brute=wave>=3&&j%7===6,runner=wave>=2&&j%4===2&&!brute;
      const bot=actor('zombie',pos.x,pos.z,Math.round((120+wave*20)*(brute?1.8:runner?.72:1)*(1+.12*level)));
      bot.variant=brute?'brute':runner?'runner':'shambler';
      bot.yaw=angleTo(bot,player);bot.wake=0;bot.cool=.6;
      bot.speed=Math.min(4.6,2.65+wave*.19)*(brute?.7:runner?1.42:1);
      bot.flank=j%2?1:-1;bot.coverAt=0;
      list.push(bot);
    }
  }
  enemies=list;
  actors=romelo?[...enemies,romelo]:[...enemies];
  mission.wave=wave;mission.left=enemies.length;mission.prep=0;
  if(wave>mission.best){
    mission.best=wave;
    try{localStorage.setItem('wella.wave.'+mission.difficulty,String(wave));}catch{}
  }
  if(wave===1||!mission.objective){
    const type=wave%2?'rescue':'supply';
    const pool=type==='rescue'?mission.civilians:mission.loot.filter(l=>!l.y);
    const target=pool.filter(t=>distance(t,player)>12).sort((a,b)=>distance(a,player)-distance(b,player))[0];
    if(target)mission.objective={type,target};
  }
}
function stepSurvival(dt){
  const m=mission;
  if(m.prep>0){
    m.prep=Math.max(0,m.prep-dt);
    if(!m.prep){
      spawnWave(m.wave+1);
      tell(`Wave ${m.wave} · ${m.left} zombies`,2.2);
    }
  }
  const job=m.objective;
  if(!job)return;
  const rescue=job.type==='rescue',t=job.target;
  if(rescue?distance(player,t)<2.4&&!m.driving&&sees(player,t):!m.loot.includes(t)){
    m.objective=null;
    if(rescue){player.kits++;m.rescued++;radio('saved',true);}
    else{player.armor=75;player.grenades+=2;}
    tell(rescue?'Survivor safe · +1 medkit':'Supply run · Armor + grenades',2.3);
  }
}
function bestWave(){
  try{return Number(localStorage.getItem('wella.wave.'+difficulty))||0;}catch{return 0;}
}
function begin(mode=gameMode) {
  if(mission?.closed.size){
    for(const d of mission.closed)d.hp=0;
    mission.closed.clear();
    grid.set(openGrid);
  }
  for(const d of doors)d.changed=undefined;
  gameMode=mode==='zombies'?'zombies':'campaign';
  const pistol=gun('pistol');
  const start=gameMode==='zombies'?spawn:{x:7.5,z:93.2};
  player=Object.assign(actor('Wella',start.x,start.z,100),{
    yaw:gameMode==='zombies'?0:1.3,pitch:-.018,vel:0,gun:pistol,guns:[pistol],primary:null,grenades:0,kits:0,stance:'stand',lean:0,
    reload:0,healing:0,kick:0,ads:0,shield:0,armor:0,switching:0,vx:0,vz:0,cyborg:0,spin:0,spool:0
  });
  romelo=null;
  const west=towers[1];
  const plazaDefs=[[14.65,36],[9,47],[39,40],[-10,51],[west.x+2.25,west.z+1.12],
    [-38,5],[51,-4],[-65,-37],[89,29],[28,-62]];
  const downtownDefs=[
    [3,-16.2,3.4,'scout',34],[38,92,0,'scout',20],[-26,101,0,'scout',38],
    [-9,126,0,'scout',44],[-60,121,0,'elite',52],[14,178,0,'scout',36],
    [148,141,0,'scout',42],[162,145,0,'scout',42],[28.5,-124,0,'elite',46],
    [-118,-24,0,'scout',44]
  ];
  enemies=gameMode==='zombies'?[]:[
    ...plazaDefs.map(([x,z],i)=>{
      const elite=i===0||i===4;
      const bot=actor(elite?'elite':'scout',x,z,elite?280:185);
      if(i===4){bot.tower=west;bot.y=west.height;}
      bot.yaw=angleTo(bot,player);
      bot.wake=[0,0,3,6,9,22,30,41,52,65][i];
      bot.cool=i?i===1?6:1.65:4.1;
      bot.flank=i%2?1:-1;
      bot.coverAt=0;
      return bot;
    }),
    ...downtownDefs.map(([x,z,y,role,wakeDist],i)=>{
      const elite=role==='elite';
      const bot=actor(role,x,z,elite?280:185);
      bot.y=y;bot.yaw=angleTo(bot,player);
      bot.wake=999;bot.wakeDist=wakeDist;
      bot.cool=elite?3.4:1.9;bot.flank=i%2?1:-1;bot.coverAt=0;
      return bot;
    })
  ];
  actors=[...enemies];
  shots=[];fragments=[];
  const level=difficulty==='veteran'?2:difficulty==='hard'?1:0;
  if(level)for(const e of enemies){
    e.hp=e.maxHP=Math.round(e.maxHP*(1+.12*level));e.cool*=1-.12*level;
  }
  const dogAt=petOffset(player,1.2,gameMode==='zombies'?-1.5:-1);
  mission={mode:gameMode,wave:gameMode==='zombies'?1:0,difficulty,level,prep:0,best:bestWave(),rescued:0,
    time:0,kills:0,left:enemies.length,hit:0,heavyHit:0,headHit:0,hurt:0,side:0,started:null,finish:0,step:0,
    grace:gameMode==='zombies'?0:10,killer:null,
    toast:'',toastTime:0,radio:'',radioTime:0,radioCheck:0,ambientAt:2,revive:0,coverUntil:0,drop:null,nextDrop:14,drops:0,
    car:{...carSpawn,hw:1.025,hl:2.3,speed:0,steer:0},driving:false,district:districts[0].name,building:gameMode==='zombies'?'':'Gonzaga Arcade',closed:new Set(),
    loot:scatterLoot(),grenade:null,traffic:makeTraffic(),civilians:makeCivilians(),pets:[
      pet('terrier',dogAt.x,dogAt.z,player.yaw,player),
      pet('black',9.8,69.7,Math.PI),
      pet('spotted',18.55,72.3,-2.8)
    ]};
  if(gameMode==='zombies'){
    spawnWave(1);
    tell('Rescue the survivor at the mint cross',3.6);
  }else tell('Gonzaga Arcade · 10s',3.2);
  radio('ready');
}
function tell(text,duration=2) {
  mission.toast=text;
  mission.toastTime=duration;
}
const lastTake={};
function radio(id,interrupt=false) {
  if(mission.finish||mission.radioTime&&!interrupt)return;
  const takes=lines[id],last=lastTake[id];
  const i=last===undefined?Math.floor(Math.random()*takes.length):(last+1+Math.floor(Math.random()*(takes.length-1)))%takes.length;
  lastTake[id]=i;
  const [speaker,text,length]=takes[i];
  mission.speaker=speaker;
  mission.radio=text;
  mission.radioTime=Math.max(1.35,length);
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
function inside(b,x,z,pad=0){
  if(!b.yaw)return x>=b.x0-pad&&x<=b.x1+pad&&z>=b.z0-pad&&z<=b.z1+pad;
  const {ux,uz}=b.doors[0],dx=x-b.x,dz=z-b.z;
  return abs(dx*ux+dz*uz)<=b.w/2+pad&&abs(dz*ux-dx*uz)<=b.l/2+pad;
}
function buildingAt(x,z){
  for(const b of buildings){
    if(inside(b,x,z))return b;
    for(const s of b.slabs)if(x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1)return b;
  }
  return null;
}
function inBuilding(x,z,pad=0){
  return buildings.some(b=>inside(b,x,z,pad));
}
function floorAt(x,z,y=0){
  let best=bandstandFloor(x,z,y);
  for(const b of upperFloors){
    if(x<b.x0||x>b.x1||z<b.z0||z>b.z1+2.2)continue;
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
function blockTop(x,z,pad,y,best=0){
  // Keep falling players on top of solid blocks that move() let them pass above.
  if(y<=0)return best;
  const bot=y+.45;
  const check=b=>{
    const top=b.walkTop??b.h;
    if(!b.tread&&top<=bot&&top>best+1e-6&&overlapsPoint(b,x,z,pad))best=top;
  };
  if(!spatial)for(const b of blocks)check(b);
  else{
    const x0=clamp(Math.floor((x-pad-cityBounds.left)/bucketSize),0,bCols-1);
    const x1=clamp(Math.floor((x+pad-cityBounds.left)/bucketSize),0,bCols-1);
    const z0=clamp(Math.floor((z-pad-cityBounds.top)/bucketSize),0,bRows-1);
    const z1=clamp(Math.floor((z+pad-cityBounds.top)/bucketSize),0,bRows-1);
    for(let gz=z0;gz<=z1;gz++)for(let gx=x0;gx<=x1;gx++){
      for(const b of spatial[gz*bCols+gx])check(b);
    }
  }
  return best;
}
function hitBlock(x,z,pad,y=0,baseY=y){
  const bot=baseY>0?baseY+.45:0,top=y>0?y+1.8:2;
  const hit=b=>{
    if(b.y>=top||x<=b.x0-pad||x>=b.x1+pad||z<=b.z0-pad||z>=b.z1+pad)return false;
    // Feet follow the smooth ramp. Keep its open rail side solid all the way up.
    if(b.tread?b.h<=baseY+.65:(b.walkTop??b.h)<=bot)return false;
    if(b.ux===undefined)return true;
    const dx=x-b.x,dz=z-b.z;
    return abs(dx*b.ux+dz*b.uz)<b.hw+pad&&abs(-dx*b.uz+dz*b.ux)<b.hl+pad;
  };
  if(mission?.closed.size)for(const d of mission.closed)if(hit(d.panel))return true;
  if(!spatial)return blocks.some(hit);
  const x0=clamp(Math.floor((x-pad-cityBounds.left)/bucketSize),0,bCols-1);
  const x1=clamp(Math.floor((x+pad-cityBounds.left)/bucketSize),0,bCols-1);
  const z0=clamp(Math.floor((z-pad-cityBounds.top)/bucketSize),0,bRows-1);
  const z1=clamp(Math.floor((z+pad-cityBounds.top)/bucketSize),0,bRows-1);
  for(let gz=z0;gz<=z1;gz++)for(let gx=x0;gx<=x1;gx++){
    for(const b of spatial[gz*bCols+gx])if(hit(b))return true;
  }
  return false;
}
function clearSpace(x,z,pad=.39,y=0,baseY=y) {
  if(x<field.left+pad||x>field.right-pad||z<field.top+pad||z>field.bottom-pad)return false;
  return !hitBlock(x,z,pad,y,baseY);
}
function clearNav(x,z,pad=.39,y=0,baseY=y) {
  if(x<navBounds.left+pad||x>navBounds.right-pad||z<navBounds.top+pad||z>navBounds.bottom-pad)return false;
  return !hitBlock(x,z,pad,y,baseY);
}
function clearCity(x,z,pad=.39,y=0,baseY=y) {
  if(x<cityBounds.left+pad||x>cityBounds.right-pad||z<cityBounds.top+pad||z>cityBounds.bottom-pad)return false;
  return !hitBlock(x,z,pad,y,baseY);
}
const inField=p=>p.x>=field.left&&p.x<=field.right&&p.z>=field.top&&p.z<=field.bottom;
function carClear(x,z,yaw){
  const fx=sin(yaw),fz=-cos(yaw);
  for(const d of [-1.35,0,1.35]){
    const px=x+fx*d,pz=z+fz*d;
    if(!clearCity(px,pz,1.05)||inBuilding(px,pz,1)||trafficHit(px,pz,1.05))return false;
  }
  return true;
}
function updateDistrict(){
  const b=!mission.driving&&!player.deck?buildingAt(player.x,player.z):null;
  const label=b?b.name+(b.floors>1&&player.y>=b.floorHeight-.8?b.roof?' · Roof':' · 2F':''):'';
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
  return !!mission&&(mission.driving||(player.hp>0&&player.y<1.5&&!player.climbing&&!player.vault&&!player.deck&&!mission.finish&&
    distance(player,mission.car)<4.4&&openGround(player,mission.car)));
}
function nearDoor(){
  if(!mission||mission.driving||player.y>1||player.climbing||mission.finish)return;
  return doors.find(d=>abs(d.x-player.x)<3&&abs(d.z-player.z)<3&&distance(d,player)<2.95);
}
function setDoor(d,closed){
  if(closed){
    const occupied=p=>p.y<d.height&&abs((p.x-d.x)*d.ux+(p.z-d.z)*d.uz)<d.width/2+.45&&
      abs((p.z-d.z)*d.ux-(p.x-d.x)*d.uz)<.55;
    if([player,...actors.filter(a=>a.hp),...mission.civilians].some(occupied)){
      tell('Step clear of the doorway');return;
    }
    d.hp=mission.mode==='zombies'?5:1;
    mission.closed.add(d);
  }else{
    d.hp=0;mission.closed.delete(d);
  }
  d.changed=mission.time;
  updateDoorLinks();
  for(const p of [...actors,...mission.pets,...mission.civilians])p.plan=0;
  sound('load');
}
function interact(){
  const d=nearDoor();
  if(d)setDoor(d,!d.hp);
  else toggleCar();
}
function toggleCar(){
  const c=mission.car,p=player;
  if(!nearCar())return;
  if(!mission.driving){
    mission.driving=true;
    p.stance='stand';p.lean=0;p.ads=0;p.vel=0;p.jumpFrom=undefined;p.reload=0;
    input.aim=input.preview=input.shoot=false;
    p.x=c.x;p.z=c.z;p.yaw=c.yaw;
    tell('Drive · E to exit',2.4);
    sound('click');
    return;
  }
  const spots=[[-cos(c.yaw),-sin(c.yaw)],[cos(c.yaw),sin(c.yaw)],[-sin(c.yaw),cos(c.yaw)],[sin(c.yaw),-cos(c.yaw)]];
  for(const [ox,oz] of spots){
    const reach=abs(ox*sin(c.yaw)-oz*cos(c.yaw))>.5?2.85:2.35;
    const ex=c.x+ox*reach,ez=c.z+oz*reach;
    if(clearCity(ex,ez,.45)&&!trafficHit(ex,ez,.45)&&openGround(c,{x:ex,z:ez})){
      mission.driving=false;c.speed=0;c.steer=0;
      p.x=ex;p.z=ez;p.y=0;break;
    }
  }
  if(mission.driving){tell('Move to a clear spot to exit');return;}
  if(romelo){
    const rx=p.x+(p.x>c.x?1.2:-1.2),rz=p.z;
    romelo.x=clearCity(rx,rz,.45)&&openGround(p,{x:rx,z:rz})?rx:p.x;
    romelo.z=rz;romelo.y=0;romelo.plan=0;
  }
  for(const pet of mission.pets){
    if(!pet.owner)continue;
    pet.x=pet.owner.x;pet.z=pet.owner.z;pet.y=0;pet.ox=pet.owner.x;pet.oz=pet.owner.z;pet.target=null;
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
  if(weapon.kind!=='pistol'&&!weapon.unlimited)player.primary=weapon;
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
  if(player.cyborg>0&&!found.unlimited){
    player.primary=found;
    sound('click');
    tell(`${found.name} stored`);
    return;
  }
  equip(found);
  tell(`${found.name} equipped`);
}
const medkitTime=3;
function canHeal(){
  return player.kits>0&&!(player.cyborg>0)&&player.hp>0&&player.hp<=40&&!player.climbing&&!mission.driving&&!mission.finish;
}
function heal(){
  if(player.healing||!canHeal())return;
  player.healing=medkitTime;
  tell('Using medkit',1.5);
}
function move(p,dx,dz) {
  const a=p.x,b=p.z,y=p.y||0;
  if(p.deck){
    p.x=clamp(p.x+dx,p.deck.x-2.5,p.deck.x+2.5);
    p.z=clamp(p.z+dz,p.deck.z-2.5,p.deck.z+2.5);
  }else{
    // Slide along the flight rather than catching on the rail or a projecting window frame.
    if(abs(dx)>abs(dz))for(const b of upperFloors){
      const r=b.ramps[0];
      if(p.x+dx<r.x0-.4||p.x+dx>r.x1+.4||p.z<r.z0||p.z>r.z1)continue;
      dz=clamp(clamp(p.z+dz,r.z0+.4,r.z1-.4)-p.z,-abs(dx),abs(dx));
      break;
    }
    const free=p===player||p.stops?clearCity:clearNav;
    const clear=(x,z)=>{
      const base=floorAt(x,z,y);
      // Let the player step off open elevated slabs without letting jumps bypass walls/railings.
      const support=p===player?Math.max(base,Math.min(y,p.jumpFrom??y)):base;
      if(!free(x,z,.39,Math.max(y,base),support))return false;
      if(p===player){
        const v=vehicleAt(x,z,.3);
        return !v||y>=(v.kind==='jeep'?2.68:v.kind==='trike'?1.93:1.14);
      }
      return !p.stops||base>2.7||!trafficHit(x,z,.39);
    };
    if(dx&&clear(p.x+dx,p.z))p.x+=dx;
    if(dz&&clear(p.x,p.z+dz))p.z+=dz;
    if(p!==player&&!p.tower)p.y=floorAt(p.x,p.z,y);
  }
  const step=hypot(p.x-a,p.z-b);
  p.phase+=step*2.66;
  p.stride=mix(p.stride,step>.0001?1:0,.26);
  return step;
}
// Slab intersections stepped through the 32 m spatial hash for cover and visibility.
function trace(origin,dir,limit=95,groundPath=false) {
  const [x,y,z]=origin,ix=1/(dir[0]||1e-8),iy=1/(dir[1]||1e-8),iz=1/(dir[2]||1e-8);
  if(dir[1]<0)limit=Math.min(limit,-y*iy);
  function check(b){
    if(groundPath&&b.tread)return;
    let a,c,d,e;
    if(b.ux===undefined){
      a=(b.x0-x)*ix;c=(b.x1-x)*ix;d=(b.z0-z)*iz;e=(b.z1-z)*iz;
    }else{
      const rx=x-b.x,rz=z-b.z;
      const lx=rx*b.ux+rz*b.uz,lz=-rx*b.uz+rz*b.ux;
      const ilx=1/((dir[0]*b.ux+dir[2]*b.uz)||1e-8),ilz=1/((-dir[0]*b.uz+dir[2]*b.ux)||1e-8);
      a=(-b.hw-lx)*ilx;c=(b.hw-lx)*ilx;d=(-b.hl-lz)*ilz;e=(b.hl-lz)*ilz;
    }
    const f=(b.y-y)*iy,g=(b.h-y)*iy;
    const near=Math.max(Math.min(a,c),Math.min(d,e),Math.min(f,g),0);
    const far=Math.min(Math.max(a,c),Math.max(d,e),Math.max(f,g));
    if(near<=far&&near<limit)limit=near;
  }
  // Navigation uses the static grid. Sight and projectiles also hit live vehicles.
  function vehicle(v){
    if(abs(v.x-x)>4+limit*abs(dir[0])||abs(v.z-z)>4+limit*abs(dir[2]))return;
    const ux=cos(v.yaw),uz=sin(v.yaw);
    const car=v===mission.car||v.kind==='taxi';
    check({x:v.x,z:v.z,ux,uz,hw:v.hw,hl:v.hl,y:0,h:car?1.14:vehicleTop(v,v.x,v.z)});
    if(car)check({x:v.x-.28*uz,z:v.z+.28*ux,ux,uz,hw:.91,hl:1.175,y:1.14,h:1.83});
  }
  if(!groundPath&&mission){
    if(!mission.driving)vehicle(mission.car);
    for(const v of mission.traffic)vehicle(v);
  }
  if(mission?.closed.size)for(const d of mission.closed)check(d.panel);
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
  const start=eye(a);
  return trace(start,sub(chest(b),start),1)===1;
}
// Two-metre cells covering all districts, with four edge bits.
const cols=(navBounds.right-navBounds.left)/2,rows=(navBounds.bottom-navBounds.top)/2;
const grid=new Uint8Array(cols*rows);
const openGrid=new Uint8Array(grid.length);
const cell=(x,z)=>clamp(Math.floor((z-navBounds.top)/2),0,rows-1)*cols+
  clamp(Math.floor((x-navBounds.left)/2),0,cols-1);
const waypoint=i=>({x:navBounds.left+1+2*(i%cols),z:navBounds.top+1+2*Math.floor(i/cols)});
function buildGrid() {
  if(!spatial)buildSpatial();
  grid.fill(0);
  const stride=2*cols,solid=new Uint8Array(stride*2*rows);
  function raster(b,door){
    if(b.y>=2||b.tread&&b.h<=.65)return;
    const left=Math.max(1,Math.floor(b.x0-.47-navBounds.left)+1);
    const right=Math.min(stride,b.x1+.47-navBounds.left);
    const top=Math.max(1,Math.floor(b.z0-.47-navBounds.top)+1);
    const bottom=Math.min(2*rows,b.z1+.47-navBounds.top);
    for(let z=top;z<bottom;z++)for(let x=left;x<right;x++){
      if(b.ux!==undefined){
        const dx=navBounds.left+x-b.x,dz=navBounds.top+z-b.z;
        if(abs(dx*b.ux+dz*b.uz)>=b.hw+.47||abs(-dx*b.uz+dz*b.ux)>=b.hl+.47)continue;
      }
      if(!door){solid[z*stride+x]=1;continue;}
      // Odd coordinates are cell centers; even coordinates bisect links.
      const i=(z>>1)*cols+(x>>1);
      if(x%2&&z%2)door.links.push(i,15,i-1,1,i+1,2,i-cols,4,i+cols,8);
      else if(z%2)door.links.push(i-1,1,i,2);
      else if(x%2)door.links.push(i-cols,4,i,8);
    }
  }
  for(const b of blocks)raster(b);
  for(const d of doors){
    d.links=[];
    raster(d.panel,d);
  }
  for(let i=0;i<grid.length;i++) {
    const j=(2*Math.floor(i/cols)+1)*stride+2*(i%cols)+1;
    if(solid[j])continue;
    if(i%cols&&!solid[j-1]&&!solid[j-2]){
      grid[i]|=2;grid[i-1]|=1;
    }
    if(i>=cols&&!solid[j-stride]&&!solid[j-2*stride]){
      grid[i]|=8;grid[i-cols]|=4;
    }
  }
  openGrid.set(grid);
  if(mission?.closed.size)updateDoorLinks();
}
function updateDoorLinks(){
  // Reapply every closed panel so overlapping blockers survive a single opening.
  grid.set(openGrid);
  for(const {links} of mission.closed){
    for(let j=0;j<links.length;j+=2)grid[links[j]]&=~links[j+1];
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
const queue=new Int32Array(grid.length),prev=new Int32Array(grid.length),visited=new Uint32Array(grid.length);
let searchId=0;
const directions=[1,-1,cols,-cols];
function path(p,target) {
  const start=nearestCell(p),goal=nearestCell(target);
  if(start===goal||!grid[goal]||!grid[start])return [];
  let head=0,tail=1;
  searchId++;visited[start]=searchId;
  queue[0]=start;
  while(head<tail && visited[goal]!==searchId) {
    const i=queue[head++];
    for(let k=0;k<4;k++) {
      if(!(grid[i]&(1<<k)))continue;
      const j=i+directions[k];
      if(visited[j]!==searchId) {visited[j]=searchId;prev[j]=i;queue[tail++]=j;}
    }
  }
  const route=[];
  if(visited[goal]!==searchId)return route;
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
  // A sealed building has no path across its perimeter. Route attackers to a door instead.
  if(mission.closed.size){
    const a=buildingAt(p.x,p.z),b=buildingAt(to.x,to.z);
    const sealed=a!==b&&[a,b].find(o=>o&&o.doors.every(d=>d.hp));
    if(sealed){
      if(p.stops||p.owner){p.stride=0;return;}
      const d=sealed.doors.reduce((best,d)=>distance(p,best)<distance(p,d)?best:d);
      const side=(a===sealed?1:-1)*Math.sign((sealed.z-d.z)*d.ux-(sealed.x-d.x)*d.uz);
      const key=side>0?'positive':'negative';
      to=d[key]??={x:d.x-side*d.uz*1.45,z:d.z+side*d.ux*1.45,y:0};
    }
  }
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
    p.plan=p.stops?60:1.25;
  }
  while(p.route.length&&distance(p,p.route.at(-1))<.12)p.route.pop();
  const next=p.route.at(-1)||dest,angle=angleTo(p,next),step=Math.min(distance(p,next),dt*speed);
  const walked=move(p,sin(angle)*step,-cos(angle)*step);
  if(walked<step*.3)p.plan=Math.min(p.plan,.25);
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
  if(!pos)pos=py<.5&&inNav(player)?{...waypoint(nearestCell(player)),y:0}:{x:player.x,z:player.z,y:py};
  romelo=actor('Ron',pos.x,pos.z,100);
  romelo.y=pos.y||0;
  romelo.cool=2.9;
  romelo.lastShot=mission.time;
  mission.revive=2.3;
  player.shield=mission.level===2?1:4;
  actors.push(romelo);
  const x=pos.x-.95*cos(player.yaw),z=pos.z-.95*sin(player.yaw);
  const cat=clearCity(x,z,.39,romelo.y)?{x,z}:pos;
  mission.pets.push(pet('cat',cat.x,cat.z,angleTo(cat,player),romelo));
  radio('rescue',true);
}
function hurt(amount,source) {
  const blast=source===mission.grenade,fall=source==='fall';
  if(!player.hp||(!blast&&!fall&&player.shield>0))return;
  if(player.cyborg>0&&!fall){sound('click');return;}
  if(!fall){
    const blocked=Math.min(player.armor,amount);
    player.armor-=blocked;
    amount-=blocked;
  }
  player.hp=Math.max(0,player.hp-amount);
  mission.hurt=.53;
  mission.side=fall?0:wrapAngle(angleTo(player,source)-player.yaw);
  sound('ouch');
  if(!player.hp){
    mission.driving=false;mission.car.speed=0;mission.car.steer=0;
    mission.cause=fall?'Fell from a watchtower':blast?'Caught in the blast':source.role==='zombie'?'Overrun by zombies':source.role==='elite'?'Hit by a marksman':'Hit by a scout';
    mission.killer=blast||fall?null:source;
    mission.finish=1.1;
    mission.revive=0;
    mission.radioTime=0;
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
function suppress(enemy,delay){
  // A burst can spoil one shot, not keep the shooter locked down.
  if(mission.time<enemy.flinchUntil)return;
  enemy.flinchUntil=mission.time+.55;
  enemy.aim=Math.max(0,(enemy.aim||0)-delay);
  enemy.cool=Math.max(enemy.cool,delay);
  enemy.lockPos=null;
}
function damage(enemy,n,byPlayer,head=false) {
  if(enemy.hp<=0)return;
  enemy.hurt=.22;
  enemy.hp=Math.max(0,enemy.hp-n);
  enemy.wake=0;
  if(byPlayer){
    mission.hit=.18;
    mission.grace=0;
    if(head)mission.headHit=.28;
    enemy.focusUntil=mission.time+6;
  }
  if(enemy.hp){
    if(enemy.role!=='zombie'){
      const vet=mission.level===2;
      if(vet&&byPlayer)suppress(enemy,.18);
      else enemy.aim=Math.max(0,(enemy.aim||0)-(vet?.1:.55));
      if(!vet)enemy.cool=Math.max(enemy.cool,.45);
      if(mission.time>=enemy.coverAt&&(!vet||enemy.hp<enemy.maxHP*.45)){
        if(enemy.tower)enemy.shift=enemy.tower.x+(enemy.x>enemy.tower.x?-1.9:1.9);
        else seekCover(enemy,byPlayer?player:romelo);
      }
    }
    return;
  }
  enemy.death=.68;
  mission.left--;
  if(byPlayer) mission.kills++;
  const name=enemy.role==='zombie'?'Zombie':enemy.role==='elite'?'Marksman':'Scout';
  tell(`${byPlayer?'You':'Ally'}  /  ${head?'Headshot · ':''}${name} down`,1.65);
  sound('down');
  if(!mission.left&&player.hp){
    if(mission.mode==='zombies'){
      player.hp=Math.min(100,player.hp+25);
      for(const g of player.guns)g.reserve=Math.max(g.reserve,g.size*3);
      if(!romelo)callAlly();
      mission.prep=7;
      tell('Resupplied · Barricade a doorway',3);
      return;
    }
    mission.finish=1.65;
    mission.radioTime=0;
  }else if(mission.left===1&&mission.mode!=='zombies')radio('last');
}
function reload() {
  const p=player,g=p.gun;
  if(p.cyborg>0||g.unlimited||mission.driving||p.reload||p.switching||g.ammo===g.size)return;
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
function swap(slot) {
  const p=player;
  if(p.cyborg>0||mission.driving||p.switching>0)return;
  let next=p.guns[0];
  if(slot!=='pistol'){
    if(!p.primary){tell('Walk up to a gold case');return;}
    const guns=slot==='primary'?['rifle','sniper','shotgun'].map(k=>p.guns.find(g=>g.kind===k)).filter(Boolean):p.guns;
    const i=guns.indexOf(p.gun);
    next=i<0?p.primary:guns[(i+1)%guns.length];
  }
  if(next!==p.gun)equip(next);
}
function ladderAt(p){
  if(p.climbing)return p.climbing;
  if(p.vel)return;
  if(p.deck)return distance(p,p.deck.ladder)<2.35?p.deck:null;
  return towers.find(t=>distance(p,t.ladder)<1.85);
}
function stance(name){
  const p=player;
  if(p.cyborg>0||mission.driving||p.climbing||p.vel||!p.hp||mission.finish)return;
  p.stance=p.stance===name?'stand':name;
  p.lean=0;
}
function lean(p){
  p.lean=0;
  if(!input.lean||p.cyborg>0||mission.driving||p.climbing||p.vel)return;
  // Keep both the view and the exposed target on this side of solid cover.
  const side=Math.sign(input.lean),dir=[side*cos(p.yaw),0,side*sin(p.yaw)];
  const reach=abs(input.lean)*.68+.12;
  p.lean=side*Math.max(0,Math.min(trace(eye(p),dir,reach),trace(chest(p),dir,reach))-.12);
}
function deckDrop(p){
  const t=p.deck,len=hypot(input.x,input.z);
  if(!len)return false;
  const dx=(input.x*cos(p.yaw)+input.z*sin(p.yaw))/len;
  const dz=(input.x*sin(p.yaw)-input.z*cos(p.yaw))/len;
  const ox=p.x-t.x,oz=p.z-t.z;
  const ex=abs(ox)>=1.6&&Math.sign(ox)*dx>.35?Math.sign(ox):0;
  const ez=abs(oz)>=1.6&&Math.sign(oz)*dz>.35?Math.sign(oz):0;
  if(!ex&&!ez)return false;
  const xAxis=ex&&(!ez||abs(dx)>=abs(dz));
  const x=xAxis?t.x+ex*3.8:clamp(p.x,t.x-2.3,t.x+2.3);
  const z=xAxis?clamp(p.z,t.z-2.3,t.z+2.3):t.z+ez*3.8;
  if(!clearCity(x,z,.39,0)||vehicleAt(x,z,.3))return false;
  p.deck=null;p.jumpFrom=t.height;
  p.vault={x,z,y:t.height+1.08,drop:true};
  sound('step');
  return true;
}
function jump() {
  const p=player,t=ladderAt(p);
  if(p.cyborg>0||mission.driving||p.vault)return;
  p.stance='stand';p.lean=0;
  if(t){
    p.direction=p.climbing?-p.direction:p.deck?-1:1;
    p.stickDirection=abs(input.z)>.35?Math.sign(input.z):0;
    p.climbing=t;
    p.deck=null;
    input.aim=input.preview=false;
    sound('step');
  }else if(p.deck&&deckDrop(p))return;
  else if(!p.vel){p.jumpFrom=p.y;p.vel=5.6;sound('step');}
}
function overlapsPoint(b,x,z,pad){
  if(x<=b.x0-pad||x>=b.x1+pad||z<=b.z0-pad||z>=b.z1+pad)return false;
  if(b.ux===undefined)return true;
  const dx=x-b.x,dz=z-b.z;
  return abs(dx*b.ux+dz*b.uz)<b.hw+pad&&abs(-dx*b.uz+dz*b.ux)<b.hl+pad;
}
function tryVault(p,dx,dz){
  if(p.jumpFrom===undefined||p.y<p.jumpFrom+.5||(!dx&&!dz))return;
  const v=vehicleAt(p.x+dx,p.z+dz,.3);
  if(v&&!p.jumpFrom&&v.kind!=='jeep'&&openGround(p,v)){
    const y=vehicleTop(v,v.x,v.z);
    if(clearCity(v.x,v.z,.39,y,0))p.vault={x:v.x,z:v.z,y,car:true};
    return;
  }
  for(const w of windows){
    if(abs(w.y-p.jumpFrom)>.35)continue;
    const alongX=w.w>w.l,step=alongX?dz:dx;
    const gap=alongX?w.z-p.z:w.x-p.x;
    const half=(alongX?w.l:w.w)/2;
    if(gap*step<=0||abs(gap-step)>half+.45)continue;
    if(alongX?abs(p.x-w.x)>w.w/2-.45:abs(p.z-w.z)>w.l/2-.45)continue;
    const offset=Math.sign(step)*(half+.51);
    const x=alongX?p.x:w.x+offset,z=alongX?w.z+offset:p.z;
    if(!clearCity(x,z,.39,w.y+.6,floorAt(x,z,w.y))||vehicleAt(x,z,.3))continue;
    // Tuck through the opening, then stand once both feet clear the frame.
    p.vault={x,z,y:w.h+.06};
    p.y=p.vault.y;p.stance='crouch';
    return;
  }
  // Vault low/medium ground obstacles only; keeps 2F balcony rails and tower falls excluded.
  if(p.jumpFrom>.35)return;
  const list=spatial?[]:blocks;
  if(spatial){
    const stamp=++rayStamp;
    const x0=clamp(Math.floor((p.x-3-cityBounds.left)/bucketSize),0,bCols-1);
    const x1=clamp(Math.floor((p.x+3-cityBounds.left)/bucketSize),0,bCols-1);
    const z0=clamp(Math.floor((p.z-3-cityBounds.top)/bucketSize),0,bRows-1);
    const z1=clamp(Math.floor((p.z+3-cityBounds.top)/bucketSize),0,bRows-1);
    for(let gz=z0;gz<=z1;gz++)for(let gx=x0;gx<=x1;gx++){
      for(const b of spatial[gz*bCols+gx])if(b._ray!==stamp){b._ray=stamp;list.push(b);}
    }
  }
  for(const b of list){
    if(b.tread||b.walkTop!==undefined||b.y>.35||b.h<.5||b.h>1.85)continue;
    const ux=b.ux??1,uz=b.uz??0;
    const hw=b.ux!==undefined?b.hw:(b.x1-b.x0)/2;
    const hl=b.ux!==undefined?b.hl:(b.z1-b.z0)/2;
    if(Math.min(hw,hl)*2>1.75||Math.max(hw,hl)*2>12)continue;
    const rx=p.x-b.x,rz=p.z-b.z;
    const lx=rx*ux+rz*uz,lz=-rx*uz+rz*ux;
    const sx=dx*ux+dz*uz,sz=-dx*uz+dz*ux;
    const crossX=hw!==hl?hw<hl:abs(lx)>abs(lz);
    const gap=crossX?-lx:-lz,along=crossX?sx:sz,side=crossX?lz:lx,tangent=crossX?sz:sx;
    const halfD=crossX?hw:hl,halfW=crossX?hl:hw;
    if(gap*along<=0||abs(along)<=abs(tangent)*.35||abs(gap)<=halfD||abs(gap-along)>halfD+.45||abs(side)>halfW-.3)continue;
    const sign=Math.sign(along);
    const nx=crossX?sign*(halfD+.51):lx,nz=crossX?lz:sign*(halfD+.51);
    const x=b.x+nx*ux-nz*uz,z=b.z+nx*uz+nz*ux;
    const landY=floorAt(x,z,p.jumpFrom);
    if(abs(landY-p.jumpFrom)>.85||!clearCity(x,z,.39,landY)||vehicleAt(x,z,.3))continue;
    // Clear caps/pillars up to 1.85 m; block tall structures or tight ceilings overhead.
    let top=b.h,blocked=false;
    for(const t of [.35,.5,.65]){
      const mx=mix(p.x,x,t),mz=mix(p.z,z,t);
      for(const o of list){
        if(o.tread||o.walkTop!==undefined||!overlapsPoint(o,mx,mz,.25))continue;
        if(o.y<p.jumpFrom+1.85&&o.h>p.jumpFrom){
          if(o.h>p.jumpFrom+1.85){blocked=true;break;}
          if(o.h>top)top=o.h;
        }
      }
      if(blocked)break;
    }
    if(blocked)continue;
    for(const t of [.35,.5,.65]){
      const mx=mix(p.x,x,t),mz=mix(p.z,z,t);
      if(list.some(o=>!o.tread&&o.walkTop===undefined&&overlapsPoint(o,mx,mz,.25)&&o.y<top+1.11&&o.h>top+.06)){
        blocked=true;break;
      }
    }
    if(blocked)continue;
    p.vault={x,z,y:top+.06};
    p.stance='crouch';
    return;
  }
}
function stepVault(p,dt){
  const v=p.vault;
  p.vel=-1;
  if(p.y<v.y){p.y=Math.min(v.y,p.y+7*dt);return;}
  const f=Math.min(1,dt*5.65/distance(p,v));
  p.x=mix(p.x,v.x,f);p.z=mix(p.z,v.z,f);
  if(f<1)return;
  if(v.car)p.vel=0;
  else if(!v.drop){
    const view=eyeHeight(p);
    p.stance='stand';p.y+=view-eyeHeight(p);
  }
  p.vault=null;
  if(!v.drop)p.jumpFrom=undefined;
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
function shotLine(a,b) {
  const delta=sub(b,a),t=trace(a,delta,1);
  return {a,b:t<1?add(a,mul(delta,t)):b,blocked:t<1};
}
function passesNear(line,point,radius){
  const ray=sub(line.b,line.a),rel=sub(point,line.a);
  const t=dot(ray,rel)/(dot(ray,ray)||1);
  return t>0&&t<=1&&hypot(...sub(rel,mul(ray,t)))<radius;
}
function tracer(line,team,miss=false) {
  shots.push({a:line.a,b:line.b,team,life:.103});
  if(miss&&!line.blocked)return;
  for(let i=0;i<4;i++)fragments.push({pos:line.b,v:[rand(-1,1),rand(0,2),rand(-1,1)],life:rand(.14,.3)});
  if(miss)for(let i=0;i<3;i++)fragments.push({pos:line.b,v:[rand(-.7,.7),rand(.4,1.6),rand(-.7,.7)],life:rand(.12,.22),dust:true});
}
function look(x,y) {
  const f=(1-player.ads*(player.gun.kind==='sniper'?.78:.53))*mix(input.cameraSpeed,input.aimSpeed,player.ads);
  player.yaw+=x*f;
  if(x&&player.lean)lean(player);
  player.pitch=clamp(player.pitch-y*f,-1.13,1.07);
}
function investigate(origin,radius){
  for(const e of enemies){
    if(!e.hp||e.tower||distance(e,origin)>radius)continue;
    if(e.wakeDist)e.wake=0;
    if(e.wake>mission.time||mission.time<(e.heardAt||0)+.6&&e.heard)continue;
    e.heard={x:origin.x,z:origin.z,y:origin.y||0};e.heardAt=mission.time;
  }
}
function playerFire() {
  const p=player,g=p.gun;
  if(g.cool||p.reload||p.switching||mission.driving||input.preview||p.climbing||mission.finish||!p.hp)return;
  if(!g.unlimited&&!g.ammo){reload();return;}
  if(!g.unlimited)g.ammo--;
  mission.grace=0;
  if(g.pairGap)g.followUp=!g.followUp;
  g.cool=g.followUp?g.pairGap:g.rate;
  p.flash=.068;p.kick=Math.min(1,p.kick+(g.kind==='shotgun'?1:g.unlimited?.22:.62));
  sound(g.kind);
  alertCivilians(p,38);
  investigate(p,mission.mode==='zombies'?72:38);
  const blast=g.kind==='shotgun'?new Map():null;
  const center=bullet(p.yaw,p.pitch,blast);
  if(blast){
    const spread=shotgunSpread(p);
    for(let i=0;i<4;i++){
      const a=(i+.5)*TAU/4,b=i*TAU/4;
      bullet(p.yaw+spread*.3*cos(a),p.pitch+spread*.3*sin(a),blast);
      bullet(p.yaw+spread*.5*cos(b),p.pitch+spread*.5*sin(b),blast);
    }
    for(let i=0;i<7;i++){
      const a=i*TAU/7;
      bullet(p.yaw+spread*cos(a),p.pitch+spread*sin(a),blast);
    }
    if(blast.size){
      mission.hit=mission.heavyHit=.28;
      if(blast.head)sound('headshot');
      sound('impact');
      for(const [e,n] of blast){
        if(!e.tower){
          const push=Math.min(1.15,.22+n*.085);
          e.knockX=(e.knockX||0)+sin(p.yaw)*push;
          e.knockZ=(e.knockZ||0)-cos(p.yaw)*push;
        }
        e.hurt=Math.max(e.hurt,.4);
        if(e.hp&&e.role!=='zombie'){
          e.aim=Math.max(0,(e.aim||0)-.22);
          e.cool=Math.max(e.cool,.25);
        }
      }
    }
  }
  if(!center.hit){
    // Use the eye ray once per trigger pull, not all sixteen shotgun pellets.
    const path={a:eye(p),b:center.b};
    for(const e of enemies){
      if(e.hp&&e.seen===p&&!blast?.has(e)&&passesNear(path,chest(e),1.1)&&sees(p,e))suppress(e,.07);
    }
  }
  if(!g.unlimited&&!g.ammo)reload();
}
function playerShot(yaw,pitch) {
  const p=player,g=p.gun,a=eye(p),range=g.max||(g.kind==='sniper'?220:95);
  const dir=[sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)];
  let best=trace(a,dir,range),hit=null,end=null,zone='body';
  for(const e of enemies) {
    if(!e.hp)continue;
    const rel=sub([e.x,0,e.z],a);
    const d=dot([rel[0],0,rel[2]],dir)/(1-dir[1]**2);
    if(d<=0||d>best)continue;
    const lateral=abs(rel[0]*cos(yaw)+rel[2]*sin(yaw));
    const y=a[1]+d*dir[1]-e.y;
    const headMin=e.role==='zombie'?1.40:1.52,top=e.role==='zombie'?1.85:2.00;
    const allowance=g.kind==='shotgun'?.52:mission.level===2?.32+Math.min(.18,d*.005):.41+Math.min(.72,d*.021);
    const headAllow=g.kind==='shotgun'?.28:mission.level===2?.24:.30+Math.min(.10,d*.003);
    if(y>-.05 && y<top && lateral<=(y>=headMin?headAllow:allowance)) {
      const point=[e.x,e.y+clamp(y,.33,1.9),e.z];
      if(trace(a,sub(point,a),1)<1)continue;
      hit=e;best=d;end=point;zone=y>=headMin?'head':y<.86?'limb':'body';
    }
  }
  const off=1-p.ads,muzzle=add(a,[.22*off*cos(p.yaw),-.19*off,.22*off*sin(p.yaw)]);
  const start=off&&trace(a,sub(muzzle,a),1)===1?muzzle:a;
  return {a:start,b:end||add(a,mul(dir,best)),blocked:!hit&&best<range,hit,best,zone};
}
function bullet(yaw,pitch,blast) {
  const p=player,g=p.gun,line=playerShot(yaw,pitch);
  tracer(line,'player');
  const {hit,best,zone,b:end}=line;
  if(hit){
    const base=zone==='head'?g.head:g.damage*(zone==='limb'?.65:1);
    const falloff=g.full?(best<=g.full?1:clamp(1-(best-g.full)/(g.max-g.full)*(1-g.floor),g.floor,1)):1;
    damage(hit,Math.round(base*falloff),true,zone==='head');
    if(blast){
      blast.set(hit,(blast.get(hit)||0)+1);
      if(zone==='head')blast.head=true;
      for(let i=0;i<6;i++)fragments.push({pos:end,v:[rand(-2.8,2.8),rand(.4,3.2),rand(-2.8,2.8)],life:rand(.18,.38)});
    }else if(zone==='head')sound('headshot');
  }
  else if(mission.time>(mission.civWarn||0)){
    const a=line.a,dir=unit(sub(end,a)),range=hypot(...sub(end,a));
    for(const c of mission.civilians||[]){
      const rel=sub([c.x,0,c.z],a),d=dot([rel[0],0,rel[2]],dir)/(1-dir[1]**2);
      if(d>0&&d<range&&abs(rel[0]*cos(yaw)+rel[2]*sin(yaw))<.45&&a[1]+d*dir[1]<1.9){
        tell('Watch your fire · Civilian nearby',1.8);
        mission.civWarn=mission.time+4;
        break;
      }
    }
  }
  return line;
}
function canThrow(){
  return player.grenades>0&&!(player.cyborg>0)&&!mission.grenade&&!mission.driving&&!player.climbing&&player.hp>0&&!mission.finish;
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
  alertCivilians(g,60);
  investigate(g,mission.mode==='zombies'?100:50);
  for(const e of [...enemies,player]){
    const delta=sub(chest(e),g.pos),range=hypot(...delta);
    if(!e.hp||range>=8||trace(g.pos,unit(delta),range)<range-.01)continue;
    const amount=Math.round(315*(1-range/8));
    if(e===player)hurt(amount,g);
    else damage(e,amount,true);
  }
}
function isSprinting(){
  return input.sprint&&!(player.cyborg>0)&&!player.healing&&player.stance==='stand'&&!input.aim&&!input.shoot&&!input.preview&&!input.lean;
}
function stepPlayer(dt) {
  const p=player,x=p.x,z=p.z;
  if(p.healing&&!canHeal())p.healing=0;
  if(mission.driving)stepCar(dt);
  else if(p.climbing)climb(p,dt);
  else{
    const len=Math.max(1,hypot(input.x,input.z));
    const pace=p.ads>0.5?3.35:isSprinting()?8:5.65;
    const speed=dt*pace*(p.healing?.4:1)*(p.stance==='crawl'?.29:p.stance==='crouch'?.62:1)/len;
    const dx=(input.x*cos(p.yaw)+input.z*sin(p.yaw))*speed,dz=(input.x*sin(p.yaw)-input.z*cos(p.yaw))*speed;
    if(!p.vault)tryVault(p,dx,dz);
    if(p.vault)stepVault(p,dt);
    else{
      mission.step+=move(p,dx,dz);
      const v=p.y>=1.14&&vehicleAt(p.x,p.z,.3);
      const floor=p.deck?.height||blockTop(p.x,p.z,.39,p.y,v?vehicleTop(v,p.x,p.z):floorAt(p.x,p.z,p.y));
      const wasGrounded=!p.vel&&p.y>=floor&&p.y-floor<=.4;
      p.vel-=16*dt;
      if(p.vel>0&&hitBlock(p.x,p.z,.39,p.y+p.vel*dt,floor))p.vel=-16*dt;
      p.y=Math.max(floor,p.y+p.vel*dt);
      if(wasGrounded&&p.y>floor)p.y=floor;
      if(p.y===floor){
        if(p.jumpFrom-floor>=6)hurt(25,'fall');
        p.vel=0;p.jumpFrom=undefined;
      }
    }
  }
  // Filter stick jitter, but drop blocked axes immediately on contact with cover.
  const track=1-Math.exp(-dt/.07);
  p.vx=dt&&p.x!==x?mix(p.vx,(p.x-x)/dt,track):0;
  p.vz=dt&&p.z!==z?mix(p.vz,(p.z-z)/dt,track):0;
  updateDistrict();
  for(const g of p.guns)if(g.cool){
    g.cool-=dt;
    if(g.cool<1e-8)g.cool=0;
  }
  p.flash=Math.max(0,p.flash-dt);
  p.kick=Math.max(0,p.kick-dt*4.3);
  p.shield=Math.max(0,p.shield-dt);
  p.switching=Math.max(0,p.switching-dt);
  if(p.cyborg>0){
    p.cyborg=Math.max(0,p.cyborg-dt);
    if(!p.cyborg){
      p.guns=p.guns.filter(g=>!g.unlimited);
      if(p.gun.unlimited)equip(p.primary||p.guns[0]);
      p.spin=p.spool=0;
      tell('Cyborg suit offline',2.2);
      sound('down');
    }
  }
  if(p.gun.kind==='gatling'){
    const firing=(input.shoot||p.flash>0)&&!p.switching&&!input.preview&&!p.climbing&&!mission.driving;
    p.spool=mix(p.spool,firing?1:0,1-Math.exp(-dt*(firing?14:5)));
    p.spin=(p.spin+dt*(1.2+17*p.spool))%TAU;
  }else p.spool=0;
  if(mission.driving)return;
  lean(p);
  if(mission.step>2.05&&!p.vel) {sound('step');mission.step=0;}
  const zoom=!(p.cyborg>0)&&input.aim&&!input.preview&&!p.reload&&!p.climbing?1:0;
  p.ads=abs(p.ads-zoom)<.001?zoom:mix(p.ads,zoom,Math.min(1,dt*12));
  if(p.healing){
    p.healing-=dt;
    if(p.healing<1e-8){
      p.healing=0;
      p.kits--;
      p.hp+=50;
      tell('Medkit  /  +50 HP');
      sound('heal');
    }
  }
  if(p.reload){
    p.reload=Math.max(0,p.reload-dt);
    if(!p.reload) {
      const g=p.gun,n=Math.min(g.size-g.ammo,g.reserve);
      g.ammo+=n;g.reserve-=n;g.followUp=false;
      sound('click');
    }
  }
  if(!p.climbing){
    const i=mission.loot.findIndex(l=>abs(p.y-(l.y||0))<1.35&&distance(p,l)<1.7&&sees(p,{...l,y:(l.y||0)-.86}));
    if(i>=0)collect(mission.loot.splice(i,1)[0].kind);
  }
  if((mission.level<2||input.touch)&&!p.climbing&&!input.preview&&(input.shoot||input.aim)){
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
  if(input.shoot)playerFire();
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
    const ex=(b.x1-b.x0)/2,ez=(b.z1-b.z0)/2;
    const spot={x:b.x+(side?Math.sign(dx)*(ex+.85):0),y:0,
      z:b.z+(side?0:Math.sign(dz)*(ez+.85))};
    const d=distance(bot,spot);
    if(d<nearest&&clearNav(spot.x,spot.z)&&!sees(source,spot)){
      nearest=d;bot.cover=spot;
    }
  }
  if(!spatial){for(const b of blocks)check(b);}
  else for(let gz=z0;gz<=z1;gz++)for(let gx=x0;gx<=x1;gx++){
    for(const b of spatial[gz*bCols+gx]){if(b._ray!==stamp){b._ray=stamp;check(b);}}
  }
  if(bot.cover){
    bot.hideUntil=mission.time+(bot.hp<bot.maxHP*.3?4.2:2.9);
    if(mission.time>(mission.warning||0)){
      radio('cover');mission.warning=mission.time+18;
    }
  }
}
const enemyAimNeed=(bot,target=player)=>{
  const elite=bot.role==='elite';
  if(mission.level===2)return bot.holdPeek?.24:elite?.55:.45;
  return Math.max(.55,(elite?1.25:.95)-.12*mission.level)+
    (target===player&&abs(wrapAngle(angleTo(player,bot)-player.yaw))>.9?.35:0);
};
const midBurst=bot=>bot.role==='scout'&&bot.burst%3>0;
function enemyFireDelay(bot,target){
  const gate=mission.level===2
    ?bot.opening&&target===player&&mission.openingAt
    :!midBurst(bot)&&mission.nextShot;
  return Math.max(0,bot.cool,enemyAimNeed(bot,target)-bot.aim,(gate||0)-mission.time);
}
function resetAim(bot){
  bot.seen=null;bot.aim=0;bot.burst=0;bot.lockPos=null;
}
function enemyShot(bot,target,d,yaw,across){
  const elite=bot.role==='elite',vet=mission.level===2;
  const from=eye(bot),to=chest(target),lock=bot.lockPos;
  bot.lockPos=null;
  const sideX=cos(yaw),sideZ=sin(yaw);
  // Only movement across the line of fire can carry the body clear of a locked shot.
  const dodged=lock&&(abs((lock[0]-to[0])*sideX+(lock[2]-to[2])*sideZ)>.39||
    lock[1]>target.y+eyeHeight(target)+.12||lock[1]<target.y);
  const fall=elite?Math.max(0,d-20)*.0025:Math.max(0,d-10)*.006;
  const firstShot=(bot.burst-1)%3===0;
  const accuracy=vet?(elite?.94:.76):elite?.9+.03*mission.level:.62+.08*mission.level-(firstShot?.1:0);
  let evasion=0;
  if(target===player){
    const speed=Math.min(1,hypot(player.vx,player.vz)/8);
    const lateral=Math.min(1,abs(across)/8);
    const juke=clamp(1-(mission.time-(bot.jukeAt??-1))/.35,0,1);
    evasion=.08*speed+lateral*(.27+.23*juke)+(player.vel?.07:0);
    if(vet)evasion*=.5;
  }
  const floor=vet?(elite?.45:.30):(elite?.38:.20);
  const hit=!dodged&&random()<clamp(accuracy-evasion-fall,floor,.94);
  let end=to;
  if(!hit){
    if(dodged)end=lock;
    else{
      const offset=(random()<.5?-1:1)*rand(.55,1.65);
      end=add(to,[sideX*offset,rand(-.32,.42),sideZ*offset]);
    }
    // Trace past the player so a miss can strike the sill or wall behind them.
    end=add(end,mul(unit(sub(end,from)),12));
  }
  const line=shotLine(from,end);
  tracer(line,'enemy',!hit);
  sound(elite?'sniper':'enemy',d);
  alertCivilians(bot,38);
  if(target!==player)return;
  if(hit&&!line.blocked)hurt(elite?(vet?55:38):(vet?19:13),bot);
  else if(mission.time>=(mission.whizzAt||0)&&passesNear(line,eye(player),2.2)){
    sound('whizz');mission.whizzAt=mission.time+.2;
  }
}
function stepEnemy(bot,dt) {
  if(bot.role!=='zombie'&&mission.grace>0)return;
  if(bot.wakeDist&&distance(bot,player)<=bot.wakeDist)bot.wake=0;
  if(bot.wake>mission.time)return;
  bot.cool-=dt;
  if(bot.heard&&(mission.time-bot.heardAt>5||distance(bot,bot.heard)<1.5))bot.heard=null;
  if(mission.closed.size&&!bot.tower&&bot.y<1.8)for(const d of mission.closed){
    if(distance(bot,d)>2.3)continue;
    if(bot.cool<=0){
      bot.cool=1.25;d.hp-=bot.variant==='brute'?2:1;sound('load',distance(bot,player));
      if(d.hp<=0)setDoor(d,false);
    }
    bot.yaw=angleTo(bot,d);bot.stride=0;return;
  }
  if(bot.role==='zombie'){
    const target=bot.heard&&distance(bot,player)>7?bot.heard:player;
    const d=distance(bot,target);
    if(target===player&&d<1.8&&abs(bot.y-player.y)<1.3&&sees(bot,player)){
      bot.yaw=angleTo(bot,target);bot.stride=0;
      if(bot.cool<=0){
        bot.cool=1.1;sound('zombie',d);alertCivilians(bot,24);
        hurt((bot.variant==='brute'?28:14)+mission.level*3,bot);
      }
      return;
    }
    if(inNav(target))approach(bot,target.deck?.ladder||target,bot.speed||3,dt);
    else bot.stride=0;
    return;
  }
  const elite=bot.role==='elite',vet=mission.level===2;
  if(bot.shift!==undefined){
    bot.x+=clamp(bot.shift-bot.x,-dt*3,dt*3);
    if(abs(bot.x-bot.shift)<.1)bot.shift=undefined;
    bot.stride=1;bot.phase+=dt*6;
  }
  // Firing back draws individual scouts away from Ron.
  const protects=romelo&&!(bot.focusUntil>mission.time)&&(mission.time<mission.coverUntil||
    bot.flank<0&&distance(bot,romelo)<distance(bot,player)+3&&sees(bot,romelo));
  const target=protects?romelo:player;
  const d=distance(bot,target);
  const range=elite?(vet?85:62):(vet?52:23);
  const visible=sees(bot,target);
  const canAim=visible&&d<=range;
  if(visible){
    bot.heard=null;
    if(!bot.tower&&(!bot.lastSeen||distance(bot.lastSeen,target)>2))bot.lastSeen={x:target.x,y:target.y,z:target.z};
  }
  const drop=mission.drop;
  if(bot.cover&&mission.time<bot.hideUntil){
    resetAim(bot);
    approach(bot,bot.cover,4.6,dt);
    return;
  }
  bot.cover=null;
  if(!visible&&!bot.tower){
    resetAim(bot);
    const search=bot.heard||bot.lastSeen;
    if(search&&distance(bot,search)>1.5){
      if(bot.search!==search){bot.search=search;bot.searchUntil=mission.time+5;}
      if(mission.time<bot.searchUntil){approach(bot,search,3.8,dt);return;}
    }
    bot.lastSeen=null;
  }
  if(drop?.scout===bot&&distance(bot,drop)>1.6){
    resetAim(bot);
    approach(bot,drop,3.5,dt);
    return;
  }
  if(!canAim) {
    resetAim(bot);
    if(bot.tower||!inNav(target)){bot.stride=0;return;}
    if(!elite&&d>12&&(bot.y||0)<1&&abs((bot.y||0)-(target.y||0))<1.2){
      if(!bot.wing||mission.time>=bot.rethink){
        const a=angleTo(bot,target);
        const x=target.x+bot.flank*10*cos(a),z=target.z+bot.flank*10*sin(a);
        bot.wing=clearNav(x,z)?{x,z}:target;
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
  // Reset reaction time on fresh sightlines; Veteran holds recent peek angles.
  if(bot.seen!==target){
    bot.holdPeek=vet&&target===player&&bot.seenPos&&mission.time-(bot.seenAt??-9)<3&&distance(target,bot.seenPos)<2.5;
    resetAim(bot);
    bot.seen=target;bot.opening=true;bot.crossSpeed=0;bot.jukeAt=null;
    bot.cool=Math.max(bot.cool,enemyAimNeed(bot,target));
  }else bot.aim+=dt;
  bot.seenAt=mission.time;
  bot.seenPos={x:target.x,y:target.y,z:target.z};
  const aimYaw=angleTo(bot,target),aimDiff=wrapAngle(aimYaw-bot.yaw);
  bot.yaw+=aimDiff*Math.min(1,dt*(elite?6:7));
  const k=elite?0:sin(mission.time*1.55+bot.flank)*dt*2.15;
  const retreat=d<5?dt*2.8:0;
  if(!bot.tower)move(bot,k*cos(bot.yaw)-retreat*sin(bot.yaw),k*sin(bot.yaw)+retreat*cos(bot.yaw));
  bot.plan=0;
  const across=target===player?player.vx*cos(aimYaw)+player.vz*sin(aimYaw):0;
  if(abs(across)>2.5){
    if(across*bot.crossSpeed<0&&mission.time-bot.crossAt<.35&&mission.time-(bot.jukeAt??-1)>.6)bot.jukeAt=mission.time;
    bot.crossSpeed=across;bot.crossAt=mission.time;
  }
  const delay=enemyFireDelay(bot,target);
  // Veteran scouts keep tracking longer on the second and third shots of a burst.
  const commitWindow=!vet ? .16 : midBurst(bot) ? .05 : .11;
  if(delay>commitWindow||abs(aimDiff)>.18){bot.lockPos=null;return;}
  if(delay>0){
    // A squadmate can postpone the opening shot after this shooter lined it up.
    if(target===player&&(!bot.lockPos||mission.time+delay>bot.lockAt+.03)){
      const lead=delay*Math.min(1,hypot(player.vx,player.vz)/4);
      bot.lockPos=chest(player);
      bot.lockAt=mission.time+delay;
      bot.lockPos[0]+=player.vx*lead;
      bot.lockPos[2]+=player.vz*lead;
    }
    return;
  }
  if(!sees(bot,target))return;
  if(vet&&bot.opening&&target===player)mission.openingAt=mission.time+.18;
  bot.opening=false;
  if(elite){
    bot.cool=vet?2.1:3.2;bot.aim=0;if(!vet)mission.nextShot=mission.time+.45;
    if(bot.tower)bot.shift=bot.tower.x+(bot.x>bot.tower.x?-1.9:1.9);
    else if(mission.time>=bot.coverAt)seekCover(bot,target);
  }
  else{
    bot.burst=(bot.burst||0)+1;
    if(bot.burst%3){bot.cool=.22;if(!vet&&bot.burst%3===1)mission.nextShot=mission.time+.45;}
    else{bot.cool=vet?rand(1,1.5):rand(2.3,3.2);bot.aim=0;}
  }
  bot.flash=.091;bot.firedAt=mission.time;
  bot.cool*=1-.1*mission.level;
  enemyShot(bot,target,d,aimYaw,across);
}
function stepDrop(dt){
  const m=mission;
  if(!m.drop&&m.time>=m.nextDrop&&!(player.cyborg>0)){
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
    player.hp=100;player.cyborg=120;
    player.stance='stand';player.lean=0;player.ads=0;
    player.reload=0;player.healing=0;
    input.aim=input.preview=input.sprint=false;input.lean=0;
    const gatling=player.guns.find(g=>g.unlimited);
    if(gatling)equip(gatling);
    else collect('gatling');
    for(const g of player.guns){
      if(g.unlimited)continue;
      g.ammo=g.size;g.followUp=false;
      g.reserve=Math.max(g.reserve,g.size*(g.kind==='sniper'?3:4));
    }
    tell('Cyborg suit  /  Gatling · 2:00',3);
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
function stepEvents(dt){
  const m=mission;
  if(!romelo&&m.time>=18)callAlly();
  if(!m.radioTime&&m.time>=m.radioCheck&&!m.thanks&&!m.revive){
    m.radioCheck=m.time+.4;
    const threat=enemies.find(e=>e.hp&&distance(e,player)<15&&abs(wrapAngle(angleTo(player,e)-player.yaw))>2.15&&sees(player,e));
    if(romelo&&threat&&m.time>(m.rearCall||0)){
      radio('behind');m.rearCall=m.time+14;
    }else if(m.mode==='zombies'){
      if(m.wave!==m.alertWave&&enemies.filter(e=>e.hp&&distance(player,e)<18).length>=3){
        radio('horde');m.alertWave=m.wave;
      }
    }else if(!m.contact&&enemies.some(e=>e.hp&&distance(player,e)<45&&sees(player,e))){
      radio('contact');m.contact=true;
    }else if(!m.sniper&&romelo&&enemies.some(e=>e.hp&&e.tower&&sees(e,player))){
      radio('sniper');m.sniper=true;
    }else if(!m.flank&&enemies.some(e=>e.hp&&e.wing&&distance(e,player)<25&&sees(e,player))){
      radio('flank');m.flank=true;
    }
  }
  if(m.time>=m.ambientAt){
    const nearPet=m.pets.some(p=>!p.owner&&distance(p,player)<22);
    const noise=m.mode==='zombies'?'howl':distance(player,districts[3])<98?'bell':
      nearPet&&Math.random()<.45?'bark':inField(player)?'birds':'street';
    sound(noise,12);
    m.ambientAt=m.time+5+Math.random()*5;
  }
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
    if(clearNav(pos.x,pos.z)&&sees(pos,target)){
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
    if(!inNav(ally)||!inNav(player)){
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
  if(mission.time-ally.lastShot>16&&inNav(target)&&(target.y||0)<1&&(!sees(ally,target)||distance(ally,target)>64))reposition(ally,target);
  const d=distance(ally,target);
  if(!sees(ally,target)||d>64) {
    if(!inNav(ally)){ally.stride=0;return;}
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
  const start=eye(ally);
  const line=shotLine(start,chest(target));
  tracer(line,'ally');
  sound('sniper',distance(ally,player));
  alertCivilians(ally,38);
  if(!line.blocked)damage(target,90,false);
}
function simulate(dt) {
  const m=mission;
  m.time+=dt;
  for(const key of ['hurt','hit','heavyHit','headHit','toastTime','radioTime','grace'])m[key]=Math.max(0,m[key]-dt);
  for(const p of actors) {
    p.hurt=Math.max(0,p.hurt-dt);
    p.flash=Math.max(0,p.flash-dt);
    if((p.knockX||p.knockZ)&&!p.tower){
      const f=Math.min(1,dt*10);
      move(p,p.knockX*f,p.knockZ*f);
      p.knockX*=1-f;p.knockZ*=1-f;
      if(abs(p.knockX)+abs(p.knockZ)<.01)p.knockX=p.knockZ=0;
    }
    if(!p.hp)p.death=Math.max(0,p.death-dt);
  }
  if(m.finish>0) {
    m.finish-=dt;
    player.flash=0;player.kick=0;player.healing=0;
    if(m.finish<=0){
      if(player.hp)win();
      else lose();
    }
  } else {
    stepPlayer(dt);
    if(m.grenade&&!m.finish)stepGrenade(dt);
    if(!m.finish)stepEvents(dt);
    if(!m.finish&&m.mode==='zombies')stepSurvival(dt);
    for(const bot of enemies)if(bot.hp&&!m.finish)stepEnemy(bot,dt);
    if(romelo&&!m.finish)stepAlly(dt);
    if(!m.finish)stepPets(dt);
    if(!m.finish)stepCivilians(dt);
    if(!m.finish)stepTraffic(dt);
  }
  for(const s of shots)s.life-=dt;
  shots=shots.filter(s=>s.life>0);
  for(const s of fragments){
    s.life-=dt;s.v[1]-=dt*7;s.pos=add(s.pos,mul(s.v,dt));
  }
  fragments=fragments.filter(s=>s.life>0);
}
