'use strict';
let canvas=$('scene');
let camera,viewX,viewY;
const weaponLens=1.63;
const nightScene=()=>mission?.mode==='zombies'&&(screenName==='play'||screenName==='defeat');
function nearbyLights(cam){
  const lights=lamps.filter(l=>hypot(l.x-cam[0][0],l.z-cam[0][2])<55);
  lights.sort((a,b)=>distance(a,player)-distance(b,player));
  const data=new Float32Array(12);
  for(let i=0;i<Math.min(4,lights.length);i++){
    const l=lights[i];
    data[i*3]=l.x;data[i*3+1]=l.z;
    data[i*3+2]=!reduced&&sin(mission.time*3+l.z)>.964?.48:1;
  }
  return data;
}
function project(p) {
  const d=sub(p,camera[0]),depth=-dot(d,camera[3]);
  if(depth<.1)return null;
  return [innerWidth*(.5+.5*dot(d,camera[1])*viewX/depth),
          innerHeight*(.5-.5*dot(d,camera[2])*viewY/depth),depth];
}
// Depth-tested ellipses ground the moving models even outside the shadow map.
const groundSpots=[];
function groundSpot(x,y,z,w,l,yaw=0,strength=.65){
  groundSpots.push({x,y:y+(y>.1?.016:.054),z,w,l,c:cos(yaw),s:sin(yaw),strength});
}
// Both renderers consume the same view synchronously. The HUD uses this projection too.
function drawView(cam,fov,actors,gun){
  camera=cam;
  viewY=1/Math.tan(fov/2);
  viewX=viewY*canvas.height/canvas.width;
  const night=nightScene();
  paint({cam,viewX,viewY,actors,gun,weaponLens,night,spots:groundSpots,
    room:shopLighting(cam[0]),lights:night?nearbyLights(cam):null,flash:gun&&!reduced?player.flash:0,
    shadows:graphics.shadows,softRange:qualityStep?0:graphics.softRange});
}
const hud=$('effects').getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let screenName='menu',clock=0,lastFrame=0,nextFrame=0,menuTime=0,paused=false,paint,lookoutMesh;
let cssWidth,cssHeight,frameID,endingTime=0,software=false;
let qualityStep=0,frameSum=0,samples=0,fastWindows=0,slowFrames=0;
const profiles={
  low:{pixels:900000,dpr:1.25,cpu:135000,shadows:512,softRange:0,detail:30},
  balanced:{pixels:1380000,dpr:1.55,cpu:185000,shadows:1024,softRange:26,detail:38},
  high:{pixels:2050000,dpr:2,cpu:245000,shadows:2048,softRange:35,detail:48}
};
const quality=$('quality'),showFps=$('show-fps'),fpsLabel=$('fps'),fpsLimit=$('fps-limit');
const graphicsKey='plaza.graphics.v1';
try{
  const saved=JSON.parse(localStorage.getItem(graphicsKey));
  if(Object.hasOwn(profiles,saved?.quality))quality.value=saved.quality;
  if([0,30,45,60].includes(saved?.limit))fpsLimit.value=String(saved.limit);
  showFps.checked=saved?.fps===true;
}catch{}
let graphics=profiles[quality.value],gpuName='',lastStats='';
const framePeriod=()=>Number(fpsLimit.value)?1000/Number(fpsLimit.value):0;
let playPeriod=framePeriod();
const intervals=new Float32Array(240);
function resetSampling(){
  frameSum=samples=fastWindows=slowFrames=0;
  lastStats='';
  fpsLabel.hidden=true;
}
function showPerformance(){
  const backend=software?'Software renderer':`WebGL 2${gpuName?' · '+gpuName:''}`;
  const size=screenName==='play'?` · ${canvas.width} × ${canvas.height}`:'';
  $('performance-info').textContent=paint?backend+size+lastStats:'';
}
quality.onchange=showFps.onchange=fpsLimit.onchange=()=>{
  playPeriod=framePeriod();
  try{localStorage.setItem(graphicsKey,JSON.stringify({quality:quality.value,fps:showFps.checked,limit:Number(fpsLimit.value)}));}catch{}
  if(graphics!==profiles[quality.value]){
    graphics=profiles[quality.value];
    qualityStep=0;
    if(paint)resize();
  }
  resetSampling();
  showPerformance();
};
let enabled=true,audio,noise;
const shotFiles={pistol:'audio/pistol.wav',rifle:'audio/m4.wav',shotgun:'audio/shotgun.mp3',sniper:'audio/sniper.wav'};
const shotVol={pistol:.72,rifle:.78,shotgun:.58,sniper:.95};
const shotBuffers={};
let shotsLoading=false;

function loadShots(){
  if(shotsLoading||!audio)return;
  shotsLoading=true;
  for(const [kind,src] of Object.entries(shotFiles)){
    const bytes=src.startsWith('data:')
      ?Promise.resolve(Uint8Array.from(atob(src.slice(src.indexOf(',')+1)),c=>c.charCodeAt(0)).buffer)
      :fetch(src).then(r=>{if(!r.ok)throw new Error(src);return r.arrayBuffer();});
    bytes.then(buf=>audio.decodeAudioData(buf)).then(decoded=>{shotBuffers[kind]=decoded;}).catch(()=>{});
  }
}
function wakeAudio(){
  if(!enabled||!window.AudioContext)return;
  if(!audio){
    audio=new AudioContext();
    noise=audio.createBuffer(1,audio.sampleRate*.45,audio.sampleRate);
    const samples=noise.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  }
  loadShots();
  if(!paused&&audio.state==='suspended')audio.resume();
}
function sound(kind,range=0){
  if(!audio||!enabled||audio.state!=='running')return;
  function play(buzz,hz,end,duration,volume,delay=0) {
    const t=audio.currentTime+delay;
    const gain=audio.createGain();
    gain.gain.setValueAtTime(.00001,t);
    gain.gain.linearRampToValueAtTime(volume/(1+range*.048),t+.004);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    const source=buzz?audio.createBufferSource():audio.createOscillator();
    if(buzz){
      source.buffer=noise;
      const filter=audio.createBiquadFilter();
      filter.type='lowpass';filter.frequency.setValueAtTime(hz,t);
      filter.frequency.exponentialRampToValueAtTime(end,t+duration);
      source.connect(filter).connect(gain);
    }else{
      source.frequency.setValueAtTime(hz,t);
      source.frequency.exponentialRampToValueAtTime(end,t+duration);
      source.connect(gain);
    }
    gain.connect(audio.destination);source.start(t);source.stop(t+duration);
  }
  if(kind==='step'){
    if(player.y>1||mission.building)play(false,196,68,.105,.24);
    else if(onGrass(player))play(true,2600,410,.16,.14);
    else play(true,650,125,.105,.26);
  }
  else if(kind==='birds'){
    play(false,2460,3450,.11,.035);play(false,3380,2150,.18,.04,.14);
  }
  else if(kind==='bell'){
    for(const hz of [394,797,1076])play(false,hz,hz*.997,3.1,.07);
  }
  else if(kind==='bark'){
    for(const delay of [0,.31]){play(true,910,230,.25,.26,delay);play(false,355,135,.21,.19,delay);}
  }
  else if(kind==='horn'){play(false,380,376,.32,.14);play(false,472,469,.34,.1);}
  else if(kind==='street'){play(true,420,180,.45,.21);play(false,89,56,1.18,.135);}
  else if(kind==='howl'){play(false,410,67,1.52,.15);play(false,388,59,1.25,.1,.13);play(true,870,210,.45,.22);}
  else if(kind==='click')play(true,4100,2200,.07,.16);
  else if(kind==='load'){play(true,2800,1300,.135,.24);play(true,3750,650,.124,.21,.15);}
  else if(kind==='ouch'){
    // Subtle muffled "ugh" grunt on player hit only.
    const t=audio.currentTime,g=audio.createGain(),f=audio.createBiquadFilter(),o=audio.createOscillator(),b=audio.createBufferSource();
    o.type='sawtooth';o.frequency.setValueAtTime(132+Math.random()*14,t);o.frequency.exponentialRampToValueAtTime(78,t+.17);
    b.buffer=noise;f.type='bandpass';f.frequency.setValueAtTime(420,t);f.frequency.exponentialRampToValueAtTime(290,t+.17);f.Q.value=2.4;
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.095,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+.185);
    o.connect(f);b.connect(f);f.connect(g).connect(audio.destination);
    o.start(t);b.start(t);o.stop(t+.19);b.stop(t+.19);
  }
  else if(kind==='critical'){play(false,108,50,.34,.33);play(false,94,46,.3,.28,.32);}
  else if(shotBuffers[kind]||kind==='enemy'&&shotBuffers.rifle){
    const k=shotBuffers[kind]?kind:'rifle';
    const src=audio.createBufferSource(),gain=audio.createGain();
    src.buffer=shotBuffers[k];
    gain.gain.value=(kind==='enemy'?.58:shotVol[k])/(1+range*.048);
    src.connect(gain).connect(audio.destination);
    src.start(audio.currentTime);
  }
  else if(kind==='shotgun'){
    play(true,3300,150,.41,.73);play(false,133,35,.38,.45);
    play(true,3200,510,.15,.17,.35);play(true,1400,460,.16,.19,.53);
  }
  else if(kind==='gatling'){
    play(true,2100,520,.09,.34);play(false,124,58,.075,.23);
  }
  else if(kind==='impact'){play(true,1200,140,.22,.58);play(false,98,32,.21,.56);}
  else if(kind==='whizz'){
    play(true,7600,1100,.095,.28);
    play(false,1740,485,.125,.055,.008);
  }
  else if(kind==='headshot'){play(false,2150,3400,.065,.22);play(true,4800,2400,.04,.16);}
  else if(kind==='down')play(false,1320,670,.17,.09);
  else if(kind==='zombie')play(false,145,58,.36,.28);
  else if(kind==='heal')play(false,390,970,.38,.125);
  else {
    const heavy=kind==='sniper'||kind==='boom';
    play(true,kind==='boom'?800:4600,280,heavy?.45:.25,.46);
    play(false,kind==='pistol'?260:164,heavy?35:59,heavy?.42:.135,.29);
  }
}
function sizeScene(){
  const budget=software?(screenName==='play'?graphics.cpu:1100000):graphics.pixels;
  const full=Math.min(devicePixelRatio,software?1.55:graphics.dpr,Math.sqrt(budget/(cssWidth*cssHeight)));
  const scale=screenName!=='play'?full:full*[1,1,.85,.72][qualityStep];
  const w=Math.round(cssWidth*scale),h=Math.round(cssHeight*scale);
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
}
// Trim shadow filtering and distant fittings first. Keep the reticle at HUD resolution.
function adaptScale(elapsed){
  intervals[samples++]=elapsed;
  frameSum+=elapsed;
  // Intentional waits at 30/45 FPS are not rendering misses.
  const slow=Math.max(software?36:24,playPeriod*1.12);
  if(elapsed>slow)slowFrames++;
  if(frameSum<1000&&samples<intervals.length)return;
  const avg=frameSum/samples,prev=qualityStep;
  if(showFps.checked){
    const fps=`${Math.round(1000/avg)} FPS`;
    const p95=intervals.subarray(0,samples).sort()[Math.ceil(samples*.95)-1];
    fpsLabel.textContent=fps;
    fpsLabel.hidden=false;
    lastStats=` · ${fps} · p95 ${Math.round(p95)} ms`;
  }
  // Require repeated misses, then recover slowly to avoid oscillation.
  const trimShadows=!software&&graphics.softRange>0;
  fastWindows=avg<Math.max(software?24:18,playPeriod*1.05)?fastWindows+1:0;
  if(slowFrames>=3&&avg>slow){
    qualityStep=prev===0&&!trimShadows?2:Math.min(3,prev+1);
  }
  else if(fastWindows>=7){
    qualityStep=prev===2&&!trimShadows?0:Math.max(0,prev-1);
    fastWindows=0;
  }
  frameSum=samples=slowFrames=0;
  if(prev!==qualityStep)sizeScene();
}
function resize(){
  cssWidth=innerWidth;cssHeight=innerHeight;
  resetSampling();
  sizeScene();
  const dpr=Math.min(2,devicePixelRatio);
  hud.canvas.width=cssWidth*dpr;hud.canvas.height=cssHeight*dpr;
  hud.setTransform(dpr,0,0,dpr,0,0);
  hudLayout.apply();
  if(paint)render();
  if($('help').open)showPerformance();
}
const keys=new Set();
let stickId=null,turnId=null,fireId=null;
let stickX,stickY,joystickX=0,joystickZ=0;
const dragAt=new Map();
let stickRadius,sprintDist=0,sprintCenter=0,held={},onSprint=false;
function clearInput(){
  keys.clear();dragAt.clear();
  held={};
  stickId=turnId=fireId=null;
  onSprint=false;
  joystickX=joystickZ=0;
  $('knob').style.transform='';
  $('fire').classList.remove('held');
  input.shoot=input.aim=input.preview=input.sprint=false;
  $('sprint').setAttribute('aria-pressed','false');
  input.x=input.z=input.lean=0;
  if(player)player.lean=0;
  $('aim').setAttribute('aria-pressed','false');
}
function playable(){
  return screenName==='play'&&!paused&&!mission.finish;
}
function pressAction(name,id,x){
  if(held[name]||!playable()||player.cyborg>0)return;
  if(name==='aim'){
    if(!hudLayout.holdAim){input.aim=!input.aim;return;}
    input.aim=true;
  }else if(name==='frag'){
    if(!canThrow())return;
    input.preview=true;
  }
  held[name]={id,x};
}
function releaseAction(id,commit){
  const active=commit&&playable()&&!(player?.cyborg>0);
  if(held.aim?.id===id){
    input.aim=false;
    delete held.aim;
  }
  if(held.frag?.id===id){
    if(active&&input.preview)throwGrenade();
    input.preview=false;
    delete held.frag;
  }
  if(held.crawl?.id===id){
    if(active&&!held.crawl.dragged)stance('crawl');
    delete held.crawl;
  }
}
function handleMove(e) {
  if(!playable())return;
  const {pointerId:id,clientX:x,clientY:y}=e;
  if(id===stickId){
    const stick=$('stick'),dx=x-stickX,dy=stickY-y,pull=hypot(dx,dy);
    const locked=player.cyborg>0;
    onSprint=!locked&&dy>=sprintDist;
    updateSprint();
    const radius=stick.clientWidth*.41;
    const length=Math.max(stickRadius,pull);
    joystickX=dx/length;joystickZ=dy/length;
    const cap=!locked&&dy>0?mix(stickRadius,sprintCenter,clamp(dy/pull,0,1)):stickRadius;
    const reach=pull>stickRadius?Math.min(pull,cap)/stickRadius:1;
    $('knob').style.transform=`translate(${joystickX*radius*reach}px,${-joystickZ*radius*reach}px)`;
  }else if(held.crawl?.id===id){
    const h=held.crawl,dx=x-h.x;
    if(abs(dx)>9)h.dragged=true;
    h.lean=abs(dx)>9?clamp(dx/32,-1,1):0;
  }else if(dragAt.has(id)){
    const old=dragAt.get(id);
    const factor=2.65/Math.max(350,Math.min(cssWidth,cssHeight)*1.24);
    look((x-old.x)*factor,(y-old.y)*factor);
    dragAt.set(id,{x,y});
  }
}
function handleDown(e) {
  if(!playable()||e.button!==0)return;
  input.touch=e.pointerType!=='mouse';
  const el=e.currentTarget,id=e.pointerId;
  if(el.id==='stick'||(el.id==='look'&&!$('stick').classList.contains('placed')&&e.clientX<cssWidth*.39&&e.clientY>cssHeight*.56&&stickId===null&&e.pointerType!=='mouse')){
    if(stickId!==null)return;
    stickId=id;
    const b=$('stick').getBoundingClientRect(),t=$('sprint').getBoundingClientRect();
    const stickCy=b.y+b.height/2;
    stickRadius=b.width*.41;
    sprintDist=t.height?Math.max(stickRadius,stickCy-t.bottom):Infinity;
    sprintCenter=t.height?Math.max(sprintDist,stickCy-(t.y+t.height/2)):stickRadius;
    stickX=el.id==='stick'?b.x+b.width/2:e.clientX;
    stickY=el.id==='stick'?stickCy:e.clientY;
  }else if(['aim','frag','crawl'].includes(el.id)){
    pressAction(el.id,id,e.clientX);
    if(held[el.id]?.id!==id)return;
    if(el.id!=='crawl')dragAt.set(id,{x:e.clientX,y:e.clientY});
  }else {
    if(el.id==='fire'){
      if(mission.driving||fireId!==null)return;
      fireId=id;
      $('fire').classList.add('held');
      playerFire();
    }else{
      if(turnId!==null)return;
      turnId=id;
    }
    dragAt.set(id,{x:e.clientX,y:e.clientY});
  }
  el.setPointerCapture(id);
  handleMove(e);
}
function release(e){
  const id=e.pointerId;
  dragAt.delete(id);
  releaseAction(id,e.type==='pointerup');
  if(stickId===id) {
    stickId=null;
    onSprint=false;
    updateSprint();
    joystickX=joystickZ=0;
    $('knob').style.transform='';
  }
  if(turnId===id)turnId=null;
  if(fireId===id) {
    fireId=null;
    $('fire').classList.remove('held');
  }
}
for(const id of ['look','stick','fire','aim','frag','crawl']){
  const el=$(id);
  el.onpointerdown=handleDown;
  el.onpointermove=handleMove;
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=release;
}
$('fire').onclick=e=>{
  if(!e.detail&&playable())playerFire();
};
// A second thumb gets pointer events but no click while the stick is held.
function updateSprint(){
  input.sprint=!(player?.cyborg>0)&&(stickId!==null?onSprint:keys.has('ShiftLeft')||keys.has('ShiftRight'));
}
for(const [id,action] of Object.entries({reload,jump,swap:()=>swap('pistol'),primary:()=>swap('primary'),heal,drive:interact,crouch:()=>stance('crouch')})){
  $(id).onpointerdown=e=>{if(e.button===0&&playable())action();};
  $(id).onclick=e=>{if(!e.detail&&playable())action();};
}
for(const id of ['aim','frag','crawl']){
  $(id).onclick=e=>{
    if(e.detail||!playable()||player.cyborg>0)return;
    if(id==='aim')input.aim=!input.aim;
    if(id==='frag')throwGrenade();
    if(id==='crawl')stance('crawl');
  };
}
$('hud').oncontextmenu=e=>e.preventDefault();
window.addEventListener('keydown',e=>{
  if(e.code==='Escape'&&screenName==='play'&&!paused){e.preventDefault();openHelp();return;}
  if(!playable()||e.altKey||e.metaKey||e.ctrlKey)return;
  if((e.code==='Space'||e.code==='Enter')&&['aim','frag','crawl'].includes(e.target.id)){
    e.preventDefault();
    if(!e.repeat&&!(player.cyborg>0))pressAction(e.target.id,e.code);
    return;
  }
  if(e.code==='Space'&&e.target.tagName==='BUTTON')return;
  if(['Space','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  keys.add(e.code);
  if(e.repeat)return;
  if(e.code==='KeyF')playerFire();
  if(e.code==='KeyQ')pressAction('aim',e.code);
  if(e.code==='Digit1')swap('pistol');
  if(e.code==='Digit2')swap('primary');
  if(e.code==='KeyX')swap();
  if(e.code==='KeyR')reload();
  if(e.code==='KeyG')pressAction('frag',e.code);
  if(e.code==='KeyC')stance('crouch');
  if(e.code==='KeyZ')stance('crawl');
  if(e.code==='KeyH')heal();
  if(e.code==='KeyE')interact();
  if(e.code==='KeyM')openMap();
  if(e.key==='Shift')updateSprint();
  if(e.code==='Space')jump();
});
window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.key==='Shift')updateSprint();releaseAction(e.code,true);});
function controls(dt){
  const key=k=>keys.has(k)?1:0,locked=player.cyborg>0;
  input.x=joystickX+key('KeyD')-key('KeyA');
  input.z=joystickZ+key('KeyW')-key('KeyS');
  input.shoot=!mission.driving&&(fireId!==null||keys.has('KeyF'));
  input.lean=locked?0:held.crawl?.lean||key('KeyL')-key('KeyJ');
  if(locked){
    input.aim=input.preview=input.sprint=false;
    delete held.aim;delete held.frag;delete held.crawl;
  }
  if(!mission.driving)look((key('ArrowRight')-key('ArrowLeft'))*dt*2.1,(key('ArrowDown')-key('ArrowUp'))*dt*1.35);
}
function scene(name) {
  screenName=name;
  resetSampling();
  clearInput();
  document.body.dataset.screen=name;
  $('menu').hidden=name!=='menu';
  $('hud').hidden=name!=='play';
  $('ending').hidden=name!=='ending';
  $('defeat').hidden=name!=='defeat';
  $('guide').hidden=name!=='menu';
  if(name==='menu'){menuTime=0;setMode(gameMode);}
  if(name==='play'){hudLayout.apply();document.activeElement?.blur();}
  lastFrame=0;
  if(software)resize();
  else{
    sizeScene();
  }
  scheduleFrame();
}
function setMode(mode) {
  gameMode=mode==='zombies'?'zombies':'campaign';
  $('mode-campaign').setAttribute('aria-pressed',String(gameMode==='campaign'));
  $('mode-zombies').setAttribute('aria-pressed',String(gameMode==='zombies'));
  $('brief-mode').textContent=gameMode==='zombies'?(bestWave()?`Best wave ${bestWave()}`:'Zombie waves'):'20 hostiles';
}
$('difficulty').onchange=e=>{difficulty=e.target.value;setMode(gameMode);};
function deploy() {
  setFull(true);
  wakeAudio();
  begin(gameMode);scene('play');
  sound('load');
}
$('mode-campaign').onclick=()=>setMode('campaign');
$('mode-zombies').onclick=()=>setMode('zombies');
$('deploy').onclick=deploy;
$('again').onclick=$('retry').onclick=deploy;
$('back').onclick=()=>{scene('menu');$('deploy').focus({preventScroll:true});};
$('audio').onclick=$('mute').onclick=()=>{
  enabled=!enabled;
  $('audio').setAttribute('aria-pressed',String(enabled));
  $('mute').textContent=enabled?'Mute':'Unmute';
  if(enabled){wakeAudio();sound('click');}
  else audio?.suspend();
};
let fullChange;
function syncFull(){
  const active=!!document.fullscreenElement;
  const label=active?'Exit full screen':'Full screen';
  // A late fullscreen entry can put the page above an already restored dialog.
  const help=$('help');
  if(active&&help.open&&$('full').getAttribute('aria-pressed')!=='true'){
    help.close();
    help.showModal();
  }
  for(const id of ['full','full-pause']){
    const btn=$(id);
    btn.title=label;
    btn.setAttribute('aria-label',label);
    btn.setAttribute('aria-pressed',String(active));
  }
  if(fullChange?.enter===active)fullChange.confirm();
}
async function requestFull(change){
  if(!change.enter)return document.exitFullscreen();
  if(document.fullscreenElement)return;
  try{
    await document.documentElement.requestFullscreen({navigationUI:'hide'});
  }catch(e){
    if(change===fullChange&&e?.name==='TypeError')await document.documentElement.requestFullscreen();
  }
}
async function setFull(enter){
  if(!document.fullscreenEnabled||fullChange)return;
  const help=$('help');
  const change=fullChange={enter,restore:enter&&help.open&&!document.fullscreenElement};
  $('full').disabled=$('full-pause').disabled=true;
  if(change.restore)help.close();
  // Accept either browser signal, and recover if neither arrives during rotation.
  const changed=new Promise(resolve=>{change.confirm=resolve;});
  const timer=setTimeout(change.confirm,1500);
  try{await Promise.race([requestFull(change),changed]);}catch{}
  clearTimeout(timer);
  fullChange=null;
  $('full').disabled=$('full-pause').disabled=false;
  syncFull();
  // A pending Android rotation must never delay restoring the pause card.
  if(enter&&document.fullscreenElement){
    try{screen.orientation?.lock?.('landscape').catch(()=>{});}catch{}
  }
  if(change.restore&&paused&&screenName==='play'&&!help.open)help.showModal();
}
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=$('full-pause').onclick=()=>setFull(!document.fullscreenElement);
document.onfullscreenchange=syncFull;
function openHelp(){
  if(paused||screenName==='ending')return;
  paused=true;cancelAnimationFrame(frameID);clearInput();
  const inGame=screenName==='play';
  if(inGame)audio?.suspend();
  $('help-title').textContent=inGame?'Mission paused':'How to play';
  $('objective').textContent=gameMode==='zombies'?'Survive the night. Follow mint crosses for rescues and supply runs.':'Clear 20 hostiles. Your ally heals once. Zero HP ends the mission.';
  $('continue').textContent=inGame?'Resume':'Got it';
  $('exit').hidden=!inGame;
  $('mute').hidden=!inGame;
  $('full-pause').hidden=!inGame||!document.fullscreenEnabled;
  const actions=$('help').querySelector('.help-actions');
  const guide=$('help').querySelector('dl');
  if(inGame)guide.before(actions);
  else guide.after(actions);
  showPerformance();
  $('help').showModal();
}
$('guide').onclick=$('pause').onclick=openHelp;
$('pause').onpointerdown=e=>{if(!e.isPrimary)openHelp();};
$('continue').onclick=()=>$('help').close();
$('exit').onclick=()=>{$('help').close();scene('menu');};
$('help').onclose=()=>{
  if(fullChange?.restore||$('help').open)return;
  paused=false;
  if(screenName==='play'){document.activeElement?.blur();wakeAudio();}
  lastFrame=0;
  scheduleFrame();
};
window.addEventListener('blur',()=>{if(screenName==='play')openHelp();});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&screenName==='play')openHelp();
  if(document.hidden)cancelAnimationFrame(frameID);
  else{lastFrame=0;scheduleFrame();}
});
function win(){
  endingTime=0;
  $('score').textContent=`Kills: ${mission.kills}  ·  Ally: ${enemies.length-mission.kills}`;
  scene('ending');
  $('ending').querySelector('h2').focus({preventScroll:true});
  if(!reduced) {
    $('summary').animate([{opacity:0},{opacity:1}],{duration:850,delay:1150,fill:'backwards'});
    $('ending').querySelector('h2').animate([{opacity:0,scale:.82},{opacity:1,scale:1}],{duration:480,easing:'ease-out'});
  }
  sound('boom');
}
function lose(){
  $('cause').textContent=mission.cause+'.';
  $('result').textContent=mission.mode==='zombies'
    ?`Wave ${mission.wave}  ·  Best ${mission.best}  ·  ${mission.rescued} rescued  ·  ${mission.kills} down`
    :`Kills: ${mission.kills}  ·  Ally: ${enemies.length-mission.left-mission.kills}  ·  ${mission.left} left`;
  scene('defeat');
  $('defeat').querySelector('h2').focus({preventScroll:true});
  sound('critical');
}
function twinGuns(){
  return player.hp>0&&player.cyborg>0&&player.gun.kind==='gatling'&&!input.preview&&!player.climbing&&!mission.driving;
}
function gunMount(side){
  const p=player,aspect=cssWidth/cssHeight,portrait=Math.max(0,1-aspect);
  const sway=reduced?0:p.stride*sin(p.phase)*.009;
  const drop=reduced?0:.39*(p.switching/.37)**2;
  const recoil=reduced?0:p.flash*.32;
  return frame(world,side*aspect*(.39+.11*portrait-.036*p.ads)+sway,-.33+portrait*.08+.022*p.ads+abs(sway)-drop,
    -.72+recoil,-side*aspect*(.025+.024*p.ads),.016+.12*portrait+recoil,-side*.045);
}
let muzzleTip;
function weaponView(start) {
  const p=player,ads=p.ads,bob=p.stride*sin(p.phase)*.013;
  if(twinGuns()){
    const size=Math.min(1,1.48*cssWidth/cssHeight);
    suitMount(cssWidth/cssHeight);
    for(const side of [-1,1]){
      const mount=gunMount(side);
      mount[1]=mul(mount[1],size);mount[2]=mul(mount[2],size);
      gatling(mount,side,reduced?0:p.spin,size);
    }
    return mesh.view(start);
  }
  const dip=(p.gun.reload?sin(Math.PI*p.reload/p.gun.reload):0)+sin(Math.PI*p.switching/.37);
  const narrow=clamp(cssWidth/cssHeight,.5,1);
  const t=input.preview?frame(world,.36*narrow,-.34,-.77,-.28,0,-.27):
    frame(world,mix(.218*narrow,0,ads)+bob,-.202-.26*dip+.07*ads+abs(bob)+.009*p.kick,-.438+.043*p.kick,
    -.175*narrow*(1-ads)+dip*.28,.058*(1-ads)+.066*p.kick-dip*.61,-.035-dip*.54);
  const tip=input.preview?grenadeModel(t):weapon(t,p.gun.kind,true);
  const pistol=input.preview||p.gun.kind==='pistol';
  const cy=p.cyborg>0;
  const glove=frame(t,-.013,-.053,pistol?.019:-.258);
  const end=point(glove,0,0,0);
  const elbow=point(glove,-.217,-.24,.341);
  tube(elbow,end,.106,.064,finish(cy?0x354b5a:0x2e4d44,mat.fabric),8);
  const cuff=between(elbow,end);
  barrel(cuff,0,.026,0,.096,.065,strap,9);
  barrel(cuff,0,.055,0,.097,.01,0x56665a,9);
  stone(glove,0,0,0,.071,.067,.106,cy?0x516673:0x2b3030);
  for(let i=0;i<3;i++)box(glove,-.063,-.011,-.049+.034*i,.027,.057,.025,0x474e44);
  tube(point(glove,-.079,-.09,.12),point(glove,-.045,-.046,.064),.086,.078,cy?0x2c3942:carbon,8);
  box(glove,-.067,-.044,.115,.062,.058,.081,black);
  for(let k=0;k<4;k++)box(glove,.037,-.01,-.075+k*.032,.053,.063,.029,cy?0x9fc6da:0x494937);
  if(cy){
    box(glove,0,.025,-.052,.079,.024,.1,0x7ea4b8);
    box(glove,0,-.022,-.128,.07,.016,.02,0xffbd29);
  }
  if(pistol) {
    stone(t,.034,-.104,.086,.093,.1,.107,carbon);
    tube(point(t,.038,-.119,.086),point(t,.14,-.25,.31),.066,.108,cy?0x354b5a:0x253e39,8);
    box(t,-.036,-.069,.079,.045,.047,.103,strap);
    for(let i=0;i<3;i++)box(t,-.044,-.056-.014*i,.131,.027,.006,.007,0x65766a);
  }
  muzzleTip=tip;
  if(p.flash&&!input.preview)burst(world,tip,1);
  return mesh.view(start);
}
function drawKiller(){
  const k=mission.killer;
  const top=project([k.x,(k.y||0)+(k.hp?2.08:.95),k.z]);
  if(!top||top[2]<=0)return;
  const font=clamp(cssHeight*.024,13,19);
  const role=k.role==='zombie'?'ZOMBIE':k.role==='elite'?'MARKSMAN':'SCOUT';
  const label=k.hp?`ELIMINATED BY · ${role}  ${Math.ceil(distance(player,k))} m`:`ELIMINATED BY · ${role} · DOWN`;
  hud.font=`700 ${font}px Condensed,sans-serif`;
  const half=hud.measureText(label).width/2+10;
  const u=clamp(top[0],half,Math.max(half,cssWidth-half));
  const v=clamp(top[1]-10,font+16,cssHeight-40);
  tag(label,u,v-10,'#ff8165',font);
  hud.strokeStyle='#1a2030';hud.lineWidth=1.5;
  hud.fillStyle='#ff3c31';
  hud.beginPath();hud.moveTo(u,v-2);hud.lineTo(u+7,v+5);hud.lineTo(u,v+12);hud.lineTo(u-7,v+5);hud.closePath();
  hud.fill();hud.stroke();
}
function renderPlay(){
  mesh.reset();
  const p=player,m=mission,driving=!!m.driving,c=m.car;
  const fall=p.hp?0:reduced?1:1-clamp(m.finish/1.1,0,1);
  const ease=1-(1-fall)**3;
  const fov=cssWidth<cssHeight?1.35:1.085;
  let lens=fov,cam;
  if(driving){
    const hit=trace([c.x,2.6,c.z],unit([-sin(c.yaw),1.35,cos(c.yaw)]),9.4);
    const d=Math.max(2.6,hit-.55);
    cam=frame(world,c.x-sin(c.yaw)*d,1.8+d*.25,c.z+cos(c.yaw)*d,c.yaw,-.21,0);
  }else if(!p.hp&&m.killer){
    const k=m.killer,[ex,ey,ez]=eye(p),cy=mix(ey,p.y+.65,ease);
    const d=Math.max(.5,hypot(k.x-ex,k.z-ez));
    const zoom=clamp(d/7,1,3.2);
    lens=mix(fov,2*Math.atan(Math.tan(fov/2)/zoom),ease);
    const portrait=cssWidth<=cssHeight;
    const hFov=2*Math.atan(Math.tan(lens/2)*cssWidth/cssHeight);
    // Offset the killer into the open space beside #defeat (right on desktop, upper half on mobile).
    const toYaw=angleTo({x:ex,z:ez},k)+(portrait?0:-.14*hFov*ease);
    const toPitch=Math.atan2((k.y||0)+(k.hp?1.38:.35)-cy,d)+(portrait?-.12*lens*ease:0);
    const camYaw=p.yaw+wrapAngle(toYaw-p.yaw)*ease;
    const back=d<2.4?Math.max(0,trace([ex,cy,ez],[-sin(camYaw),0,cos(camYaw)],2.4-d)-.35)*ease:0;
    cam=frame(world,ex-sin(camYaw)*back,cy,ez+cos(camYaw)*back,camYaw,mix(p.pitch,clamp(toPitch,-.8,.8),ease),0);
  }else{
    const [x,y,z]=eye(p);
    cam=frame(world,x,mix(y,p.y+.44,fall)+sin(p.phase*2)*.023*p.stride,z,p.yaw,
      mix(p.pitch+p.kick*(p.gun.kind==='shotgun'?.028:.006),.1,fall),fall*.14-(reduced?0:p.lean*.13));
    const zoom=p.gun.kind==='sniper'?2*Math.atan(Math.tan(fov/2)/4):fov-.4;
    lens=mix(fov,zoom,p.hp?p.ads:0);
  }
  const tan=Math.tan(lens/2)*cssWidth/cssHeight;
  // Cull before building articulated models, leaving enough room for arms, wheels and shadows.
  function inView(o,limit,r=2.2){
    const dx=o.x-cam[0][0],dz=o.z-cam[0][2],dy=(o.y||0)+1-cam[0][1];
    if(dx*dx+dz*dz>limit*limit)return false;
    const depth=-(dx*cam[3][0]+dy*cam[3][1]+dz*cam[3][2]);
    return depth>-r&&abs(dx*cam[1][0]+dy*cam[1][1]+dz*cam[1][2])<(depth+r)*tan+r;
  }
  groundSpots.length=0;
  for(const site of shadeSites){
    if((site[0]-cam[0][0])**2+(site[2]-cam[0][2])**2<44**2)groundSpot(...site);
  }
  const night=m.mode==='zombies';
  function vehicleShade(v,w,l){
    if(distance(v,p)>52)return;
    groundSpot(v.x,0,v.z,w,l,v.yaw,.92);
    if(night){
      const reach=l*.76+2.3;
      groundSpot(v.x+sin(v.yaw)*reach,0,v.z-cos(v.yaw)*reach,w*1.4,4.55,v.yaw,-.53);
    }
  }
  if(inView(c,150,4)){
    vehicleShade(c,1.74,3.61);
    carModel(frame(world,c.x,0,c.z,c.yaw),c.steer);
  }
  for(const v of m.traffic)if(inView(v,80,5)){
    vehicleShade(v,v.kind==='jeep'?2.16:1.69,v.kind==='jeep'?5:v.kind==='taxi'?3.6:2);
    trafficModel(v);
  }
  for(const d of doors)if(inView(d,d.hp?150:45,5))doorModel(d,night);
  for(const l of m.loot){
    if(inView(l,26)){
      groundSpot(l.x,l.y||0,l.z,1.17,.72);
      lootCase(l);
    }
  }
  for(const pet of m.pets){
    if((driving&&pet.owner)||(pet.owner===p&&distance(p,pet)<.95)||!inView(pet,28))continue;
    groundSpot(pet.x,pet.y||0,pet.z,.42,.72,pet.yaw);
    const look=pet.owner?clamp(wrapAngle(angleTo(pet,pet.owner)-pet.yaw),-.64,.64)*(1-pet.stride):0;
    petModel(frame(world,pet.x,(pet.y||0)+.02,pet.z,pet.yaw),pet.kind,pet.phase,pet.stride,m.time,look);
  }
  if(m.grenade)renderGrenade(m.grenade);
  if(m.drop){
    if(m.drop.age>=4&&m.drop.y<3)groundSpot(m.drop.x,0,m.drop.z,1.65,1.65);
    airdrop(m.drop);
  }
  if(m.plaza&&m.time-m.plaza<4.3&&!reduced){
    fireworks(m.time-m.plaza,frame(world,plaza.x,10,plaza.z),1.32);
  }
  for(const c of m.civilians||[]){
    if(!inView(c,55))continue;
    groundSpot(c.x,c.y||0,c.z,.64,.47,c.yaw);
    civilian(frame(world,c.x,c.y||0,c.z,c.yaw),c,c.phase,c.stride,m.time);
  }
  const farModel=scoped()?110:p.ads>.5?55:qualityStep||software?30:graphics.detail;
  for(const e of actors) {
    if((!e.hp&&!e.death)||(e===romelo&&(driving||distance(p,e)<.95))||!inView(e,225))continue;
    const fall=e.hp?0:1-e.death/.68;
    const t=frame(world,e.x,e.y-fall*.32,e.z,e.yaw,-fall*1.38,e.hurt*(.21+Math.max(0,e.hurt-.22)));
    const range=distance(p,e);
    if(range<46)groundSpot(e.x,e.y,e.z,.78,.63,e.yaw,.77);
    if(e.role==='zombie')zombie(t,e.phase,e.stride,m.time,e.variant);
    else if(range>farModel)distantSoldier(t,e);
    else soldier(t,e.role,e.phase,e.stride,m.time,'fight',e.flash>0,range<15||scoped());
  }
  const twin=twinGuns();
  for(const s of shots){
    if(twin&&s.team==='player')continue;
    const r=s.team==='player'?.009:.018;
    beam(add(s.a,mul(sub(s.b,s.a),1-s.life/.11)),s.b,r,r,s.team==='ally'?0x179ffcb:0x1ffbb56);
  }
  for(const s of fragments){
    if(s.dust){
      if(!reduced)box(world,...s.pos,.11,.08,.09,0xd6c1a2);
    }else box(world,...s.pos,.054,.052,.048,0x1ffe592);
  }
  muzzleTip=null;
  const objects=mesh.view();
  const gun=driving||!p.hp||p.climbing||scoped()?null:weaponView(objects.length);
  drawView(cam,lens,objects,gun);
  if(screenName==='play'&&!hudLayout.editing)drawHud();
  else if(screenName==='defeat'&&m.killer)drawKiller();
}
function poster(win) {
  groundSpots.length=0;
  const narrow=cssWidth<=cssHeight,aspect=cssWidth/cssHeight;
  const t=reduced?0:win?Math.min(endingTime,6):clock;
  const sway=software?0:sin(t*.36)*.018;
  const fov=win?(narrow?1.12:.922):(narrow?1.25:.934);
  const view=frame(world,plaza.x,0,plaza.z+27);
  const cam=frame(view,0,win?9.35:9.51,0,sway,-(win?(narrow?.276:.124):narrow?.245:.149));
  const z=win?(narrow?Math.max(3.36,1.55/aspect):2.85):narrow?2.34:1.69;
  const center=win?(narrow?0:aspect*.222*z):aspect*(narrow?.171:.231)*2*z*Math.tan(fov*.5);
  mesh.reset(lookoutMesh);
  soldier(frame(view,center,8,-z,-.93),'Wella',0,0,t,'poster');
  if(!win)chopper(frame(view,-8+sin(t*.21)*5,21+sin(t)*.6,-74,-1.96,-.13,-.15),t);
  drawView(cam,fov,mesh.view(),null);
}
function line(x,y,u,v,color,w=2){
  hud.strokeStyle=color;hud.lineWidth=w;hud.beginPath();hud.moveTo(x,y);hud.lineTo(u,v);hud.stroke();
}
function circle(x,y,r,fill,stroke,ctx=hud){
  ctx.beginPath();ctx.arc(x,y,r,0,TAU);
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.5;ctx.stroke();}
}
function tag(text,x,y,color,size=15) {
  hud.font=`700 ${size}px Condensed,sans-serif`;hud.textAlign='center';
  const w=hud.measureText(text).width;
  hud.fillStyle='#081824dc';hud.fillRect(x-w/2-6,y-size-2,w+12,size+6);
  hud.fillStyle=color;hud.fillText(text,x,y);
}
function scoped(){return player.gun.kind==='sniper'&&player.ads>.7;}
function drawThrow(){
  const g=grenadeLaunch();
  let end;
  hud.beginPath();
  for(let t=0;t<g.fuse&&g.v;t+=1/45){
    flyGrenade(g,Math.min(1/45,g.fuse-t));
    end=project(g.pos);
    if(end)hud.lineTo(end[0],end[1]);
  }
  hud.lineWidth=5;hud.strokeStyle='#081824b0';hud.stroke();
  hud.setLineDash([7,4]);
  hud.lineWidth=3;hud.strokeStyle='#ffce51';hud.stroke();
  hud.setLineDash([]);
  if(end){
    circle(end[0],end[1],10,'#08182480','#ffce51');
    circle(end[0],end[1],4,'#ffce51','#081824');
  }
}
const atlas=$('atlas'),cityMap=$('map');
let mapX,mapZ,mapScale,mapDrag;
for(const [i,d] of districts.entries())$('destination').add(new Option(d.name,i));
function openMap(){
  if(!playable())return;
  paused=true;cancelAnimationFrame(frameID);clearInput();audio?.suspend();
  mapX=player.x;mapZ=player.z;mapScale=1.15;
  $('destination').value='';
  cityMap.showModal();drawMap();
}
function drawMap(){
  if(!cityMap.open)return;
  const w=atlas.clientWidth,h=atlas.clientHeight,k=mapScale,dpr=Math.min(2,devicePixelRatio);
  atlas.width=w*dpr;atlas.height=h*dpr;
  const ctx=atlas.getContext('2d'),X=x=>w/2+(x-mapX)*k,Z=z=>h/2+(z-mapZ)*k;
  ctx.scale(dpr,dpr);
  ctx.fillStyle='#1e3440';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#102735';ctx.fillRect(0,0,X(-478),h);
  ctx.fillStyle='#315849';ctx.beginPath();
  for(const [x,z] of park)ctx.lineTo(X(x),Z(z));
  ctx.fill();
  ctx.strokeStyle='#75828a';ctx.lineCap='round';ctx.lineWidth=Math.max(2,8*k);
  for(const street of streets){
    ctx.beginPath();
    for(const [x,z] of street)ctx.lineTo(X(x),Z(z));
    ctx.stroke();
  }
  for(const b of buildings){
    ctx.save();ctx.translate(X(b.x),Z(b.z));ctx.rotate(b.yaw||0);
    ctx.fillStyle='#b8ac95';ctx.fillRect(-k*b.w/2,-k*b.l/2,k*b.w,k*b.l);ctx.restore();
  }
  if(k>=1)for(const d of doors){
    ctx.fillStyle=d.hp?'#ff815f':'#6bffc1';ctx.fillRect(X(d.x)-2,Z(d.z)-2,4,4);
  }
  for(const e of enemies)if(e.hp&&(mission.level<2||mission.time-(e.firedAt??-9)<2.5))circle(X(e.x),Z(e.z),3,'#ff6557','#0b1825',ctx);
  const labels=[{u:X(player.x),v:Z(player.z),a:10,b:12}];
  function label(x,z,name,color,size,turn=0){
    const u=X(x),v=Z(z);
    ctx.font=`700 ${size}px Condensed,sans-serif`;
    const a=turn?8:ctx.measureText(name).width/2,b=turn?ctx.measureText(name).width/2:8;
    if(u<a||v<b||u>w-a||v>h-b||labels.some(l=>abs(u-l.u)<a+l.a+7&&abs(v-l.v)<b+l.b+4))return;
    labels.push({u,v,a,b});
    ctx.save();ctx.translate(u,v);ctx.rotate(turn);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
    ctx.strokeStyle='#0c1e2a';ctx.lineWidth=4;ctx.lineJoin='round';
    ctx.strokeText(name,0,0);ctx.fillText(name,0,0);ctx.restore();
  }
  for(const d of districts)label(d.x,d.z,d.name.split(' · ')[0],'#fffaf0',16);
  if(k>=.6){
    for(const [x,z,name] of [[-43,71,'Gonzaga St'],[7,-68,'Rizal St'],[132,-188,'Burgos St'],[680,-124,'Upper East Ave'],[92,320,'Libertad']])
      label(x,z,name,'#d4eafa',13);
    for(const [x,z,name] of [[-94,10,'San Juan'],[99,7,'Gatuslao'],[201,-90,'Lacson St'],[-17,216,'Araneta Ave'],[852,22,'Carlos Hilado Hwy']])
      label(x,z,name,'#d4eafa',13,-Math.PI/2);
  }
  if(k>=2)for(const b of buildings)label(b.x,b.z,b.name,'#fff0cd',14);
  const pin=mission.pin;
  for(const [p,col] of [[mission.car,'#ffbd29'],[romelo,'#6bffc1'],[mission.objective?.target,'#6bffc1'],[pin,'#ffbd29']]){
    if(p)circle(X(p.x),Z(p.z),p===pin?9:5,col,'#101d26',ctx);
  }
  ctx.save();ctx.translate(X(player.x),Z(player.z));ctx.rotate(player.yaw);
  ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(8,9);ctx.lineTo(0,5);ctx.lineTo(-8,9);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  $('map-info').textContent=pin?`${pin.name} · ${Math.ceil(distance(player,pin))} m`:'Tap to mark a spot. Drag to explore.';
  $('map-clear').hidden=!pin;
}
function setPin(pin){
  mission.pin=pin;
  if(!pin)$('destination').value='';
  drawMap();
}
$('destination').onchange=e=>{
  const d=districts[e.target.value];
  if(!d){setPin(null);return;}
  mapX=d.x;mapZ=d.z;mapScale=Math.max(mapScale,1.15);setPin(d);
};
atlas.onpointerdown=e=>{
  atlas.setPointerCapture(e.pointerId);
  mapDrag={x:e.clientX,z:e.clientY,ox:mapX,oz:mapZ};
};
atlas.onpointermove=e=>{
  if(!mapDrag)return;
  mapX=clamp(mapDrag.ox+(mapDrag.x-e.clientX)/mapScale,cityBounds.left,cityBounds.right);
  mapZ=clamp(mapDrag.oz+(mapDrag.z-e.clientY)/mapScale,cityBounds.top,cityBounds.bottom);
  drawMap();
};
atlas.onpointerup=e=>{
  if(mapDrag&&hypot(e.clientX-mapDrag.x,e.clientY-mapDrag.z)<6){
    const x=clamp(mapX+(e.offsetX-atlas.clientWidth/2)/mapScale,cityBounds.left,cityBounds.right);
    const z=clamp(mapZ+(e.offsetY-atlas.clientHeight/2)/mapScale,cityBounds.top,cityBounds.bottom);
    $('destination').value='';setPin({x,z,name:buildingAt(x,z)?.name||'Waypoint'});
  }
  mapDrag=null;
};
atlas.onpointercancel=()=>{mapDrag=null;};
$('map-in').onclick=()=>{mapScale=Math.min(6,mapScale*2);drawMap();};
$('map-out').onclick=()=>{mapScale=Math.max(.15,mapScale/2);drawMap();};
$('map-close').onclick=()=>cityMap.close();
$('map-clear').onclick=()=>setPin(null);
$('radar').onclick=openMap;
$('radar').onkeydown=e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();e.stopPropagation();openMap();}};
cityMap.onkeydown=e=>{if(e.code==='KeyM'&&!e.repeat)cityMap.close();};
cityMap.onclose=()=>{paused=false;document.activeElement?.blur();lastFrame=0;wakeAudio();scheduleFrame();};
window.addEventListener('resize',drawMap);
function radar(){
  const hud=$('radar').getContext('2d'),driving=!!mission?.driving,c=mission?.car;
  const p=driving?c:player||{...spawn,yaw:0};
  const r=clamp(Math.min(innerHeight,innerWidth)*.102,32,61),scale=150/(r+1);
  hud.setTransform(scale,0,0,scale,150,150);
  hud.clearRect(-r-1,-r-1,2*r+2,2*r+2);
  hud.save();
  circle(0,0,r,'#081b22c9','#fffb',hud);hud.clip();hud.rotate(-p.yaw);
  const span=driving?175:52,k=r/span;
  hud.fillStyle='#65884588';
  hud.beginPath();
  for(const [x,z] of park)hud.lineTo((x-p.x)*k,(z-p.z)*k);
  hud.fill();
  hud.strokeStyle='#d7d0bc50';hud.lineWidth=Math.max(1.5,k*9);
  for(const street of streets){
    hud.beginPath();
    for(const [x,z] of street)hud.lineTo((x-p.x)*k,(z-p.z)*k);
    hud.stroke();
  }
  hud.fillStyle='#b5c0bb74';
  if(spatial){
    const x0=clamp(Math.floor((p.x-span-16-cityBounds.left)/bucketSize),0,bCols-1);
    const x1=clamp(Math.floor((p.x+span+16-cityBounds.left)/bucketSize),0,bCols-1);
    const z0=clamp(Math.floor((p.z-span-16-cityBounds.top)/bucketSize),0,bRows-1);
    const z1=clamp(Math.floor((p.z+span+16-cityBounds.top)/bucketSize),0,bRows-1);
    const stamp=++rayStamp;
    for(let gz=z0;gz<=z1;gz++)for(let gx=x0;gx<=x1;gx++){
      for(const b of spatial[gz*bCols+gx]){
        const onFloor=p.y>2?(b.y<=p.y+1.5&&b.h>p.y+.45):!b.y;
        if(!onFloor||b._ray===stamp)continue;
        b._ray=stamp;
        if(b.ux===undefined)hud.fillRect((b.x0-p.x)*k,(b.z0-p.z)*k,Math.max(1,b.w*k),Math.max(1,b.l*k));
        else{
          hud.save();hud.translate((b.x-p.x)*k,(b.z-p.z)*k);hud.rotate(b.yaw);
          hud.fillRect(-b.hw*k,-b.hl*k,Math.max(1,b.w*k),Math.max(1,b.l*k));
          hud.restore();
        }
      }
    }
  }else for(const b of blocks)if(!b.y)hud.fillRect((b.x0-p.x)*k,(b.z0-p.z)*k,Math.max(1,b.w*k),Math.max(1,b.l*k));
  for(const [x,z] of fountains)circle((x-p.x)*k,(z-p.z)*k,Math.max(1.2,4.8*k),'#46bfcf',null,hud);
  circle((plaza.x-p.x)*k,(plaza.z-p.z)*k,Math.max(1.5,5.2*k),'#25678b','#f7e5ba',hud);
  if(c&&!driving){
    hud.save();
    hud.translate((c.x-p.x)*k,(c.z-p.z)*k);hud.rotate(c.yaw);
    hud.fillStyle='#ffbd29';hud.fillRect(-2.5,-4,5,8);
    hud.strokeStyle='#101d26';hud.lineWidth=.8;hud.strokeRect(-2.5,-4,5,8);
    hud.restore();
  }
  hud.strokeStyle='#ffd361';hud.lineWidth=1.3;
  for(const t of towers)hud.strokeRect((t.x-3-p.x)*k,(t.z-3-p.z)*k,6*k,6*k);
  for(const l of mission?.loot||[]){
    if(abs(l.x-p.x)>span||abs(l.z-p.z)>span)continue;
    const x=(l.x-p.x)*k,y=(l.z-p.z)*k;
    if(l.kind==='medkit'){
      hud.fillStyle='#6bffc1';
      hud.fillRect(x-3,y-1,6,2);hud.fillRect(x-1,y-3,2,6);
    }else{
      hud.fillStyle='#ffcb45';
      hud.fillRect(x-1.8,y-1.8,3.6,3.6);
    }
  }
  for(const c of mission?.civilians||[]){
    if(distance(c,p)>span)continue;
    circle((c.x-p.x)*k,(c.z-p.z)*k,2.2,c.panic>0?'#ffd966':'#b8e3ff',null,hud);
  }
  for(const a of actors||[]){
    if(!a.hp||(driving&&a===romelo)||(a!==romelo&&mission.level===2&&mission.time-(a.firedAt??-9)>=2.5))continue;
    const f=Math.min(k,(r-4)/distance(a,p));
    circle((a.x-p.x)*f,(a.z-p.z)*f,a===romelo?4:3.25,a===romelo?'#56ffae':'#ff5351','#471d20',hud);
  }
  const d=mission?.drop;
  if(d){
    hud.save();
    const f=Math.min(k,(r-6)/distance(d,p));
    hud.translate((d.x-p.x)*f,(d.z-p.z)*f);
    hud.rotate(p.yaw+TAU/8);
    hud.fillStyle='#ffbd29';hud.fillRect(-4,-4,8,8);
    hud.strokeStyle='#231c0e';hud.strokeRect(-4,-4,8,8);
    hud.restore();
  }
  if(driving){
    hud.font='700 8px Condensed,sans-serif';hud.textAlign='center';hud.textBaseline='middle';
    for(const spot of districts){
      const dist=distance(spot,p);
      if(dist<20)continue;
      const f=Math.min(k,(r-9)/dist);
      hud.save();
      hud.translate((spot.x-p.x)*f,(spot.z-p.z)*f);
      hud.rotate(p.yaw);
      hud.fillStyle='#0b1825e6';hud.fillRect(-8,-5,16,10);
      hud.fillStyle='#ffbd29';hud.fillText(spot.label,0,.5);
      hud.restore();
    }
  }
  for(const target of [mission?.objective?.target,mission?.pin]){
    if(!target)continue;
    const f=Math.min(k,(r-6)/distance(target,p));
    hud.save();hud.translate((target.x-p.x)*f,(target.z-p.z)*f);hud.rotate(p.yaw);
    if(target===mission.pin)circle(0,0,5,'#ffbd29','#101d26',hud);
    else{
      circle(0,0,7,'#102735','#6bffc1',hud);
      hud.fillStyle='#6bffc1';hud.fillRect(-5,-1.5,10,3);hud.fillRect(-1.5,-5,3,10);
    }
    hud.restore();
  }
  hud.restore();
  hud.fillStyle='#fff5bf';hud.beginPath();hud.moveTo(0,-7);hud.lineTo(5,5);hud.lineTo(0,3);hud.lineTo(-5,5);hud.fill();
}
function scopeGlint(e){
  const delay=enemyFireDelay(e,player);
  if(delay>.55||abs(wrapAngle(angleTo(e,player)-e.yaw))>.18)return;
  const lens=eye(e),at=project(lens),from=eye(player);
  if(!at||trace(from,sub(lens,from),1)<1)return;
  const [x,y]=at,r=reduced?9:11-10*delay;
  circle(x,y,r*.65,'#ff9c273d');
  hud.fillStyle='#fff5c7';
  hud.beginPath();hud.moveTo(x-r*1.4,y);hud.lineTo(x-1,y-1);
  hud.lineTo(x,y-r*.66);hud.lineTo(x+1,y-1);hud.lineTo(x+r*1.4,y);
  hud.lineTo(x+1,y+1);hud.lineTo(x,y+r*.66);hud.lineTo(x-1,y+1);hud.fill();
  circle(x,y,2,'#fff','#ffbd29');
}
function halo(x,y,r,core,middle){
  const glow=hud.createRadialGradient(x,y,0,x,y,r);
  glow.addColorStop(0,core);glow.addColorStop(.3,middle);glow.addColorStop(1,'transparent');
  hud.fillStyle=glow;
  hud.fillRect(x-r,y-r,r*2,r*2);
}
function lightEffects(){
  if(nightScene()){
    for(const lamp of lamps){
      const pos=[lamp.x,lamp.y,lamp.z],at=project(pos);
      if(!at||at[2]>41||at[0]<-40||at[0]>cssWidth+40||at[1]<-40||at[1]>cssHeight+40)continue;
      const v=sub(pos,camera[0]);
      if(trace(camera[0],v,1)<1-.5/hypot(...v))continue;
      halo(at[0],at[1],Math.min(96,cssHeight*viewY*1.36/at[2]),'#fff8ccef','#ffa23462');
    }
  }
  if(!muzzleTip||reduced||input.preview||player.switching||!player.kick||muzzleTip[2]>-.04)return;
  const unit=cssHeight*.5*weaponLens/-muzzleTip[2];
  const x=cssWidth*.5+muzzleTip[0]*unit,y=cssHeight*.5-muzzleTip[1]*unit;
  if(player.flash){
    const r=unit*(player.gun.kind==='shotgun'?.26:.17);
    halo(x,y,r,'#fffbeaff','#ffab3ca6');
    line(x-r*.73,y,x+r*.73,y,'#ffe5ab94',1.2);
  }else{
    const drift=1-player.kick;
    hud.save();hud.globalAlpha=player.kick;
    halo(x+drift*unit*.08,y-drift*unit*.16,unit*.13,'#d3deea99','#adbcc852');
    hud.restore();
  }
}
function gatlingFire(side,x,y,unit){
  const p=player;
  if(p.switching||(!p.flash&&!input.shoot&&p.spool<.12))return;
  // Hands use a fixed lens, even when the world zooms. Both trails end at the actual hit.
  const [a,b,z]=point(gunMount(side),0,0,-.81),f=-weaponLens*y/z;
  const u=x+a*f,v=y-b*f;
  if(!reduced)for(const shot of shots){
    if(shot.team!=='player')continue;
    const end=project(shot.b);
    if(!end)continue;
    const dx=end[0]-u,dy=end[1]-v,t=.79-shot.life*5;
    line(u+t*dx,v+t*dy,u+(t+.16)*dx,v+(t+.16)*dy,'#ff922f99',3);
    line(u+t*dx,v+t*dy,u+(t+.16)*dx,v+(t+.16)*dy,'#fff5aa',1.25);
  }
  if(p.flash){
    hud.save();
    hud.translate(u,v);hud.rotate(Math.atan2(y-v,x-u));
    const r=unit*(reduced?.042:.088+p.flash*.31);
    hud.translate(unit*.049,0);hud.scale(r,r);
    const glow=hud.createRadialGradient(0,0,0,0,0,1.5);
    glow.addColorStop(0,'#fffff5');glow.addColorStop(.2,'#fffbd6');
    glow.addColorStop(.33,'#ffbf53ed');glow.addColorStop(.64,'#ff732566');glow.addColorStop(1,'#ff541000');
    hud.fillStyle=glow;hud.fillRect(-1.5,-1.5,3,3);
    if(!reduced){
      const phase=p.spin*4+side;
      for(let i=-4;i<=4;i++){
        const angle=i*.37+.15*sin(phase+i),length=.77+.24*cos(phase+i*9);
        const dx=cos(angle),dy=sin(angle)*.76;
        hud.beginPath();hud.moveTo(-.22,-.12);
        hud.lineTo(.5*dx,.46*dy-.11);hud.lineTo(dx*length,dy*length);
        hud.lineTo(.41*dx,.47*dy+.1);hud.lineTo(-.19,.16);
        hud.fillStyle=i%2?'#ffd47791':'#fff9d6be';hud.fill();
        if(i%2)line(dx*1.16,dy*1.16,dx*1.26,dy*1.26,'#ffe6a4',.024);
      }
      hud.beginPath();hud.ellipse(.05,0,.36,.205,0,0,TAU);hud.fillStyle='#ffffef';hud.fill();
    }
    hud.restore();
  }
  if(!reduced&&p.spool>.12)for(let i=0;i<2;i++){
    const t=(p.spin/TAU+i*.5+side*.11+1)%1,w=unit*.012;
    hud.save();
    hud.globalAlpha=Math.min(1,p.spool*2,t*8);
    hud.translate(x+side*x*(.58-.34*t),y*(1.66-.27*t+.74*t*t));
    hud.rotate(side*(t*7+i));
    hud.fillStyle='#673c21';hud.fillRect(-.5*w,-1.5*w,w,3*w);
    hud.fillStyle='#ed9f38';hud.fillRect(-.4*w,-1.4*w,.64*w,2.6*w);
    hud.fillStyle='#ffe391';hud.fillRect(-.3*w,-1.4*w,.2*w,2.6*w);
    hud.fillRect(-.58*w,1.32*w,1.16*w,.22*w);
    hud.restore();
  }
}
function gatlingGauges(x,y){
  const p=player,unit=Math.min(cssHeight,cssWidth*1.3),aspect=x/y;
  const compact=cssWidth<760||aspect>1&&aspect<1.62;
  const r=(compact?.164:.218)*unit;
  const cy=aspect>1?y*(compact?.99:.93):y*(aspect<.65?.68:.8);
  const thickness=clamp(unit*.012,5,12),font=clamp(unit*.023,12,18);
  const lit=3+Math.round(p.spool*13);
  for(const side of [-1,1]){
    gatlingFire(side,x,y,unit);
    const edge=x+side*(x-unit*(compact?.029:.042));
    hud.save();
    hud.translate(edge-side*r,cy);hud.scale(side,1);
    function arc(radius,start,end,width,col){
      hud.beginPath();hud.arc(0,0,radius,start,end);hud.lineWidth=width;hud.strokeStyle=col;hud.stroke();
    }
    arc(r,-.66,.66,thickness+6,'#081928c9');
    for(const offset of [-1,1])arc(r+offset*(thickness/2+3),-.66,.66,1,'#b2edffcf');
    for(let i=0;i<16;i++){
      const angle=.64-i*.08;
      arc(r,angle-.063,angle,thickness,i<lit?i>13?'#ffca67':'#a2f3ff':'#547489');
    }
    hud.restore();
    hud.save();
    hud.font=`700 ${font}px Condensed,sans-serif`;
    hud.textAlign=side===1?'right':'left';
    hud.lineWidth=3;hud.lineJoin='round';hud.strokeStyle='#0a1c2cc9';hud.fillStyle='#effcff';
    const labelX=edge-side*(thickness+7),label=side===1?'RIGHT':'LEFT';
    const print=(text,v)=>{hud.strokeText(text,labelX,v);hud.fillText(text,labelX,v);};
    if(compact)print(label[0],cy+font*.35);
    else{print(label,cy-2);print('GATLING',cy+font);}
    hud.restore();
  }
}
function gatlingSight(p){
  const radius=clamp(Math.min(cssHeight,cssWidth)*.056,22,56)*(1-.28*p.ads);
  const tick=radius*.21;
  hud.beginPath();
  for(let i=0;i<4;i++){
    hud.moveTo(radius-tick,0);hud.lineTo(radius+tick,0);
    hud.moveTo(radius,0);hud.arc(0,0,radius,0,TAU/4);
    hud.rotate(TAU/4);
  }
  hud.strokeStyle='#061422ad';hud.lineWidth=3.4;hud.stroke();
  hud.strokeStyle='#d6faff';hud.lineWidth=1.6;hud.stroke();
}
function drawHud() {
  const p=player,m=mission,driving=!!m.driving;
  const x=cssWidth/2,y=cssHeight/2;
  const font=clamp(cssHeight*.025,13,21);
  const gap=8-4*p.ads+p.kick*9;
  lightEffects();
  const suitTime=Math.ceil(p.cyborg),suitLabel=p.cyborg>0?`Cyborg ${Math.floor(suitTime/60)}:${String(suitTime%60).padStart(2,'0')}`:'';
  const armorLabel=suitLabel||(p.armor?`Armor ${p.armor}`:'');
  function text(el,value) {if(el.textContent!==String(value))el.textContent=value;}
  $('hud').classList.toggle('driving',driving);
  $('hud').classList.toggle('cyborg',p.cyborg>0&&!driving);
  const door=nearDoor(),driveButton=$('drive'),driveShow=door||nearCar();
  driveButton.hidden=!driveShow;
  if(driveShow){
    const action=door?door.hp?'Open':m.mode==='zombies'?'Board':'Close':driving?'Exit':'Drive';
    const label=action+(door?' door':' car');
    if(driveButton.getAttribute('aria-label')!==label){
      driveButton.setAttribute('aria-label',label);
      driveButton.classList.toggle('door',!!door);
      text(driveButton.lastElementChild,action);
    }
  }
  if(driving){
    radar();
    text($('hp'),p.hp);
    text($('count'),`${Math.round(abs(m.car.speed)*3.6)} km/h`);
    const health=$('health');
    if(health.getAttribute('aria-valuenow')!==String(p.hp)){
      health.setAttribute('aria-valuenow',p.hp);
      health.firstChild.style.transform=`scaleX(${p.hp/100})`;
      health.firstChild.style.background=p.hp<40?'#ff6557':'';
    }
    $('ally').hidden=!romelo;
    text($('ally').lastChild,m.revive?'Ally  /  Healing':m.time<m.coverUntil?'Ally  /  Covering':'Ally');
    $('armor').hidden=!armorLabel;
    text($('armor'),armorLabel);
    $('radio').hidden=!m.radioTime;
    text($('radio').firstChild,m.speaker);
    if($('radio').dataset.speaker!==m.speaker)$('radio').dataset.speaker=m.speaker;
    text($('radio').lastChild,m.radio);
    text($('toast'),m.toastTime?m.toast:'');
    return;
  }
  hud.save();
  const twin=twinGuns();
  if(twin)gatlingGauges(x,y);
  if(m.hurt>0||p.hp<=12) {
    hud.globalAlpha=Math.max(m.hurt*1.7,p.hp<=12?.62:0);
    const red=hud.createRadialGradient(x,y,0,x,y,Math.max(x,y)*1.17);
    red.addColorStop(.3,'#a9000000');red.addColorStop(1,'#df1605f0');
    hud.fillStyle=red;hud.fillRect(0,0,cssWidth,cssHeight);
    if(m.hurt){hud.beginPath();hud.arc(x,y,61,m.side-2,m.side-1.14);hud.strokeStyle='#ff381f';hud.lineWidth=6;hud.stroke();}
    hud.globalAlpha=1;
  }
  if(scoped()){
    const r=.46*Math.min(cssWidth,cssHeight);
    hud.beginPath();hud.rect(0,0,cssWidth,cssHeight);hud.arc(x,y,r,0,TAU,true);
    hud.fillStyle='#020a11ce';hud.fill('evenodd');
    for(const s of [-1,1]){
      line(x+s*16,y,x+s*r,y,'#06141c');
      line(x,y+s*16,x,y+s*r,'#06141c');
    }
  }
  const allyTop=romelo&&project([romelo.x,romelo.y+2.05,romelo.z]);
  if(m.objective&&!p.ads){
    const t=m.objective.target,loc=project([t.x,2.3,t.z]);
    if(loc&&loc[2]>2&&loc[0]>65&&loc[0]<cssWidth-65&&loc[1]>70&&loc[1]<cssHeight-68)
      tag(`${m.objective.type==='rescue'?'RESCUE':'SUPPLY'}  ${Math.ceil(distance(p,t))} m`,loc[0],loc[1],'#6bffc1',font);
  }
  if(!p.ads&&p.hp)for(const l of m.loot){
    if(distance(p,l)>12||abs(p.y-(l.y||0))>2.2)continue;
    const loc=project([l.x,(l.y||0)+.77,l.z]);
    if(!loc||loc[0]<22||loc[0]>cssWidth-22||loc[1]<y*.5||loc[1]>y*1.55)continue;
    const [u,v,depth]=loc;
    if(allyTop&&depth>allyTop[2]&&abs(u-allyTop[0])<.5*y*viewY/allyTop[2]+font*2.5)continue;
    const centered=abs(u-x)<54&&abs(v-y)<34;
    if(centered&&!m.grace||!sees(p,{...l,y:(l.y||0)-.86}))continue;
    // Keep all three starting labels visible without covering the crosshair.
    const labelY=m.grace&&cssWidth<cssHeight&&cssHeight<=620?Math.min(v,y-22):centered?y+font+22:v;
    tag(lootName(l.kind).toUpperCase(),clamp(u,font*2.45,cssWidth-font*2.45),labelY,l.kind==='medkit'?'#6bffc1':'#ffcf4d',font);
  }
  if(m.drop){
    const d=m.drop,screen=project([d.x,Math.min(6,d.y+2.1),d.z]);
    if(screen&&screen[2]>2&&screen[0]>45&&screen[0]<cssWidth-45){
      const v=clamp(screen[1]-10,y*.56,y*1.25);
      tag(`DROP  ${Math.ceil(distance(p,d))} m`,screen[0],Math.min(v,y-52),'#ffcf4d',font);
    }
  }
  for(const e of actors){
    if(!e.hp)continue;
    const friendly=e===romelo;
    if(!m.finish&&e.role==='elite'&&e.seen===p)scopeGlint(e);
    const screen=friendly?allyTop:project([e.x,e.y+2.05,e.z]);
    if(!screen||screen[0]<25||screen[0]>cssWidth-25||screen[1]<0||screen[1]>cssHeight-20){
      if(!friendly&&mission.level<2&&e.role!=='zombie'&&e.seen===p&&e.aim>0&&e.cool<.9){
        const lock=clamp(Math.min(e.aim/enemyAimNeed(e,p),1-e.cool/.9),0,1);
        const bearing=wrapAngle(angleTo(p,e)-p.yaw);
        const rx=Math.min(x-30,cssWidth*.38),ry=Math.min(y-38,cssHeight*.36);
        hud.save();
        hud.translate(x+sin(bearing)*rx,y-cos(bearing)*ry);
        hud.rotate(bearing);
        hud.beginPath();hud.moveTo(0,-10);hud.lineTo(8,6);hud.lineTo(-8,6);hud.closePath();
        hud.lineWidth=3.5;hud.strokeStyle='#081824c8';hud.stroke();
        hud.fillStyle=lock>.65?'#ff4433':'#ffcf4d';hud.fill();
        hud.restore();
      }
      continue;
    }
    const [u,v,depth]=screen;
    // A distant enemy's red marker must never identify Ron as hostile.
    if(!friendly&&allyTop&&depth>allyTop[2]){
      const pxPerMeter=y*viewY/allyTop[2];
      const margin=twin||e.hp<e.maxHP?23:7;
      if(abs(u-allyTop[0])<.47*pxPerMeter+margin&&
        v>allyTop[1]-font-20&&v<allyTop[1]+2.1*pxPerMeter+margin)continue;
    }
    if(friendly){
      const label=`ALLY  ${Math.ceil(distance(p,e))} m`;
      hud.font=`700 ${font}px Condensed,sans-serif`;
      const half=hud.measureText(label).width/2+6;
      const banner=project([gate.x,6.42,gate.z]);
      let labelX=clamp(u,56,cssWidth-56);
      let labelY=Math.max(30,v-11);
      if(banner){
        const unit=y*viewY/banner[2];
        if(abs(u-banner[0])<7.8*unit+34&&abs(labelY-font/2-banner[1])<.8*unit+font){
          // Keep the name on Ron's column even when a scout is right beside him.
          labelY=Math.max(v+font+5,banner[1]+.8*unit+font+4);
        }
      }
      // Keep Ron's tag clear of visible HUD readouts and buttons, preferring his column.
      const blockers=[...document.querySelectorAll('#hud button,#vitals,#remaining,#hint,#toast,#radio,#radar,#stick,#fuse')]
        .map(el=>el.getBoundingClientRect()).filter(b=>b.width&&b.height);
      const blocked=(cx,cy)=>blockers.some(b=>cx+half>b.left-1&&cx-half<b.right+1&&cy+4>b.top-1&&cy-font-2<b.bottom+1);
      if(blocked(labelX,labelY)){
        const ys=blockers.flatMap(b=>[b.top-6,b.bottom+font+4])
          .filter(cy=>cy>=font+4&&cy<=cssHeight-6&&!blocked(labelX,cy))
          .sort((a,b)=>abs(a-labelY)-abs(b-labelY));
        if(ys.length)labelY=ys[0];
        else{
          const xs=blockers.flatMap(b=>[b.left-half-2,b.right+half+2])
            .filter(cx=>cx>=half+2&&cx<=cssWidth-half-2&&!blocked(cx,labelY))
            .sort((a,b)=>abs(a-labelX)-abs(b-labelX));
          if(xs.length)labelX=xs[0];
        }
      }
      if(!blocked(labelX,labelY))tag(label,labelX,labelY,'#6bffc1',font);
    }
    else if(depth>(scoped()?220:64)||!sees(p,e))continue;
    else if(e.role==='elite')tag('MARKSMAN',u,v-14,'#ffae88',font);
    const c=friendly?'#69ffc3':'#ff3c31';
    if(!friendly&&mission.level<2&&e.role!=='zombie'&&e.seen===p&&e.aim>0&&e.cool<.9){
      const lock=clamp(Math.min(e.aim/enemyAimNeed(e,p),1-e.cool/.9),0,1);
      const r=22-14*lock;
      hud.lineWidth=4;hud.strokeStyle='#081824b8';
      hud.beginPath();hud.arc(u,v-1,r,0,TAU);hud.stroke();
      hud.lineWidth=2.2;hud.strokeStyle=lock>.65?'#ff4433':'#ffcf4d';
      hud.beginPath();hud.arc(u,v-1,r,0,TAU);hud.stroke();
    }
    if(e.hp<e.maxHP||twin&&!friendly){
      hud.fillStyle='#141722';hud.fillRect(u-23,v-10,46,5);
      hud.fillStyle=c;hud.fillRect(u-22,v-9,44*e.hp/e.maxHP,3);
    }
    hud.strokeStyle='#1a2030';hud.lineWidth=1;
    hud.beginPath();hud.moveTo(u-6,v-4);hud.lineTo(u+6,v-4);hud.lineTo(u,v+3);hud.closePath();
    hud.fillStyle=c;hud.fill();hud.stroke();
  }
  if(input.preview&&canThrow())drawThrow();
  hud.translate(x,y);
  const shotgun=p.gun.kind==='shotgun'&&!input.preview;
  if(twin)gatlingSight(p);
  if(shotgun){
    const fov=cssWidth<cssHeight?1.35:1.085,lens=mix(fov,fov-.4,p.hp?p.ads:0);
    const r=clamp(y*Math.tan(shotgunSpread(p))/Math.tan(lens/2),58,128)+p.kick*18;
    const core=r*.5;
    const center=playerShot(p.yaw,p.pitch);
    const lethal=center.hit&&center.best<=p.gun.full;
    const col=lethal?'#ff6b3d':p.ads>.4?'#fff3c4':'white';
    hud.save();
    if(p.reload>0)hud.globalAlpha=.45;
    hud.beginPath();hud.arc(0,0,core,0,TAU);
    hud.fillStyle=lethal?'#ff6b3d26':'#ffffff12';hud.fill();
    hud.lineWidth=1.2;hud.strokeStyle=lethal?'#ff8d5c99':'#ffffff66';hud.stroke();
    for(let i=0;i<4;i++){
      const start=i*TAU/4+.18,end=(i+1)*TAU/4-.18;
      hud.beginPath();hud.arc(0,0,r,start,end);
      hud.lineWidth=4.5;hud.strokeStyle='#061322c4';hud.stroke();
      hud.lineWidth=2;hud.strokeStyle=col;hud.stroke();
      const ang=i*TAU/4,c=cos(ang),s=sin(ang);
      line(c*(r-7),s*(r-7),c*(r+3),s*(r+3),'#061322c4',4);
      line(c*(r-6),s*(r-6),c*(r+2),s*(r+2),col,1.8);
    }
    hud.restore();
  }
  for(let i=0;i<4;i++){
    hud.rotate(TAU/4);
    if(!twin&&!shotgun&&!input.preview){
      line(0,gap,0,gap+8,'#061322a6',4);line(0,gap,0,gap+8,'white');
    }
    if(m.hit){
      const head=m.headHit>0,heavy=m.heavyHit>0;
      if(head){
        line(8,8,20,20,'#061322cc',6.5);
        line(9,9,19,19,'#ff2e2e',4);
        line(12,12,18,18,'#fff3c4',1.8);
      }else line(heavy?8:6,heavy?8:6,heavy?19:13,heavy?19:13,heavy?'#ff5b2b':'#ffb421',heavy?4.5:3);
    }
  }
  circle(0,0,2.4,p.ads>.4?'#ff3d1b':'white','#192330a8');
  hud.restore();
  radar();
  text($('hp'),p.hp);
  text($('count'),m.mode==='zombies'?m.prep?`Wave ${m.wave+1} in ${Math.ceil(m.prep)}s`:`Wave ${m.wave} · ${m.left} left`:m.grace>0?`Cover ${Math.ceil(m.grace)}s · ${m.left} left`:m.time-m.plaza<2.5?'Bacolod Plaza':`${m.left} hostile${m.left===1?'':'s'}`);
  const health=$('health');
  if(health.getAttribute('aria-valuenow')!==String(p.hp)){
    health.setAttribute('aria-valuenow',p.hp);
    health.firstChild.style.transform=`scaleX(${p.hp/100})`;
    health.firstChild.style.background=p.hp<40?'#ff6557':'';
  }
  $('ally').hidden=!romelo;
  text($('ally').lastChild,m.revive?'Ally  /  Healing':m.time<m.coverUntil?'Ally  /  Covering':'Ally');
  $('armor').hidden=!armorLabel;
  text($('armor'),armorLabel);
  const action=p.climbing?'Reverse':ladderAt(p)?p.deck?'Down':'Climb':'Jump';
  const jumpButton=$('jump');
  if(jumpButton.getAttribute('aria-label')!==action){
    jumpButton.setAttribute('aria-label',action);
    jumpButton.classList.toggle('ladder',action!=='Jump');
    text(jumpButton.lastChild,action);
  }
  const locked=p.cyborg>0,unlimited=!!p.gun.unlimited;
  const fire=$('fire'),gun=p.gun;
  const cooling=gun.cool&&!gun.followUp&&(gun.kind==='shotgun'||gun.kind==='sniper');
  const wait=p.reload?'reload':cooling?'cooldown':undefined;
  if(fire.dataset.wait!==wait){
    if(wait)fire.dataset.wait=wait;
    else delete fire.dataset.wait;
    fire.setAttribute('aria-label',p.reload?'Fire, reloading':cooling?'Fire, cooling down':'Fire');
  }
  if(wait){
    const progress=1-(p.reload?p.reload/gun.reload:gun.cool/gun.rate);
    fire.style.setProperty('--progress',(reduced?Math.floor(progress*8)/8:progress)+'turn');
  }
  function showSlot(id,g){
    const button=$(id),active=g===p.gun;
    const label=!g?'Primary empty. Walk up to a gold case':g.unlimited?'Gatling, unlimited ammo':
      `${g.name}, ${g.ammo} loaded, ${g.reserve} in reserve${id==='primary'&&active&&p.guns.length>2?'. Tap to cycle':''}`;
    button.disabled=locked;
    if(button.getAttribute('aria-pressed')!==String(active))button.setAttribute('aria-pressed',active);
    if(button.getAttribute('aria-label')===label)return;
    button.setAttribute('aria-label',label);
    button.classList.toggle('empty',!g);
    button.querySelector('use').setAttribute('href','#'+(g?.kind??'rifle'));
    text(button.querySelector('.gun-name'),g?.name??'Primary');
    text(button.querySelector('.ammo'),!g?'Empty':g.unlimited?'∞':g.ammo);
    text(button.querySelector('.spare'),!g?'':g.unlimited?'UNLIMITED':'/ '+g.reserve);
  }
  showSlot('swap',locked?p.gun:p.guns[0]);
  showSlot('primary',p.primary);
  $('reload').disabled=locked||unlimited;
  $('aim').disabled=locked;
  $('jump').disabled=locked;
  $('sprint').disabled=locked;
  for(const stance of ['crouch','crawl']){
    $(stance).setAttribute('aria-pressed',String(p.stance===stance));
    $(stance).disabled=locked||!!p.climbing;
  }
  $('crawl').classList.toggle('held',!!p.lean);
  $('sprint').setAttribute('aria-pressed',String(isSprinting()));
  const kit=$('heal'),timer=$('heal-time');
  kit.hidden=!p.kits;
  kit.disabled=!!p.healing||!canHeal();
  text($('kits'),p.kits);
  timer.hidden=!p.healing;
  if(p.healing){
    text(timer,Math.max(.1,p.healing).toFixed(1)+'s');
    timer.style.setProperty('--progress',`${(1-p.healing/medkitTime)*100}%`);
  }
  const kitLabel=p.healing?`Healing, ${timer.textContent} remaining`:`Use medkit at 40 HP or less, ${p.kits} left`;
  if(kit.getAttribute('aria-label')!==kitLabel)kit.setAttribute('aria-label',kitLabel);
  $('frag').hidden=!p.grenades;
  $('frag').disabled=!canThrow();
  const fuse=m.grenade?.fuse;
  $('fuse').hidden=!(fuse>0&&p.hp&&!m.finish);
  if(!$('fuse').hidden){
    text($('seconds'),(Math.ceil(fuse*10)/10).toFixed(1)+' s');
    $('fuse').classList.toggle('urgent',fuse<=.6);
  }
  if($('frags').textContent!==String(p.grenades)){
    text($('frags'),p.grenades);
    $('frag').setAttribute('aria-label',`Hold to aim grenade, release to throw, ${p.grenades} left`);
  }
  $('aim').setAttribute('aria-pressed',String(input.aim));
  $('loading').hidden=!p.reload||unlimited;
  $('hint').hidden=m.time>3.8||input.shoot||!!p.reload||!!m.toastTime||p.guns.length>1||!!p.grenades;
  $('radio').hidden=!m.radioTime;
  text($('radio').firstChild,m.speaker);
  if($('radio').dataset.speaker!==m.speaker)$('radio').dataset.speaker=m.speaker;
  text($('radio').lastChild,m.radio);
  text($('toast'),m.toastTime?m.toast:'');
}
function fireworks(t,cam,fov){
  // Place the sparks in the sky, behind both characters.
  const height=24*Math.tan(fov*.5),width=height*cssWidth/cssHeight;
  const size=Math.min(width,height);
  for(let k=0;k<6;k++){
    const age=reduced?(k%2?2:.54):(t+k*.62)%3.72;
    if(age>1.59)continue;
    const x=width*([.58,.86,.49,.73,.92,.19][k]-.5);
    const y=height*(.39-(k%3)*.055)-age*age*.046*size;
    const r=size*.178*(1-Math.exp(-age*3));
    for(let j=0;j<62;j++){
      const a=TAU*j/62;
      const dx=cos(a)*r*(1+.18*sin(k*3+j*4)),dy=sin(a)*r*(1+.15*cos(j));
      const w=size*.004*(1-age/1.6);
      face(point(cam,x+dx*.79,y+dy*.79,-12),
        point(cam,x+dx-w*sin(a),y+dy+w*cos(a),-12),
        point(cam,x+dx+w*sin(a),y+dy-w*cos(a),-12),j%3?0x1fff5ad:0x1ff7524);
    }
  }
}
function render(){
  hud.clearRect(0,0,cssWidth,cssHeight);
  if(screenName==='play'||screenName==='defeat')renderPlay();
  else poster(screenName==='ending');
}
function scheduleFrame(){
  cancelAnimationFrame(frameID);
  if(!paint||paused||document.hidden||(software&&screenName==='menu'))return;
  frameID=requestAnimationFrame(tick);
}
function tick(now) {
  if(paused||document.hidden)return;
  const period=screenName==='play'?playPeriod:screenName==='menu'?1000/15:40;
  if(!lastFrame||!period||now+.5>=nextFrame){
    // Carry fractional deadlines across refreshes (e.g. 60 FPS on 144 Hz).
    // After a stall, start a new cadence instead of chasing missed frames.
    nextFrame=(lastFrame&&now-nextFrame<period?nextFrame:now)+period;
    const elapsed=lastFrame?now-lastFrame:16;
    if(screenName==='play'&&lastFrame&&elapsed>0)adaptScale(elapsed);
    lastFrame=now;
    let dt=Math.min(elapsed*.001,.16);
    clock+=dt;
    if(screenName==='play'){
      controls(dt);
      while(dt>0&&screenName==='play'){
        const step=Math.min(dt,1/45);
        simulate(step);dt-=step;
      }
    } else if(screenName==='ending')endingTime+=dt;
    else if(screenName==='menu')menuTime+=dt;
    render();
  }
  if(screenName==='play'||(!reduced&&(screenName==='menu'&&menuTime<10||screenName==='ending'&&endingTime<6)))scheduleFrame();
}
function useSoftware(land,gl){
  software=true;
  if(gl){
    if(!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext();
    const next=canvas.cloneNode(false);
    canvas.replaceWith(next);
    canvas=next;
  }
  paint=softwareRenderer(canvas,$('pano'),land);
}
function initRenderer(land,gl){
  // SwiftShader can lose its context on the first shadow pass in Termux.
  const info=gl?.getExtension('WEBGL_debug_renderer_info');
  gpuName=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'';
  if(gl&&!gl.isContextLost()&&!/SwiftShader/i.test(gpuName)){
    try{
      paint=renderer(gl,$('pano'),mesh.packTerrain(land),graphics.shadows);
      canvas.addEventListener('webglcontextlost',()=>{
        useSoftware(land,gl);resize();scheduleFrame();
      },{once:true});
    }catch{
      useSoftware(land,gl);
    }
  }else useSoftware(land,gl);
}
const yieldStartup=()=>globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0));
async function init(){
  // Probe before the asset wait, separate from the software shadow bake.
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
  await Promise.all([$('pano').decode(),document.fonts.load('40px Anton'),document.fonts.load('700 16px Condensed')]);
  let start=performance.now();
  for(const build of terrainPasses){
    build();
    if(performance.now()-start>=12){
      await yieldStartup();
      start=performance.now();
    }
  }
  bannerLetters(document.createElement('canvas'));
  const land=mesh.snapshot();
  await yieldStartup();
  buildGrid();
  lookout();
  lookoutMesh=mesh.snapshot();
  await yieldStartup();
  initRenderer(land,gl);
  mesh.release();
  await yieldStartup();
  resize();
  $('deploy').firstChild.textContent='Deploy';
  $('deploy').disabled=false;
  window.addEventListener('resize',resize);
  scheduleFrame();
}
init().catch(error=>{$('error').hidden=false;console.error(error);});
