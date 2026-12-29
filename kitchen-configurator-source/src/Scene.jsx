import {useEffect,useMemo,useRef,useState} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {OrbitControls,Environment,Lightformer} from '@react-three/drei';
import {EffectComposer,N8AO,SMAA,ToneMapping} from '@react-three/postprocessing';
import {ToneMappingMode} from 'postprocessing';
import * as T from 'three';
import {D,CORNER,TYPES,place} from './layout';
import {mat,metal,dark,glow} from './materials';
import {Box,Base,Tall,Upper,Prop} from './Module';

const tall=m=>TYPES[m.type]?.[3];
const DECOR=['Herbs','Citrus_01','Cruets','Prep','OliveVase','CornerHerb'];

function Room({w,d,h,look}){
  const floor=useMemo(()=>{const m=mat(look.floor).clone();
    for(const k of['map','normalMap'])if(m[k]){m[k]=m[k].clone();m[k].repeat.set(w/1.4,d/1.4);m[k].needsUpdate=true}
    m.clearcoat=0;m.roughness=Math.max(.45,m.roughness);return m},[look.floor,w,d]);
  const wall=mat(look.wall);
  // single-sided walls: the one between camera and kitchen disappears
  return <group>
    <mesh rotation-x={-Math.PI/2} material={floor} receiveShadow><planeGeometry args={[w,d]}/></mesh>
    <mesh position={[0,h/2,-d/2-.002]} material={wall} receiveShadow><planeGeometry args={[w,h]}/></mesh>
    <mesh position={[-w/2-.002,h/2,0]} rotation-y={Math.PI/2} material={wall} receiveShadow><planeGeometry args={[d,h]}/></mesh>
    <mesh position={[w/2+.002,h/2,0]} rotation-y={-Math.PI/2} material={wall} receiveShadow><planeGeometry args={[d,h]}/></mesh>
    <mesh position={[0,h/2,d/2]} rotation-y={Math.PI} material={wall}><planeGeometry args={[w,h]}/></mesh>
  </group>;
}

function Camera({view,w,d,h}){
  const {camera,size}=useThree(),ctl=useRef(),moving=useRef(true);
  useEffect(()=>{moving.current=true},[view,w,d,size.width,size.height]);
  useFrame((_,dt)=>{
    if(!moving.current)return;
    const fit=Math.max(1,1.2/(size.width/size.height)),r=Math.max(w,d)*fit*1.12;
    const [pos,tg,fov]={iso:[[r*.75,2.2+r*.55,d/2+r*1.05],[0,.8,-d*.15],36],front:[[0,1.5,d/2+r*1.35],[0,1.15,-d/2],36],
      plan:[[0,r*1.9+h,1],[0,0,0],36],inside:[[w*.22,1.65,d/2-.15],[-w*.1,1,-d/2],68]}[view];
    const k=1-Math.exp(-6*dt),goal=new T.Vector3(...pos),t=new T.Vector3(...tg);
    camera.position.lerp(goal,k);ctl.current.target.lerp(t,k);camera.fov+=(fov-camera.fov)*k;camera.updateProjectionMatrix();ctl.current.update();
    if(camera.position.distanceTo(goal)<.004)moving.current=false;
  });
  return <OrbitControls makeDefault ref={ctl} enablePan={false} minDistance={1} maxDistance={25} maxPolarAngle={1.55} onStart={()=>moving.current=false}/>;
}

export default function Scene({c,runs,look,sel,select,drop,pick}){
  const {w,d,h}=c.room,top=Math.min(2.3,h-.1),{controls,gl}=useThree();
  const drag=useRef(null);
  const handlers=(run,m)=>m.auto?{onClick:e=>{e.stopPropagation();if(e.delta<5)select(m.id)},onPointerDown:e=>e.stopPropagation()}:{
    onPointerDown:e=>{e.stopPropagation();e.target.setPointerCapture(e.pointerId);select(m.id);drag.current={x:e.clientX,y:e.clientY,on:false};if(controls)controls.enabled=false},
    onPointerMove:e=>{const s=drag.current;if(!s)return;e.stopPropagation();
      if(!s.on&&Math.hypot(e.clientX-s.x,e.clientY-s.y)<8)return;s.on=true;gl.domElement.style.cursor='grabbing';
      drop(m.id,e.ray)},
    onPointerUp:e=>{e.target.releasePointerCapture(e.pointerId);drop(null);drag.current=null;gl.domElement.style.cursor='';if(controls)controls.enabled=true},
    onClick:e=>e.stopPropagation()};
  return <>
    <color attach="background" args={['#cfd2cd']}/>
    <Environment resolution={256} frames={1} environmentIntensity={c.night?.25:.9}>
      <color attach="background" args={['#a19d96']}/>
      <Lightformer intensity={1.8} position={[0,5,1]} rotation-x={Math.PI/2} scale={[8,8,1]}/>
      <Lightformer intensity={1} position={[-4,2,3]} rotation-y={Math.PI/2} scale={[5,3,1]} color="#fff0dc"/>
      <Lightformer intensity={.8} position={[0,2,6]} rotation-y={Math.PI} scale={[8,3,1]}/>
    </Environment>
    <directionalLight position={[2.5,6,4]} intensity={c.night?.15:1.6} color="#fff3e2" castShadow shadow-mapSize={[2048,2048]} shadow-bias={-.0003} shadow-normalBias={.015}>
      <orthographicCamera attach="shadow-camera" args={[-5,5,5,-5,.5,16]}/>
    </directionalLight>
    <Room w={w} d={d} h={h} look={look}/>
    {Object.entries(runs).map(([k,g])=>{
      const wallRun=k!=='island';let deco=0;
      return <group key={k}>
        {g.items.map(m=><group key={m.id} position={place(g,m.t)} rotation-y={g.rot} {...handlers(k,m)}>
          {tall(m)?<Tall m={m} look={look} h={top}/>:<>
            <group onPointerDown={()=>pick('base')} onClick={()=>pick('base')}><Base m={m} look={look}/></group>
            {wallRun&&<>{m.type!=='gap'&&<Box s={[m.w,m.up==='none'?.62:.57,.012]} p={[0,m.up==='none'?1.22:1.195,.006]} m={mat(look.splash)}/>}
              <group onPointerDown={()=>pick('upper')} onClick={()=>pick('upper')}>{m.type!=='gap'||m.up!=='none'?<Upper m={m} look={look} top={top} light={c.light}/>:null}</group></>}
            {c.decor!==false&&(m.auto||(m.type==='drawers'&&!wallRun))&&m.w>.35&&deco++%2===0&&<Prop name={DECOR[(deco+k.length)%DECOR.length]} p={[0,.91,.25]} scale={.75}/>}
          </>}
          {sel===m.id&&<lineSegments position={[0,tall(m)?top/2:.46,D/2+.01]}><edgesGeometry args={[new T.BoxGeometry(m.w,tall(m)?top+.02:.94,D+.06)]}/><lineBasicMaterial color="#ff7a1a"/></lineSegments>}
        </group>)}
        {k==='back'&&['left','right'].filter(s=>runs[s]).map(s=>{const x=s==='left'?-w/2+CORNER/2:w/2-CORNER/2;return <group key={s} position={[x,0,-d/2]}>
          <Box s={[CORNER,.77,D-.02]} p={[0,.485,D/2-.01]} m={mat(look.body)}/><Box s={[CORNER,.04,.62]} p={[0,.89,.31]} m={mat(look.top)}/>
          <Box s={[CORNER,.57,.012]} p={[0,1.195,.006]} m={mat(look.splash)}/>
          <Box s={[CORNER,top-1.48,.33]} p={[0,(top+1.48)/2,.165]} m={mat(look.upper)}/>
          {c.decor!==false&&<Prop name="CornerHerb" p={[0,.91,.25]}/>}</group>})}
        {k==='island'&&<group position={place(g,g.end/2)}>
          <Box s={[g.end+.04,.04,.3]} p={[0,.89,-.14]} m={mat(look.top)}/>
          <Box s={[g.end,.77,.02]} p={[0,.485,-.01]} m={mat(look.front)}/>
          {c.pendants!==false&&[-1,1].map(e=><group key={e} position={[e*g.end*.25,0,.3]}>
            <mesh position-y={(h+1.75)/2} material={metal(look.metal)}><cylinderGeometry args={[.006,.006,h-1.75,8]}/></mesh>
            <mesh position-y={1.7} material={metal(look.metal)} castShadow><cylinderGeometry args={[.05,.16,.14,32,1,true]}/></mesh>
            {c.light&&<><mesh position-y={1.66} material={glow()}><sphereGeometry args={[.05,16,12]}/></mesh><pointLight position-y={1.58} color="#ffd29a" intensity={c.night?2.5:.5} distance={4}/></>}
          </group>)}
        </group>}
      </group>})}
    {c.light&&<pointLight position={[0,h-.2,0]} color="#ffe3bd" intensity={c.night?3:.6} distance={8}/>}
    <Camera view={c.view} w={w} d={d} h={h}/>
    <EffectComposer multisampling={0}><N8AO aoRadius={.25} distanceFalloff={.6} intensity={2} quality="medium"/><ToneMapping mode={ToneMappingMode.NEUTRAL}/><SMAA/></EffectComposer>
  </>;
}
