'use strict';
const hudLayout=(()=>{
  const names={fire:'Fire',stick:'Joystick',aim:'Aim',jump:'Jump',crouch:'Crouch',crawl:'Crawl / lean',reload:'Reload',frag:'Grenade',heal:'Heal',
    swap:'Weapon',pause:'Pause',vitals:'Health',remaining:'Hostiles',radar:'Radar',toast:'Alerts',radio:'Radio'};
  const ids=Object.keys(names),key='protect-wella.hud.v1';
  const field=$('hud'),preview=field.cloneNode(true),dialog=$('help'),panel=$('editor');
  const piece=$('piece'),size=$('size'),opacity=$('opacity'),hold=$('hold-aim'),note=$('edit-note');
  const maxSize=id=>id==='fire'||id==='aim'?250:175;
  const orientation=()=>innerWidth>innerHeight?'landscape':'portrait';
  const buttons=[...preview.querySelectorAll('button,#stick')];
  const unchecked=new Set();
  let saved={portrait:{opacity:{}},landscape:{opacity:{}},holdAim:false},draft,drag,direct;
  try{
    const data=JSON.parse(localStorage.getItem(key));
    saved.holdAim=data?.holdAim===true;
    for(const mode of ['portrait','landscape'])for(const id of ids){
      const p=data?.[mode]?.[id];
      if(Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&
        p[0]>=0&&p[0]<=1&&p[1]>=0&&p[1]<=1&&p[2]>=75&&p[2]<=maxSize(id))saved[mode][id]=p;
      const alpha=data?.[mode]?.opacity?.[id];
      if(Number.isFinite(alpha)&&alpha>=10&&alpha<=100)saved[mode].opacity[id]=alpha;
    }
  }catch{} // File viewers may disable persistent storage.

  const current=()=> (draft||saved)[orientation()];
  function place(id){
    const el=$(id),item=id==='hint'?'toast':id,p=current()[item];
    el.style.setProperty('--alpha',(current().opacity[item]??100)/100);
    el.classList.toggle('placed',!!p);
    if(!p)return;
    el.style.setProperty('--cx',p[0]*100+'vw');
    el.style.setProperty('--cy',p[1]*100+'dvh');
    el.style.setProperty('--zoom',p[2]/100);
  }
  function apply(){
    for(const id of ids)place(id);
    place('hint');
    if(draft){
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
    size.value=current()[id]?.[2]??100;
    opacity.value=current().opacity[id]??100;
    percent(size,'scale-value');
    percent(opacity,'opacity-value');
    note.textContent='Drag or tap to move';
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
    // Keep the selected control reachable even when dragged into the inspector.
    panel.removeAttribute('data-edge');
    const item=$(piece.value).getBoundingClientRect(),b=panel.getBoundingClientRect();
    if(item.right>b.left&&item.left<b.right&&item.bottom>b.top&&item.top<b.bottom)
      panel.dataset.edge=item.y+item.height/2>innerHeight/2?'top':'bottom';
  }
  function moveTo(x,y){
    const id=piece.value;
    unchecked.add(orientation());
    current()[id]=[clamp(x/innerWidth,0,1),clamp(y/innerHeight,0,1),Number(size.value)];
    place(id);
  }
  function adjust(dx,dy){
    const b=$(piece.value).getBoundingClientRect();
    moveTo(b.x+b.width/2+dx,b.y+b.height/2+dy);
    percent(size,'scale-value');
  }
  // A drag is not a scroll fling: Chromium otherwise eats the next quick tap.
  preview.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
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
  size.oninput=()=>adjust(0,0);
  size.onchange=dock;
  opacity.oninput=()=>{
    current().opacity[piece.value]=Number(opacity.value);
    place(piece.value);
    percent(opacity,'opacity-value');
  };
  $('reset-hud').onclick=()=>{draft[orientation()]={opacity:{}};apply();};

  function edit(fromMenu){
    direct=fromMenu;
    if(direct)openHelp();
    unchecked.clear();
    draft=structuredClone(saved);
    hold.checked=saved.holdAim;
    // Use a live-size preview without any of the combat input listeners.
    field.remove();
    dialog.prepend(preview);
    dialog.setAttribute('aria-labelledby','edit-title');
    document.body.classList.add('editing');
    panel.hidden=preview.hidden=$('frag').hidden=$('heal').hidden=$('radio').hidden=false;
    $('hint').hidden=true;
    $('frags').textContent='2';
    $('kits').textContent='1';
    $('toast').textContent='Shotgun equipped';
    $('radio').lastChild.textContent='I’ve got you, love.';
    for(const id of ids){
      const el=$(id);
      el.setAttribute('aria-label',`${names[id]} ${el.innerText||''}, move with arrow keys`);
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
        select(clash[0]);dock();
        note.textContent=`Separate ${names[clash[0]]} and ${names[clash[1]]}`;
        return;
      }
      unchecked.delete(orientation());
      if(unchecked.size){
        note.textContent=`Rotate to check ${[...unchecked][0]}`;
        return;
      }
      draft.holdAim=hold.checked;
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
  return {apply,get editing(){return !!draft;},get holdAim(){return saved.holdAim;}};
})();
