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
const landingSites=[{x:1.6,z:7},{x:-18,z:1},{x:25,z:-10}];
// English radio.mp3 sprite: speaker, subtitle, start and length in seconds.
const lines={
  ready:['Wella','In position. Moving out!',.15,1.59],
  contact:['Scout','Target spotted!',1.911,.93],
  rescue:['Ron','Wella! Get behind cover. I’m coming!',3.015,2.25],
  thanks:['Wella','Thank you, love!',5.44,.82],
  loading:['Wella','Cover me, I’m reloading!',6.435,1.1],
  sniper:['Ron','Sniper in the tower! Watch out!',7.703,1.94],
  flank:['Scout','Flank them!',9.811,.59],
  cover:['Scout','Take cover!',10.57,.71],
  drop:['Ron','Supplies inbound. Look for red smoke.',11.448,2.07],
  loot:['Wella','Got the sniper rifle!',13.693,1.13],
  help:['Wella','Ron, I need backup!',14.999,1.02],
  hit:['Wella','I’m taking fire!',16.189,1.08],
  hold:['Ron','Stay with me, love. I’ve got you.',17.437,1.71],
  guard:['Ron','Nobody hurts my wife.',19.324,1.11],
  close:['Ron','Stay close to me, love.',20.606,1.09],
  last:['Ron','One left, Wella. We’ve got this.',21.865,1.85],
  plaza:['Ron','Happy birthday, Wella. Make a wish!',23.892,1.97],
  victory:['Ron','Wella, you don’t have to fight every battle alone. In this game and in real life, I’ll always be by your side. Happy birthday, Wella. I love you.',26.036,7.06]
};
const input={x:0,z:0,shoot:false,aim:false,lean:0,preview:false,sprint:false,cameraSpeed:1,aimSpeed:1};
let player,romelo,enemies,actors,shots,fragments,mission;
function actor(role,x,z,hp) {
  return {role,x,z,y:0,yaw:0,hp,maxHP:hp,stride:0,phase:0,cool:0,flash:0,hurt:0,death:0,route:[],plan:0};
}
// Pets use the navigation grid, but are never combatants or obstacles.
function pet(kind,x,z,yaw,owner){
  return {kind,x,z,yaw,owner,ox:owner?.x,oz:owner?.z,phase:0,stride:0,plan:0,stop:0,wait:0};
}
const walks={
  black:[[-3.3,30],[-11,33],[-17,26],[-6,21],[-1,16],[-2,23],[-3.3,26]],
  spotted:[[2.7,31],[1,29],[3.4,22],[1,15],[1,3],[12,1],[11,14],[5,26]]
};
function openGround(a,b){
  const d=distance(a,b);
  return !d||trace([a.x,.28,a.z],[(b.x-a.x)/d,0,(b.z-a.z)/d],d)>=d;
}
function stepPets(dt){
  for(const p of mission.pets){
    const o=p.owner;
    if(o){
      if(hypot(o.x-p.ox,o.z-p.oz)>.48){
        p.ox=o.x;p.oz=o.z;
        // Keep a flank while walking, and let Wella turn to look at her dog.
        const side=o===player?-.95:1,lead=o===player?2.85:-.6;
        const x=o.x+side*cos(o.yaw)+lead*sin(o.yaw),z=o.z+side*sin(o.yaw)-lead*cos(o.yaw);
        p.target=(o.deck||o.climbing)?.ladder||
          (clearSpace(x,z,.6)&&openGround(o,{x,z})?{x,z}:o);
      }
    }else if(!p.target&&(p.wait-=dt)<=0){
      const route=walks[p.kind],[x,z]=route[p.stop++%route.length];
      p.target={x,z};
    }
    const t=p.target;
    if(!t||distance(p,t)<(t===o?1:.24)){
      if(t){p.target=null;p.wait=1.3+Math.random()*1.8;}
      p.stride=Math.max(0,p.stride-dt*5);
      continue;
    }
    const d=distance(p,t),a=angleTo(p,t);
    const speed=o?clamp(d*3.4,2,8.5):1.65;
    if(p.plan<=0&&openGround(p,t)){
      const step=Math.min(speed*dt,d);
      if(move(p,sin(a)*step,-cos(a)*step)<step*.5)approach(p,t,speed,dt);
      else p.yaw+=wrapAngle(a-p.yaw)*Math.min(1,dt*12);
    }else approach(p,t,speed,dt);
  }
}
function begin() {
  const pistol=gun('pistol');
  player=Object.assign(actor('Wella',0,34,100),{
    pitch:-.018,vel:0,gun:pistol,guns:[pistol],grenades:0,kits:0,stance:'stand',lean:0,
    reload:0,kick:0,ads:0,shield:0,armor:0,switching:0
  });
  romelo=null;
  const west=towers[1];
  enemies=[[1,-3],[-2.5,14],[16,13],[-24,22],[west.x+2.25,west.z+1.12],
    [-15,-23],[26,-17],[-35,4],[27,39],[31,0]].map(([x,z],i)=>{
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
    loot:scatterLoot(),grenade:null,pets:[
      pet('terrier',-.96,29.45,2.45,player),
      pet('black',-3.35,25.2,Math.PI),
      pet('spotted',3.85,27.8,-2.8)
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
function clearSpace(x,z,pad=.39) {
  if(abs(x)>49.4||abs(z)>49.4)return false;
  return !blocks.some(b=>b.y<2&&x>b.x0-pad&&x<b.x1+pad&&z>b.z0-pad&&z<b.z1+pad);
}
function scatterLoot(){
  // Don't use the fixed terrain seed: even a fresh page load gets a new loadout.
  const sign=Math.random()<.5?-1:1,rifleFirst=Math.random()<.5;
  const loot=[
    {kind:rifleFirst?'rifle':'shotgun',x:sign*(1.75+Math.random()*.19),z:25.5+Math.random()*.85},
    {kind:'grenade',x:-sign*(1.75+Math.random()*.19),z:25.5+Math.random()*.85},
    {kind:rifleFirst?'shotgun':'rifle',x:-sign*(2+Math.random()),z:12+Math.random()*3}
  ];
  // One reachable case per district, with room to walk around it.
  const kinds=['rifle','shotgun','grenade','medkit','sniper','grenade'];
  const offset=Math.floor(Math.random()*kinds.length);
  for(let x=-45;x<45;x+=18)for(let z=-45;z<45;z+=18){
    if(x===-9&&z>=9)continue;
    for(let i=0;i<32;i++){
      const spot={x:x+2+Math.floor(Math.random()*15),z:z+2+Math.floor(Math.random()*15)};
      if(!clearSpace(spot.x,spot.z,1)||loot.some(l=>distance(l,spot)<6)||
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
  return player.kits>0&&player.hp>0&&player.hp<=40&&!player.climbing&&!mission.finish;
}
function heal(){
  if(!canHeal())return;
  player.kits--;
  player.hp+=50;
  tell('Medkit  /  +50 HP');
  sound('heal');
}
function move(p,dx,dz) {
  const a=p.x,b=p.z;
  if(p.deck){
    p.x=clamp(p.x+dx,p.deck.x-2.5,p.deck.x+2.5);
    p.z=clamp(p.z+dz,p.deck.z-2.5,p.deck.z+2.5);
  }else{
    if(clearSpace(p.x+dx,p.z))p.x+=dx;
    if(clearSpace(p.x,p.z+dz))p.z+=dz;
  }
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
  if(!pos)pos=waypoint(nearestCell(player));
  romelo=actor('Ron',pos.x,pos.z,100);
  romelo.cool=2.9;
  romelo.lastShot=mission.time;
  mission.revive=2.3;
  player.shield=4;
  actors.push(romelo);
  const x=pos.x-.95*cos(player.yaw),z=pos.z-.95*sin(player.yaw);
  const cat=clearSpace(x,z)?{x,z}:pos;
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
  if(!mission.left&&player.hp)mission.finish=1.65;
}
function reload() {
  const p=player,g=p.gun;
  if(p.reload||p.switching||g.ammo===g.size)return;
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
  if(p.switching>0)return;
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
  if(p.climbing||p.vel||!p.hp||mission.finish)return;
  p.stance=p.stance===name?'stand':name;
  p.lean=0;
}
function lean(p){
  p.lean=0;
  if(!input.lean||p.climbing||p.vel)return;
  // Keep both the view and the exposed target on this side of solid cover.
  const side=Math.sign(input.lean),dir=[side*cos(p.yaw),0,side*sin(p.yaw)];
  const reach=abs(input.lean)*.68+.12;
  p.lean=side*Math.max(0,Math.min(trace(eye(p),dir,reach),trace(chest(p),dir,reach))-.12);
}
function jump() {
  const p=player,t=ladderAt(p);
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
  if(input.preview||p.climbing||mission.finish||!p.hp)return;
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
  let best=trace(a,dir,g.kind==='shotgun'?28:95),hit=null,part=0;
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
  return player.grenades>0&&!mission.grenade&&!player.climbing&&player.hp>0&&!mission.finish;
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
  if(p.climbing)climb(p,dt);
  else{
    const len=Math.max(1,hypot(input.x,input.z));
    const running=input.sprint&&p.stance==='stand'&&!input.aim&&!input.shoot&&!input.preview&&!input.lean;
    const speed=dt*(p.ads>0.5?3.35:running?8:5.65)*(p.stance==='crawl'?.29:p.stance==='crouch'?.62:1)/len;
    mission.step+=move(p,(input.x*cos(p.yaw)+input.z*sin(p.yaw))*speed,(input.x*sin(p.yaw)-input.z*cos(p.yaw))*speed);
    const floor=p.deck?.height||0;
    p.vel-=16*dt;p.y=Math.max(floor,p.y+p.vel*dt);
    if(p.y===floor)p.vel=0;
  }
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
  if(p.y<1.35&&!p.climbing){
    const i=mission.loot.findIndex(l=>distance(p,l)<1.7&&sees(p,{...l,y:-.86}));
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
  bot.coverAt=mission.time+8;
  let nearest=8;
  for(const b of blocks){
    if(b.y||b.h<1.55||distance(bot,b)>11)continue;
    const dx=b.x-source.x,dz=b.z-source.z;
    const side=abs(dx)>abs(dz);
    const spot={x:b.x+(side?Math.sign(dx)*(b.w/2+.85):0),y:0,
      z:b.z+(side?0:Math.sign(dz)*(b.l/2+.85))};
    const d=distance(bot,spot);
    if(d<nearest&&clearSpace(spot.x,spot.z)&&!sees(source,spot)){
      nearest=d;bot.cover=spot;
    }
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
    if(bot.tower)return;
    if(!elite&&d>12){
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
  if(m.time>=9&&prevTime<9&&enemies[4].hp&&romelo)radio('sniper');
  if(m.time>=19&&prevTime<19)radio('flank');
  if(!m.plaza&&distance(player,plaza)<6.5){
    m.plaza=m.time;
    m.birthday=true;
    sound('boom');
  }
  if(m.birthday&&romelo&&!m.radioTime){
    radio('plaza');m.birthday=false;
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
  if(mission.time-ally.lastShot>16&&(!sees(ally,target)||distance(ally,target)>64))reposition(ally,target);
  const d=distance(ally,target);
  if(!sees(ally,target)||d>64) {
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
