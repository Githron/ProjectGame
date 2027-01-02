'use strict';
// © OpenStreetMap contributors (ODbL https://www.openstreetmap.org/copyright).
// Plaza 1:1 east/south of 10.6693668, 122.9464208 rotated -22.5°; outer hubs compressed 1:3.
const field={left:-112,right:108,top:-82,bottom:80};
const cityBounds={left:-480,right:970,top:-600,bottom:480};
const plaza={x:8,z:2.6},gate={x:14,z:58.5},spawn={x:gate.x,z:78.5};
const carSpawn={x:24,z:75.5,yaw:Math.PI/2};
const districts=[
  {name:'Bacolod Public Plaza',label:'P',x:8,z:2.6,r:92},
  {name:'Araneta Ave · Downtown',label:'D',x:12,z:128,r:52},
  {name:'Bacolod Central Market',label:'M',x:148,z:141,r:56},
  {name:'San Sebastian Cathedral',label:'C',x:28.5,z:-129,r:42},
  {name:'Capitol Park & Lagoon · Lacson St',label:'L',x:169,z:-362,r:82},
  {name:'Old Bacolod City Hall',label:'H',x:-60,z:135,r:42},
  {name:'Bacolod City Government Center',label:'NGC',x:880,z:134,r:84},
  {name:'Reclamation · SM City',label:'SM',x:-287,z:-48,r:115},
  {name:'BREDCO waterfront',label:'B',x:-416,z:-175,r:88},
  {name:'Libertad Market',label:'LM',x:37,z:383,r:96},
  {name:'Lacson · North strip',label:'N',x:202,z:-511,r:82},
  {name:'Upper East Avenue',label:'E',x:690,z:-113,r:105}
];
// BEGIN generated plaza
// © OpenStreetMap contributors, ODbL. Rebuild with python -B map/import_plaza.py
const park=[[-91.4,58.2],[-69.0,-56.5],[87.2,-56.4],[86.5,53.1],[78.0,61.7],[75.3,62.6],[28.2,61.9]];
const stage=[[4.4,6.4],[3.0,3.9],[3.2,0.9],[5.5,-1.8],[8.5,-2.4],[11.7,-0.8],[13.1,2.6],[12.2,5.6],[9.4,7.6],[6.7,7.6]];
const tiles=[[-46.9,8.0],[-47.6,16.6],[-33.4,17.1],[-22.8,14.8],[-8.8,16.2],[4.4,14.9],[12.4,20.8],[39.9,18.2],[52.9,15.4],[58.8,4.1],[53.0,-5.5],[41.3,-6.5],[36.1,-13.1],[20.8,-12.1],[11.2,-10.3],[-22.6,-12.5],[-32.9,-6.9],[-45.1,-5.9],[-47.4,-0.1]];
const fountains=[[-22.9,31.8],[42.5,35.3],[-19.9,-32.5],[52.6,-30.1]];
const plazaStatues=[[23.8,27.1],[14.8,-30.5]];
const plazaRoads={"rizal":[[-71.9,-71.4],[-25.9,-69.5],[-0.5,-68.3],[28.4,-67.1],[99.7,-65.4]],"gatuslao":[[99.7,-65.4],[99.9,-43.3],[99.1,-12.8],[99.1,2.5],[97.3,55.9],[95.3,62.1],[92.8,65.4],[88.5,70.2],[80.8,75.4]],"gonzaga":[[-107.1,66.6],[-83.6,69.7],[-16.3,72.6],[-4.3,73.3],[7.4,73.4],[77.0,75.3],[80.8,75.4]],"sanJuan":[[-124.1,132.5],[-107.1,66.6],[-100.1,44.0],[-88.7,-3.3],[-84.7,-19.6],[-80.2,-39.6],[-76.6,-54.8],[-71.9,-71.4],[-55.7,-142.4]],"araneta":[[-4.3,73.3],[-15.3,197.3]],"cuadra":[[99.1,-12.8],[189.8,-9.6]]};
const plazaBuildings={"cathedral":{"x":28.5,"z":-129.5,"w":24,"l":76,"floors":1},"gonzaga-arcade":{"x":14,"z":92,"w":16,"l":12,"floors":2},"gonzaga-cafe":{"x":38,"z":92,"w":16,"l":12,"floors":2},"gonzaga-hardware":{"x":64,"z":92,"w":18,"l":12,"floors":2},"bdo-gonzaga":{"x":-26,"z":89,"w":18,"l":12,"floors":3},"gonzaga-ancestral":{"x":118,"z":-48,"w":18,"l":14,"floors":2},"bays-center":{"x":-132,"z":-24,"w":24,"l":22,"floors":2},"central-market":{"x":148,"z":141,"w":46,"l":32,"floors":1},"lopues-araneta":{"x":14,"z":178,"w":42,"l":22,"floors":3}};
const plazaFrontages=[[-55.8,-82,-40.2,-81.6,16,2,15056784],[-35.1,-96,6,-89.6,46,2,15193780],[50.2,-81.2,91.1,-79.5,30,3,8501946],[105.5,-75.7,132,-74.9,53,1,16039033],[106.1,-37.1,105.7,-18.6,25,3,13091496],[110,-6.7,109.9,11.1,26,5,13085581],[108.4,13.2,107.8,33.2,53,4,13138006],[117.7,56.7,118,77.5,18,2,14537110],[-36.5,81,-103,78.5,34,4,16109719],[-125.1,84,-181,81,61,3,12044220],[-122.6,82,-114.9,49.8,20,2,11759688],[-112,43,-109.7,31,10,2,13212278],[-118,28,-116,1,14,3,10205614],[-110,21,-103.2,6.6,5,1,14788689],[-108,-11,-105.3,-23.1,9,1,16176035],[-100.2,-33.1,-93.2,-62.1,11,2,12482644]];
// END generated plaza
// Preserve street order for the paving widths, extending the mapped core with authored links.
const streets=[
  [...plazaRoads.rizal,[148.9,-59.6],[201.6,-54.6],[302.6,-48.4],[381.4,-42.6],[493,-29.7]],
  [[111.5,-391.5],[111.2,-331.9],[109,-189],[102,-100.1],...plazaRoads.gatuslao],
  [...plazaRoads.gonzaga,[109.6,81.8],[201.8,80.7],[302.6,82.4],[492,82.7],[591.6,83],[646.2,105.1],[705,148],[764,195]],
  plazaRoads.sanJuan,plazaRoads.araneta,plazaRoads.cuadra,[plazaRoads.rizal[0],[-135,-73]],
  [[80.8,75.4],[88.6,77],[96,81.8],[100.4,86.7],[104.3,96.7],[103.3,160]],
  [[97.3,55.9],[101.3,67.2],[105.2,76.7],[112.7,85.5],[190,84]],
  [[198.8,-428],[199.1,-392.4],[199.4,-332.6],[200.6,-187.1],[201.6,-54.6],[201.8,80.7],[203.5,198]], // Lacson
  [[-120,-189.7],[109,-189],[200.6,-187.1],[358,-184.8],[495.5,-182.6],[702.9,-178.2],[861.9,-175.5]], // Burgos & Ext
  [[-115,-389.7],[111.5,-391.5],[199.1,-392.4]], // North Capitol
  [[-112,-331.3],[111.2,-331.9],[199.4,-332.6]], // South Capitol
  [[542.3,-133.5],[706.8,-123.6],[860.8,-126]], // Upper East Ave
  [[864.3,-333.8],[861.9,-175.5],[860.7,-120.1],[853.6,-7],[844.3,106.8],[844.6,120.6],[858.4,154.4],[875.9,192.5]], // Carlos Hilado Hwy
  [[845.3,101.9],[886,108.6],[928.2,115.6],[957.1,120.5]], // NGC north loop
  [[858.4,154.4],[878.3,156.1],[910.9,162.1],[947.9,167.3]], // NGC south loop
  // Compressed outer routes and connecting lanes, not surveyed footprints.
  [[-135,-73],[-200,-73],[-345,-78],[-430,-90]],
  [[-120,-189.7],[-210,-184],[-345,-184],[-434,-178]],
  [[-434,-269],[-434,-178],[-430,-90],[-421,66],[-415,201]],
  [[-210,-184],[-200,-73],[-201,64],[-205,200]],
  [[-107.1,66.6],[-116,66],[-201,64],[-421,66]],
  [[-15.3,197.3],[-25,320],[-38,464]],
  [[203.5,198],[207,320],[210,465]],
  [[-124,320],[-25,320],[207,320],[420,308]],
  [[-135,437],[-36,437],[210,435],[420,420]],
  [[198.8,-428],[196,-580]],[[85,-519],[197,-518],[307,-510]],
  [[307,-510],[310,-391],[302.6,-48.4],[302.6,82.4],[296,315]],
  [[493,-29.7],[537,-28],[542.3,-133.5],[545,-181]],
  [[764,195],[875.9,192.5]],[[103.3,160],[104,218],[207,218]],
  [[-205,200],[-15.3,197.3]],[[420,420],[420,308],[492,82.7],[493,-29.7]]
];

const sites={
  commercial:[-1,-19],sari:[65,62],house:[-51,59],
  crossings:[[14,73.6,.026],[-83.6,69.7,.07],[28.4,-67.1,.031],[99,-12.8,1.58],[-88.7,-3.3,1.8]],
  frontages:plazaFrontages,
  boulevardBlocks:[
    [154,-115,32,26,3],[154,-255,34,30,2],[355,-125,44,28,2],[410,-120,42,26,3],
    [345,25,38,32,2],[440,25,38,30,3],[550,25,36,28,2],[650,-60,44,28,2],
    [760,-60,36,28,3],[790,50,28,26,2],[620,-240,42,28,2],[740,-240,40,28,3],
    [353,-255,44,28,2],[480,-255,44,30,3],[350,145,42,26,2]
  ],
  boulevardPalms:[[152,-15],[270,-60],[410,-58],[360,96],[510,96],[280,-198],[460,-195],[640,-190],[832,-20],[830,75]],
  outerBlocks:[
    ['SM City · North wing',-286,-124,114,64,3,teal],['SM City · South wing',-289,-10,112,68,2,teal],
    ['BREDCO · Terminal',-382,-225,64,42,2,0x267886],['Pier warehouse',-385,-130,47,37,1,0xbc5638],
    ['Baywalk café',-382,9,32,26,1,0xd28d2e],['Reclamation market',-291,127,72,43,1,0x238269],
    ['Libertad Public Market',42,373,88,62,2,0x268369],['Libertad · Bakery',-74,363,46,30,2,0xb44826],
    ['Libertad · Pharmacy',149,374,63,48,2,teal],['Araneta · Inn',-80,260,46,34,3,0xd68a22],
    ['South terminal',103,266,72,38,1,0x24827d],['Lacson · Pasalubong',144,-469,44,31,2,0xae4626],
    ['North arcade',253,-559,64,27,3,teal],['North café',247,-459,42,33,2,0xd48a24],
    ['Upper East · Hall',690,-24,26,32,2,teal],['Upper East · Shops',766,-151,64,25,2,0xb44b28]
  ],
  boats:[[-139,0x953322],[-193,0x135776],[28,0xd29024]],
  planters:[[-326,-58],[-247,-58],[-331,-87],[-242,-87],[-211,81],[-417,-151],
    [-419,-193],[8,333],[76,333],[5,414],[80,414],[134,337],[185,337],[296,-330],[215,251]],
  streetLights:[[18,82],[-25,63],[47,81],[-95,52],[12,112],[96,140],[148,119],[-55,120],
    [210,-214],[210,-335],[144,-335],[-283,-63],[42,330],[-402,-197],[208,-490],[876,116]],
  trees:[[-68,48],[-57,51],[-39,52],[-18,48],[-6,51],[5,49],[24,49],[39,54],[57,52],[78,48],
    [-78,36],[-71,18],[-62,8],[-68,-12],[-66,-27],[-60,-49],[-43,-47],[-24,-45],[-9,-42],[6,-43],
    [19,-47],[45,-44],[63,-43],[79,-36],[77,-13],[77,2],[71,24],[58,38],[48,25],[61,-11],
    [-51,25],[-36,21],[-4,24],[1,36],[28,39],[-30,-18],[-45,-12],[23,-25],[41,-38],[-16,-78]],
  palms:[[-53,14,10],[-54,-10,8],[61,11,11],[64,-7,8],[-10,19,8],[32,22,9],
    [3,56,9],[25,56,9],[-34,40,11],[38,-17,10],[-23,-18,9],[38,50,11]],
  gardenWalls:[[8,43,6,.6],[23,46,6,.6],[31,35,.6,6],[-12,33,.6,7],[-31,9,8,.6],
    [-26,24,7,.6],[34,11,7,.6],[23,-6,6,.6],[2,-38,7,.6],[30,-42,.6,6],[-46,-26,.6,8],
    [61,27,9,.6],[72,-21,6,.6],[-67,26,7,.6],[-50,40,.6,8],[-10,56,7,.6],[-39,-53,9,.6],
    [57,-52,8,.6],[83,26,.6,9],[-69,-5,.6,7],[-25,-5,6,.6],[8,29,5,.6]],
  parkLights:[[-45,13],[-33,-8],[-16,16],[25,18],[46,-6],[53,14],[32,-13],[-21,-12],
    [-62,55],[-42,56],[0,59],[28,58],[55,58],[81,43],[82,-13],[-11,-52],[22,-52],[-63,-50]],
  statues:plazaStatues,
  jeepneys:[[98,26,0xa43722,1],[95,-36,0x1b9393,1],[-87,-16,0xca3a1f,1],
    [-99,32,0x146983,1],[36,71,0xf4a328],[-25,70,0x138b78],[-42,-67,0xda8824],[62,-69,0x236594]],
  crates:[[4,62,1,2],[24,62,2],[-9,39,1,2],[44,9,2],[66,-34,1,2],[-43,24,2],
    [-64,-44,2],[-34,-4,1,2],[29,-17,2],[-76,36,2],[73,46,1,2],[-14,-55,2],[34,45,2]],
  towers:[[54,-18,10.4],[-33,48.5,8.2],[-57,-29,9.2]],
  capitolPark:[[135,-388],[192,-388],[192,-335.5],[145.6,-345.3],[135.4,-355.4],[135,-368.7]],
  ngcPark:[[851.5,111],[884,114.4],[880.2,139.3],[877.7,151],[861.2,149.8],[851.5,124]],
  handurawan:[[92,75],[97.4,70],[103.2,81.3]],
  // Old Bacolod City Hall (OSM 159447283) south of Gonzaga St — enterable ground floor.
  oldCityHall:{id:'old-city-hall',name:'Old Bacolod City Hall',kind:'landmark',x:-60,z:135,w:40,l:13,h:4.2,floors:2,wallColor:limestone,trimColor:teal,awningColor:0x215471,doors:['n','s'],lootKind:'shotgun'},
  shops:[
    // Directly behind spawn along South Gonzaga St + BDO corner (enterable through to Downtown / Araneta Ave).
    // Stagger the cases along the starting aisle, with the M4 at the far end.
    {id:'gonzaga-arcade',name:'Gonzaga Arcade',...plazaBuildings['gonzaga-arcade'],wallColor:0xe0af78,trimColor:teal,awningColor:0xac3c23,doors:['n','s'],lootSpots:[
      {x:11.25,y:0,z:91.05,kind:'shotgun'},
      {x:14.4,y:0,z:92.35,kind:'sniper'},
      {x:17.3,y:0,z:90.4,kind:'rifle'}
    ]},
    {id:'gonzaga-cafe',name:'Gonzaga Café',...plazaBuildings['gonzaga-cafe'],wallColor:0xead8b8,trimColor:0x247764,awningColor:0xe99823,doors:['n','s','w'],lootKind:'medkit'},
    {id:'gonzaga-hardware',name:'Gonzaga Hardware',...plazaBuildings['gonzaga-hardware'],wallColor:0xc7b299,trimColor:0x1f3b4d,awningColor:0x215471,doors:['n','s'],lootKind:'grenade'},
    {id:'bdo-gonzaga',name:'BDO Gonzaga',...plazaBuildings['bdo-gonzaga'],wallColor:0x436e9e,trimColor:limestone,awningColor:0x215471,doors:['n','s','e'],lootKind:'shotgun'},
    // East Gatuslao & West San Juan enterable OSM landmarks.
    {id:'gonzaga-ancestral',name:'Gonzaga Ancestral House',kind:'landmark',...plazaBuildings['gonzaga-ancestral'],wallColor:0xdcc6a0,trimColor:0x6e432c,awningColor:0x81492f,doors:['w','s'],lootKind:'medkit'},
    {id:'bays-center',name:'Bays Center',kind:'landmark',...plazaBuildings['bays-center'],wallColor:0x9bafc4,trimColor:teal,awningColor:0x247764,doors:['e','s'],lootKind:'rifle'},
    // Bacolod Central Market & Lopue's Araneta (open Downtown anchors from OSM).
    {id:'central-market',name:'Bacolod Central Market',kind:'market',...plazaBuildings['central-market'],h:5.2,wallColor:0xe0ad70,trimColor:0x247764,awningColor:0xac3c23,floorColor:0xc9bfb0,doors:['n','s','w','e'],lootKind:'grenade'},
    {id:'lopues-araneta',name:"Lopue's Araneta",kind:'landmark',...plazaBuildings['lopues-araneta'],h:4.2,wallColor:0xe9e1cf,trimColor:0xac3c23,awningColor:0xe99823,doors:['n','w','e'],lootKind:'rifle'},
  ]
};
