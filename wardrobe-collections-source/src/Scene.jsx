import {lowPower} from './device';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {OrbitControls,ContactShadows,Environment,Lightformer} from '@react-three/drei';
import {EffectComposer,N8AO,SMAA,ToneMapping} from '@react-three/postprocessing';
import {ToneMappingMode} from 'postprocessing';
import * as T from 'three';
import {FINISH,METAL,texture,covers} from './model';

const damp=T.MathUtils.damp;
const bounds=parts=>parts.reduce((b,p)=>b.union(p.geo.boundingBox),new T.Box3());

function Moving({parts,mats,open,toggle,hinge,name,progress,waits}){
  const g=useRef();
  const d=useMemo(()=>{
    if(!hinge)return null;
    const leaf=bounds(parts.filter(p=>!p.handle)),h=parts.filter(p=>p.handle),c=leaf.getCenter(new T.Vector3());
    const left=h.length?bounds(h).getCenter(new T.Vector3()).x>c.x:c.x<0;
    return {dir:left?-1:1,pivot:new T.Vector3(left?leaf.min.x:leaf.max.x,0,leaf.max.z)};
  },[parts,hinge]);
  useEffect(()=>()=>{delete progress[name]},[]);
  // progress: 0 closed, 1 open. A drawer waits for its doors to open, a door waits for its drawers to go in.
  useFrame((_,delta)=>{
    const dt=Math.min(delta,.05),p=k=>progress[k]??0;
    if(d){
      const target=open||waits.some(k=>p(k)>.04)?1:0;
      g.current.rotation.y=damp(g.current.rotation.y,target*d.dir*1.7,6,dt);
      progress[name]=g.current.rotation.y/(d.dir*1.7);
    }else{
      const target=open&&waits.every(k=>p(k)>.85)?1:0;
      g.current.position.z=damp(g.current.position.z,target*.36,9,dt);
      progress[name]=g.current.position.z/.36;
    }
  });
  return <group ref={g} position={d?d.pivot:[0,0,0]} onClick={e=>{e.stopPropagation();if(e.delta<5)toggle()}}>
    <group position={d?d.pivot.clone().negate():[0,0,0]}>{parts.map((p,i)=><mesh key={i} geometry={p.geo} material={mats(p)} castShadow={!p.mat.transparent} receiveShadow/>)}</group>
  </group>;
}

const VIEWS={iso:[.55,.18,.85],front:[0,0,1],side:[1,.12,.18]};
function Camera({view,box,id}){
  const {camera,size}=useThree(),ctl=useRef(),moving=useRef(true),first=useRef(true);
  useEffect(()=>{moving.current=true},[view,id,size.width,size.height]);
  useFrame((_,dt)=>{
    if(!moving.current)return;
    const s=box.getSize(new T.Vector3()),target=box.getCenter(new T.Vector3()),aspect=size.width/size.height;
    const dist=Math.max(s.y,s.x/aspect)*.5/Math.tan(T.MathUtils.degToRad(17))*1.3+s.z;
    const goal=new T.Vector3(...VIEWS[view]).normalize().multiplyScalar(dist).add(target);
    const k=first.current?1:1-Math.exp(-5*dt);first.current=false;
    camera.position.lerp(goal,k);ctl.current.target.lerp(target,k);ctl.current.update();
    if(camera.position.distanceTo(goal)<.01)moving.current=false;
  });
  return <OrbitControls ref={ctl} enablePan={false} minDistance={1.2} maxDistance={14} maxPolarAngle={1.62} onStart={()=>moving.current=false}/>;
}

export default function Scene({marker,data,id,cfg,open,toggle}){
  const cache=useRef({}).current,progress=useRef({}).current,behind=useMemo(()=>covers(data),[data]);
  const metal=useMemo(()=>new T.MeshStandardMaterial({metalness:.8,roughness:.3,side:T.DoubleSide}),[]);
  metal.color.set(METAL[cfg.metal][1]);
  const finish=k=>cache[k]??=(()=>{
    const map=texture(k),rough=FINISH[k][4],fabric=k==='linen'||k==='denim';
    return new T.MeshPhysicalMaterial({map,color:map?'#fff':FINISH[k][1],normalMap:texture(k+'_n',false),roughness:rough,
      clearcoat:fabric?0:rough<.3?.8:.2,clearcoatRoughness:rough<.3?.08:.4,side:T.DoubleSide});
  })();
  // knit, felt and book cloth get a woven relief
  useMemo(()=>data.parts.forEach(p=>{if(/Трикотаж|Фетр|Переплёт/.test(p.mat.name)){p.mat.normalMap=texture('linen_n',false);p.mat.roughness=.9}}),[data]);
  const mats=p=>{
    if(p.slot==='body'||p.slot==='front')return finish(cfg[p.slot]);
    if(p.slot==='walnut')return finish('walnut');
    if(p.slot==='metal')return metal;
    if(p.slot==='led'){const m=p.mat;m.userData.i??=m.emissiveIntensity;m.emissiveIntensity=cfg.light?Math.min(m.userData.i,.18):0}
    return p.mat;
  };
  const groups=useMemo(()=>{const g={still:[],door:{},drawer:{}};data.parts.forEach(p=>{p.door?(g.door[p.door]??=[]).push(p):p.drawer?(g.drawer[p.drawer]??=[]).push(p):g.still.push(p)});return g},[data]);
  return <>
    <color attach="background" args={['#d9dbd6']}/>
    <Environment resolution={256} frames={1} environmentIntensity={1.3}>
      <color attach="background" args={['#a5a29d']}/>
      <Lightformer intensity={2.2} position={[0,5,2]} rotation-x={Math.PI/2} scale={[8,4,1]}/>
      <Lightformer intensity={1.6} position={[-5,2,2]} rotation-y={Math.PI/2} scale={[5,3,1]} color="#fff1df"/>
      <Lightformer intensity={.9} position={[5,1.5,1]} rotation-y={-Math.PI/2} scale={[2,4,1]} color="#e6eeff"/>
      <Lightformer intensity={.7} position={[0,1.5,6]} rotation-y={Math.PI} scale={[7,3,1]}/>
    </Environment>
    <directionalLight position={[-2.5,4.5,3.5]} intensity={1.5} color="#fff4e6" castShadow shadow-mapSize={lowPower?[1024,1024]:[2048,2048]} shadow-bias={-.0004} shadow-normalBias={.012} shadow-radius={6}>
      <orthographicCamera attach="shadow-camera" args={[-6,6,6,-3,.5,16]}/>
    </directionalLight>
    <mesh rotation-x={-Math.PI/2} position-y={-.002} receiveShadow><planeGeometry args={[30,30]}/><shadowMaterial opacity={.16}/></mesh>
    {groups.still.map((p,i)=>(!p.item||cfg.items)&&(!p.extra||cfg.extra)&&<mesh key={id+i} geometry={p.geo} material={mats(p)} castShadow={!p.mat.transparent} receiveShadow/>)}
    {['door','drawer'].map(t=>Object.entries(groups[t]).map(([k,p])=><Moving key={id+t+k} hinge={t==='door'} name={t+k} progress={progress} waits={t==='drawer'?behind[t+k]??[]:Object.keys(behind).filter(d=>behind[d].includes(t+k))} parts={p} mats={mats} open={open[t+k]} toggle={()=>toggle(t+k)}/>))}
    <ContactShadows key={id} position={[0,data.box.min.y,0]} scale={8} blur={2} opacity={.45} far={1.5} frames={1}/>
    {/* outline of the section being edited */}
    {marker&&<mesh position={[(marker.x0+marker.x1)/2,(marker.y0+marker.y1)/2,(marker.z0+marker.z1)/2]} raycast={()=>null}>
      <boxGeometry args={[marker.x1-marker.x0,marker.y1-marker.y0,marker.z1-marker.z0+.03]}/><meshBasicMaterial color="#ff8a1f" transparent opacity={.1} depthWrite={false}/></mesh>}
    <Camera view={cfg.view} box={data.box} id={id}/>
    {!lowPower&&<EffectComposer multisampling={0}>
      <N8AO aoRadius={.22} distanceFalloff={.5} intensity={1.8} quality="medium"/>
      <ToneMapping mode={ToneMappingMode.NEUTRAL}/>
      <SMAA/>
    </EffectComposer>}
  </>;
}
