import * as T from 'three';
import {gunzipSync} from 'fflate';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import packed from './model.glbz?url';

export const COLLECTIONS={
  '01':['Linea','Flat fronts',{body:'oak',front:'cashmere'}],
  '02':['Reflex','Mirror doors',{}],
  '03':['Atelier','Open walk-in',{body:'oak',front:'walnut'}],
  '04':['Ritmo','Slatted fronts',{body:'walnut',front:'oak'}],
  '05':['Notte','Dark, four doors',{body:'graphite',front:'graphite'}],
  '06':['Fascia','Brass inlays',{body:'linen',front:'cashmere'}],
  '07':['Vetrina','Tinted glass',{body:'linen',front:'cashmere'}],
  '08':['Luce','Gloss fronts',{body:'oak',front:'cashmere'}]};

// name, base colour, grain colour, pattern, roughness
export const FINISH={oak:['Natural oak','#bb9467','#7d5a38','wood',.45],walnut:['American walnut','#76523a','#382316','wood',.4],
  cashmere:['Cashmere','#e4ded5',0,0,.38],graphite:['Matte graphite','#393a3e',0,0,.5],cement:['Microcement','#aaa59d','#77726b','stone',.6],
  calacatta:['Calacatta','#ebe8e2','#8d877e','marble',.25],nero:['Nero','#202123','#bdb7ac','marble',.27],
  sage:['Sage','#81876e',0,0,.49],linen:['Linen','#cfc6b6','#a89d8a','cloth',.8],denim:['Denim','#4e6076','#2b3a4e','cloth',.75]};
export const METAL={black:['Black','#222326'],champagne:['Champagne','#a5896d'],titan:['Titanium','#8e9093'],brass:['Brass','#b8934c']};

const files=import.meta.glob('./tex/*.jpg',{eager:true,query:'?url',import:'default'});
const cache={};
export function texture(name,color=true){
  const url=files[`./tex/${name}.jpg`];
  if(!url)return null;
  if(cache[name])return cache[name];
  const t=new T.TextureLoader().load(url);
  if(color)t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=16;
  return cache[name]=t;
}

export function boxUV(geo){ // real-world mapping, grain vertical on uprights
  const p=geo.attributes.position,n=geo.attributes.normal,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
    const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i)),x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const [u,v]=ay>ax&&ay>az?[z,x]:ax>az?[z,y]:[x,y];
    uv[2*i]=u/1.3;uv[2*i+1]=v/1.3;
  }
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));
}

export async function load(){
  // a data: URI in the single-file build, a separate cacheable file on a server
  const bytes=packed.startsWith('data:')?Uint8Array.from(atob(packed.split(',')[1]),c=>c.charCodeAt(0))
    :new Uint8Array(await (await fetch(packed)).arrayBuffer());
  // DecompressionStream is missing before Safari 16.4 and Firefox 113
  const bin=window.DecompressionStream?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():gunzipSync(bytes).buffer;
  const {scene}=await new GLTFLoader().parseAsync(bin,'');
  scene.updateMatrixWorld(true);
  const out={};
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const path=[];for(let p=o;p;p=p.parent)path.push(p.userData.name||p.name||'');
    const s=path.join('/'),id=(s.match(/(0[1-8]) [A-Za-z]+_Group/)||[])[1];
    if(!id)return;
    const geo=o.geometry.clone().applyMatrix4(o.matrixWorld);geo.computeBoundingBox();boxUV(geo);
    const m=o.material,mn=m.name;
    const slot=/\/ (Корпус|Горизонтали|Внутренние|Спинка|Цоколь)/.test(mn)?'body':/\/ Фасады/.test(mn)?'front':/Орех • поперёк/.test(mn)?'walnut':/\/ (Ручки|Рамки)|Шампань|Титан|анодир/.test(mn)?'metal':/LED|отражённый/.test(mn)?'led':null;
    const c=out[id]??={parts:[],box:new T.Box3()};
    const extra=/Доп\. полки/.test(s);if(!extra)c.box.union(geo.boundingBox);
    c.parts.push({name:path[0],section:(s.match(/Секция (\d)_Group/)||[])[1],extra,geo,slot,mat:m,item:/Предметы/.test(s),door:(s.match(/Створка (\d+)_Group/)||[])[1],handle:/Ручка \d+_Group/.test(s),drawer:(s.match(/Выдвижной ([\d.]+)_Group/)||[])[1]});
  });
  return out;
}

// which doors stand in front of each drawer (their widths overlap)
export function covers(data){
  const span=key=>{const b=new T.Box3();data.parts.filter(p=>p[key[0]]===key[1]&&!p.handle).forEach(p=>b.union(p.geo.boundingBox));return b};
  const ids=type=>[...new Set(data.parts.filter(p=>p[type]).map(p=>p[type]))];
  return Object.fromEntries(ids('drawer').map(d=>{const a=span(['drawer',d]);
    return ['drawer'+d,ids('door').filter(n=>{const b=span(['door',n]);return Math.min(a.max.x,b.max.x)-Math.max(a.min.x,b.min.x)>.03}).map(n=>'door'+n)]}));
}
