import {useMemo} from 'react';
import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import props from '../props.json';
import {D,TYPES} from '../model/layout';
import {mat,metal,dark,black,steel,glass,glow,tex} from './materials';

const boxes=new Map(),flutes=new Map();
// all slats of one front as a single draw call
function slats(w,h){
  const key=w.toFixed(3)+'/'+h.toFixed(3);
  if(!flutes.has(key)){const n=Math.floor(w/.032),one=new T.CylinderGeometry(.0125,.0125,h-.006,8);
    flutes.set(key,mergeGeometries(Array.from({length:n},(_,i)=>one.clone().translate(-w/2+(i+.5)*w/n,0,0))));one.dispose()}
  return flutes.get(key);
}
// box whose texture keeps real-world scale, grain along the longest side
export function Box({s,p,m,shadow=true}){
  const key=[...s,...p].map(v=>v.toFixed(3)).join();
  const geo=useMemo(()=>boxes.get(key)??(()=>{
    const g=new T.BoxGeometry(...s),P=g.attributes.position,N=g.attributes.normal,uv=g.attributes.uv,long=s.indexOf(Math.max(...s));
    for(let i=0;i<P.count;i++){const v=[P.getX(i)+p[0],P.getY(i)+p[1],P.getZ(i)+p[2]],n=[N.getX(i),N.getY(i),N.getZ(i)];
      const a=[0,1,2].filter(k=>!n[k]).sort((x,y)=>(x===long)-(y===long));uv.setXY(i,v[a[0]]/1.2,v[a[1]]/1.2)}
    boxes.set(key,g);
    return g;
  })(),[key]);
  return <mesh geometry={geo} material={m} position={p} castShadow={shadow} receiveShadow/>;
}

const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
const geos={};let atlas;
export function Prop({name,p,scale=1}){
  const o=props[name];
  geos[name]??=(()=>{const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(bytes(o.p)),3));
    g.setAttribute('normal',new T.BufferAttribute(new Float32Array(bytes(o.n)),3));
    g.setAttribute('uv',new T.BufferAttribute(new Float32Array(bytes(o.u)),2));
    g.setIndex(new T.BufferAttribute(new Uint32Array(bytes(o.i)),1));return g})();
  if(!atlas){const t=tex('atlas');t.flipY=false;atlas=new T.MeshStandardMaterial({map:t,roughness:.45,metalness:.1})}
  return <mesh geometry={geos[name]} material={atlas} position={p} scale={scale} castShadow receiveShadow/>;
}

// one door or drawer front, centred on p
function Front({w,h,p,f,style,handle,hm,drawer,hinge=1}){
  const [x,y,z]=p;
  return <group>
    <Box s={[w-.004,h-.004,.019]} p={p} m={f}/>
    {style==='frame'&&<>{[-1,1].map(e=><Box key={e} s={[.06,h-.004,.008]} p={[x+e*(w/2-.032),y,z+.013]} m={f}/>)}
      {[-1,1].map(e=><Box key={'h'+e} s={[w-.124,.06,.008]} p={[x,y+e*(h/2-.032),z+.013]} m={f}/>)}</>}
    {style==='fluted'&&<mesh geometry={slats(w,h)} material={f} position={[x,y,z+.009]} castShadow/>}
    {handle==='bar'&&(drawer?<Box s={[Math.min(.3,w*.5),.012,.024]} p={[x,y+h/2-.045,z+.033]} m={hm}/>
      :<Box s={[.012,.22,.024]} p={[x+hinge*(w/2-.045),y+(y>1.2?-h/2+.16:h/2-.16),z+.033]} m={hm}/>)}
    {handle==='knob'&&<mesh material={hm} position={[drawer?x:x+hinge*(w/2-.05),drawer?y:y+(y>1.2?-h/2+.08:h/2-.08),z+.034]}><sphereGeometry args={[.018,16,12]}/></mesh>}
    {handle==='none'&&<Box s={[w-.004,.014,.004]} p={[x,y+(y>1.2?-h/2+.007:h/2-.007),z+.011]} m={dark()}/>}
  </group>;
}
function Doors({w,h,y,z,...rest}){
  return w>.62?[-1,1].map(e=><Front key={e} w={w/2} h={h} p={[e*w/4,y,z]} hinge={-e} {...rest}/>):<Front w={w} h={h} p={[0,y,z]} {...rest}/>;
}

export function Base({m,look}){
  const {w,type}=m,f=mat(look.front),carc=mat(look.body),hm=metal(look.metal),common={f,style:look.style,handle:look.handle,hm};
  const fz=D-.01,lo=.1,hi=.87,h=hi-lo,mid=(hi+lo)/2,top=mat(look.top);
  if(TYPES[type]?.[3])return null;
  if(type==='gap')return null;
  const slab=(s,x,z)=><Box s={[s[0],.04,s[1]]} p={[x,.89,z]} m={top}/>;
  const hw=Math.min(.5,w-.1),hz=.4,oz=.3;
  return <group>
    <Box s={[w,lo,D-.08]} p={[0,lo/2,(D-.08)/2]} m={dark()}/>
    {type==='shelf'?<>{[lo+.01,mid,hi-.01].map(y=><Box key={y} s={[w,.02,D]} p={[0,y,D/2]} m={carc}/>)}
        {[-1,1].map(e=><Box key={e} s={[.018,h,D]} p={[e*(w/2-.009),mid,D/2]} m={carc}/>)}<Box s={[w,h,.012]} p={[0,mid,.01]} m={carc}/>
        <Prop name={w>.35?'Cocotte':'Cruets'} p={[0,mid+.01,.35]} scale={.8}/></>
      :<Box s={[w-.001,type==='sink'?h-.2:h,D-.04]} p={[0,type==='sink'?mid-.1:mid,(D-.04)/2]} m={carc}/>}
    {type==='door'&&<Doors w={w} h={h} y={mid} z={fz} {...common}/>}
    {type==='sink'&&<Doors w={w} h={h} y={mid} z={fz} {...common}/>}
    {type==='panel'&&<Box s={[w,h,.02]} p={[0,mid,fz]} m={f}/>}
    {(type==='drawers'||type==='hob')&&[[.2,.77],[.28,.53],[.29,.245]].map(([dh,y])=><Front key={y} w={w} h={dh} p={[0,y,fz]} drawer {...common}/>)}
    {type==='oven'&&<><Box s={[w-.004,.56,.02]} p={[0,.57,fz]} m={black()}/><Box s={[w-.06,.07,.004]} p={[0,.8,fz+.012]} m={steel()}/>
      <Box s={[w-.14,.02,.03]} p={[0,.73,fz+.04]} m={steel()}/><Front w={w} h={.19} p={[0,.195,fz]} drawer {...common}/></>}
    {type==='dish'&&<>
      <Box s={[w-.008,h-.13,.022]} p={[0,lo+(h-.13)/2,fz]} m={steel()}/>
      <Box s={[w-.008,.12,.024]} p={[0,hi-.062,fz+.002]} m={black()}/>
      {[-.07,-.035,0].map((dx,i)=><Box key={dx} s={[.014,.014,.004]} p={[w/2-.06+dx,hi-.062,fz+.016]} m={i?steel():glow()} shadow={false}/>)}
      <Box s={[w-.12,.022,.034]} p={[0,hi-.19,fz+.042]} m={black()}/>
      {[0,1,2].map(i=><Box key={i} s={[w-.14,.007,.004]} p={[0,lo+.07+i*.022,fz+.012]} m={dark()} shadow={false}/>)}
    </>}
    {type==='sink'?<>{slab([w,.62-oz-hz/2+.02],0,(oz+hz/2+.62)/2-.01)}{slab([w,oz-hz/2],0,(oz-hz/2)/2)}
        {[-1,1].map(e=><group key={e}>{slab([(w-hw)/2,hz],e*(w+hw)/4,oz)}</group>)}
        <Prop name="tap" p={[0,props.tap.y-.915+.911,oz]} scale={[Math.min(1,(hw+.02)/.52),1,1]}/></>
      :slab([w,.62],0,.31)}
    {type==='hob'&&<Prop name="hob" p={[0,.908,.31]} scale={[Math.min(1,(w-.04)/.728),1,1]}/>}
  </group>;
}

export function Tall({m,look,h}){
  const {w,type}=m,f=mat(look.front),common={f,style:look.style,handle:look.handle,hm:metal(look.metal)},fz=D-.01;
  if(type==='fridge')return <group>
    <Box s={[w-.006,h,D-.02]} p={[0,h/2,(D-.02)/2]} m={steel()}/>
    <Box s={[w-.006,.008,.01]} p={[0,.72,D-.015]} m={dark()}/>
    {w>.7&&<Box s={[.008,h-.72,.01]} p={[0,(h+.72)/2,D-.015]} m={dark()}/>}
    {[[-.05,(h+.72)/2,.7],[-.05,.5,.3]].map(([x,y,l])=><Box key={y} s={[.018,l,.035]} p={[w>.7?x:-w/2+.07,y,D+.012]} m={dark()}/>)}
  </group>;
  return <group>
    <Box s={[w,.1,D-.08]} p={[0,.05,(D-.08)/2]} m={dark()}/>
    <Box s={[w-.001,h-.1,D-.04]} p={[0,(h+.1)/2,(D-.04)/2]} m={mat(look.body)}/>
    {type==='pantry'&&<><Front w={w} h={1.25} p={[0,.725,fz]} {...common}/><Front w={w} h={h-1.35} p={[0,(h+1.35)/2,fz]} {...common}/></>}
    {type==='tallOven'&&<><Front w={w} h={.62} p={[0,.41,fz]} drawer {...common}/>
      {[.98,1.51].map((y,i)=><group key={y}><Box s={[w-.004,i?.42:.58,.02]} p={[0,y-(i?.07:0),fz]} m={black()}/>
        <Box s={[w-.14,.02,.03]} p={[0,y+(i?.07:.2),fz+.04]} m={steel()}/></group>)}
      {h>1.75&&<Front w={w} h={h-1.67} p={[0,(h+1.67)/2,fz]} {...common}/>}</>}
  </group>;
}

export function Upper({m,look,top,light}){
  const {w,up}=m,f=mat(look.upper),carc=mat(look.body),y0=1.48,h=top-y0,mid=(top+y0)/2,d=.34,common={f,style:look.style,handle:look.handle,hm:metal(look.metal)};
  if(up==='none')return null;
  const strip=light&&<Box s={[w-.06,.006,.02]} p={[0,y0-.004,d-.08]} m={glow()} shadow={false}/>;
  if(up==='hood')return <group>
    <Box s={[w,.07,.42]} p={[0,1.62,.21]} m={metal(look.metal)}/><Box s={[.26,top-1.65,.26]} p={[0,(top+1.65)/2,.13]} m={metal(look.metal)}/>
    {light&&<Box s={[w-.1,.006,.2]} p={[0,1.582,.24]} m={glow()} shadow={false}/>}</group>;
  if(up==='door')return <group><Box s={[w-.001,h,d-.02]} p={[0,mid,(d-.02)/2]} m={carc}/><Doors w={w} h={h} y={mid} z={d-.01} {...common}/>{strip}</group>;
  const shelves=up==='glass'?[y0+.01,y0+h/3,y0+2*h/3,top-.01]:[y0+.01,y0+h*.5];
  return <group>
    {shelves.map(y=><Box key={y} s={[w,.022,d-.03]} p={[0,y,(d-.03)/2]} m={up==='shelf'?mat('oak'):carc}/>)}
    {up==='glass'&&<>{[-1,1].map(e=><Box key={e} s={[.018,h,d-.02]} p={[e*(w/2-.009),mid,(d-.02)/2]} m={carc}/>)}<Box s={[w,h,.012]} p={[0,mid,.008]} m={carc}/>
      <Box s={[w-.04,h-.04,.006]} p={[0,mid,d-.008]} m={glass()} shadow={false}/>
      {[-1,1].map(e=><Box key={'f'+e} s={[.03,h,.02]} p={[e*(w/2-.016),mid,d]} m={metal(look.metal)}/>)}
      {[-1,1].map(e=><Box key={'g'+e} s={[w,.03,.02]} p={[0,mid+e*(h/2-.016),d]} m={metal(look.metal)}/>)}</>}
    <Prop name={w>.5?'OliveVase':'Cruets'} p={[-.02,shelves[0]+.012,.16]} scale={.55}/>
    <Prop name="Cocotte" p={[.03,shelves[1]+.012,.17]} scale={.65}/>
    {strip}
  </group>;
}
