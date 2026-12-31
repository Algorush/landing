import {lowPower} from './device';
import {useCallback,useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {OrbitControls,Environment,Lightformer} from '@react-three/drei';
import {EffectComposer,N8AO,SMAA,ToneMapping} from '@react-three/postprocessing';
import {ToneMappingMode} from 'postprocessing';
import * as T from 'three';
import {Box,Cloth,Wisteria,frameMat,linen,mesh,glass,steel} from './parts';

const P=.15,B=.2; // post and beam section, m
// sky, fill, sun position/colour/strength, environment panels, lamp power
const TIMES={
  day:{sky:'#c3dbe8',env:'#9fadb3',sun:[4,10,5],tint:'#fff4e2',power:2.3,fill:1,lamp:.4,amb:.3},
  evening:{sky:'#d8b7ae',env:'#8a8494',sun:[10,3,3.5],tint:'#ffc08a',power:1.8,fill:.8,lamp:2.2,amb:.35},
  night:{sky:'#162236',env:'#1c2738',sun:[-5,8,4],tint:'#9db8ea',power:.55,fill:.35,lamp:3.5,amb:.3}};
const range=n=>Array.from({length:n},(_,i)=>i);
const bays=(len,max=4.6)=>Math.max(1,Math.ceil(len/max));
const posts=len=>range(bays(len)+1).map(i=>-len/2+P/2+i*(len-P)/bays(len));

function Louvres({w,d,h,open,wood,m}){
  const n=Math.floor(w/(wood?.22:.25)),step=w/n,y=h-B/2;
  const alu=useMemo(()=>{const s=new T.Shape().absellipse(0,0,.5,.035,0,Math.PI*2);return new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false,curveSegments:24})},[]);
  return range(n).map(i=><group key={i} position={[-w/2+(i+.5)*step,y,0]} rotation-z={open*1.5}>
    {wood?<Box s={[step*.95,.045,d]} m={m}/>:<mesh geometry={alu} material={m} position={[0,0,-d/2]} scale={[step*1.04,1,d]} castShadow receiveShadow/>}
  </group>);
}
function Canvas_({w,d,h,open,m,frame}){
  const len=d*(1-.78*open),n=Math.max(3,Math.round(d/.8));
  const fold=useCallback((u,v)=>-(.05+.22*open)*Math.abs(Math.sin(v*Math.PI*n)),[open,n]);
  return <group position={[0,h-.05,-d/2+len/2]}>
    <Cloth w={w-.08} h={len} fn={fold} m={m} r={[-Math.PI/2,0,0]} p={[0,0,0]}/>
    {range(n+1).map(i=><Box key={i} s={[w,.04,.05]} p={[0,0,-len/2+i*len/n]} m={frame}/>)}
  </group>;
}
function GlassRoof({w,d,h,open,frame}){
  const n=Math.max(2,Math.round(w/1.1)),step=w/n;
  return range(n).map(i=><group key={i} position={[-w/2+(i+.5)*step,h,0]}>
    {[0,1].map(k=><group key={k} position={[0,k*.04-.03,k?d/4-open*d*.46:-d/4]}>
      <Box s={[step-.07,.012,d/2]} m={glass()} shadow={false}/>
      {[-1,1].map(e=><Box key={e} s={[.035,.035,d/2]} p={[e*(step/2-.035),0,0]} m={frame}/>)}
      <Box s={[step-.05,.035,.035]} p={[0,0,d/4]} m={frame}/>
    </group>)}
    <Box s={[.05,.1,d]} p={[-step/2,-.02,0]} m={frame}/>
  </group>);
}
function Trellis({w,d,h,m}){
  const n=Math.round(w/.55),k=Math.round(d/.35);
  return <>{range(n+1).map(i=><Box key={i} s={[.06,.14,d+.5]} p={[-w/2+i*w/n,h+.07,0]} m={m}/>)}
    {range(k+1).map(i=><Box key={'t'+i} s={[w+.4,.04,.04]} p={[0,h+.16,-d/2+i*d/k]} m={m}/>)}</>;
}

// one wall, drawn in the x/y plane from the floor up
function Wall({type,len,h,drop,fabric,frame,wood}){
  const clear=h-B,n=Math.max(1,Math.round(len/1)),step=len/n;
  const drape=useCallback((u,v)=>Math.sin(u*Math.PI*2*len*4.2)*.055*(1.15-v*.3),[len]);
  if(type==='screen'){const hh=clear*drop;return <>
    <Box s={[len,.11,.11]} p={[0,clear-.055,0]} m={frame}/>
    <Box s={[len-.06,hh,.006]} p={[0,clear-hh/2-.06,0]} m={mesh(fabric)}/>
    <Box s={[len,.05,.05]} p={[0,clear-hh-.04,0]} m={frame}/>
    {[-1,1].map(e=><Box key={e} s={[.04,clear,.06]} p={[e*(len/2-.02),clear/2,0]} m={frame}/>)}</>}
  if(type==='glass')return <>{range(n).map(i=><group key={i} position={[-len/2+(i+.5)*step,clear/2,(i%2)*.025]}>
    <Box s={[step-.03,clear-.06,.012]} m={glass()} shadow={false}/>
    {[-1,1].map(e=><Box key={e} s={[.03,clear,.03]} p={[e*(step/2-.015),0,0]} m={frame}/>)}
    {[-1,1].map(e=><Box key={'h'+e} s={[step,.04,.03]} p={[0,e*(clear/2-.02),0]} m={frame}/>)}
  </group>)}</>;
  if(type==='slats'){const c=Math.floor(len/.11);return range(c).map(i=><Box key={i} s={[.05,clear,.07]} p={[-len/2+(i+.5)*len/c,clear/2,0]} m={wood}/>)}
  if(type==='louvre'){const c=Math.floor(clear/.14);return range(c).map(i=><Box key={i} s={[len,.11,.018]} p={[0,(i+.5)*clear/c,0]} r={[.6,0,0]} m={frame}/>)}
  if(type==='curtain')return <><Cloth w={len-.05} h={clear-.08} fn={drape} m={linen(fabric)} p={[0,(clear-.08)/2+.03,0]}/><Box s={[len,.035,.035]} p={[0,clear-.04,0]} m={frame}/></>;
  if(type==='lattice'){ // diagonals clipped to the wall rectangle
    const bars=[];for(const s of[-1,1])for(let c=-len/2-clear;c<len/2;c+=.28){
      const a=Math.max(0,-len/2-c),b=Math.min(clear,len/2-c);if(b-a<.1)continue;
      const L=(b-a)*Math.SQRT2;bars.push(<Box key={s+'_'+c} s={[L,.03,.015]} p={[s*(c+(a+b)/2),(a+b)/2,s*.009]} r={[0,0,s*Math.PI/4]} m={wood}/>)}
    return bars;}
  return null;
}

function Camera({view,w,d,h}){
  const {camera,size}=useThree(),ctl=useRef(),moving=useRef(true);
  useEffect(()=>{moving.current=true},[view,w,d,h,size.width,size.height]);
  useFrame((_,dt)=>{
    if(!moving.current)return;
    const r=Math.max(w,d,h*1.3)*2.35*Math.max(1,1.15/(size.width/size.height));
    const [dir,target]={iso:[[.62,.3,.72],[0,h*.45,0]],front:[[0,.08,1],[0,h*.5,0]],top:[[0,1,.05],[0,h,0]],inside:[[0,0,1],[0,1.5,-d/2]]}[view];
    const tg=new T.Vector3(...target),goal=view==='inside'?new T.Vector3(w*.15,1.65,d*.42):new T.Vector3(...dir).normalize().multiplyScalar(r).add(tg);
    const k=1-Math.exp(-6*dt);camera.fov=T.MathUtils.lerp(camera.fov,view==='inside'?68:35,k);camera.updateProjectionMatrix();camera.position.lerp(goal,k);ctl.current.target.lerp(tg,k);ctl.current.update();
    if(camera.position.distanceTo(goal)<.02)moving.current=false;
  });
  return <OrbitControls ref={ctl} enablePan={false} minDistance={1} maxDistance={30} maxPolarAngle={1.62} onStart={()=>moving.current=false}/>;
}

export default function Scene({c}){
  const {w,d,h}=c,frame=frameMat(c.frame),wood=frameMat(c.wood),y=h-B/2;
  const roofMat=c.roof==='alu'?frameMat(c.blade):frameMat(c.wood);
  const px=posts(w),pz=posts(d),t=TIMES[c.time],k=c.exposure,iw=w-P*2,id=d-P*2;
  const sides={back:[w-P*2,[0,0,-d/2+P/2],0],front:[w-P*2,[0,0,d/2-P/2],0],left:[d-P*2,[-w/2+P/2,0,0],Math.PI/2],right:[d-P*2,[w/2-P/2,0,0],Math.PI/2]};
  return <>
    <color attach="background" args={[t.sky]}/>
    <fog attach="fog" args={[t.sky,22,55]}/>
    <Environment key={c.time} resolution={256} frames={1} environmentIntensity={k}>
      <color attach="background" args={[t.env]}/>
      <Lightformer intensity={2*t.fill} position={[0,5,0]} rotation-x={Math.PI/2} scale={[10,10,1]} color={t.sky}/>
      <Lightformer intensity={1.2*t.fill} position={[-5,2,3]} rotation-y={Math.PI/2} scale={[6,3,1]} color={t.tint}/>
      <Lightformer intensity={.7*t.fill} position={[5,2,-3]} rotation-y={-Math.PI/2} scale={[6,3,1]}/>
    </Environment>
    <hemisphereLight args={[t.tint,'#4a4a44']} intensity={t.amb*k*k}/>
    <directionalLight position={t.sun} intensity={t.power*k} color={t.tint} castShadow shadow-mapSize={lowPower?[1024,1024]:[2048,2048]} shadow-bias={-.0003} shadow-normalBias={.02}>
      <orthographicCamera attach="shadow-camera" args={[-10,10,10,-10,1,35]}/>
    </directionalLight>
    <mesh rotation-x={-Math.PI/2} position-y={-.06} receiveShadow><circleGeometry args={[40,64]}/><meshStandardMaterial color="#77846a" roughness={1} envMapIntensity={k}/></mesh>
    {range(Math.ceil((d+1.2)/.16)).map(i=><Box key={i} s={[w+1.2,.05,.152]} p={[0,-.025,-(d+1.2)/2+.08+i*.16]} m={frameMat('deck')}/>)}

    {px.map(x=>pz.map(z=>(x===px[0]||x===px.at(-1)||z===pz[0]||z===pz.at(-1))&&<group key={x+'_'+z} position={[x,0,z]}>
      <Box s={[P,h-B,P]} p={[0,(h-B)/2,0]} m={frame}/><Box s={[P+.07,.025,P+.07]} p={[0,.012,0]} m={steel()}/></group>))}
    {[-1,1].map(e=><Box key={'x'+e} s={[w,B,P]} p={[0,y,e*(d-P)/2]} m={frame}/>)}
    {[-1,1].map(e=><Box key={'z'+e} s={[P,B,d-P*2]} p={[e*(w-P)/2,y,0]} m={frame}/>)}

    {(c.roof==='alu'||c.roof==='teak')&&<Louvres w={iw} d={id} h={h} open={c.open} wood={c.roof==='teak'} m={roofMat}/>}
    {c.roof==='canvas'&&<Canvas_ w={iw} d={id} h={h} open={c.open} m={linen(c.fabric)} frame={frame}/>}
    {c.roof==='glass'&&<GlassRoof w={iw} d={id} h={h} open={c.open} frame={frame}/>}
    {c.roof==='trellis'&&<Trellis w={w} d={d} h={h} m={wood}/>}
    {c.vines&&<Wisteria w={w} d={d} h={h}/>}
    {Object.entries(sides).map(([k,[len,pos,rot]])=><group key={k} position={pos} rotation-y={rot}>
      <Wall type={c.walls[k]} len={len} h={h} drop={c.drop} fabric={c.fabric} frame={frame} wood={wood}/></group>)}

    {c.light&&[-1,1].map(ex=>[-1,1].map(ez=><group key={ex+'_'+ez} position={[ex*(w/2-.4),h-B-.02,ez*(d/2-.09)]}>
      <mesh><cylinderGeometry args={[.035,.035,.02]}/><meshBasicMaterial color="#ffe2b0" toneMapped={false}/></mesh>
      <pointLight position={[0,-.12,-ez*.25]} color="#ffd4a3" intensity={t.lamp*c.lamp} distance={7}/></group>))}
    <Camera view={c.view} w={w} d={d} h={h}/>
    {!lowPower&&<EffectComposer multisampling={0}><N8AO aoRadius={.35} distanceFalloff={.8} intensity={2} quality="medium"/><ToneMapping mode={ToneMappingMode.NEUTRAL}/><SMAA/></EffectComposer>}
  </>;
}
