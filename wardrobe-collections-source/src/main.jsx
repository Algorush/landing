import {lowPower,hasWebGL2} from './device';
import * as T from 'three';
import {useEffect,useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Canvas} from '@react-three/fiber';
import Scene from './Scene';
import {load,covers,COLLECTIONS,FINISH,METAL} from './model';
import './style.css';
import {compose,PRESETS,MAX} from './interior';

const TABS=['Collection','Finishes','Interior'];
const hex=p=>p.slot==='body'||p.slot==='front'?null:'#'+p.mat.color.getHexString();

// front elevation drawn from the real geometry
function Elevation({data,finish}){
  const b=data.box,w=b.max.x-b.min.x,h=b.max.y-b.min.y;
  return <svg viewBox={`${b.min.x} ${-b.max.y} ${w} ${h}`} aria-hidden="true">
    {data.parts.filter(p=>!p.item&&!p.extra).sort((a,c)=>a.geo.boundingBox.max.z-c.geo.boundingBox.max.z).map((p,i)=>{const q=p.geo.boundingBox;
      return <rect key={i} x={q.min.x} y={-q.max.y} width={q.max.x-q.min.x} height={q.max.y-q.min.y} fill={hex(p)||FINISH[finish[p.slot]||'cashmere'][1]} stroke="#0005" strokeWidth=".008"/>})}
  </svg>;
}
function Swatches({title,value,options,set}){
  return <fieldset><legend>{title}<span>{options[value][0]}</span></legend><div className="swatches">
    {Object.entries(options).map(([k,v])=><button key={k} title={v[0]} aria-label={v[0]} aria-pressed={value===k} onClick={()=>set(k)} style={{background:v[1]}}/>)}
  </div></fieldset>;
}
function Switch({label,on,set}){return <button role="switch" aria-checked={on} className="switch" onClick={()=>set(!on)}>{label}<b/></button>}
const start=id=>({body:'oak',front:'cashmere',...COLLECTIONS[id][2],metal:id==='08'?'champagne':id==='06'?'brass':'black'});

function App(){
  const [models,setModels]=useState(),[error,setError]=useState(false),[id,setId]=useState('01');
  const [own,setOwn]=useState({}),[view,setView]=useState({items:true,extra:false,light:true,view:'iso'});
  const [open,setOpen]=useState({}),[tab,setTab]=useState(TABS[0]),[copied,setCopied]=useState('');
  useEffect(()=>{load().then(setModels,e=>{console.error(e);setError(true)})},[]);
  const [inner,setInner]=useState({}),[section,setSection]=useState('1');
  const composed=useMemo(()=>models&&Object.fromEntries(Object.keys(models).map(k=>[k,compose(models[k],inner[k])])),[models,inner]);
  const data=composed?.[id],cfg={...start(id),...own[id],...view};
  const set=k=>v=>{setOwn(o=>({...o,[id]:{...o[id],[k]:v}}));setCopied('')};
  const see=k=>v=>setView(o=>({...o,[k]:v}));
  const behind=data?covers(data):{};
  // opening a drawer opens the doors in front of it; closing a door pushes its drawers in
  const move=(o,list,v)=>{const next={...o};list.forEach(k=>{next[k]=v;
    if(v)behind[k]?.forEach(d=>next[d]=true);
    else Object.entries(behind).forEach(([drawer,doors])=>{if(doors.includes(k))next[drawer]=false})});return next};
  const toggle=k=>setOpen(o=>move(o,[k],!o[k]));
  const keys=t=>[...new Set(data?.parts.filter(p=>p[t]).map(p=>t+p[t]))];
  const doors=keys('door'),drawers=keys('drawer');
  const has=s=>data?.parts.some(p=>p.slot===s);
  const group=(label,list)=>list.length>0&&<Switch label={label} on={list.every(k=>open[k])} set={v=>setOpen(o=>move(o,list,v))}/>;
  const here=data?.spaces.find(s=>s.id===section),custom=inner[id]?.[section];
  const value=data?.fitted[section]??{shelves:3,drawers:0,rail:0};
  // value null restores the section exactly as designed
  const fill=(ids,v)=>{setOpen(o=>Object.fromEntries(Object.entries(o).filter(([key])=>key.startsWith('door'))));setCopied('');setInner(o=>{const next={...o[id]};ids.forEach(s=>{if(v)next[s]=v;else delete next[s]});return {...o,[id]:next}})};
  const counter=(label,key)=><div className="counter"><span>{label}</span><div>
    <button aria-label={`Fewer ${key}`} disabled={!!custom&&value[key]<=0} onClick={()=>fill([section],{...value,[key]:Math.max(0,value[key]-1)})}>−</button>
    <output>{custom?value[key]:'–'}</output>
    <button aria-label={`More ${key}`} disabled={!!custom&&(value[key]>=MAX[key]||custom[key]>value[key])} onClick={()=>fill([section],{...value,[key]:custom?value[key]+1:value[key]})}>+</button></div></div>;
  const size=data&&['x','y','z'].map(a=>Math.round((data.box.max[a]-data.box.min[a])*100));
  const summary=`${COLLECTIONS[id][0]}${has('front')?`, fronts: ${FINISH[cfg.front][0]}`:''}, carcass: ${FINISH[cfg.body][0]}${Object.entries(data?.fitted??{}).map(([s,v])=>`, section ${s}: ${v.shelves} shelves, ${v.drawers} drawers, ${v.rail} rails`).join('')}${has('metal')?`, metal: ${METAL[cfg.metal][0]}`:''}`;
  const copy=()=>{const fail=()=>setCopied(summary);navigator.clipboard?navigator.clipboard.writeText(summary).then(()=>setCopied('Copied'),fail):fail()};
  return <main>
    <section className="stage">
      <header><h1>{COLLECTIONS[id][0]}</h1><p>{COLLECTIONS[id][1]}{size&&`, ${size[0]} × ${size[1]} × ${size[2]} cm`}</p></header>
      {!hasWebGL2?<p className="load">This browser does not support WebGL 2.</p>:data?<Canvas onCreated={({gl})=>{if(lowPower)gl.toneMapping=T.NeutralToneMapping;gl.domElement.addEventListener('webglcontextlost',e=>e.preventDefault())}} shadows="soft" camera={{fov:34,near:.1,far:60}} dpr={[1,lowPower?1.5:1.75]}><Scene marker={tab===TABS[2]?here:null} data={data} id={id} cfg={cfg} open={open} toggle={toggle}/></Canvas>
        :<p className="load">{error?'The model could not be loaded. Please reload in an up-to-date browser.':'Loading model…'}</p>}
      <nav>{[['iso','Overview'],['front','Front'],['side','Side']].map(([k,l])=><button key={k} aria-pressed={view.view===k} onClick={()=>see('view')(k)}>{l}</button>)}</nav>
    </section>
    <aside>
      <div role="tablist">{TABS.map(t=><button role="tab" key={t} aria-selected={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>
      <div className="body">
        {tab===TABS[0]&&<div className="cards">{models&&Object.entries(COLLECTIONS).map(([k,c])=><button key={k} aria-pressed={id===k} onClick={()=>{setId(k);setSection('1');setOpen({});setCopied('')}}>
          <Elevation data={composed[k]} finish={{...start(k),...own[k]}}/><strong>{c[0]}</strong><small>{c[1]}</small></button>)}</div>}
        {tab===TABS[1]&&<>{has('front')&&<Swatches title="Fronts" value={cfg.front} options={FINISH} set={set('front')}/>}
          <Swatches title="Carcass and shelves" value={cfg.body} options={FINISH} set={set('body')}/>
          {has('metal')&&<Swatches title="Metal" value={cfg.metal} options={METAL} set={set('metal')}/>}</>}
        {tab===TABS[2]&&<>{here&&<><fieldset><legend>Section<span>{Math.round((here.x1-here.x0)*100)} cm wide</span></legend><div className="chips sections">
            {data.spaces.map(s=><button key={s.id} aria-label={`Section ${s.id}`} aria-pressed={section===s.id} onClick={()=>setSection(s.id)}>{s.id}{inner[id]?.[s.id]?' •':''}</button>)}</div></fieldset>
          <fieldset><legend>Layout</legend><div className="chips">
            <button aria-pressed={!custom} onClick={()=>fill([section],null)}>As designed</button>
            {Object.entries(PRESETS).map(([name,v])=><button key={name} aria-pressed={!!custom&&['shelves','drawers','rail'].every(k=>custom[k]===v[k])} onClick={()=>fill([section],v)}>{name}</button>)}</div></fieldset>
          {counter('Shelves','shelves')}{counter('Drawers','drawers')}
          <fieldset><legend>Hanging rail</legend><div className="chips sections">{['None','Single','Double'].map((label,n)=><button key={n} aria-pressed={!!custom&&custom.rail===n} onClick={()=>fill([section],{...value,rail:n})}>{label}</button>)}</div></fieldset>
          {custom&&value.shelves<custom.shelves&&<p className="hint">Only {value.shelves} shelves fit in this section with these settings.</p>}
          {custom&&<button className="apply" onClick={()=>fill(data.spaces.map(s=>s.id),custom)}>Apply to all sections</button>}</>}
          {group('Open doors',doors)}{group('Open drawers',drawers)}
          <Switch label="Items on shelves" on={view.items} set={see('items')}/>
          {has('led')&&<Switch label="Lighting" on={view.light} set={see('light')}/>}
          <p className="hint">You can also open a door or drawer by clicking it on the model.</p></>}
      </div>
      <footer><button onClick={copy}>Copy configuration</button><p role="status">{copied}</p></footer>
    </aside>
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);
