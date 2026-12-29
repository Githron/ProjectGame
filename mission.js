'use strict';
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const angleTo=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
const wrapAngle=a=>Math.atan2(sin(a),cos(a));
const eye=p=>[p.x,p.y+1.58,p.z];
const chest=p=>[p.x,p.y+1.23,p.z];
const stats=[
  {name:'Ranger',size:30,damage:36,rate:.124,reload:1.52},
  {name:'Sidearm',size:12,damage:48,rate:.27,reload:1.08}
];
const input={x:0,z:0,shoot:false,aim:false};
let player,romelo,enemies,actors,shots,fragments,mission;
function actor(role,x,z,hp) {
  return {role,x,z,y:0,yaw:0,hp,maxHP:hp,stride:0,phase:0,cool:0,flash:0,hurt:0,death:0,route:[],plan:0};
}
function begin() {
  player=Object.assign(actor('Wella',0,34,100),{
    pitch:-.018,vel:0,slot:0,ammo:[30,12],reserve:[90,48],reload:0,kick:0,ads:0,shield:0,switching:0
  });
  romelo=null;
  enemies=[[1,-3],[-2.5,14],[16,13],[-24,22],[-15,-23],[26,-17]].map(([x,z],i)=>{
    const bot=actor(i?'scout':'elite',x,z,i?90:190);
    bot.yaw=angleTo(bot,player);
    bot.wake=[0,0,3,6,12,16][i];
    bot.cool=i?6+i:4.1;
    bot.flank=i%2?1:-1;
    return bot;
  });
  actors=[...enemies];
  shots=[];fragments=[];
  mission={time:0,kills:0,left:enemies.length,hit:0,hurt:0,side:0,started:null,finish:0,step:0,toast:'',toastTime:0,radio:'',radioTime:0,revive:0};
}
function tell(text,duration=2) {
  mission.toast=text;
  mission.toastTime=duration;
}
function radio(text,duration=4.8) {
  mission.radio=text;
  mission.radioTime=duration;
  sound('radio');
}
function clearSpace(x,z,pad=.39) {
  if(abs(x)>49.4||abs(z)>49.4)return false;
  return !blocks.some(b=>x>b.x0-pad&&x<b.x1+pad&&z>b.z0-pad&&z<b.z1+pad);
}
function move(p,dx,dz) {
  const a=p.x,b=p.z;
  if(clearSpace(p.x+dx,p.z))p.x+=dx;
  if(clearSpace(p.x,p.z+dz))p.z+=dz;
  const step=hypot(p.x-a,p.z-b);
  p.phase+=step*2.66;
  p.stride=mix(p.stride,step>.0001?1:0,.26);
  return step;
}
// Slab intersections for actual bullet cover and bot visibility.
function trace(origin,dir,limit=95) {
  const [x,y,z]=origin,ix=1/(dir[0]||1e-8),iy=1/(dir[1]||1e-8),iz=1/(dir[2]||1e-8);
  if(dir[1]<0)limit=Math.min(limit,-y*iy);
  for(const b of blocks) {
    const a=(b.x0-x)*ix,c=(b.x1-x)*ix,d=(b.z0-z)*iz,e=(b.z1-z)*iz;
    const f=(b.y-y)*iy,g=(b.h-y)*iy;
    const near=Math.max(Math.min(a,c),Math.min(d,e),Math.min(f,g),0);
    const far=Math.min(Math.max(a,c),Math.max(d,e),Math.max(f,g));
    if(near<=far&&near<limit)limit=near;
  }
  return limit;
}
function sees(a,b) {
  const delta=sub(chest(b),eye(a)),range=hypot(...delta);
  return trace(eye(a),unit(delta),range)>=range-.01;
}
// One-metre navigation grid. Search only when an obstacle separates the bots.
const side=99;
const grid=new Uint8Array(side*side);
const cell=(x,z)=>Math.round(z+49)*side+Math.round(x+49);
const waypoint=i=>({x:i%side-49,z:Math.floor(i/side)-49});
function buildGrid() {
  for(let i=0;i<grid.length;i++) {
    const p=waypoint(i);
    grid[i]=clearSpace(p.x,p.z,.47);
  }
}
function nearestCell(p) {
  const i=cell(p.x,p.z);
  if(grid[i])return i;
  for(let r=1;r<=3;r++)for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++){
    const j=i+z*side+x;
    if(grid[j]&&distance(p,waypoint(j))<r+.64)return j;
  }
  return i;
}
const queue=new Int32Array(grid.length),prev=new Int32Array(grid.length);
const directions=[1,-1,side,-side];
function path(p,target) {
  const start=nearestCell(p),goal=nearestCell(target);
  let head=0,tail=1;
  prev.fill(-1);prev[start]=start;
  queue[0]=start;
  while(head<tail && prev[goal]===-1) {
    const i=queue[head++];
    for(const k of directions) {
      if((k===1&&i%side===side-1)||(k===-1&&i%side===0))continue;
      const j=i+k;
      if(grid[j] && prev[j]===-1) {prev[j]=i;queue[tail++]=j;}
    }
  }
  const route=[];
  if(prev[goal]!==-1) for(let j=goal;j!==start;j=prev[j])route.push(waypoint(j));
  const first=waypoint(start);
  if(distance(p,first)>.45)route.push(first);
  return route;
}
function approach(p,to,speed,dt) {
  p.plan-=dt;
  if(p.plan<=0 || p.goal!==to) {
    p.goal=to;
    p.route=path(p,to);
    p.plan=1.25;
  }
  while(p.route.length&&distance(p,p.route.at(-1))<.12)p.route.pop();
  const next=p.route.at(-1)||to,angle=angleTo(p,next),step=Math.min(distance(p,next),dt*speed);
  const walked=move(p,sin(angle)*step,-cos(angle)*step);
  if(walked<step*.3) p.plan=0;
  p.yaw+=wrapAngle(angle-p.yaw)*Math.min(1,dt*12);
}
function callAlly() {
  mission.started=mission.time;
  let pos;
  for(const turn of [.27,-.27,1.16,-1.16,2.3,-2.3,Math.PI]) {
    const a=player.yaw+turn;
    pos={x:player.x+sin(a)*5,z:player.z-cos(a)*5};
    if(clearSpace(pos.x,pos.z)&&sees(player,{...pos,y:0}))break;
    pos=null;
  }
  romelo=actor('Romelo',pos?.x??player.x,pos?.z??player.z,100);
  romelo.cool=2.9;
  mission.revive=2.3;
  player.shield=4;
  actors.push(romelo);
  radio('Wella! Get behind cover. I’m coming!');
}
function hurt(amount,source) {
  if(player.shield>0)return;
  player.hp=Math.max(1,player.hp-amount);
  mission.hurt=.53;
  mission.side=wrapAngle(angleTo(player,source)-player.yaw);
  sound('ouch');
  if(!romelo) callAlly();
  else if(player.hp<=28) {
    player.shield=5;
    mission.revive=1.8;
    radio('Stay with me, love. I’ve got a med kit.',3.2);
  }
}
function damage(enemy,n,byPlayer) {
  if(enemy.hp<=0)return;
  enemy.hurt=.22;
  enemy.hp=Math.max(0,enemy.hp-n);
  enemy.wake=0;
  if(byPlayer)mission.hit=.18;
  if(enemy.hp)return;
  enemy.death=.68;
  mission.left--;
  if(byPlayer) mission.kills++;
  const name=enemy.role==='elite'?'Marksman':'Scout';
  tell(`${byPlayer?'Wella':'Romelo'}  /  ${name} down`,1.65);
  sound('down');
  if(!mission.left) mission.finish=1.65;
}
function reload() {
  const p=player,i=p.slot;
  if(p.reload||p.switching||p.ammo[i]===stats[i].size)return;
  if(!p.reserve[i]){
    if(!p.ammo[i])swap();
    return;
  }
  p.reload=stats[i].reload;
  sound('load');
}
function swap() {
  if(player.switching>0)return;
  player.reload=0;
  player.slot=1-player.slot;
  player.switching=.37;
  input.aim=false;
  sound('load');
}
function jump() {
  if(!player.y&&!player.vel) {player.vel=5.6;sound('step');}
}
function tracer(a,b,team) {
  shots.push({a,b,team,life:.103});
  for(let i=0;i<4;i++)fragments.push({pos:b,v:[rand(-1,1),rand(0,2),rand(-1,1)],life:rand(.14,.3)});
}
function look(x,y) {
  const f=1-player.ads*.53;
  player.yaw+=x*f;
  player.pitch=clamp(player.pitch-y*f,-1.13,1.07);
}
function playerFire() {
  const p=player,gun=stats[p.slot],a=eye(p);
  if(!p.ammo[p.slot]) {reload();return;}
  p.ammo[p.slot]--;
  p.cool=gun.rate;p.flash=.068;p.kick=Math.min(1,p.kick+.62);
  sound(p.slot?'pistol':'rifle');
  const dir=[sin(p.yaw)*cos(p.pitch),sin(p.pitch),-cos(p.yaw)*cos(p.pitch)];
  let best=trace(a,dir),hit=null,part=0;
  for(const e of enemies) {
    if(!e.hp)continue;
    const rel=sub([e.x,0,e.z],a);
    const d=dot([rel[0],0,rel[2]],dir)/(1-dir[1]**2);
    if(d<=0||d>best+.22)continue;
    const lateral=abs(rel[0]*cos(p.yaw)+rel[2]*sin(p.yaw));
    const y=a[1]+d*dir[1];
    const allowance=.41+Math.min(.72,d*.021);
    if(lateral<=allowance && y>-.05 && y<2+allowance*.45 && sees(p,e)) {
      hit=e;best=d;part=y;
    }
  }
  const end=hit?[hit.x,clamp(part,.33,1.8),hit.z]:add(a,mul(dir,best));
  tracer(add(a,[.22*cos(p.yaw),-.19,.22*sin(p.yaw)]),end,'player');
  if(hit)damage(hit,part>1.58?gun.damage*1.65:gun.damage,true);
  if(p.ammo[p.slot]===0)reload();
}
function stepPlayer(dt) {
  const p=player;
  const len=Math.max(1,hypot(input.x,input.z));
  const speed=dt*(p.ads>0.5?3.35:5.65)/len;
  mission.step+=move(p,(input.x*cos(p.yaw)+input.z*sin(p.yaw))*speed,(input.x*sin(p.yaw)-input.z*cos(p.yaw))*speed);
  if(mission.step>2.05 && !p.y) {sound('step');mission.step=0;}
  p.vel-=16*dt;p.y=Math.max(0,p.y+p.vel*dt);
  if(!p.y)p.vel=0;
  p.cool=Math.max(0,p.cool-dt);
  p.flash=Math.max(0,p.flash-dt);
  p.kick=Math.max(0,p.kick-dt*4.3);
  p.shield=Math.max(0,p.shield-dt);
  p.switching=Math.max(0,p.switching-dt);
  const zoom=input.aim&&!p.reload?1:0;
  p.ads=abs(p.ads-zoom)<.001?zoom:mix(p.ads,zoom,Math.min(1,dt*12));
  if(p.reload){
    p.reload=Math.max(0,p.reload-dt);
    if(!p.reload) {
      const i=p.slot,n=Math.min(stats[i].size-p.ammo[i],p.reserve[i]);
      p.ammo[i]+=n;p.reserve[i]-=n;
      sound('click');
    }
  }
  if(p.ammo[0]+p.ammo[1]+p.reserve[0]+p.reserve[1]===0) {
    p.reserve=[90,48];tell('Resupplied');reload();
  }
  if(input.shoot||input.aim){
    let best=.122,target;
    for(const e of enemies){
      if(!e.hp)continue;
      const yaw=wrapAngle(angleTo(p,e)-p.yaw);
      const pitch=Math.atan2(-.31-p.y,distance(p,e))-p.pitch;
      const d=hypot(yaw,pitch);
      if(d<best&&sees(p,e)){best=d;target={yaw,pitch};}
    }
    if(target){p.yaw+=target.yaw*dt*4;p.pitch+=target.pitch*dt*4;}
  }
  if(input.shoot&&!p.cool&&!p.reload&&!p.switching)playerFire();
}
function stepEnemy(bot,dt) {
  const elite=bot.role==='elite';
  if(bot.wake>mission.time)return;
  bot.cool-=dt;
  const protects=romelo && distance(bot,romelo)<distance(bot,player)+3 && sees(bot,romelo);
  const target=protects?romelo:player;
  const d=distance(bot,target);
  const visible=sees(bot,target);
  if(!visible||d>(elite?44:21)) {
    approach(bot,target,elite?2.6:2.15,dt);
    return;
  }
  bot.yaw=angleTo(bot,target);
  const k=elite?0:sin(mission.time*1.19+bot.flank)*dt*.87;
  const retreat=d<3.5?dt*1.8:0;
  move(bot,k*cos(bot.yaw)-retreat*sin(bot.yaw),k*sin(bot.yaw)+retreat*cos(bot.yaw));
  bot.plan=0;
  if(bot.cool>0||!sees(bot,target))return;
  bot.cool=elite?3.9:rand(1.8,3);
  bot.flash=.091;
  const from=eye(bot);from[1]-=.19;
  const to=chest(target);
  const hit=elite||random()<.42;
  if(!hit){to[0]+=rand(-1.6,1.6);to[1]+=1.2;}
  tracer(from,to,'enemy');
  sound(elite?'sniper':'enemy',d);
  if(hit&&target===player)hurt(elite?38:10,bot);
}
function stepAlly(dt) {
  const ally=romelo;
  ally.cool-=dt;
  if(mission.revive>0) {
    mission.revive=Math.max(0,mission.revive-dt);
    // Run down the flank instead of crossing the player's line of fire.
    if(!sees(ally,player))approach(ally,player,7.5,dt);
    else if(distance(ally,player)>3.45) {
      ally.yaw=angleTo(ally,player);
      move(ally,sin(ally.yaw)*dt*5,-cos(ally.yaw)*dt*5);
    } else {
      ally.stride=0;
      ally.yaw+=wrapAngle(player.yaw-ally.yaw)*Math.min(1,dt*8);
    }
    if(!mission.revive) {
      player.hp=100;player.reserve=[90,48];
      tell('Health & ammo restored',2.2);
      sound('heal');
    }
    return;
  }
  // Finish one pursuit before switching, even when two targets trade places.
  let target=ally.target;
  if(!target?.hp) {
    let best=Infinity;
    target=null;
    for(const e of enemies) {
      if(!e.hp) continue;
      const score=distance(ally,e)+.55*distance(player,e)+(sees(ally,e)?0:18);
      if(score<best){best=score;target=e;}
    }
    ally.target=target;
  }
  if(!target)return;
  const d=distance(ally,target);
  if(!sees(ally,target)||d>40) {
    approach(ally,target,5.55,dt);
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
  ally.cool=3.9;
  ally.flash=.105;
  const start=eye(ally);start[1]-=.19;
  tracer(start,chest(target),'ally');
  sound('sniper',distance(ally,player));
  damage(target,86,false);
  if(mission.left===1 && !mission.radioTime)radio('One left, Wella. We’ve got this.',3);
}
function simulate(dt) {
  const m=mission;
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
    if(m.finish<=0)win();
  } else {
    stepPlayer(dt);
    for(const bot of enemies)if(bot.hp)stepEnemy(bot,dt);
    if(romelo)stepAlly(dt);
  }
  for(const s of shots)s.life-=dt;
  shots=shots.filter(s=>s.life>0);
  for(const s of fragments){
    s.life-=dt;s.v[1]-=dt*7;s.pos=add(s.pos,mul(s.v,dt));
  }
  fragments=fragments.filter(s=>s.life>0);
}
