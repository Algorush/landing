import {useEffect,useMemo,useRef,useState} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {OrbitControls,Environment,Lightformer,AdaptiveDpr} from '@react-three/drei';
import {EffectComposer,N8AO,SMAA,ToneMapping} from '@react-three/postprocessing';
import {ToneMappingMode} from 'postprocessing';
import * as T from 'three';
import {D,CORNER,isTall,aim,centre,place} from '../model/layout';
import {mat,metal,glow} from './materials';
import {Box,Base,Tall,Upper,Prop} from './Module';

const DECOR=['Herbs','Citrus_01','Cruets','Prep','OliveVase','CornerHerb'];
const unit=new T.BoxGeometry(1,1,1),edges=new T.EdgesGeometry(unit);
const lineSel=new T.LineBasicMaterial({color:'#ff6a00'}),lineHover=new T.LineBasicMaterial({color:'#ffffff'});
const fillSel=new T.MeshBasicMaterial({color:'#ff8a1f',transparent:true,opacity:.16,depthWrite:false});

// Pointer input goes to simple invisible boxes, one per module and one per wall unit.
// That keeps picking reliable (no gaps between doors) and cheap (no per-mesh raycasting).
function Hit({box,onDown,onHover,selected,hovered}){
  const [s,p]=box;
  return <group position={p} scale={s}>
    <mesh geometry={unit} visible={false} onPointerDown={onDown} onPointerOver={e=>{e.stopPropagation();onHover(true)}} onPointerOut={()=>onHover(false)}/>
    {(selected||hovered)&&<lineSegments geometry={edges} material={selected?lineSel:lineHover} scale={1.012}/>}
    {selected&&<mesh geometry={unit} material={fillSel} scale={1.008} raycast={()=>null}/>}
  </group>;
}

function usePicking(c,selection,onSelect,onDrag){
  const {gl,camera,controls,raycaster}=useThree();
  const live=useRef({});live.current={c,controls,onSelect,onDrag,selection};
  const cleanup=useRef(()=>{});
  useEffect(()=>()=>cleanup.current(),[]);
  return (run,m,part)=>e=>{
    e.stopPropagation();
    if(!e.nativeEvent.isPrimary||e.nativeEvent.button>0)return;
    const start=e.nativeEvent,touch=start.pointerType==='touch',{selection}=live.current;
    // on touch screens a module is dragged only after it has been selected, so a swipe can still rotate the view
    const movable=!m.auto&&m.type!=='gap'&&(!touch||selection?.id===m.id);
    let moved=false,grab=null;
    if(movable&&live.current.controls)live.current.controls.enabled=false;
    const rayAt=ev=>{const r=gl.domElement.getBoundingClientRect();
      raycaster.setFromCamera(new T.Vector2((ev.clientX-r.left)/r.width*2-1,1-(ev.clientY-r.top)/r.height*2),camera);return raycaster.ray};
    const firstHit=aim(c,rayAt(start),isTall(m));
    if(firstHit&&firstHit.k===run)grab=firstHit.t-(m.x+m.w/2);
    const move=ev=>{
      if(ev.pointerId!==start.pointerId)return;
      if(!moved&&Math.hypot(ev.clientX-start.clientX,ev.clientY-start.clientY)<(touch?12:6))return;
      if(!moved){moved=true;if(movable){live.current.onSelect({id:m.id,part:'base'});live.current.onDrag.start()}}
      if(!movable)return;
      gl.domElement.style.cursor='grabbing';
      const at=aim(live.current.onDrag.base(),rayAt(ev),isTall(m));
      if(at)live.current.onDrag.move(m.id,at.k,at.t-(grab??0));
    };
    const up=ev=>{
      if(ev.pointerId!==start.pointerId)return;
      cleanup.current();
      if(movable&&moved)live.current.onDrag.end();
      else if(!moved&&ev.type==='pointerup')live.current.onSelect({id:m.id,part});
    };
    cleanup.current=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);
      if(live.current.controls)live.current.controls.enabled=true;gl.domElement.style.cursor=''};
    addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',up);
  };
}

function Room({w,d,h,look}){
  const floor=useMemo(()=>{const m=mat(look.floor).clone();
    for(const k of['map','normalMap'])if(m[k]){m[k]=m[k].clone();m[k].repeat.set(w/1.4,d/1.4);m[k].needsUpdate=true}
    m.clearcoat=0;m.roughness=Math.max(.45,m.roughness);return m},[look.floor,w,d]);
  useEffect(()=>()=>{floor.map?.dispose();floor.normalMap?.dispose();floor.dispose()},[floor]);
  const wall=mat(look.wall);
  return <group>
    <mesh rotation-x={-Math.PI/2} material={floor} receiveShadow><planeGeometry args={[w,d]}/></mesh>
    <mesh position={[0,h/2,-d/2-.002]} material={wall} receiveShadow><planeGeometry args={[w,h]}/></mesh>
    <mesh position={[-w/2-.002,h/2,0]} rotation-y={Math.PI/2} material={wall} receiveShadow><planeGeometry args={[d,h]}/></mesh>
    <mesh position={[w/2+.002,h/2,0]} rotation-y={-Math.PI/2} material={wall} receiveShadow><planeGeometry args={[d,h]}/></mesh>
    <mesh position={[0,h/2,d/2]} rotation-y={Math.PI} material={wall}><planeGeometry args={[w,h]}/></mesh>
  </group>;
}

function Camera({view,w,d,h}){
  const {camera,size,invalidate}=useThree(),ctl=useRef(),moving=useRef(true);
  useEffect(()=>{moving.current=true;invalidate()},[view,w,d,size.width,size.height]);
  useFrame((_,delta)=>{
    if(!moving.current||!ctl.current)return;
    const dt=Math.min(delta,.1),fit=Math.max(1,1.2/(size.width/size.height)),r=Math.max(w,d)*fit;
    const [pos,tg,fov]={iso:[[r*.75,2.2+r*.55,d/2+r*1.05],[0,.8,-d*.15],36],front:[[0,1.5,d/2+r*1.35],[0,1.15,-d/2],36],
      plan:[[0,r*1.9+h,.02],[0,0,0],36],inside:[[w*.22,1.65,d/2-.15],[-w*.1,1,-d/2],68]}[view];
    const k=1-Math.exp(-7*dt),goal=new T.Vector3(...pos),t=new T.Vector3(...tg);
    camera.position.lerp(goal,k);ctl.current.target.lerp(t,k);camera.fov+=(fov-camera.fov)*k;camera.updateProjectionMatrix();ctl.current.update();
    if(camera.position.distanceTo(goal)<.004)moving.current=false;else invalidate();
  });
  return <OrbitControls makeDefault ref={ctl} regress enablePan={false} minDistance={1} maxDistance={32} maxPolarAngle={1.55} onStart={()=>moving.current=false}/>;
}

export default function Scene({c,runs,selection,onSelect,onDrag,low,onReady}){
  const {w,d,h}=c.room,look=c.look,top=Math.min(2.3,h-.1),plan=c.view==='plan';
  const [hover,setHover]=useState(null);
  const pick=usePicking(c,selection,onSelect,onDrag);
  const {gl}=useThree();
  useEffect(onReady,[]);
  const boxes=m=>isTall(m)?[[[m.w,top,D],[0,top/2,D/2]]]:[[[m.w,.91,.62],[0,.455,.31]]];
  const upperBox=m=>m.up==='hood'?[[m.w,top-1.55,.44],[0,(top+1.55)/2,.22]]:[[m.w,top-1.48,.35],[0,(top+1.48)/2,.175]];
  const hit=(run,m,part,box)=>{const key=m.id+part;
    return <Hit key={part} box={box} onDown={pick(run,m,part)} selected={selection?.id===m.id&&selection.part===part} hovered={hover===key}
      onHover={on=>{setHover(on?key:null);gl.domElement.style.cursor=on?'pointer':''}}/>};
  return <>
    <color attach="background" args={['#cfd2cd']}/>
    <Environment resolution={low?128:256} frames={1} environmentIntensity={c.night?.25:.9}>
      <color attach="background" args={['#a19d96']}/>
      <Lightformer intensity={1.8} position={[0,5,1]} rotation-x={Math.PI/2} scale={[8,8,1]}/>
      <Lightformer intensity={1} position={[-4,2,3]} rotation-y={Math.PI/2} scale={[5,3,1]} color="#fff0dc"/>
      <Lightformer intensity={.8} position={[0,2,6]} rotation-y={Math.PI} scale={[8,3,1]}/>
    </Environment>
    <directionalLight position={[2.5,6,4]} intensity={c.night?.15:1.6} color="#fff3e2" castShadow shadow-mapSize={low?[1024,1024]:[2048,2048]} shadow-bias={-.0003} shadow-normalBias={.015}>
      <orthographicCamera attach="shadow-camera" args={[-5,5,5,-5,.5,16]}/>
    </directionalLight>
    <Room w={w} d={d} h={h} look={look}/>
    {Object.entries(runs).map(([k,g])=>{
      const wallRun=k!=='island';let deco=0;
      return <group key={k}>
        {g.items.map(m=><group key={m.id} position={place(g,centre(g,m))} rotation-y={g.rot}>
          {isTall(m)?<Tall m={m} look={look} h={top}/>:<>
            <Base m={m} look={look}/>
            {wallRun&&<>{m.type!=='gap'&&<Box s={[m.w,m.up==='none'?.62:.57,.012]} p={[0,m.up==='none'?1.22:1.195,.006]} m={mat(look.splash)}/>}
              {!plan&&<Upper m={m} look={look} top={top} light={c.light}/>}
              {!plan&&m.up!=='none'&&hit(k,m,'upper',upperBox(m))}</>}
            {c.decor!==false&&(m.auto||(m.type==='drawers'&&!wallRun))&&m.w>.35&&deco++%2===0&&<Prop name={DECOR[(deco+k.length)%DECOR.length]} p={[0,.91,.25]} scale={.75}/>}
          </>}
          {boxes(m).map(b=>hit(k,m,'base',b))}
        </group>)}
        {k==='back'&&['left','right'].filter(s=>runs[s]).map(s=>{const x=s==='left'?-w/2+CORNER/2:w/2-CORNER/2;return <group key={s} position={[x,0,-d/2]}>
          <Box s={[CORNER,.77,D-.02]} p={[0,.485,D/2-.01]} m={mat(look.body)}/><Box s={[CORNER,.04,.62]} p={[0,.89,.31]} m={mat(look.top)}/>
          <Box s={[CORNER,.57,.012]} p={[0,1.195,.006]} m={mat(look.splash)}/>
          {!plan&&<Box s={[CORNER,top-1.48,.33]} p={[0,(top+1.48)/2,.165]} m={mat(look.upper)}/>}
          {c.decor!==false&&<Prop name="CornerHerb" p={[0,.91,.25]}/>}</group>})}
        {k==='island'&&<group position={place(g,g.len/2)}>
          <Box s={[g.len+.04,.04,.3]} p={[0,.89,-.14]} m={mat(look.top)}/>
          <Box s={[g.len,.77,.02]} p={[0,.485,-.01]} m={mat(look.front)}/>
          {!plan&&c.pendants!==false&&[-1,1].map(e=><group key={e} position={[e*g.len*.25,0,.3]}>
            <mesh position-y={(h+1.75)/2} material={metal(look.metal)}><cylinderGeometry args={[.006,.006,h-1.75,8]}/></mesh>
            <mesh position-y={1.7} material={metal(look.metal)}><cylinderGeometry args={[.05,.16,.14,24,1,true]}/></mesh>
            {c.light&&<><mesh position-y={1.66} material={glow()}><sphereGeometry args={[.05,12,8]}/></mesh><pointLight position-y={1.58} color="#ffd29a" intensity={c.night?2.5:.5} distance={4}/></>}
          </group>)}
        </group>}
      </group>})}
    {c.light&&<pointLight position={[0,h-.2,0]} color="#ffe3bd" intensity={c.night?3:.6} distance={8}/>}
    <Camera view={c.view} w={w} d={d} h={h}/>
    {low?<AdaptiveDpr/>:<EffectComposer multisampling={0}><N8AO aoRadius={.25} distanceFalloff={.6} intensity={2} quality="performance" halfRes/><ToneMapping mode={ToneMappingMode.NEUTRAL}/><SMAA/></EffectComposer>}
  </>;
}
