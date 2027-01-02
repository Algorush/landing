// Replaces the inside of chosen sections with generated shelves, drawers and rails.
// Output has the same shape as the loaded model, so doors, finishes and thumbnails work unchanged.
import * as T from 'three';
import {boxUV} from './model';

export const MAX={shelves:8,drawers:5};
export const PRESETS={
  'Shelves':{shelves:5,drawers:0,rail:0},'Hanging':{shelves:1,drawers:0,rail:1},'Double rail':{shelves:0,drawers:0,rail:2},
  'Rail + drawers':{shelves:1,drawers:3,rail:1},'Shelves + drawers':{shelves:3,drawers:3,rail:0}};
const DRAWER=.2,GAP=.2,HANG=1.05;
const color=c=>new T.MeshStandardMaterial({color:c,roughness:.85});
const cloth=['#e9e4d8','#8d99a6','#3d4148','#b9a58a','#6f7f6a'].map(color),wire=color('#222326');

// usable space of every section, measured from the model's own panels
export function sections(data){
  const named=re=>data.parts.filter(p=>!p.section&&re.test(p.name));
  const walls=named(/^\d\d (Боковина|Перегородка)/).map(p=>p.geo.boundingBox).sort((a,b)=>a.min.x-b.min.x);
  const base=Math.max(...named(/Основание/).map(p=>p.geo.boundingBox.max.y)),roof=Math.min(...named(/Крыша/).map(p=>p.geo.boundingBox.min.y));
  const back=Math.max(...named(/Спинка/).map(p=>p.geo.boundingBox.max.z));
  const shelves=data.parts.filter(p=>p.section&&/Полка/.test(p.name)).map(p=>p.geo.boundingBox.max.z);
  const front=shelves.length?Math.max(...shelves):back+.52;
  return walls.slice(1).map((w,i)=>({id:String(i+1),x0:walls[i].max.x,x1:w.min.x,y0:base,y1:roof,z0:back,z1:front}));
}

function part(s,extra,w,h,d,x,y,z,geo=new T.BoxGeometry(w,h,d)){
  geo.translate(x,y,z);geo.computeBoundingBox();boxUV(geo);
  return {geo,section:s.id,item:false,mat:wire,name:'custom',...extra};
}

function build(s,cfg){
  const out=[],w=s.x1-s.x0-.002,cx=(s.x0+s.x1)/2,d=s.z1-s.z0-.01,cz=s.z0+d/2,height=s.y1-s.y0;
  const shelf=y=>out.push(part(s,{slot:'body'},w,.018,d,cx,y,cz));
  const folded=(y,n)=>{for(let i=0;i<3;i++)out.push(part(s,{slot:null,item:true,mat:cloth[(n+i)%5]},Math.min(.34,w*.62),.035,d*.7,cx,y+.028+i*.037,cz))};
  const rail=y=>{
    out.push(part(s,{slot:'metal'},0,0,0,cx,y,cz,new T.CylinderGeometry(.012,.012,w,16).rotateZ(Math.PI/2)));
    const count=Math.max(2,Math.floor((w-.08)/.085));
    for(let i=0;i<count;i++){const x=s.x0+.07+i*(w-.14)/Math.max(1,count-1),len=.72+(i*37%5)*.06;
      out.push(part(s,{slot:null,item:true},.008,.09,.008,x,y-.04,cz));
      out.push(part(s,{slot:null,item:true,mat:cloth[(i+ +s.id)%5]},.04,len,Math.min(.42,d*.8),x,y-.09-len/2,cz));
    }
  };
  const drawers=Math.min(cfg.drawers,MAX.drawers,Math.floor((height-.4)/DRAWER));
  for(let i=0;i<drawers;i++){
    const y=s.y0+DRAWER*(i+.5),extra={drawer:`c${s.id}.${i}`};
    out.push(part(s,{...extra,slot:'front'},w-.008,DRAWER-.008,.019,cx,y,s.z1-.01));
    out.push(part(s,{...extra,slot:'metal'},Math.min(.22,w*.4),.012,.024,cx,y+DRAWER/2-.04,s.z1+.012));
    out.push(part(s,{...extra,slot:'body'},w-.04,.012,d-.04,cx,y-DRAWER/2+.02,cz));
    for(const e of[-1,1])out.push(part(s,{...extra,slot:'body'},.012,DRAWER*.6,d-.04,cx+e*(w/2-.026),y-DRAWER*.15,cz));
    out.push(part(s,{...extra,slot:'body'},w-.04,DRAWER*.6,.012,cx,y-DRAWER*.15,s.z0+.03));
  }
  let from=s.y0+drawers*DRAWER,top=s.y1;
  if(drawers){shelf(from+.009);from+=.018}
  let shelves=cfg.shelves,used=0;
  if(cfg.rail===1){
    // one shelf above the rail, the rest under the hanging clothes
    if(shelves>0){top=s.y1-.36;shelf(top);shelves--;used++}
    rail(top-.08);
    const room=top-.08-HANG-from,n=Math.max(0,Math.min(shelves,Math.floor(room/GAP)));
    for(let i=1;i<=n;i++){shelf(from+i*room/n);folded(from+i*room/n,i)}
    used+=n;
  }else if(cfg.rail===2){
    const mid=from+(top-from)/2;rail(top-.08);rail(mid-.03);
    if(shelves>0){shelf(mid+.02);used++}
  }else{
    const room=top-from,n=Math.min(shelves,Math.floor(room/GAP)-1),step=room/(n+1);
    folded(from,0);
    for(let i=1;i<=n;i++){shelf(from+i*step);folded(from+i*step,i)}
    used+=n;
  }
  return {parts:out,fitted:{shelves:used,drawers,rail:cfg.rail}};
}

export function compose(data,custom={}){
  const spaces=sections(data),fitted={};
  let parts=data.parts.filter(p=>!(p.section&&custom[p.section])||p.slot==='led');
  for(const s of spaces){if(!custom[s.id])continue;const b=build(s,custom[s.id]);parts=parts.concat(b.parts);fitted[s.id]=b.fitted}
  return {...data,parts,spaces,fitted};
}
