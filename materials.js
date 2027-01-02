'use strict';
// The high byte selects a finish. Keep the original seven floats per vertex:
// each material gets a range of four in the existing baked-light channel.
const mat={glow:1,road:2,slab:3,masonry:4,turf:5,leaf:6,metal:7,glass:8,paint:9,wood:10,fabric:11,water:12,paver:13,stone:14};
const finish=(rgb,kind)=>(rgb&0xffffff)|kind<<24;

const ash=0x3a4444,wood=finish(0x81492f,mat.wood),iron=finish(0x39474b,mat.metal),black=0x141c23;
const limestone=finish(0xe7d7ba,mat.masonry),trimStone=finish(0xad9879,mat.masonry);
const teal=0x215471,bronze=finish(0xb26d32,mat.metal),glazing=finish(0x203544,mat.glass);
const chrome=finish(0x99aeb5,mat.metal);
const carbon=0x152029,steel=finish(0x394650,mat.metal),strap=finish(0x362f27,mat.fabric),brass=finish(0xd39037,mat.metal);

// Two repeating RGBA layers, four metres across. One filtered sample per surface.
// 0: plaster, tile, foliage, asphalt. 1: boards, pavers, grass, cut stone.
const detailLayer=256*256*4;
// Local noise must never advance the map/mission random sequence.
function surfaceMaps(){
  const pixels=new Uint8ClampedArray(detailLayer*2),field=new Float32Array(256*256);
  let state=657;
  const noise=()=>((state=Math.imul(1664525,state)+1013904223|0)>>>8)/16777216;
  for(let step=64;step>=2;step/=2){
    const n=256/step,grid=Float32Array.from({length:n*n},noise);
    for(let y=0;y<256;y++){
      const row=(y/step|0)*n,next=(row+n)%(n*n),v=y%step/step;
      for(let x=0;x<256;x++){
        const a=x/step|0,b=(a+1)%n,u=x%step/step;
        field[y*256+x]+=(mix(mix(grid[row+a],grid[row+b],u),mix(grid[next+a],grid[next+b],u),v)-.5)*(step>8?65:43);
      }
    }
  }
  const tones=Float32Array.from({length:256},()=>noise()-.5);
  // A chipped recess and a light lip on the sunward edge survive mip filtering.
  function joint(x,y,w,h,chip){
    const a=x&(w-1),b=y&(h-1),edge=Math.min(a,b,w-1-a,h-1-b);
    if(!edge)return -76+chip*30;
    if(edge===1)return chip<-.36?-48:a===1||b===1?32:-19;
    return edge===2?-9:0;
  }
  for(let i=0;i<field.length;i++){
    const x=i&255,y=i>>8,grain=noise()-.5,d=field[i],p=4*i,q=detailLayer+p;
    const streak=field[(y>>2)*256+(x*3&255)]*(1-abs((y&63)-32)/32);
    const pore=noise()<.027?48:0;
    pixels[p]=130+d*.86+grain*73-pore+streak*.48;
    pixels[p+1]=129+tones[(x>>6)+4*(y>>6)]*26+d*.39+grain*27+joint(x,y,64,64,grain)*.76;
    pixels[p+2]=122+d*1.72+grain*121;
    pixels[p+3]=137+d*.56+grain*132-pore-(noise()<.046?73:0);
    const board=y>>4,warp=field[(y<<8)+(abs(x-128)>>1)]*.057;
    const fibre=tones[(y*7+Math.floor(warp))&255];
    pixels[q]=132+tones[board]*36+fibre*47+grain*26+d*.4-((y&15)===0?65:0);
    const u=(x+(y&32))&255,v=(x+((y&32)>>1))&255;
    pixels[q+1]=129+tones[32+(u>>6)+4*(y>>5)]*49+d*.55+grain*56-pore+joint(u,y,64,32,grain);
    pixels[q+2]=112+d*1.36+grain*88;
    pixels[q+3]=131+tones[64+(v>>5)+8*(y>>5)]*39+d*.78+grain*85-pore+joint(v,y,32,32,grain)*.76;
  }
  // Clusters of grass blades; wrap strokes across the tile boundary.
  for(let i=0;i<3400;i++){
    const x=noise()*256,y=noise()*256;
    for(let j=-1;j<=1;j++){
      const slope=j*.62+noise()*.4,len=2+noise()*4;
      for(let n=0;n<len;n++){
        const k=detailLayer+(((y-n&255)*256+(x+n*slope&255))*4)+2;
        pixels[k]+=n*17-15;
      }
    }
  }
  // Narrow asphalt fractures with a pale exposed edge.
  for(let i=0;i<6;i++){
    let x=noise()*256,y=noise()*256,a=noise()*TAU;
    for(let j=0;j<78;j++){
      const k=(((y&255)<<8)+(x&255))*4+3;
      pixels[k]>>=2;pixels[k^1024]+=33;
      a+=(noise()-.5)*1.44;x+=cos(a);y+=sin(a);
    }
  }
  return new Uint8Array(pixels.buffer);
}
