import {useMemo} from 'react';
import * as T from 'three';
import wisteria from './wisteria.json';

const files=import.meta.glob('./tex/*.jpg',{eager:true,query:'?inline',import:'default'});
const cache={};
function tex(name,rep,color){
  return cache[name]??=(()=>{const t=new T.TextureLoader().load(files[`./tex/${name}.jpg`]);
    if(color)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/rep,1/rep);t.anisotropy=8;return t})();
}
export const FRAME={graphite:['Graphite','#34383b',.45,.5],white:['Porcelain white','#e6e4dd',.4,.2],bronze:['Bronze','#6f5843',.38,.75],oak:['Thermo oak','oak'],cedar:['Red cedar','cedar']};
export const FABRIC={ivory:['Ivory linen','#f0e8d8'],sand:['Sand','#c9b18d'],mushroom:['Mushroom','#978878'],slate:['Slate','#5d666b']};

const mats={};
const std=(key,o)=>mats[key]??=new T.MeshStandardMaterial({side:T.DoubleSide,...o});
export function frameMat(k){
  if(k==='deck')return std('deck',{map:tex('oak',1.6,true),normalMap:tex('oak_n',1.6),color:'#8f969c',roughness:.75});
  const [,c,r,m]=FRAME[k];
  return r===undefined?std(k,{map:tex(c,1.2,true),normalMap:tex(c+'_n',1.2),roughness:.6}):std(k,{color:c,roughness:r,metalness:m});
}
export const linen=c=>std('l'+c,{color:FABRIC[c][1],normalMap:tex('linen_n',.35),roughness:.95});
export const mesh=c=>std('m'+c,{color:FABRIC[c][1],map:tex('mesh',.12,true),normalMap:tex('mesh_n',.3),roughness:.85,transparent:true,opacity:.88});
export const glass=()=>std('glass',{color:'#b9d3d4',roughness:.04,metalness:.3,transparent:true,opacity:.2,depthWrite:false});
export const steel=()=>std('steel',{color:'#b9bcbe',roughness:.3,metalness:.85});

// box with real-size UVs, grain along the longest side
export function Box({s,p,m,r,shadow=true}){
  const geo=useMemo(()=>{
    const g=new T.BoxGeometry(...s),P=g.attributes.position,N=g.attributes.normal,uv=g.attributes.uv;
    const long=s.indexOf(Math.max(...s));
    for(let i=0;i<P.count;i++){
      const v=[P.getX(i),P.getY(i),P.getZ(i)],n=[N.getX(i),N.getY(i),N.getZ(i)];
      const a=[0,1,2].filter(k=>!n[k]).sort((x,y)=>(y===long)-(x===long));
      uv.setXY(i,v[a[0]],v[a[1]]);
    }
    return g;
  },s);
  return <mesh geometry={geo} material={m} position={p} rotation={r} castShadow={shadow} receiveShadow/>;
}

// cloth: a plane with folds; fn returns the offset for u,v in 0..1
export function Cloth({w,h,fn,m,p,r}){
  const geo=useMemo(()=>{
    const g=new T.PlaneGeometry(w,h,90,60),P=g.attributes.position,uv=g.attributes.uv;
    for(let i=0;i<P.count;i++){const u=uv.getX(i),v=uv.getY(i);P.setZ(i,fn(u,v));uv.setXY(i,u*w,v*h)}
    g.computeVertexNormals();return g;
  },[w,h,fn]);
  return <mesh geometry={geo} material={m} position={p} rotation={r} castShadow/>;
}

const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
let vines;
export function Wisteria({w,d,h}){
  vines??=wisteria.map(o=>{const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(bytes(o.p)),(v,i)=>i%3===1?v/30000*.59:v/30000),3));
    g.setIndex(new T.BufferAttribute(new Uint32Array(bytes(o.i)),1));g.computeVertexNormals();
    const c=new T.Color(...o.c);return [g,new T.MeshStandardMaterial({color:c,roughness:.8,side:T.DoubleSide})]});
  // y is stored in source units, normalised x,z are not: undo the x,z normalisation
  return <group position={[0,h+.06,0]} scale={[w*1.04,h/.34,d*1.04]}>{vines.map(([g,m],i)=><mesh key={i} geometry={g} material={m} castShadow/>)}</group>;
}
