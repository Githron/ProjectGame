'use strict';
const carbon=0x152029, steel=0x384852, strap=0x322e2b,brass=0xe99a32;

function weapon(t,kind,detail=false) {
  const pistol=kind==='pistol',sniper=kind==='sniper',shotgun=kind==='shotgun';
  const color=sniper?0x687659:0x3d4a50;
  const length=pistol?.19:sniper?.86:shotgun?.77:.59;
  const block=(x,y,z,w,h,d,c)=>box(t,x,y,z,w,h,d,c);
  const pipe=(y,z,l,r,c)=>tube(point(t,0,y,z),point(t,0,y,z-l),r,r,c,10);
  const grip=frame(t,0,-.085,.048,0,-.21);
  box(grip,0,0,0,.052,.16,.073,carbon);
  if(pistol) {
    block(0,0,-.044,.064,.074,.26,steel);
    block(0,.033,-.044,.065,.018,.26,carbon);
    block(0,-.029,-.044,.067,.018,.26,0xa96c32);
    for(const a of [-1,1])block(a*.019,.052,.064,.013,.022,.03,black);
    block(0,.052,-.156,.012,.024,.016,0x1ffce68);
    pipe(.01,-.17,.02,.019,black);
    if(detail)for(let i=0;i<8;i++)block(0,.009,.06-i*.009,.066,.047,.004,carbon);
  } else if(shotgun) {
    block(0,0,0,.084,.105,.31,steel);
    block(0,-.04,.235,.076,.117,.23,wood);
    block(0,-.046,.352,.081,.134,.028,carbon);
    pipe(.034,-.12,.65,.028,carbon);
    pipe(-.031,-.12,.54,.024,steel);
    block(0,-.035,-.325,.092,.076,.244,wood);
    for(let i=0;i<9;i++)block(0,-.035,-.222-.025*i,.095,.079,.012,0x4e2b1c);
    for(let i=0;i<4;i++){
      barrel(t,.055,0,.066-.041*i,.018,.097,0xc73c24);
      barrel(t,.055,.05,.066-.041*i,.019,.018,brass);
    }
    block(0,.075,-.725,.013,.03,.028,0x1ff8d19);
    block(0,.056,.101,.074,.018,.04,black);
  } else {
    block(0,0,0,.074,.115,.325,carbon);
    block(0,.009,-.009,.081,.067,.305,color);
    block(0,-.038,.239,.062,.088,.19,steel);
    block(0,-.042,.322,.081,.143,.053,carbon);
    const mag=frame(t,0,-.135,-.101,0,.21);
    box(mag,0,0,0,.056,.203,.096,carbon);
    box(mag,0,-.032,0,.059,.039,.098,0xa87947);
    const rail=sniper?.35:.251;
    block(0,0,-.162-rail/2,.062,.085,rail,color);
    pipe(.016,-.15,length-.15,.017,black);
    pipe(.016,-length+.082,.081,.024,carbon);
    block(0,.051,-.115,.054,.02,.52,carbon);
    if(detail) {
      for(let i=0;i<24;i++)block(0,.064,.136-i*.021,.043,.01,.012,steel);
      for(let i=0;i<8;i++)block(0,0,-.208-i*.026,.065,.028,.015,black);
      for(const s of [-1,1]){
        block(.042*s,.011,.006,.011,.021,.108,carbon);
        block(.048*s,.011,-.025,.012,.016,.039,brass);
        block(.04*s,-.013,.065,.009,.006,.058,0xb8c1b7);
      }
      block(0,.033,.146,.115,.019,.028,steel);
      for(let i=0;i<4;i++)block(0,.016,-length+.02+i*.014,.049,.009,.006,0x536270);
    }
    block(0,.078,.023,.067,.031,.108,black);
    if(sniper) {
      pipe(.126,.14,.315,.048,black);
      pipe(.126,.17,.068,.053,steel);
      pipe(.126,-.12,.118,.069,carbon);
      barrel(t,0,.184,.012,.031,.037,black);
    } else {
      for(const a of [-1,1])block(a*.041,.124,.028,.012,.086,.052,steel);
      block(0,.17,.028,.092,.012,.052,steel);
      block(0,.083,-.36,.012,.05,.016,black);
      if(detail) {
        block(0,.086,.062,.042,.007,.016,0x1ff9d23);
        for(const a of [-1,1])block(a*.042,.12,.056,.01,.071,.006,carbon);
      }
    }
  }
  return point(t,0,.015,-length);
}
function grenadeModel(t){
  stone(t,0,0,0,.102,.143,.102,0x617641,8);
  barrel(t,0,.025,0,.1,.028,brass);
  barrel(t,0,.124,0,.056,.08,iron);
  box(t,.04,.177,0,.18,.033,.062,carbon);
  box(t,.118,.069,0,.026,.205,.055,steel);
}
function lootCase(l){
  const t=frame(world,l.x,0,l.z);
  box(t,0,.18,0,1.42,.31,.72,0x253a3c);
  box(t,0,.35,0,1.46,.085,.76,0x516458);
  const tape=0x1ffbf2b;
  for(const s of [-1,1]){
    box(t,s*.54,.213,0,.102,.377,.77,tape);
    box(t,0,.22,s*.369,.36,.1,.025,black);
    box(t,0,.21,s*.387,.26,.048,.02,tape);
  }
  if(l.kind==='grenade'){
    for(const s of [-1,1])grenadeModel(frame(t,s*.18,.54,0));
  }else weapon(frame(t,.19,l.kind==='rifle'?.64:.56,0,-TAU/4),l.kind);
}
function renderGrenade(g){
  const t=frame(world,...g.pos);
  if(!g.exploded){
    grenadeModel(t);
    stone(t,0,.19,0,.056,.056,.056,0x1ff4718);
    return;
  }
  const age=clamp(-g.fuse/.4,0,1),r=.22+age*2.9;
  for(let i=0;i<11;i++){
    const a=i*2.4,s=(.33+.7*(i%3))*(1-age*.75);
    stone(t,r*cos(a),r*(.12+i*.13),r*sin(a),s,s*1.2,s,age>.4?ash:i%2?0x1ff9b19:0x1fff2b6,6);
  }
}
function burst(t,pos,scale) {
  const p=frame(t,...pos);
  for(let j=0;j<7;j++) {
    const a=j*TAU/7,s=(j%2?.06:.105)*scale;
    face(point(p,-.018,0,0),point(p,.018,.02,0),point(p,cos(a)*s,sin(a)*s,-.1*scale),0x1ffb520);
    face(point(p,0,.02,0),point(p,0,-.02,0),point(p,cos(a)*s*.6,sin(a)*s*.6,-.12*scale),0x1fffad2);
  }
}

function rose(t,time) {
  const p=(x,y,z)=>point(t,x,y,z);
  tube(p(0,-.18,0),p(0,.215,0),.007,.006,0x23502b,5);
  for(const s of [-1,1]) {
    const y=s*.053;
    face(p(0,y,0),p(.06*s,y+.084,.01),p(.138*s,y+.105,0),0x469438,p(.067*s,y+.023,-.018),true);
  }
  for(let i=0;i<12;i++) {
    const a=frame(t,0,.255,0,time*.2+i*2.4,0,-.12-i*.036);
    stone(a,.015+i*.005,0,0,.027,.064,.05,i%2?0xee1433:0xb10c2e,6);
  }
}

// Pose in local space. Hero models get extra seams, webbing and equipment.
function soldier(t,role,phase,stride,clock,pose='fight',flash=false) {
  const wella=role==='Wella',ally=role==='Ron',elite=role==='elite';
  const hero=pose!=='fight', ending=pose==='rose';
  const shirt=wella?0x214548:ally?0x145960:elite?0x291f2c:0x563d36;
  const gear=wella?0x474f3e:ally?0x305445:elite?0x343140:0x4a3530;
  const trim=wella?0xd12c19:ally?0x12e1a4:0xdf2614;
  const skin=0xb37250, dark=0x201b22;
  const swing=sin(phase)*stride;
  const up=abs(swing)*.048+.008*sin(clock*2.3);
  for(const s of [-1,1]){
    const hip=point(t,.124*s,.91+up,0);
    const knee=point(t,.138*s,.54+.086*Math.max(swing*s,0),-.055-.21*s*swing);
    const foot=point(t,.174*s,.157+.145*Math.max(swing*s,0),s*.087-.37*s*swing);
    tube(hip,knee,.145,.104,gear,8);
    tube(knee,foot,.114,.078,gear,7);
    const f=frame(t,s*.174,foot[1]-t[0][1],s*.087-.37*s*swing);
    box(f,0,-.075,-.048,.197,.14,.328,carbon);
    box(f,0,-.13,-.048,.2,.045,.339,black);
    barrel(f,0,.032,0,.11,.196,carbon);
    stone(between(foot,knee),0,.16,-.065,.114,.137,.073,steel,5);
    const thigh=between(knee,hip);
    box(thigh,s*.1,0,0,.116,.194,.22,gear);
    if(hero) {
      box(thigh,s*.12,.045,0,.096,.072,.234,strap);
      box(thigh,s*.131,.016,0,.082,.05,.08,black);
    }
  }
  const b=frame(t,0,up,0,swing*.1,-.046);
  const q=(x,y,z)=>point(b,x,y,z);
  barrel(b,0,.957,0,.217,.185,gear);
  tube(q(0,1,0),q(0,1.416,0),.186,.259,shirt,8);
  box(b,0,1.254,0,wella?.416:.485,.392,.34,gear);
  box(b,0,1.285,-.16,.41,.306,.091,carbon);
  box(b,0,.992,0,.456,.089,.359,strap);
  box(b,0,.99,-.191,.09,.073,.04,steel);
  for(let i=-1;i<=1;i++){
    box(b,.12*i,1.154,-.209,.103,.15,.085,gear);
    if(hero)box(b,.12*i,1.192,-.249,.107,.051,.023,0x686445);
  }
  for(const s of [-1,1]){
    box(b,s*.173,1.345,0,.077,.255,.397,strap);
    box(b,s*.218,.987,.008,.104,.148,.154,carbon);
    if(hero)box(b,s*.218,1.026,.008,.113,.043,.166,gear);
  }
  if(!ending) {
    box(b,0,1.262,.226,.441,.492,.246,0x303c32);
    box(b,0,1.28,.283,.477,.415,.207,gear);
    box(b,0,1.207,.389,.378,.209,.083,0x59604a);
    for(const s of [-1,1]) {
      box(b,s*.134,1.295,.4,.044,.392,.078,0x2d3028);
      box(b,s*.134,1.269,.447,.06,.066,.026,carbon);
    }
    if(hero) {
      for(let k=0;k<4;k++)box(b,0,1.117+.043*k,.43,.205,.026,.025,0x404837);
      box(b,0,1.4,.403,.143,.09,.032,0x202e2a);
      for(const a of [-1,1])box(b,0,1.4,.423,a>0?.032:.09,a>0?.079:.029,.012,0xe0cb93);
      tube(q(-.262,1.036,.289),q(.262,1.036,.289),.096,.096,0x797153,9);
      for(const s of [-1,1])tube(q(.121*s,1.036,.289),q(.172*s,1.036,.289),.102,.102,strap,9);
      box(b,.227,1.39,.282,.108,.26,.137,black);
      tube(q(.245,1.5,.29),q(.285,1.853,.34),.009,.005,black);
      barrel(b,-.26,1.259,.227,.069,.229,0x686345);
      barrel(b,-.26,1.388,.227,.055,.06,black);
    }
  }
  // Face, headset and helmet.
  const head=frame(b,0,1.667,0,ending?(wella?.2:-.2):.03*sin(clock),hero?.035:0);
  stone(head,0,0,-.015,.162,.208,.168,wella||ally?skin:0x2b2522,9);
  if(!ending) {
    box(head,0,-.053,-.155,.241,.154,.094,wella?0x403b32:carbon);
    box(head,0,.025,-.167,.287,.092,.071,black);
    box(head,0,.03,-.207,.249,.06,.016,ally?0x1596a4:wella?0xe18420:0x1ff300b);
    for(const s of [-1,1])box(head,s*.15,.026,0,.05,.067,.351,black);
  } else {
    for(const s of [-1,1]){
      box(head,.063*s,.002,-.17,.026,.025,.013,dark);
      box(head,.064*s,.034,-.163,.049,.011,.018,dark);
      beam(point(head,0,-.081,-.169),point(head,s*.041,-.067,-.162),.012,.011,0x5c241e);
    }
    stone(head,0,-.025,-.177,.021,.031,.017,skin,5);
  }
  if(wella) {
    stone(head,0,.038,.063,.175,.182,.156,dark,9);
    const hair=frame(head,0,-.02,.142,0,-.2);
    stone(hair,0,0,.072,.103,.091,.119,dark);
    tube(point(hair,0,0,.106),point(hair,0,-.19,.174),.062,.092,0x271923,8);
    tube(point(hair,0,-.19,.174),point(hair,.055,-.34,.21),.092,.04,dark,7);
    barrel(hair,0,-.044,.131,.071,.037,trim);
    if(ending) for(const s of [-1,1])stone(head,s*.149,-.077,.03,.047,.201,.1,dark);
  }
  if(!ending) {
    stone(head,0,.126,.006,.208,.167,.221,elite?0x282634:gear,10);
    barrel(head,0,.084,0,.215,.048,carbon,12);
    box(head,0,.09,-.178,.33,.035,.16,gear);
    for (const s of [-1,1]) {
      box(head,.179*s,-.005,0,.069,.161,.123,carbon);
      if(hero){
        box(head,.217*s,-.002,0,.028,.108,.079,0x444c3f);
        box(head,.182*s,.132,0,.055,.072,.246,black);
        for(let k=0;k<4;k++)box(head,s*.212,.14,-.068+.042*k,.012,.026,.024,steel);
        box(head,.158*s,.188,.021,.05,.026,.142,0x656548);
      }
    }
    box(head,0,.162,-.199,.128,.114,.046,carbon);
  } else {
    stone(head,0,.115,.013,.182,.143,.18,dark,9);
  }
  barrel(b,0,1.496,0,.202,.107,trim,9);
  barrel(b,0,1.539,0,.167,.079,trim,9);
  if(wella && !ending) {
    for(let j=0;j<2;j++) {
      let a=q(-.091,1.58,.13),c=q(-.091,1.481,.14);
      for(let i=1;i<=8;i++) {
        const f=i/8;
        const y=1.576+(.12*sin(5*f-clock*2+j)-j*.21-.03)*f;
        const d=q(-.09-f*.105,y,.14+f*(.95-j*.18));
        const e=q(-.09-f*.098,y-.11+.05*f,.16+f*(.95-j*.18));
        face(a,d,e,j?0x9d1c17:trim,c,true);
        a=d;c=e;
      }
    }
  }
  for(const s of [-1,1]) {
    const shoulder=q(s*.249,1.394,.019);
    const elbow=ending?q(s*.304,1.134,-.081):q(s*.35,1.132,s<0?-.209:-.006);
    const hand=ending?q(s*.22,ally&&s>0?1.24:.922,ally&&s>0?-.464:-.134):
      q(.106,1.233+(hero?-.125:0),s<0?-.591:-.267);
    tube(shoulder,elbow,.113,.086,shirt);
    const arm=between(elbow,shoulder);
    barrel(arm,0,.002,0,.108,.082,trim);
    stone(b,s*.246,1.374,0,.123,.119,.151,gear,6);
    tube(elbow,hand,.087,.061,shirt,7);
    const wrist=between(elbow,hand);
    barrel(wrist,0,hypot(...sub(hand,elbow))*.33,0,.075,.056,strap);
    tube(hand,add(hand,[0,.078,0]),.071,.069,carbon,7);
    if(ending && ally && s>0)rose(frame(world,...hand,.1,.13),clock);
  }
  if(!ending) {
    const rifle=frame(b,.106,hero?1.224:1.349,-.314,0,hero?-.255:0);
    const muzzle=weapon(rifle,ally||elite?'sniper':'rifle',hero);
    if(flash)burst(world,muzzle,1.7);
  }
}

function chopper(t,clock) {
  const paint=0x313b40;
  stone(t,0,0,0,1.26,1.27,2.41,paint,8);
  stone(t,0,.12,-1.51,1.13,1.03,1.47,0x1e2f39,8);
  box(t,0,1.08,.53,1.76,.62,2.57,paint);
  tube(point(t,0,0,1),point(t,0,.81,7.6),.81,.22,paint);
  box(frame(t,0,1.36,7.42,0,.4),0,0,0,.18,2.51,1,paint);
  box(t,0,.87,6.35,3.55,.1,.62,paint);
  for(const s of [-1,1]) {
    box(t,s*1.25,0,.25,.08,1.82,1.75,paint);
    box(t,s*1.3,.31,.17,.058,.71,1.4,black);
    box(t,s*1.26,-1.48,0,.126,.126,4.16,paint);
    for(const k of [-1,1])beam(point(t,s*.54,-.52,k),point(t,s*1.26,-1.48,k),.125,.125,paint);
  }
  barrel(t,0,1.61,0,.14,.84,paint);
  for(let i=0;i<2;i++){
    box(frame(t,0,1.995,0,clock*9+i*TAU/4),0,0,0,13,.07,.32,paint);
    box(frame(t,.27,1.3,7.52,0,clock*14+i*TAU/4),0,0,0,.09,2.94,.18,paint);
  }
  box(t,0,2.47,7.86,.19,.18,.22,0x1ff3320);
}

function airdrop(d){
  const age=d.age,red=0x1fa3a26,ivory=0x1fff1cc;
  if(age<8){
    const plane=frame(world,d.x+(age-4)*18,19,d.z,TAU/4);
    stone(plane,0,0,-1,1.37,1.4,6.6,0x53635d,10);
    stone(plane,0,.47,-5.1,.98,.64,1.69,carbon);
    box(plane,0,.74,0,16,.32,2.7,0x59695f);
    box(plane,0,1.5,4.85,.26,3.41,1.9,iron);
    box(plane,0,1.88,4.55,6.1,.19,1.3,0x59695f);
    for(const s of [-1,1]){
      box(plane,s*7,.77,0,.74,.34,2.73,red);
      for(const k of [2.5,5.1]){
        tube(point(plane,s*k,.25,-1.81),point(plane,s*k,.25,.96),.55,.42,iron,9);
        box(frame(plane,s*k,.25,-1.9,0,0,reduced?.45:age*12),0,0,0,.16,2.9,.08,carbon);
      }
    }
  }
  if(age<4)return;
  const t=frame(world,d.x,d.y,d.z);
  box(t,0,.58,0,1.63,1.14,1.63,0x23485b);
  box(t,0,1.17,0,1.72,.22,1.72,red);
  for(const s of [-1,1]){
    box(t,.58*s,.66,0,.12,1.32,1.74,brass);
    box(t,0,.66,.58*s,1.74,1.32,.12,brass);
  }
  for(let i=0;i<4;i++){
    const a=frame(t,0,.56,0,i*TAU/4);
    box(a,0,0,.83,.19,.62,.02,ivory);
    box(a,0,0,.83,.62,.19,.02,ivory);
  }
  if(d.y>0){
    const tilt=reduced?0:sin(age*1.9)*.1;
    const canopy=frame(t,0,1.2,0,0,0,tilt);
    const p=(i,r,h)=>point(canopy,r*cos(i*TAU/16),h,r*sin(i*TAU/16));
    for(let i=0;i<16;i++){
      const col=i%2?red:ivory;
      const a=p(i,3.25,4.05),b=p(i+1,3.25,4.05),u=p(i,2.35,5.45),v=p(i+1,2.35,5.45);
      face(a,b,v,col,u,true);face(u,v,p(i,0,6.05),col,null,true);
      if(i%2)beam(p(i,.65,0),a,.033,.033,ivory);
    }
  }else{
    for(let i=0;i<11;i++){
      const f=((reduced?0:age*.32)+i/11)%1,r=.24+f*.72;
      stone(t,.68+f*1.6+sin(i*7)*.29,1.3+f*5.8,.17*cos(i),r,r*1.38,r,i%2?0xd52428:0xf53121,6);
    }
  }
}
