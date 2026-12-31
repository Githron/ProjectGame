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
  const t=frame(world,l.x,l.y||0,l.z);
  box(t,0,.18,0,1.42,.31,.72,0x253a3c);
  box(t,0,.35,0,1.46,.085,.76,0x516458);
  const tape=0x1ffbf2b;
  for(const s of [-1,1]){
    box(t,s*.54,.213,0,.102,.377,.77,tape);
    box(t,0,.22,s*.369,.36,.1,.025,black);
    box(t,0,.21,s*.387,.26,.048,.02,tape);
  }
  if(l.kind==='medkit'){
    box(t,0,.62,0,.7,.45,.38,0x176451);
    box(t,0,.875,0,.25,.08,.12,iron);
    for(const s of [-1,1]){
      box(t,0,.62,s*.195,.31,.1,.02,0x1faffef);
      box(t,0,.62,s*.195,.1,.31,.02,0x1faffef);
    }
  }else if(l.kind==='grenade'){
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

// Pose in local space. Hero models get extra seams, webbing and equipment.
function soldier(t,role,phase,stride,clock,pose='fight',flash=false) {
  const wella=role==='Wella',ally=role==='Ron',elite=role==='elite';
  const hero=pose!=='fight', ending=pose==='team';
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
    const bump=ending&&(wella?s>0:s<0);
    const hand=ending?(bump?q(s*.11,1.24,-.56):q(s*.22,.922,-.134)):
      q(.106,1.233+(hero?-.125:0),s<0?-.591:-.267);
    tube(shoulder,elbow,.113,.086,shirt);
    const arm=between(elbow,shoulder);
    barrel(arm,0,.002,0,.108,.082,trim);
    stone(b,s*.246,1.374,0,.123,.119,.151,gear,6);
    tube(elbow,hand,.087,.061,shirt,7);
    const wrist=between(elbow,hand);
    barrel(wrist,0,hypot(...sub(hand,elbow))*.33,0,.075,.056,strap);
    tube(hand,add(hand,[0,.078,0]),.071,.069,carbon,7);
  }
  if(!ending) {
    const rifle=frame(b,.106,hero?1.224:1.349,-.314,0,hero?-.255:0);
    const muzzle=weapon(rifle,ally||elite?'sniper':'rifle',hero);
    if(flash)burst(world,muzzle,1.7);
  }
}

function petModel(t,kind,phase,stride,time,look=0){
  const cat=kind==='cat',terrier=kind==='terrier',spotted=kind==='spotted';
  const coat=spotted?0xfff6de:0x17191f,shade=spotted?0xe8dac1:0x0b1019,brown=0x954421;
  const h=cat?.24:terrier?.32:.47,w=cat?.105:terrier?.138:.16,l=cat?.218:terrier?.26:.36;
  const swing=sin(phase*2.5)*stride,up=abs(swing)*.036;
  const b=frame(t,0,h+up,0),q=(x,y,z)=>point(b,x,y,z);
  stone(b,0,0,0,w,w*1.15,l*1.44,coat,8);
  stone(b,0,.022,-l*.72,w*1.02,w*1.24,w*1.26,coat);
  if(spotted){
    stone(b,-.062,.062,.14,.126,.138,.174,brown);
    stone(b,.114,.024,-.15,.074,.112,.125,brown);
    stone(b,.08,.087,.044,.081,.099,.083,brown);
  }
  for(const s of [-1,1])for(const end of [-1,1]){
    const step=s*end*swing,x=s*w*.59,z=l*.83*end;
    const foot=point(t,x,.052+Math.max(0,step)*.1,z+step*h*.56);
    const knee=q(x,-h*.36,z+end*.042+step*h*.22);
    tube(q(x,.02,z),knee,w*.45,w*.3,coat,5);
    tube(knee,foot,w*.31,w*.21,shade,5);
    stone(world,foot[0],foot[1]-.018,foot[2]-.022,w*.33,.042,w*.5,coat,6);
  }
  // Upright hooked tail, short carrot tail, or the Aspins' high curl.
  const wag=(reduced?0:sin(time*(cat?3:8)+phase))*(cat?.075:.12);
  const a=q(0,.056,l),c=q(wag*.5,.17,l+.13),d=q(wag,cat?.37:.29,l+(terrier?.21:.12));
  tube(a,c,cat?.033:.055,.035,coat,6);
  tube(c,d,.036,terrier?.011:.03,coat,6);
  if(!terrier)tube(d,q(wag+.07,cat?.4:.32,l-.01),.031,.014,coat,6);
  const neck=cat?.135:terrier?.17:.205;
  tube(q(0,.032,-l*.76),q(0,neck,-l*1.16),w*.91,w*.67,coat);
  if(cat||terrier){
    const trim=cat?0x121ebaf:0x1ed3022;
    barrel(b,0,neck*.52,-l,w*1.07,.055,trim,9);
    face(q(-w,neck*.56,-l-.05),q(w,neck*.56,-l-.05),q(0,-.066,-l-w*1.22),trim,null,true);
    stone(b,0,-.02,-l-w*1.24,.026,.028,.014,0x1ffbf3a,5);
  }
  const head=frame(b,0,neck+.024,-l*1.22,look,.1+(reduced?0:.055*sin(time*2)),terrier?.09:0);
  const p=(x,y,z)=>point(head,x,y,z),r=cat?.136:terrier?.166:.154;
  stone(head,0,0,0,r,r*.94,r,coat,8);
  for(const s of [-1,1]){
    if(terrier){
      const ear=frame(head,s*.116,.062,0,0,.13,-s*.4);
      stone(ear,0,0,0,.069,.071,.074,shade,6);
      tube(point(ear,0,.02,-.016),point(ear,s*.024,-.107,-.073),.065,.012,shade,5);
      beam(p(s*.024,.069,-.134),p(s*.102,.062,-.101),.032,.031,0x42424a);
      for(let i=0;i<3;i++)tube(p(s*.108,.018,-.032+i*.043),p(s*(.168-i*.006),-.082,i*.047),.05,0,0x262933,4);
    }else{
      const tip=p(s*r*.92,r*(cat?1.48:1.73),.034);
      tube(p(s*r*.59,r*.43,0),tip,r*.52,0,spotted?brown:coat,5);
      face(p(s*r*.43,r*.61,-.052),p(s*r*.89,r*.58,-.049),p(s*r*.88,r*1.31,.006),spotted?0x743920:0x62373e,null,true);
    }
    if(spotted&&s===1)stone(head,.071,.04,-.065,.089,.107,.095,brown);
    const eye=p(s*r*.435,r*.14,-r*.84);
    stone(world,...eye,cat?.033:.027,.026,.025,cat?0x1f0d440:0x1c88635,6);
    stone(head,s*r*.435,r*.14,-r*.97,cat?.01:.019,.02,.014,0x050808,6);
    stone(head,s*r*.435-.004,r*.2,-r*1.054,.007,.007,.006,0x1ffffff,5);
    if(cat)for(const y of [-.01,.01])beam(p(.043*s,-.035,-.125),p(.157*s,-.044+y*2,-.143),.004,.004,0xa3a4ab);
  }
  const snout=cat?.128:terrier?.209:.257;
  stone(head,0,-.045,-r*.94,cat?.067:.098,cat?.047:.077,snout*.55,spotted?coat:terrier?0x494950:0x272931);
  if(terrier)for(let i=-2;i<=2;i++)tube(p(i*.031,-.066,-.177),p(i*.036,-.155+.012*abs(i),-.187),.04,0,0x44454a,5);
  if(!cat)stone(head,0,-.107,-snout+.01,.036,.056,.022,0xe86164,6);
  stone(head,0,-.018,-snout-.025,cat?.025:.051,cat?.017:.037,.031,cat?0xc1767e:0x070910,6);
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
// Front faces local -Z to match player yaw (0 = north, +PI/2 = east).
function carModel(t,steer=0,body=0xcf4c30){
  const glass=0x223c48,chrome=0xb2c5c3;
  box(t,0,.78,0,2.05,.72,4.6,body);
  box(t,0,1.4,.28,1.82,.64,2.35,glass);
  box(t,0,1.76,.28,1.74,.14,2.25,0xf1e3c4);
  box(t,0,.46,-2.31,2.08,.2,.16,chrome);
  box(t,0,.46,2.31,2.08,.2,.16,chrome);
  for(const s of [-1,1]){
    box(t,s*.68,.84,-2.31,.42,.22,.08,0x1ffdc88);
    box(t,s*.68,.84,2.31,.44,.22,.08,0x1ff3d2e);
    box(t,s*.9,.78,.28,.12,.14,2.2,chrome);
    for(const z of [-1.42,1.42]){
      const w=frame(t,s*1.02,.42,z,z<0?steer*.45:0);
      tube(point(w,-.14,0,0),point(w,.14,0,0),.41,.41,carbon,10);
      tube(point(w,s*.14,0,0),point(w,s*.16,0,0),.22,.22,chrome,8);
    }
  }
}
function trafficModel(v){
  if(v.kind==='jeep')return jeepney(v.x,v.z,0x189685,v.yaw-Math.PI/2,true);
  const t=frame(world,v.x,0,v.z,v.yaw);
  if(v.kind==='taxi'){
    carModel(t,0,0xe7e6d9);
    box(t,0,1.91,.15,.65,.2,.29,0xffc327);
    return;
  }
  box(t,.31,.86,.18,1.12,.97,1.66,0xd83c24);
  box(t,.31,1.48,.18,1.08,.56,1.6,0x243645);
  box(t,0,1.85,.14,1.9,.16,1.85,0xf1b424);
  box(t,-.55,.67,0,.38,.4,2,steel);
  box(t,-.55,1.14,0,.43,.65,.42,teal);
  stone(t,-.55,1.6,0,.22,.23,.22,0xffc327,7);
  box(t,-.55,.94,-1,.3,.25,.15,0x1ffdf87);
  for(const [x,z] of [[-.55,-.98],[-.55,.88],[.94,.44]])tube(point(t,x-.08,.36,z),point(t,x+.08,.36,z),.36,.36,carbon,8);
}
function doorModel(d,night){
  const t=frame(world,d.x,0,d.z,d.yaw),w=d.width/2,h=d.height;
  const f=reduced?1:clamp((mission.time-(d.changed??-1))/.22,0,1);
  const swing=(d.hp?1-f:f)*Math.PI;
  for(const s of [-1,1]){
    const leaf=frame(t,s*w,0,-.12,s*swing);
    box(leaf,-s*w/2,h/2,0,w,h,.16,0x35625f);
    box(leaf,-s*w/2,h*.68,0,w*.78,h*.42,.18,0x223d48);
    box(leaf,-s*.85*w,1.05,0,.11,.34,.26,0xe8b947);
  }
  if(night&&d.hp)for(const s of [-1,1])box(frame(t,0,1.2+s*.31,-.12,0,0,s*.18),0,0,0,d.width+.22,.24,.35,0xb27642);
}
function civilian(t,c,phase,stride,clock){
  const swing=sin(phase)*stride,up=abs(swing)*.04+.006*sin(clock*2+c.id);
  const panic=c.panic>0,lean=panic?-.16:-.02;
  const b=frame(t,0,up,0,swing*.08,lean);
  for(const s of [-1,1]){
    const hip=point(t,s*.12,.88+up,0),foot=point(t,s*.13,.08,s*-.28*swing);
    tube(hip,foot,.1,.068,c.pants,6);
    const arm=panic?point(b,s*.34,1.82+.08*sin(clock*14+s),-.18):
      c.wait&&c.kind==='sightsee'?point(b,s*.1,1.54,-.38):
      c.wait&&c.kind==='vendor'?point(b,s*.23,1.21+.09*sin(clock*4+s),-.37):point(b,s*.27,.86,s*.24*swing);
    tube(point(b,s*.22,1.38,0),arm,.072,.054,c.shirt,5);
  }
  box(b,0,1.16,0,.38,.52,.24,c.shirt);
  box(b,0,.86,0,.36,.12,.22,c.pants);
  const head=frame(b,0,1.59,0,panic?sin(clock*10+c.id)*.22:0);
  stone(head,0,0,0,.14,.18,.15,c.skin,6);
  stone(head,0,.09,.03,.155,.11,.155,c.hair,6);
  if(c.kind==='shop')box(b,.34,.72,-.04,.1,.32,.26,c.bag);
  else if(c.kind==='travel')box(b,0,1.2,.2,.3,.34,.14,c.bag);
  else if(c.kind==='sightsee'){
    box(head,0,.13,-.05,.18,.05,.24,c.bag);
    if(!panic&&c.wait)box(b,0,1.55,-.38,.23,.14,.04,carbon);
  }else if(c.kind==='vendor')box(b,0,1.07,-.13,.34,.5,.045,0xffe6bd);
}
function zombie(t,phase,stride,clock,variant){
  const swing=sin(phase)*stride,up=abs(swing)*.05;
  const sway=sin(clock*3+phase)*.09;
  const brute=variant==='brute',skin=0x859274,shirt=brute?0x8b3432:variant==='runner'?0xdc8133:0x3e4742,pants=0x2d2926;
  const b=frame(t,0,up,0,sway,-.26,sway*.6);
  for(const s of [-1,1]){
    tube(point(t,s*.13,.88+up,0),point(t,s*.15,.08,s*-.29*swing),.105,.072,pants,6);
    const hand=point(b,s*.2,1.28+.06*sin(clock*6+s),-.64);
    tube(point(b,s*.23,1.38,0),hand,.082,.058,s<0?shirt:skin,5);
  }
  box(b,0,1.16,0,brute?.64:.4,brute?.72:.52,brute?.42:.26,shirt);
  box(b,0,.86,0,.38,.14,.24,pants);
  const head=frame(b,0,1.6,-.04,sway*1.2,.18);
  stone(head,0,0,0,.15,.18,.16,skin,6);
  for(const s of [-1,1])box(head,s*.06,.02,-.14,.035,.025,.02,0x1ff7020);
}
