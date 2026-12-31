import {Component,lazy,Suspense,useEffect,useMemo,useState} from 'react';
import {Canvas} from '@react-three/fiber';
import * as T from 'three';
import {useKitchen} from './state/useKitchen';
import {layout,find,nameOf,isTall,UPPER,remove,setUpper,replace} from './model/layout';
import {lowPower,hasWebGL2} from './device';
import Panel from './ui/Panel';

const Scene=lazy(()=>import('./scene/Scene'));
const VIEWS={iso:'Overview',front:'Front',plan:'Plan',inside:'Inside'};
const ICONS={Undo:'M9 7H4V2M4 7c2-3 5-4 8-4a9 9 0 1 1-8.5 12',Redo:'M15 7h5V2m0 5c-2-3-5-4-8-4a9 9 0 1 0 8.5 12'};
const Note=({children})=><p className="load" role="status">{children}</p>;
class Guard extends Component{state={failed:false};static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed?<Note>The 3D view could not start. Reload the page or try another browser.</Note>:this.props.children}}

export default function App(){
  const k=useKitchen(),{c}=k;
  const [selection,setSelection]=useState(null),[tab,setTab]=useState('Room'),[ready,setReady]=useState(false),[lost,setLost]=useState(false);
  const runs=useMemo(()=>layout(c),[c.room,c.shape,c.island,c.runs]);
  const sel=selection&&find(c,selection.id),m=sel?.m;
  const select=s=>{setSelection(s);if(s)setTab('Modules')};
  const upper=m&&selection.part==='upper'&&m.up!=='none';
  const act=result=>{if(k.apply(result))setSelection(result.select?{id:result.select,part:'base'}:null)};
  const erase=()=>{if(m)act(upper?setUpper(c,m.id,'none'):remove(c,m.id))};
  useEffect(()=>{
    const key=e=>{
      if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&e.target.type!=='range')return;
      if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();erase()}
      else if(e.key==='Escape')setSelection(null);
      else if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){e.preventDefault();e.shiftKey?k.redo():k.undo()}
      else if((e.ctrlKey||e.metaKey)&&e.code==='KeyY'){e.preventDefault();k.redo()}
    };
    addEventListener('keydown',key);return()=>removeEventListener('keydown',key);
  });
  const created=({gl})=>{
    gl.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();setLost(true)});
    gl.domElement.addEventListener('webglcontextrestored',()=>setLost(false));
    if(lowPower)gl.toneMapping=T.NeutralToneMapping;
  };
  return <main>
    <section className="stage">
      <header><h1>Kitchen</h1><p>{c.room.w.toFixed(1)} × {c.room.d.toFixed(1)} m. Click to select, drag to move</p></header>
      {!hasWebGL2?<Note>This browser does not support WebGL 2. Please update it to view the 3D kitchen.</Note>:<Guard>
        <Suspense fallback={null}>
          <Canvas frameloop="demand" shadows={lowPower?true:'soft'} dpr={[1,lowPower?1.5:1.75]} performance={{min:.6}} gl={{antialias:lowPower,powerPreference:'high-performance'}}
            camera={{position:[5,5,7],fov:36,near:.1,far:60}} onCreated={created} onPointerMissed={()=>setSelection(null)}>
            <Scene c={c} runs={runs} selection={selection} onSelect={select} onDrag={k.dragging} low={lowPower} onReady={()=>setReady(true)}/>
          </Canvas>
        </Suspense></Guard>}
      {hasWebGL2&&!ready&&<Note>Loading the 3D kitchen…</Note>}
      {lost&&<Note>The graphics context was lost. Reload the page if the view does not come back.</Note>}
      <div className="times"><button aria-pressed={!c.night} onClick={()=>k.set({night:false})}>Day</button><button aria-pressed={c.night} onClick={()=>k.set({night:true})}>Evening</button></div>
      {k.toast?.text&&<div className={k.toast.info?'toast info':'toast'} role="alert" key={k.toast.id}>{k.toast.text}<button aria-label="Close" onClick={()=>k.notify('')}>✕</button></div>}
      {m&&<div className="actions" role="toolbar" aria-label="Selected item">
        <span>{upper?`Wall unit: ${UPPER[m.up]}`:m.auto?'Filler cabinet':nameOf(m)}</span>
        {m.type==='gap'&&!upper&&<button onClick={()=>act(replace(c,m.id,'door'))}>Put a cabinet</button>}
        <button className="danger" onClick={erase}>{m.type==='gap'&&!upper?'Fill automatically':'Delete'}</button>
        {sel.run!=='island'&&!isTall(m)&&m.up==='none'&&<button onClick={()=>act(setUpper(c,m.id,'door'))}>Add wall unit</button>}
        <button aria-label="Deselect" onClick={()=>setSelection(null)}>✕</button></div>}
      <nav>{Object.entries(VIEWS).map(([v,l])=><button key={v} aria-pressed={c.view===v} onClick={()=>k.set({view:v})}>{l}</button>)}
        <i className="sep"/>
        {[['Undo',k.undo,k.canUndo],['Redo',k.redo,k.canRedo]].map(([label,run,on])=><button key={label} className="hist" onClick={()=>{setSelection(null);run()}} disabled={!on} title={label}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[label]}/></svg><small>{label}</small></button>)}</nav>
    </section>
    <Panel k={k} runs={runs} selection={selection} onSelect={select} tab={tab} setTab={setTab}/>
  </main>;
}
