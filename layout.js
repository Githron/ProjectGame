'use strict';
const $ = id => document.getElementById(id);
const hudLayout=(()=>{
  const names={fire:'Fire',stick:'Joystick',sprint:'Sprint',aim:'Aim',jump:'Jump',crouch:'Crouch',crawl:'Crawl / lean',reload:'Reload',frag:'Grenade',heal:'Heal',
    swap:'Pistol',primary:'Primary weapon',pause:'Pause',vitals:'Health',remaining:'Hostiles',radar:'Radar',toast:'Alerts',radio:'Radio'};
  const ids=Object.keys(names),key='protect-wella.hud.v1';
  const field=$('hud'),preview=field.cloneNode(true),dialog=$('help'),panel=$('editor');
  const piece=$('piece'),size=$('size'),opacity=$('opacity'),hold=$('hold-aim'),note=$('edit-note');
  const grip=$('move-editor'),fold=$('fold'),speeds=$('speeds'),settings=$('sensitivity');
  const sliders=['camera','aim'];
  const maxSize=id=>id==='fire'||id==='aim'?250:175;
  const orientation=()=>innerWidth>innerHeight?'landscape':'portrait';
  const buttons=[...preview.querySelectorAll('button,#stick')];
  const unchecked=new Set();
  let saved={portrait:{opacity:{}},landscape:{opacity:{}},holdAim:null,camera:100,aim:100},draft,drag,direct;
  try{
    const data=JSON.parse(localStorage.getItem(key));
    if(typeof data?.holdAim==='boolean')saved.holdAim=data.holdAim;
    saved.landscape.preset=!data?.landscape||data.landscape.preset===true;
    for(const id of sliders)if(Number.isFinite(data?.[id])&&data[id]>=25&&data[id]<=200)saved[id]=data[id];
    for(const mode of ['portrait','landscape'])for(const id of ids){
      const p=data?.[mode]?.[id];
      if(id==='sprint'){
        if(Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<=12&&p[1]>=75&&p[1]<=175)saved[mode].sprint=p;
      }else if(Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&
        p[0]>=0&&p[0]<=1&&p[1]>=0&&p[1]<=1&&p[2]>=75&&p[2]<=maxSize(id))saved[mode][id]=p;
      const alpha=data?.[mode]?.opacity?.[id];
      if(Number.isFinite(alpha)&&alpha>=10&&alpha<=100)saved[mode].opacity[id]=alpha;
    }
  }catch{} // File viewers may disable persistent storage.

  const current=()=> (draft||saved)[orientation()];
  // Normalized positions from the landscape reference. Leave room for the
  // radar and the stick's sprint lane on shorter screens.
  let preset={};
  function landscapePreset(){
    if(orientation()!=='landscape'||current().preset===false)return {};
    const w=innerWidth,h=innerHeight,u=clamp(h*.104,48,76);
    const compact=w<760,stickScale=h<375?85:100;
    const radius=u*1.215*stickScale/100;
    const x=Math.max(.132,(radius+16)/w),y=Math.min(.803*h,h-radius-12);
    const sprintY=y-radius-u/2-5;
    const top=h<460?65:.105*h;
    const scale=clamp(Math.floor((sprintY-u/2-4-top)/(u*1.54)*20)*5,75,250);
    const aimScale=compact?175:250;
    const aimX=compact?.766:Math.min(.75,1-(Math.max(14,w*.02)+Math.max(44,Math.min(58,h*.06))+16+Math.min(124,h*.204+2)+u*1.25)/w);
    const aimY=compact?(Math.min(124,h*.204+2)+16+u*.875)/h:.28;
    const lower=aimY+u*(aimScale/200+.62)/h;
    return {
      fire:[compact?.155:.178,Math.max(.30,(top+u*1.54*scale/200)/h),scale],
      stick:[x,y/h,stickScale],
      aim:[aimX,aimY,aimScale],jump:[compact?.918:Math.min(.649,aimX-u*1.92/w),Math.max(.337,aimY),100],
      crouch:[compact?.735:aimX-u/w,lower,100],crawl:[compact?.836:aimX+.55*u/w,lower+.03,100],
      reload:[.832,.908,100],
      frag:[.936,.72,100]
    };
  }
  const unit=()=>clamp(Math.min(innerWidth,innerHeight)*.104,48,76);
  const defaultGap=u=>orientation()==='landscape'?5/u:.37;
  function sprintMetrics(stickRect,sZoom){
    const u=unit(),half=u*sZoom/2;
    const minGap=4,maxGap=Math.max(minGap,stickRect.top-half*2-8);
    return {u,half,minGap,maxGap};
  }
  const position=id=>current()[id]??preset[id];
  const alpha=id=>current().opacity[id]??((id==='fire'||id==='aim')&&preset[id]?45:100);
  function place(id){
    const el=$(id),item=id==='hint'?'toast':id;
    el.style.setProperty('--alpha',alpha(item)/100);
    if(id==='sprint'){
      const stickRect=$('stick').getBoundingClientRect();
      if(!stickRect.width)return;
      const nearSlots=stickRect.right<innerWidth/2&&stickRect.bottom>innerHeight*.8;
      $('hud').style.setProperty('--stick-right',(nearSlots?stickRect.right:0)+'px');
      const sZoom=(current().sprint?.[1]??100)/100;
      const {u,half,minGap,maxGap}=sprintMetrics(stickRect,sZoom);
      const gap=clamp((current().sprint?.[0]??defaultGap(u))*u,minGap,maxGap);
      el.classList.add('placed');
      el.style.setProperty('--cx',stickRect.x+stickRect.width/2+'px');
      el.style.setProperty('--cy',stickRect.top-gap-half+'px');
      el.style.setProperty('--zoom',sZoom);
      return;
    }
    const p=position(item);
    el.classList.toggle('placed',!!p);
    if(!p)return;
    el.style.setProperty('--cx',p[0]*100+'vw');
    el.style.setProperty('--cy',p[1]*100+'dvh');
    el.style.setProperty('--zoom',p[2]/100);
  }
  function apply(){
    preset=landscapePreset();
    input.cameraSpeed=saved.camera/100;
    input.aimSpeed=saved.aim/100;
    // A saved single weapon button may already occupy the right slot.
    const pistol=current().swap;
    $('primary').classList.toggle('left-slot',pistol?.[0]>.5&&pistol[1]>.75);
    for(const id of ids)place(id);
    place('hint');
    if(draft){
      hold.checked=draft.holdAim??(orientation()==='landscape');
      drag=null;
      panel.classList.remove('dragging');
      select(piece.value);
      dock();
    }
  }
  function percent(slider,output){
    $(output).value=slider.value+'%';
    slider.setAttribute('aria-valuetext',slider.value+'%');
  }
  function select(id){
    piece.value=id;
    for(const item of ids)$(item).setAttribute('aria-pressed',String(item===id));
    size.max=maxSize(id);
    size.value=id==='sprint'?(current().sprint?.[1]??100):(position(id)?.[2]??100);
    opacity.value=alpha(id);
    percent(size,'scale-value');
    percent(opacity,'opacity-value');
    note.textContent=id==='sprint'?'Drag up/down to set distance':'';
  }
  function overlap(){
    const bounds=buttons.map(el=>el.getBoundingClientRect());
    for(const [i,r] of bounds.entries())for(const [j,s] of bounds.entries()){
      if(i!==j&&abs(r.x+r.width/2-s.x-s.width/2)<s.width*.45&&abs(r.y+r.height/2-s.y-s.height/2)<s.height*.45)
        return [buttons[i].id,buttons[j].id];
    }
  }
  function dock(){
    // Only a settled, conflict-free layout may be saved after rotating away.
    if(overlap())unchecked.add(orientation());
    else unchecked.delete(orientation());
    if(panel.classList.contains('pinned'))return;
    // Keep the selected control reachable even when dragged into the inspector.
    panel.removeAttribute('data-edge');
    const item=$(piece.value).getBoundingClientRect(),b=panel.getBoundingClientRect();
    if(item.right>b.left&&item.left<b.right&&item.bottom>b.top&&item.top<b.bottom)
      panel.dataset.edge=item.y+item.height/2>innerHeight/2?'top':'bottom';
  }
  function pin(x,y){
    panel.removeAttribute('data-edge');
    panel.classList.add('pinned');
    panel.style.setProperty('--px',x+'px');
    panel.style.setProperty('--py',y+'px');
  }
  grip.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    const b=panel.getBoundingClientRect();
    drag={grip:e.pointerId,x:e.clientX-b.left,y:e.clientY-b.top};
    grip.setPointerCapture(e.pointerId);
  };
  grip.onpointermove=e=>{
    if(drag?.grip!==e.pointerId)return;
    pin(e.clientX-drag.x,e.clientY-drag.y);
  };
  grip.onlostpointercapture=e=>{if(drag?.grip===e.pointerId)drag=null;};
  grip.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();
    const b=panel.getBoundingClientRect(),step=e.shiftKey?40:10;
    pin(b.x+step*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),b.y+step*((e.key==='ArrowDown')-(e.key==='ArrowUp')));
  };
  fold.onclick=()=>{
    const b=panel.getBoundingClientRect();
    const small=panel.classList.toggle('folded');
    fold.setAttribute('aria-expanded',String(!small));
    fold.setAttribute('aria-label',small?'Expand editor':'Minimize editor');
    pin(b.right-panel.offsetWidth,b.top);
  };
  function showSpeeds(open){
    speeds.hidden=!open;
    $('options').hidden=open;
    $('reset-hud').hidden=open;
    $('reset-item').textContent=open?'Reset sensitivity':'Reset item';
    settings.setAttribute('aria-expanded',String(open));
    settings.textContent=open?'Controls':'Sensitivity';
    note.textContent='';
  }
  settings.onclick=()=>showSpeeds(speeds.hidden);
  function setSpeeds(values){
    for(const id of sliders){
      const slider=$(id+'-speed');
      slider.value=values[id];
      percent(slider,id+'-value');
    }
  }
  for(const id of sliders){
    const slider=$(id+'-speed');
    slider.oninput=()=>percent(slider,id+'-value');
  }
  function moveTo(x,y){
    const id=piece.value;
    unchecked.add(orientation());
    if(id==='sprint'){
      const stickRect=$('stick').getBoundingClientRect(),zoom=Number(size.value);
      const {u,half,minGap,maxGap}=sprintMetrics(stickRect,zoom/100);
      const gap=clamp(stickRect.top-half-y,minGap,maxGap);
      current().sprint=[gap/u,zoom];
      place('sprint');
      return;
    }
    current()[id]=[clamp(x/innerWidth,0,1),clamp(y/innerHeight,0,1),Number(size.value)];
    place(id);
    if(id==='stick')place('sprint');
  }
  function adjust(dx,dy){
    const b=$(piece.value).getBoundingClientRect();
    moveTo(b.x+b.width/2+dx,b.y+b.height/2+dy);
    percent(size,'scale-value');
  }
  // A drag is not a scroll fling: Chromium otherwise eats the next quick tap.
  preview.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
  grip.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
  for(const id of ids){
    piece.add(new Option(names[id],id));
    const el=preview.querySelector('#'+id);
    el.tabIndex=0;
    if(el.tagName!=='BUTTON')el.setAttribute('role','button');
    el.onfocus=()=>{if(!drag){select(id);dock();}};
    el.onkeydown=e=>{
      if(!e.key.startsWith('Arrow'))return;
      e.preventDefault();
      const step=e.shiftKey?16:3;
      adjust(step*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),step*((e.key==='ArrowDown')-(e.key==='ArrowUp')));
      dock();
    };
    el.onpointerdown=e=>{
      if(drag||e.button!==0)return;
      e.preventDefault();
      select(id);
      const b=el.getBoundingClientRect();
      drag={pointer:e.pointerId,x:b.x+b.width/2-e.clientX,y:b.y+b.height/2-e.clientY};
      el.focus({preventScroll:true});
      el.setPointerCapture(e.pointerId);
    };
    el.onpointermove=e=>{
      if(drag?.pointer!==e.pointerId)return;
      panel.classList.add('dragging');
      moveTo(e.clientX+drag.x,e.clientY+drag.y);
    };
    el.onlostpointercapture=e=>{
      if(drag?.pointer!==e.pointerId)return;
      drag=null;
      panel.classList.remove('dragging');
      dock();
    };
  }
  dialog.onpointerdown=e=>{
    if(draft&&!drag&&e.target===dialog&&e.button===0){
      moveTo(e.clientX,e.clientY);
      dock();
    }
  };
  piece.onchange=()=>{select(piece.value);dock();};
  hold.onchange=()=>{draft.holdAim=hold.checked;};
  size.oninput=()=>adjust(0,0);
  size.onchange=dock;
  opacity.oninput=()=>{
    current().opacity[piece.value]=Number(opacity.value);
    place(piece.value);
    percent(opacity,'opacity-value');
  };
  $('reset-item').onclick=()=>{
    if(!speeds.hidden){setSpeeds({camera:100,aim:100});return;}
    delete current()[piece.value];
    delete current().opacity[piece.value];
    apply();
  };
  $('reset-hud').onclick=()=>{
    draft[orientation()]={opacity:{},preset:true};
    draft.holdAim=null;
    apply();
  };

  function edit(fromMenu){
    direct=fromMenu;
    if(direct)openHelp();
    unchecked.clear();
    draft=structuredClone(saved);
    hold.checked=saved.holdAim??(orientation()==='landscape');
    panel.classList.remove('pinned','folded');
    fold.setAttribute('aria-expanded','true');
    fold.setAttribute('aria-label','Minimize editor');
    showSpeeds(false);
    setSpeeds(saved);
    // Use a live-size preview without any of the combat input listeners.
    field.remove();
    dialog.prepend(preview);
    dialog.setAttribute('aria-labelledby','edit-title');
    document.body.classList.add('editing');
    panel.hidden=preview.hidden=$('frag').hidden=$('heal').hidden=$('radio').hidden=false;
    $('hint').hidden=true;
    $('frags').textContent='2';
    $('kits').textContent='1';
    $('toast').textContent='M4 equipped';
    $('radio').lastChild.textContent=lines.guard[0][1];
    for(const id of ids){
      const el=$(id);
      el.setAttribute('aria-label',id==='sprint'?'Sprint, adjust distance with up and down arrows':`${names[id]} ${el.innerText||''}, move with arrow keys`);
    }
    apply();
    radar();
    if(screenName==='play')render();
    piece.focus({preventScroll:true});
  }
  function finish(save){
    if(save){
      const clash=overlap();
      if(clash){
        showSpeeds(false);
        select(clash[0]);dock();
        note.textContent=`Separate ${names[clash[0]]} and ${names[clash[1]]}`;
        return;
      }
      unchecked.delete(orientation());
      if(unchecked.size){
        note.textContent=`Rotate to check ${[...unchecked][0]}`;
        return;
      }
      for(const id of sliders)draft[id]=Number($(id+'-speed').value);
      saved=draft;
      try{localStorage.setItem(key,JSON.stringify(saved));}catch{}
    }
    draft=drag=null;
    preview.remove();
    $('tools').after(field);
    panel.hidden=true;
    document.body.classList.remove('editing');
    dialog.setAttribute('aria-labelledby','help-title');
    apply();
    if(direct)dialog.close();
    else $('edit-hud').focus();
    if(paint)render();
  }
  $('customize').onclick=()=>edit(true);
  $('edit-hud').onclick=()=>edit(false);
  $('cancel-hud').onclick=()=>finish(false);
  $('save-hud').onclick=()=>finish(true);
  dialog.oncancel=e=>{if(draft){e.preventDefault();finish(false);}};
  apply();
  return {apply,get editing(){return !!draft;},get holdAim(){return saved.holdAim??(orientation()==='landscape');}};
})();
