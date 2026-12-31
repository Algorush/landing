import * as T from 'three';
import {invalidate} from '@react-three/fiber';
const files=import.meta.glob('../tex/*.jpg',{eager:true,query:'?url',import:'default'});
const texCache={};
export function tex(name,color=true){
  return texCache[name]??=(()=>{const t=new T.TextureLoader().load(files[`../tex/${name}.jpg`],()=>invalidate());
    if(color)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t})();
}
function tiles(base){ // hand-made wall tiles
  const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');
  x.fillStyle='#cfcabf';x.fillRect(0,0,512,512);let n=3;const r=()=>(n=n*16807%2147483647)/2147483647;
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){x.fillStyle=base;x.fillRect(i*64+2,j*64+2,60,60);x.fillStyle=`rgba(${r()>.5?255:0},255,255,${r()*.13})`;x.fillRect(i*64+2,j*64+2,60,60)}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1.6,1.6);return t;
}
// name, swatch, texture, roughness
export const LIB={
  cashmere:['Cashmere','#ddd5c8',0,.42],white:['Matte white','#efeee9',0,.4],sage:['Sage','#8d9883',0,.45],graphite:['Graphite','#3a3d40',0,.45],
  navy:['Midnight blue','#2b3a52',0,.4],clay:['Terracotta','#a8664c',0,.5],
  oak:['Oak','#bd9a6e','oak',.5],walnut:['Walnut','#6a4630','walnut',.45],
  calacatta:['Calacatta','#ece9e3','calacatta',.18],nero:['Nero','#222325','nero',.2],cement:['Microcement','#a7a29a','cement',.6],
  tileW:['White tile','#e9e6dd','tile',.2],tileG:['Green tile','#5f7563','tile',.2],
  wallLight:['Warm white','#e9e5dc',0,.95],wallSand:['Sand','#d3c3a8',0,.95],wallGreen:['Olive','#a3a88f',0,.95],wallBlue:['Smoky blue','#a9b7bd',0,.95],wallDark:['Anthracite','#55585a',0,.95]};
export const METAL={brass:['Brass','#b59254'],black:['Black','#222325'],steel:['Steel','#c2c4c6'],bronze:['Bronze','#7a5c42']};
const mats={};
export function mat(k){
  return mats[k]??=(()=>{const [,color,t,rough]=LIB[k];
    const map=t==='tile'?tiles(color):t?tex(t):null;
    return new T.MeshPhysicalMaterial({map,color:map?'#fff':color,normalMap:t&&t!=='tile'?tex(t+'_n',false):null,roughness:rough,clearcoat:rough<.3?.6:.1,clearcoatRoughness:.15});
  })();
}
const std=(k,o)=>mats[k]??=new T.MeshStandardMaterial(o);
export const metal=k=>std('m'+k,{color:METAL[k][1],metalness:.85,roughness:.28});
export const dark=()=>std('dark',{color:'#17181a',roughness:.6});
export const black=()=>std('black',{color:'#0c0d0f',roughness:.08,metalness:.4});
export const steel=()=>std('steel',{color:'#b7babd',metalness:.8,roughness:.32});
export const glass=()=>std('glass',{color:'#a9bdb9',roughness:.05,metalness:.2,transparent:true,opacity:.25,depthWrite:false});
export const glow=()=>std('glow',{color:'#000',emissive:'#ffd9a0',emissiveIntensity:1.4});
