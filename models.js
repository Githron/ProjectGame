'use strict';

// Each forearm carries a fixed breech and a rotating six-barrel cluster.
function gatling(t,side,spin,size) {
  const dark=0x101a27,alloy=finish(0x566c82,mat.metal),rim=finish(0x879aaa,mat.metal),light=0x181eeff;
  const drum=(z,length,r,c,end=r,caps=false)=>tube(point(t,0,0,z),point(t,0,0,z-length),r*size,end*size,c,14,caps);
  const rotor=frame(t,0,0,0,0,0,side*spin);
  const shine=mul(sub(t[2],mul(t[1],side)),.021),edge=mul(add(t[2],mul(t[1],side)),.0035);
  drum(-.085,.68,.045,dark);
  for(let i=0;i<6;i++){
    const a=i*TAU/6,x=cos(a)*.076,y=sin(a)*.076;
    tube(point(rotor,x,y,-.09),point(rotor,x,y,-.81),.029*size,.029*size,i%2?alloy:steel,10,false);
    // Keep the reflection on the inward-facing edge as each barrel rolls past.
    const back=add(point(rotor,x,y,-.255),shine),front=add(point(rotor,x,y,-.62),shine);
    face(sub(back,edge),add(back,edge),add(front,edge),i%2?0x1acc1cf:0x175889d,sub(front,edge));
    tube(point(rotor,x,y,-.15),point(rotor,x,y,-.268),.035*size,.031*size,dark,10,false);
    tube(point(rotor,x,y,-.238),point(rotor,x,y,-.25),.036*size,.036*size,alloy,10,false);
    const lug=frame(rotor,x,y,-.69,0,0,a);
    box(lug,.049,0,0,.026,.05,.073,dark);
    box(lug,.064,0,.012,.005,.032,.029,i%3?rim:light);
  }
  // Stepped steel collars leave the long, moving section of the tubes exposed.
  for(const z of [-.07,-.62]){
    drum(z,.026,.109,dark,.121,true);
    drum(z-.026,.092,.122,dark);
    drum(z-.034,.064,.124,steel);
    drum(z-.038,.009,.125,rim);
    drum(z-.112,.017,.123,alloy,.108,true);
  }
  drum(-.753,.017,.111,brass);
  drum(-.77,.035,.116,dark,.105);
  drum(.25,.32,.161,dark,.161,true);
  drum(.09,.13,.17,steel);
  drum(-.04,.022,.17,alloy,.155);
  const block=(x,y,z,w,h,d,c)=>box(t,side*x,y,z,w,h,d,c);
  const round=(x,y,z,w,h,d,c,r=.016)=>bevelBox(t,side*x,y,z,w,h,d,c,r);
  round(0,-.107,.119,.31,.24,.36,carbon,.026);
  round(0,.142,.112,.18,.049,.31,alloy,.01);
  block(0,.17,.104,.14,.015,.284,dark);
  for(let j=0;j<5;j++)block(0,.182,-.014+j*.046,.15,.014,.024,steel);
  const plate=frame(t,-side*.12,.104,.112,0,0,side*.79);
  bevelBox(plate,0,0,0,.116,.05,.326,alloy,.012);
  box(plate,0,.027,.012,.086,.012,.264,dark);
  box(plate,0,.035,-.044,.018,.006,.105,light);
  box(plate,0,.035,.026,.018,.006,.014,light);
  for(let i=0;i<3;i++)box(plate,0,.035,.063+i*.027,.058,.006,.014,brass);
  round(-.158,-.016,.13,.07,.134,.37,steel,.014);
  block(-.198,-.02,.126,.016,.085,.316,dark);
  for(let i=0;i<5;i++)block(-.207,-.02,.007+i*.056,.014,.065,.025,alloy);
  round(-.12,-.182,.13,.26,.124,.39,finish(0x2e4157,mat.paint),.022);
  round(-.205,-.124,.146,.112,.041,.344,alloy,.01);
  block(-.21,-.1,.146,.08,.01,.311,carbon);
  block(-.21,-.094,.098,.024,.004,.17,light);
}

function suitMount(aspect){
  const x=aspect*.21;
  tube([-x,-.292,-.5],[x,-.292,-.5],.039,.039,steel,12);
  for(const s of [-1,1]){
    const t=frame(world,s*x,-.292,-.5,0,0,s*.18);
    bevelBox(t,0,0,0,.095,.106,.11,steel,.016);
    box(t,0,.051,0,.071,.014,.095,carbon);
    box(t,0,.059,0,.043,.005,.083,0x7890a4);
    for(let i=0;i<3;i++){
      const dx=-s*(.06+i*.014)*Math.min(1,aspect);
      tube(point(t,dx,0,0),point(t,dx-s*.008,0,0),.043,.043,carbon,10,false);
    }
    const wing=frame(world,s*.48*x,-.262,-.508,0,0,-s*.38);
    bevelBox(wing,0,0,0,.24*x,.056,.103,steel,.01);
    box(wing,0,.031,0,.13*x,.009,.088,carbon);
    box(wing,0,.036,-.014,.04*x,.003,.036,0x181eeff);
  }
  bevelBox(world,0,-.296,-.5,x,.105,.115,carbon,.018);
  bevelBox(world,0,-.244,-.51,.76*x,.026,.093,steel,.006);
  box(world,0,-.232,-.505,.66*x,.012,.057,carbon);
  box(world,0,-.232,-.54,.71*x,.009,.016,0x72879a);
  for(let i=-3;i<=3;i++)box(world,i*x*.087,-.225,-.515,.058*x,.004,.022,steel);
}

function weapon(t,kind,detail=false) {
  const pistol=kind==='pistol',sniper=kind==='sniper',shotgun=kind==='shotgun';
  const color=finish(sniper?0x687659:0x384349,mat.metal);
  const length=pistol?.19:sniper?.86:shotgun?.77:.59;
  const block=(x,y,z,w,h,d,c)=>box(t,x,y,z,w,h,d,c);
  const round=(x,y,z,w,h,d,c,r=.01)=>bevelBox(t,x,y,z,w,h,d,c,r);
  const pipe=(y,z,l,r,c)=>tube(point(t,0,y,z),point(t,0,y,z-l),r,r,c,12);
  const grip=frame(t,0,-.085,.048,0,-.21);
  bevelBox(grip,0,0,0,.052,.16,.073,carbon,.012);
  if(pistol) {
    round(0,0,-.044,.064,.074,.26,steel,.01);
    round(0,.033,-.044,.054,.018,.26,finish(0x252e35,mat.metal),.005);
    round(0,-.029,-.044,.067,.018,.26,0x6e523b,.005);
    for(const a of [-1,1])block(a*.019,.052,.064,.013,.022,.03,black);
    block(0,.052,-.156,.012,.024,.016,0x1ffce68);
    pipe(.01,-.17,.02,.019,black);
    if(detail){
      for(let i=0;i<8;i++)box(frame(t,0,.009,.06-i*.009,0,.18),0,0,0,.067,.047,.004,carbon);
      for(const s of [-1,1]){
        block(.019*s,.052,.0795,.006,.006,.002,0x1d5fff1);
        box(frame(t,.029*s,.039,-.044,0,0,-s*.79),0,0,0,.008,.004,.258,steel);
        block(.024*s,.042,-.044,.0015,.0015,.254,chrome);
        block(.032*s,.004,-.1,.003,.008,.093,carbon);
        block(.033*s,-.016,.017,.004,.01,.044,steel);
        for(let i=0;i<4;i++)block(.033*s,.013,-.098-i*.01,.002,.018,.005,black);
      }
      block(0,.043,-.036,.048,.004,.076,black);
      block(.006,.046,-.036,.031,.003,.059,steel);
      block(-.012,.046,-.037,.005,.003,.054,brass);
      block(0,.044,.045,.055,.007,.056,carbon);
      block(0,.004,.088,.046,.049,.006,carbon);
      block(0,.004,.092,.035,.037,.004,steel);
      for(let i=0;i<4;i++)block(0,-.01+i*.008,.095,.026,.003,.002,black);
    }
  } else if(shotgun) {
    round(0,0,0,.084,.105,.31,steel,.014);
    round(0,-.04,.235,.076,.117,.23,wood,.018);
    round(0,-.046,.352,.081,.134,.028,carbon,.008);
    pipe(.034,-.12,.65,.028,finish(0x212a32,mat.metal));
    pipe(-.031,-.12,.54,.024,steel);
    round(0,-.035,-.325,.092,.076,.244,wood,.018);
    for(let i=0;i<9;i++)block(0,-.035,-.222-.025*i,.095,.079,.012,0x4e2b1c);
    for(let i=0;i<4;i++){
      barrel(t,-.055,0,.066-.041*i,.018,.097,0xc73c24,10);
      barrel(t,-.055,.05,.066-.041*i,.019,.018,brass,10);
    }
    if(detail)for(const z of [-.21,-.46,-.66])pipe(.034,z,.023,.031,steel);
    block(0,.075,-.725,.013,.03,.028,0x1ff8d19);
    block(0,.056,.101,.074,.018,.04,black);
  } else {
    round(0,0,0,.074,.115,.325,carbon,.012);
    round(0,.009,-.009,.081,.067,.305,color,.012);
    round(0,-.038,.239,.062,.088,.19,steel,.012);
    round(0,-.042,.322,.081,.143,.053,carbon,.012);
    const mag=frame(t,0,-.135,-.101,0,.21);
    bevelBox(mag,0,0,0,.056,.203,.096,carbon,.01);
    box(mag,0,-.032,0,.059,.039,.098,0xa87947);
    const rail=sniper?.35:.251;
    round(0,0,-.162-rail/2,.062,.085,rail,color,.012);
    pipe(.016,-.15,length-.15,.017,black);
    pipe(.016,-length+.082,.081,.024,carbon);
    round(0,.051,-.115,.054,.02,.52,carbon,.006);
    if(detail) {
      for(let i=0;i<24;i++)block(0,.064,.136-i*.021,.043,.01,.012,steel);
      for(let i=0;i<8;i++)block(0,0,-.208-i*.026,.065,.028,.015,black);
      for(const s of [-1,1]){
        block(.042*s,.011,.006,.011,.021,.108,carbon);
        block(.048*s,.011,-.025,.012,.016,.039,brass);
        block(.04*s,-.013,.065,.009,.006,.058,0xb8c1b7);
        for(const z of [.061,-.122])tube(point(t,s*.04,.016,z),point(t,s*.046,.016,z),.008,.008,steel,8);
      }
      block(0,.033,.146,.115,.019,.028,steel);
      for(let i=0;i<4;i++)block(0,.016,-length+.02+i*.014,.049,.009,.006,0x536270);
    }
    block(0,.078,.023,.067,.031,.108,black);
    if(sniper) {
      pipe(.126,.14,.315,.048,black);
      pipe(.126,.17,.068,.053,steel);
      pipe(.126,-.12,.118,.069,carbon);
      barrel(t,0,.184,.012,.031,.037,black,10);
    } else {
      for(const a of [-1,1])block(a*.041,.124,.028,.012,.086,.052,steel);
      block(0,.17,.028,.092,.012,.052,steel);
      block(0,.083,-.36,.012,.05,.016,black);
      if(detail) {
        block(0,.086,.062,.042,.007,.016,0x1ff9d23);
        for(const a of [-1,1]){
          box(frame(t,a*.031,.16,.028,0,0,a*.78),0,0,0,.03,.009,.05,steel);
          block(a*.042,.12,.056,.01,.071,.006,carbon);
          block(a*.042,.138,.06,.006,.011,.004,0x1e6dfb0);
          block(a*.047,.1,.027,.017,.036,.044,carbon);
          tube(point(t,a*.054,.1,.027),point(t,a*.059,.1,.027),.012,.012,steel,8);
        }
        block(0,.171,.057,.095,.009,.008,0x607077);
        block(0,.106,-.35,.008,.009,.005,0x1ff9954);
      }
    }
  }
  return point(t,0,.015,-length);
}
function grenadeModel(t){
  loft(t,[
    [-.142,0,0],
    [-.106,.078,.078],
    [-.035,.102,.102],
    [.042,.1,.1],
    [.104,.068,.068],
    [.13,0,0]
  ],0x617641,10,false);
  barrel(t,0,.025,0,.104,.026,brass,12);
  barrel(t,0,.124,0,.056,.08,iron,10);
  bevelBox(t,.04,.177,0,.18,.033,.062,carbon,.008);
  bevelBox(t,.118,.069,0,.026,.205,.055,steel,.008);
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

// At long range keep the moving silhouette, team markings and flash, matching soldier() proportions.
function distantSoldier(t,e){
  const ally=e.role==='Ron',elite=e.role==='elite';
  const suit=ally?0x305445:elite?0x343140:0x4a3530;
  const trim=ally?0x12e1a4:0xdf2614;
  const swing=sin(e.phase)*e.stride;
  for(const s of [-1,1]){
    const hip=point(t,s*.106,.91,0),foot=point(t,s*.13,.04,s*.06-s*swing*.34);
    tube(hip,foot,.108,.072,suit,6,false);
    tube(point(t,s*.22,1.38,0),point(t,.106,1.22,-.34),.075,.055,suit,5,false);
  }
  loft(t,[[.87,.155,.105],[1.03,.145,.098],[1.29,.195,.122,-.01],[1.42,.185,.102]],suit,8);
  barrel(t,0,1.49,0,.11,.08,trim,6);
  dome(t,0,1.69,0,.13,.155,.142,carbon,8,3,true);
  dome(t,0,1.76,.01,.155,.135,.168,elite?0x282634:suit,8,3,false);
  box(t,0,1.69,-.165,.205,.058,.032,ally?0x1596a4:0x1ff300b);
  box(t,.106,1.34,-.53,.075,.11,.78,carbon);
  if(e.flash)burst(t,[.106,1.34,-.95],1.7);
}
function soldier(t,role,phase,stride,clock,pose='fight',flash=false,nearby=false) {
  const wella=role==='Wella',ally=role==='Ron',elite=role==='elite';
  const hero=pose!=='fight', ending=pose==='team';
  const detail=nearby||hero;
  const shirt=finish(wella?0x214548:ally?0x145960:elite?0x332936:0x63493b,mat.fabric);
  const gear=finish(wella?0x555f45:ally?0x38604e:elite?0x484858:0x685445,mat.fabric);
  const trim=wella?0xd12c19:ally?0x12e1a4:0xdf2614;
  const skin=0xb37250, dark=0x201b22;
  const swing=sin(phase)*stride;
  const up=abs(swing)*.048+.008*sin(clock*2.3);
  const wScale=wella?.88:1;
  // Legs: realistic stance width, rounded knee caps, and sculpted tactical boots.
  for(const s of [-1,1]){
    const hip=point(t,.106*s*wScale,.92+up,0);
    const knee=point(t,.115*s*wScale,.52+.086*Math.max(swing*s,0),-.045-.2*s*swing);
    const foot=point(t,.135*s*wScale,.135+.14*Math.max(swing*s,0),s*.075-.34*s*swing);
    tube(hip,knee,.124*wScale,.086*wScale,gear,8,false);
    tube(knee,foot,.091*wScale,.068,gear,8,false);
    dome(world,...knee,.088*wScale,.092,.091,gear,8,3,true);
    const f=frame(t,s*.135*wScale,foot[1]-t[0][1],s*.075-.34*s*swing);
    bevelBox(f,0,-.066,-.042,.138,.102,.242,carbon,.026);
    box(f,0,-.116,-.048,.148,.038,.276,black);
    dome(f,0,-.074,-.142,.068,.049,.072,carbon,8,3,true);
    tube(point(f,0,-.028,0),point(f,0,.09,0),.074,.078,carbon,8,false);
    dome(between(foot,knee),0,.13,-.061,.078,.098,.055,steel,7,3,true);
    const thigh=between(knee,hip);
    box(thigh,s*.086*wScale,0,0,.082,.166,.176,gear);
    if(detail) {
      box(thigh,s*.1*wScale,.036,0,.076,.056,.188,strap);
      box(thigh,s*.108*wScale,.012,0,.066,.042,.072,black);
    }
  }
  const b=frame(t,0,up,0,swing*.1,-.046);
  const q=(x,y,z)=>point(b,x,y,z);
  // Anatomical torso: elliptical pelvis -> tapered waist -> broad chest -> trapezius shelf.
  loft(b,[
    [.85,.148*wScale,.095],
    [.92,.17*wScale,.114],
    [1.03,.151*wScale,.1],
    [1.17,.178*wScale,.116,-.008],
    [1.33,.212*wScale,.126,-.014],
    [1.425,.202*wScale,.105],
    [1.46,.088,.076]
  ],shirt,10,false);
  // Contoured plate carrier (snug front/rear depth instead of a deep block).
  bevelBox(b,0,1.255,-.006,.378*wScale,.335,.258,gear,.042);
  bevelBox(b,0,1.272,-.122,.32*wScale,.275,.074,carbon,.024);
  bevelBox(b,0,.972,0,.36*wScale,.078,.256,strap,.022);
  box(b,0,.971,-.138,.082,.064,.034,steel);
  for(let i=-1;i<=1;i++){
    box(b,.098*i*wScale,1.158,-.156,.084,.128,.068,gear);
    if(detail){
      box(b,.098*i*wScale,1.192,-.182,.088,.044,.02,0x77724f);
      box(b,.098*i*wScale,1.16,-.194,.024,.068,.014,strap);
    }
  }
  for(const s of [-1,1]){
    box(b,s*.14*wScale,1.345,-.006,.068,.235,.286,strap);
    box(b,s*.186*wScale,.967,.006,.084,.128,.126,carbon);
    if(detail){
      box(b,s*.186*wScale,.998,.006,.092,.038,.138,gear);
      box(b,s*.14*wScale,1.385,-.146,.072,.054,.024,steel);
      box(b,s*.14*wScale,1.385,-.16,.044,.028,.012,strap);
    }
  }
  if(!ending) {
    bevelBox(b,0,1.258,.18,.362*wScale,.445,.198,0x303c32,.04);
    bevelBox(b,0,1.272,.226,.388*wScale,.375,.168,gear,.034);
    box(b,0,1.202,.306,.305*wScale,.185,.072,0x59604a);
    for(const s of [-1,1]) {
      box(b,s*.11*wScale,1.288,.318,.04,.34,.064,0x2d3028);
      box(b,s*.11*wScale,1.264,.354,.054,.056,.024,carbon);
    }
    if(detail) {
      for(let k=0;k<4;k++)box(b,0,1.12+.04*k,.34,.175,.022,.022,0x404837);
      box(b,0,1.388,.32,.128,.082,.028,0x202e2a);
      for(const a of [-1,1])box(b,0,1.388,.337,a>0?.028:.08,a>0?.07:.026,.011,0xe0cb93);
      tube(q(-.215*wScale,1.038,.235),q(.215*wScale,1.038,.235),.086,.086,0x797153,9,true);
      for(const s of [-1,1])tube(q(.102*s*wScale,1.038,.235),q(.146*s*wScale,1.038,.235),.091,.091,strap,9,false);
      box(b,.19*wScale,1.38,.224,.094,.23,.122,black);
      tube(q(.206*wScale,1.48,.23),q(.238*wScale,1.81,.275),.008,.004,black,6,false);
      barrel(b,-.21*wScale,1.258,.182,.06,.206,0x686345,10);
      barrel(b,-.21*wScale,1.375,.182,.048,.052,black,10);
    }
  }
  // Neck and scarf collar scaled cleanly to human proportions.
  tube(q(0,1.41,0),q(0,1.59,0),.074,.064,wella||ally?skin:dark,8,false);
  loft(b,[[1.43,.142*wScale,.115],[1.495,.134*wScale,.108],[1.545,.098*wScale,.088]],trim,10,false);
  // Sculpted head with tapered jaw, cheekbones, rounded cranium, headset and ballistic dome helmet.
  const head=frame(b,0,1.682,0,ending?(wella?.2:-.2):.03*sin(clock),hero?.035:0);
  loft(head,[
    [-.145,.022,.026,-.036],
    [-.112,.064,.076,-.03],
    [-.052,.098,.116,-.012],
    [.018,.118,.134,0],
    [.086,.116,.134,.008],
    [.134,.076,.09,.008],
    [.158,0,0,.006]
  ],wella||ally?skin:0x2b2522,10,false);
  if(!ending) {
    // Lower face mask / tactical goggles.
    loft(head,[
      [-.142,.048,.058,-.05],
      [-.094,.094,.096,-.042],
      [-.028,.112,.11,-.026]
    ],wella?0x403b32:carbon,10,false);
    bevelBox(head,0,.028,-.126,.226,.078,.062,black,.016);
    if(detail){
      for(const s of [-1,1]){
        box(head,s*.054,.031,-.158,.092,.054,.018,ally?0x1596a4:wella?0xe18420:0x1ff300b);
        box(head,s*.054,.044,-.169,.072,.009,.006,ally?0x1acf6ff:0x1ff9b54);
      }
      for(let k=-2;k<=2;k++)box(head,.023*k,-.056,-.162,.01,.052,.008,0x49504f);
    }else box(head,0,.031,-.158,.196,.048,.015,ally?0x1596a4:0x1ff300b);
    for(const s of [-1,1])box(head,s*.124,.028,0,.034,.048,.274,black);
  } else {
    for(const s of [-1,1]){
      dome(head,.046*s,.008,-.128,.017,.015,.011,dark,6,3,true);
      box(head,.047*s,.038,-.126,.041,.009,.014,dark);
      beam(point(head,0,-.071,-.128),point(head,s*.033,-.059,-.12),.01,.009,0x5c241e);
      dome(head,s*.114,-.008,.01,.018,.032,.024,skin,6,2,true);
    }
    dome(head,0,-.02,-.138,.016,.026,.019,skin,6,3,true);
  }
  if(wella) {
    dome(head,0,.038,.044,.128,.134,.12,dark,10,4,true);
    const hair=frame(head,0,-.016,.116,0,-.2);
    dome(hair,0,0,.056,.078,.07,.09,dark,8,3,true);
    tube(point(hair,0,0,.082),point(hair,0,-.19,.152),.052,.078,0x271923,8,false);
    tube(point(hair,0,-.19,.152),point(hair,.048,-.33,.186),.078,.026,dark,8,false);
    barrel(hair,0,-.038,.104,.059,.032,trim,10);
    if(ending) for(const s of [-1,1])dome(head,s*.112,-.072,.022,.034,.152,.076,dark,8,3,true);
  }
  if(!ending) {
    const helmCol=elite?0x282634:gear;
    loft(head,[
      [.034,.148,.168,.034],
      [.072,.152,.168,.014],
      [.102,.149,.162,.004]
    ],helmCol,12,false);
    dome(head,0,.1,.004,.149,.144,.162,helmCol,12,4,false);
    barrel(head,0,.076,.004,.154,.032,carbon,12);
    bevelBox(head,0,.088,-.14,.25,.028,.108,gear,.008);
    for (const s of [-1,1]) {
      dome(head,.146*s,-.006,.008,.042,.074,.064,carbon,8,3,true);
      if(detail){
        dome(head,.174*s,-.004,.008,.02,.05,.044,0x444c3f,8,2,true);
        box(head,.148*s,.112,0,.042,.054,.198,black);
        for(let k=0;k<4;k++)box(head,s*.172,.118,-.056+.036*k,.01,.022,.02,steel);
        box(head,.13*s,.166,.018,.04,.022,.118,0x656548);
      }
    }
    box(head,0,.138,-.158,.106,.094,.04,carbon);
  } else {
    dome(head,0,.088,.012,.132,.114,.142,dark,10,4,false);
  }
  if(wella && !ending) {
    for(let j=0;j<2;j++) {
      let a=q(-.075,1.535,.105),c=q(-.075,1.45,.115);
      for(let i=1;i<=8;i++) {
        const f=i/8;
        const y=1.535+(.11*sin(5*f-clock*2+j)-j*.19-.03)*f;
        const d=q(-.075-f*.098,y,.12+f*(.92-j*.18));
        const e=q(-.075-f*.092,y-.098+.045*f,.135+f*(.92-j*.18));
        face(a,d,e,j?0x9d1c17:trim,c,true);
        a=d;c=e;
      }
    }
  }
  // Arms: rounded deltoid shoulders, tapered joints without inner caps, rounded gloves.
  for(const s of [-1,1]) {
    const shoulder=q(s*.222*wScale,1.385,.012);
    const elbow=ending?q(s*.274*wScale,1.132,-.078):q(s*.31*wScale,1.135,s<0?-.206:-.008);
    const bump=ending&&(wella?s>0:s<0);
    const hand=ending?(bump?q(s*.11,1.24,-.56):q(s*.22,.922,-.134)):
      q(.106,1.233+(hero?-.125:0),s<0?-.591:-.267);
    tube(shoulder,elbow,.088*wScale,.069*wScale,shirt,8,false);
    const arm=between(elbow,shoulder);
    barrel(arm,0,.002,0,.086*wScale,.068,trim,8);
    dome(b,s*.215*wScale,1.372,0,.095*wScale,.092,.106,gear,8,3,true);
    dome(world,...elbow,.068*wScale,.068,.068,shirt,7,3,true);
    tube(elbow,hand,.068*wScale,.052,shirt,8,false);
    const wrist=between(elbow,hand);
    barrel(wrist,0,hypot(...sub(hand,elbow))*.33,0,.064,.048,strap,8);
    dome(world,hand[0],hand[1]+.026,hand[2],.054,.064,.06,carbon,8,3,true);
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
  // Smooth organic torso lofted from rump to chest (+Y maps to -Z forward).
  loft(frame(b,0,0,0,0,-Math.PI/2),[
    [-l*1.38,0,0],
    [-l*1.02,w*.9,w*1.02],
    [-l*.28,w*.84,w*.94,-.008],
    [l*.38,w*.96,w*1.1],
    [l*.9,w*.98,w*1.18,.018],
    [l*1.28,0,0,.028]
  ],coat,10,false);
  if(spotted){
    dome(b,-.06,.058,.13,.11,.118,.154,brown,8,3,true);
    dome(b,.108,.024,-.14,.068,.098,.112,brown,8,3,true);
    dome(b,.074,.082,.042,.072,.088,.076,brown,8,3,true);
  }
  for(const s of [-1,1])for(const end of [-1,1]){
    const step=s*end*swing,x=s*w*.59,z=l*.83*end;
    const foot=point(t,x,.052+Math.max(0,step)*.1,z+step*h*.56);
    const knee=q(x,-h*.36,z+end*.042+step*h*.22);
    tube(q(x,.02,z),knee,w*.45,w*.3,coat,6,false);
    dome(world,...knee,w*.3,w*.31,w*.3,coat,6,2,true);
    tube(knee,foot,w*.3,w*.21,shade,6,false);
    dome(world,foot[0],foot[1]-.018,foot[2]-.022,w*.33,.042,w*.5,coat,7,2,true);
  }
  // Upright hooked tail, short carrot tail, or the Aspins' high curl.
  const wag=(reduced?0:sin(time*(cat?3:8)+phase))*(cat?.075:.12);
  const a=q(0,.056,l),c=q(wag*.5,.17,l+.13),d=q(wag,cat?.37:.29,l+(terrier?.21:.12));
  tube(a,c,cat?.033:.055,.035,coat,6,false);
  tube(c,d,.036,terrier?.011:.03,coat,6,false);
  if(!terrier)tube(d,q(wag+.07,cat?.4:.32,l-.01),.031,.014,coat,6,false);
  const neck=cat?.135:terrier?.17:.205;
  tube(q(0,.032,-l*.76),q(0,neck,-l*1.16),w*.88,w*.66,coat,8,false);
  if(cat||terrier){
    const trim=cat?0x121ebaf:0x1ed3022;
    barrel(b,0,neck*.52,-l,w*1.05,.055,trim,10);
    face(q(-w,neck*.56,-l-.05),q(w,neck*.56,-l-.05),q(0,-.066,-l-w*1.22),trim,null,true);
    dome(b,0,-.02,-l-w*1.24,.025,.026,.014,0x1ffbf3a,6,2,true);
  }
  const head=frame(b,0,neck+.024,-l*1.22,look,.1+(reduced?0:.055*sin(time*2)),terrier?.09:0);
  const p=(x,y,z)=>point(head,x,y,z),r=cat?.136:terrier?.166:.154;
  dome(head,0,0,0,r,r*.94,r,coat,10,4,true);
  for(const s of [-1,1]){
    if(terrier){
      const ear=frame(head,s*.116,.062,0,0,.13,-s*.4);
      dome(ear,0,0,0,.066,.068,.07,shade,7,3,true);
      tube(point(ear,0,.02,-.016),point(ear,s*.024,-.107,-.073),.062,.012,shade,5,false);
      beam(p(s*.024,.069,-.134),p(s*.102,.062,-.101),.032,.031,0x42424a);
      for(let i=0;i<3;i++)tube(p(s*.108,.018,-.032+i*.043),p(s*(.168-i*.006),-.082,i*.047),.048,0,0x262933,4,false);
    }else{
      const tip=p(s*r*.92,r*(cat?1.48:1.73),.034);
      tube(p(s*r*.59,r*.43,0),tip,r*.52,0,spotted?brown:coat,5,false);
      face(p(s*r*.43,r*.61,-.052),p(s*r*.89,r*.58,-.049),p(s*r*.88,r*1.31,.006),spotted?0x743920:0x62373e,null,true);
    }
    if(spotted&&s===1)dome(head,.068,.038,-.062,.082,.098,.088,brown,8,3,true);
    const eye=p(s*r*.435,r*.14,-r*.84);
    dome(world,...eye,cat?.031:.026,.025,.024,cat?0x1f0d440:0x1c88635,6,2,true);
    dome(head,s*r*.435,r*.14,-r*.97,cat?.01:.018,.019,.013,0x050808,6,2,true);
    stone(head,s*r*.435-.004,r*.2,-r*1.054,.007,.007,.006,0x1ffffff,5);
    if(cat)for(const y of [-.01,.01])beam(p(.043*s,-.035,-.125),p(.157*s,-.044+y*2,-.143),.004,.004,0xa3a4ab);
  }
  const snout=cat?.128:terrier?.209:.257;
  dome(head,0,-.045,-r*.94,cat?.067:.096,cat?.047:.074,snout*.55,spotted?coat:terrier?0x494950:0x272931,8,3,true);
  if(terrier)for(let i=-2;i<=2;i++)tube(p(i*.031,-.066,-.177),p(i*.036,-.155+.012*abs(i),-.187),.038,0,0x44454a,5,false);
  if(!cat)dome(head,0,-.107,-snout+.01,.034,.052,.02,0xe86164,6,2,true);
  dome(head,0,-.018,-snout-.025,cat?.024:.049,cat?.017:.036,.03,cat?0xc1767e:0x070910,6,2,true);
}

function chopper(t,clock) {
  const paint=0x313b40;
  loft(frame(t,0,0,0,0,-Math.PI/2),[
    [-2.45,0,0],
    [-1.9,.86,.88,.08],
    [-.9,1.22,1.22],
    [.6,1.24,1.22],
    [1.7,.96,1.02,-.06],
    [2.35,0,0,-.12]
  ],paint,12,false);
  dome(t,0,.1,-1.52,1.06,.98,1.38,0x1e2f39,12,4,true);
  bevelBox(t,0,1.08,.53,1.76,.62,2.57,paint,.09);
  tube(point(t,0,0,1),point(t,0,.81,7.6),.81,.22,paint,10,false);
  bevelBox(frame(t,0,1.36,7.42,0,.4),0,0,0,.18,2.51,1,paint,.04);
  bevelBox(t,0,.87,6.35,3.55,.1,.62,paint,.03);
  for(const s of [-1,1]) {
    box(t,s*1.25,0,.25,.08,1.82,1.75,paint);
    box(t,s*1.3,.31,.17,.058,.71,1.4,black);
    tube(point(t,s*1.26,-1.48,-2.08),point(t,s*1.26,-1.48,2.08),.072,.072,paint,8,true);
    for(const k of [-1,1])tube(point(t,s*.54,-.52,k),point(t,s*1.26,-1.48,k),.065,.065,paint,6,false);
  }
  barrel(t,0,1.61,0,.14,.84,paint,10);
  dome(t,0,2.02,0,.24,.12,.24,carbon,10,3,false);
  for(let i=0;i<2;i++){
    box(frame(t,0,1.995,0,clock*9+i*TAU/4),0,0,0,13,.07,.32,paint);
    box(frame(t,.27,1.3,7.52,0,clock*14+i*TAU/4),0,0,0,.09,2.94,.18,paint);
  }
  dome(t,0,2.47,7.86,.1,.1,.11,0x1ff3320,8,3,true);
}

function airdrop(d){
  const age=d.age,red=0x1fa3a26,ivory=0x1fff1cc;
  if(age<8){
    const plane=frame(world,d.x+(age-4)*18,19,d.z,TAU/4);
    loft(frame(plane,0,0,-1,0,-Math.PI/2),[
      [-6.8,0,0],
      [-5.2,.68,.78,.28],
      [-2.8,1.32,1.36],
      [2.6,1.36,1.38],
      [5.4,.98,.92,-.12],
      [6.6,0,0,-.2]
    ],0x53635d,12,false);
    dome(plane,0,.44,-5.05,.92,.58,1.56,carbon,10,3,true);
    bevelBox(plane,0,.74,0,16,.32,2.7,0x59695f,.06);
    bevelBox(plane,0,1.5,4.85,.26,3.41,1.9,iron,.05);
    bevelBox(plane,0,1.88,4.55,6.1,.19,1.3,0x59695f,.04);
    for(const s of [-1,1]){
      bevelBox(plane,s*7,.77,0,.74,.34,2.73,red,.05);
      for(const k of [2.5,5.1]){
        tube(point(plane,s*k,.25,-1.81),point(plane,s*k,.25,.96),.55,.42,iron,12,true);
        box(frame(plane,s*k,.25,-1.9,0,0,reduced?.45:age*12),0,0,0,.16,2.9,.08,carbon);
      }
    }
  }
  if(age<4)return;
  const t=frame(world,d.x,d.y,d.z);
  bevelBox(t,0,.58,0,1.63,1.14,1.63,0x23485b,.07);
  bevelBox(t,0,1.17,0,1.72,.22,1.72,red,.04);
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
      dome(t,.68+f*1.6+sin(i*7)*.29,1.3+f*5.8,.17*cos(i),r,r*1.25,r,i%2?0xd52428:0xf53121,8,3,true);
    }
  }
}
// Front faces local -Z to match player yaw (0 = north, +PI/2 = east).
function carModel(t,steer=0,body=0xcf4c30){
  body=finish(body,mat.paint);
  const p=(x,y,z)=>point(t,x,y,z);
  bevelBox(t,0,.46,0,1.97,.36,4.49,carbon,.055);
  bevelBox(t,0,.78,0,2.05,.61,4.56,body,.095);
  bevelBox(t,0,1.08,0,1.98,.13,4.37,body,.042);
  bevelBox(t,0,1.745,.23,1.67,.118,2.17,body,.048);
  box(t,0,1.81,.27,1.35,.018,1.32,glazing);
  bevelBox(t,0,.76,-2.29,1.17,.36,.045,carbon,.012);
  for(let j=0;j<3;j++)box(t,0,.68+j*.087,-2.317,1.13,.025,.019,chrome);
  bevelBox(t,0,.43,-2.29,2.04,.17,.17,iron,.04);
  bevelBox(t,0,.43,2.29,2.04,.17,.17,iron,.04);
  bevelBox(t,0,.83,2.294,1.85,.22,.05,carbon,.015);
  box(t,0,.84,2.33,.16,.088,.04,chrome);
  box(t,0,.64,2.33,.53,.17,.045,0x1ddd7bd);
  for(let i=-2;i<=2;i++)box(t,i*.083,.64,2.355,i%2?.039:.023,.088,.008,iron);
  bevelBox(t,0,1.771,1.366,1.68,.068,.242,body,.024);
  beam(p(-.4,1.18,1.744),p(.36,1.27,1.666),.032,.033,carbon);
  bevelBox(t,0,1.115,2.17,1.91,.072,.25,carbon,.02);
  box(t,0,1.655,1.398,.76,.033,.06,0x1ef2914);
  for(const s of [-1,1]){
    const a=p(.948*s,1.12,-1.37),b=p(.813*s,1.72,-.82);
    const c=p(.813*s,1.72,1.27),d=p(.948*s,1.12,1.78);
    face(a,b,c,glazing,d,true);
    tube(a,b,.052,.052,body,8,false);tube(c,d,.084,.084,body,8,false);
    tube(p(.942*s,1.12,.24),p(.815*s,1.72,.24),.058,.058,black,6,false);
    tube(a,d,.032,.032,chrome,6,false);
    tube(p(.73*s,1.81,-.64),p(.73*s,1.81,1.14),.028,.028,iron,6,true);
    bevelBox(t,s*1.064,1.205,-.88,.32,.133,.19,carbon,.038);
    box(t,s*1.089,1.22,-.779,.22,.094,.021,chrome);
    bevelBox(t,s*.785,.881,-2.31,.4,.215,.088,black,.024);
    dome(t,s*.785,.9,-2.35,.165,.065,.034,0x1fff1cf,8,2,true);
    bevelBox(t,s*.77,.85,2.33,.431,.193,.071,0x8b181a,.02);
    for(const y of [.801,.897])box(t,s*.743,y,2.374,.375,.049,.016,0x1ff3d2e);
    box(t,s*.509,.85,2.344,.082,.112,.027,chrome);
    box(t,s*.966,.85,2.352,.056,.142,.036,0x1ff881d);
    box(t,s*.81,.394,2.381,.24,.098,.06,carbon);
    box(t,s*1.03,.49,0,.09,.12,1.84,iron);
    box(t,s*1.029,.814,.24,.018,.54,.017,carbon);
    for(const z of [.04,.97])box(t,s*1.033,.981,z,.035,.045,.189,chrome);
    for(const z of [-1.42,1.42]){
      const w=frame(t,s*1.02,.42,z,z<0?steer*.45:0);
      const axle=u=>point(w,u*s,0,0);
      tube(axle(-.15),axle(.135),.435,.435,black,14,true);
      tube(axle(.135),axle(.15),.289,.274,chrome,12,true);
      tube(axle(.15),axle(.157),.226,.226,carbon,10,true);
      for(let k=0;k<3;k++)box(frame(w,.161*s,0,0,0,k*Math.PI/3),0,0,0,.014,.461,.039,chrome);
    }
  }
  for(const s of [-1,1]){
    const z=s<0?-1.37:1.78,roof=s<0?-.82:1.27;
    face(p(-.948,1.12,z),p(.948,1.12,z),p(.813,1.72,roof),glazing,p(-.813,1.72,roof),true);
  }
}
function trafficModel(v){
  if(v.kind==='jeep')return jeepney(v.x,v.z,0x189685,v.yaw-Math.PI/2,true);
  const t=frame(world,v.x,0,v.z,v.yaw);
  if(v.kind==='taxi'){
    carModel(t,0,0xe7e6d9);
    bevelBox(t,0,1.91,.15,.65,.2,.29,0xffc327,.035);
    return;
  }
  bevelBox(t,.31,.86,.18,1.12,.97,1.66,0xd83c24,.07);
  box(t,.31,1.48,.18,1.08,.56,1.6,glazing);
  for(const s of [-1,1]){
    tube(point(t,.31+s*.41,1.16,.997),point(t,.31+s*.41,1.8,.997),.032,.032,chrome,6,false);
    tube(point(t,.31+s*.41,1.16,-.6),point(t,.31+s*.41,1.8,-.6),.032,.032,chrome,6,false);
    dome(t,.31+s*.39,.79,1.01,.08,.095,.036,0x1ff3222,6,2,true);
  }
  bevelBox(t,0,1.85,.14,1.9,.16,1.85,0xf1b424,.045);
  bevelBox(t,-.55,.67,0,.38,.4,2,steel,.05);
  loft(frame(t,-.55,0,0),[
    [.8,.16,.15],
    [1.15,.2,.19],
    [1.42,.17,.15]
  ],teal,8,false);
  tube(point(t,-.55,1.4,.02),point(t,-.55,1.48,0),.07,.06,0x6e523b,6,false);
  dome(t,-.55,1.6,0,.17,.18,.18,0xffc327,10,4,true);
  dome(t,-.55,.94,-.98,.13,.12,.09,0x1ffdf87,8,3,true);
  for(const [x,z] of [[-.55,-.98],[-.55,.88],[.94,.44]]){
    tube(point(t,x-.08,.36,z),point(t,x+.08,.36,z),.36,.36,carbon,12,true);
    tube(point(t,x+.08,.36,z),point(t,x+.095,.36,z),.2,.19,chrome,8,true);
  }
}
function doorModel(d,night){
  const t=frame(world,d.x,0,d.z,d.yaw),w=d.width/2,h=d.height;
  const f=reduced?1:clamp((mission.time-(d.changed??-1))/.22,0,1);
  const swing=(d.hp?1-f:f)*Math.PI;
  for(const s of [-1,1]){
    const leaf=frame(t,s*w,0,-.12,s*swing);
    box(leaf,-s*w/2,h/2,0,w,h,.16,0x35625f);
    box(leaf,-s*w/2,h*.68,0,w*.78,h*.42,.18,glazing);
    box(leaf,-s*.85*w,1.05,0,.11,.34,.26,0xe8b947);
  }
  if(night&&d.hp)for(const s of [-1,1])box(frame(t,0,1.2+s*.31,-.12,0,0,s*.18),0,0,0,d.width+.22,.24,.35,0xb27642);
}
function civilian(t,c,phase,stride,clock){
  const swing=sin(phase)*stride,up=abs(swing)*.04+.006*sin(clock*2+c.id);
  const panic=c.panic>0,lean=panic?-.16:-.02;
  const b=frame(t,0,up,0,swing*.08,lean);
  for(const s of [-1,1]){
    const hip=point(t,s*.098,.89+up,0);
    const knee=point(t,s*.104,.49+.065*Math.max(swing*s,0),-.035-.15*s*swing);
    const foot=point(t,s*.114,.09+.09*Math.max(swing*s,0),s*-.28*swing);
    tube(hip,knee,.098,.073,c.pants,7,false);
    dome(world,...knee,.074,.076,.074,c.pants,6,2,true);
    tube(knee,foot,.074,.056,c.pants,7,false);
    const sf=frame(t,s*.114,foot[1]-t[0][1],s*-.28*swing);
    bevelBox(sf,0,-.045,-.038,.122,.082,.21,carbon,.02);
    dome(sf,0,-.048,-.126,.06,.04,.062,carbon,6,2,true);
    const elbow=panic?point(b,s*.27,1.56,-.09):
      c.wait&&c.kind==='sightsee'?point(b,s*.24,1.32,-.18):
      c.wait&&c.kind==='vendor'?point(b,s*.24,1.18,-.14):point(b,s*.225,1.12,s*.1*swing+.02);
    const hand=panic?point(b,s*.31,1.8+.07*sin(clock*14+s),-.16):
      c.wait&&c.kind==='sightsee'?point(b,s*.1,1.54,-.36):
      c.wait&&c.kind==='vendor'?point(b,s*.21,1.21+.08*sin(clock*4+s),-.35):point(b,s*.245,.88,s*.24*swing-.05);
    const shoulder=point(b,s*.2,1.38,0);
    dome(world,...shoulder,.074,.074,.082,c.shirt,7,2,true);
    tube(shoulder,elbow,.069,.054,c.shirt,7,false);
    dome(world,...elbow,.054,.054,.054,c.shirt,6,2,true);
    tube(elbow,hand,.053,.042,c.skin,7,false);
    dome(world,...hand,.043,.048,.043,c.skin,6,2,true);
  }
  const shirt=finish(c.shirt,mat.fabric);
  loft(b,[
    [.8,.138,.088],
    [.89,.16,.106],
    [1.01,.142,.094],
    [1.18,.165,.108,-.008],
    [1.34,.192,.112,-.01],
    [1.415,.176,.094],
    [1.44,.078,.068]
  ],shirt,9,false);
  loft(b,[[.895,.162,.108],[.945,.156,.104]],strap,8,false);
  tube(point(b,0,1.4,0),point(b,0,1.54,0),.066,.058,c.skin,7,false);
  const head=frame(b,0,1.615,0,panic?sin(clock*10+c.id)*.22:0);
  loft(head,[
    [-.13,.02,.024,-.03],
    [-.098,.058,.068,-.024],
    [-.04,.09,.104,-.01],
    [.025,.108,.122,0],
    [.088,.106,.122,.006],
    [.138,.064,.078,.006],
    [.156,0,0,.004]
  ],c.skin,9,false);
  dome(head,0,.066,.016,.116,.104,.128,c.hair,9,3,false);
  dome(head,0,-.016,-.122,.014,.022,.016,c.skin,6,2,true);
  for(const s of [-1,1]){
    dome(head,.042*s,.012,-.114,.014,.012,.01,black,5,2,true);
    dome(head,.102*s,-.006,.008,.015,.028,.02,c.skin,5,2,true);
  }
  box(head,0,-.05,-.124,.048,.01,.01,0x81422f);
  if(c.kind==='shop')bevelBox(b,.3,.74,-.04,.1,.3,.25,c.bag,.02);
  else if(c.kind==='travel')bevelBox(b,0,1.2,.18,.28,.33,.14,c.bag,.03);
  else if(c.kind==='sightsee'){
    dome(head,0,.118,.008,.118,.064,.132,c.bag,8,3,false);
    bevelBox(head,0,.118,-.11,.17,.026,.12,c.bag,.008);
    if(!panic&&c.wait)bevelBox(b,0,1.54,-.36,.21,.13,.04,carbon,.01);
  }else if(c.kind==='vendor')bevelBox(b,0,1.06,-.118,.31,.48,.04,0xffe6bd,.012);
}
function zombie(t,phase,stride,clock,variant){
  const swing=sin(phase)*stride,up=abs(swing)*.05;
  const sway=sin(clock*3+phase)*.09;
  const brute=variant==='brute',runner=variant==='runner';
  const wScale=brute?1.32:runner?.88:1,lean=runner?-.34:-.24;
  const skin=0x859274,shirt=brute?0x8b3432:runner?0xdc8133:0x3e4742,pants=0x2d2926;
  const b=frame(t,0,up,0,sway,lean,sway*.6);
  for(const s of [-1,1]){
    const hip=point(t,s*.108*wScale,.88+up,0);
    const knee=point(t,s*.124*wScale,.48+.07*Math.max(swing*s,0),-.06-.16*s*swing);
    const foot=point(t,s*.138*wScale,.08+.08*Math.max(swing*s,0),s*-.29*swing);
    tube(hip,knee,.102*wScale,.074*wScale,pants,7,false);
    dome(world,...knee,.075*wScale,.076,.075,pants,6,2,true);
    tube(knee,foot,.074*wScale,.056,pants,7,false);
    const sf=frame(t,s*.138*wScale,foot[1]-t[0][1],s*-.29*swing);
    bevelBox(sf,0,-.038,-.036,.126,.08,.21,black,.018);
    dome(sf,0,-.042,-.122,.06,.038,.058,black,6,2,true);
    const shoulder=point(b,s*.215*wScale,1.36,-.01);
    const elbow=point(b,s*.26*wScale,1.26+.04*sin(clock*6+s),runner?-.26:-.33);
    const hand=point(b,s*.18*wScale,runner?1.18+.09*sin(clock*10+s):1.27+.06*sin(clock*6+s),runner?-.56:-.62);
    const armMat=s<0?shirt:skin;
    dome(world,...shoulder,.084*wScale,.092*wScale,.096*wScale,shirt,7,2,true);
    tube(shoulder,elbow,.078*wScale,.062*wScale,armMat,7,false);
    dome(world,...elbow,.062*wScale,.062,.062,armMat,6,2,true);
    tube(elbow,hand,.06*wScale,.044*wScale,skin,7,false);
    dome(world,...hand,.046*wScale,.046,.056,skin,6,2,true);
  }
  loft(b,[
    [.79,.144*wScale,.096*wScale],
    [.9,.168*wScale,.112*wScale],
    [1.04,.145*wScale,.094*wScale],
    [1.22,.182*wScale,.116*wScale,-.012],
    [1.37,.225*wScale,.126*wScale,-.022],
    [1.43,.198*wScale,.102*wScale,-.012],
    [1.46,.08,.072]
  ],finish(shirt,mat.fabric),9,false);
  tube(point(b,0,1.41,0),point(b,0,1.54,-.02),.072*wScale,.06,skin,7,false);
  // Gaunt skull stayed within mission.js headshot range (1.40 - 1.85m).
  const head=frame(b,0,1.6,-.04,sway*1.2,.18);
  const hs=brute?1.12:1;
  loft(head,[
    [-.138,.026*hs,.034*hs,-.042*hs],
    [-.098,.062*hs,.078*hs,-.034*hs],
    [-.038,.09*hs,.108*hs,-.014*hs],
    [.028,.116*hs,.13*hs,0],
    [.092,.112*hs,.128*hs,.006*hs],
    [.142,.068*hs,.082*hs,.006*hs],
    [.16,0,0,.004*hs]
  ],skin,9,false);
  for(const s of [-1,1]){
    dome(head,s*.048*hs,.024*hs,-.114*hs,.032*hs,.027*hs,.018*hs,0x343632,6,2,true);
    dome(head,s*.048*hs,.021*hs,-.128*hs,.016*hs,.012*hs,.012*hs,0x1ff7020,6,2,true);
  }
  bevelBox(head,0,-.068*hs,-.118*hs,.074*hs,.042*hs,.026*hs,0x362522,.008);
}
