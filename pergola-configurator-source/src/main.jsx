import {lowPower,hasWebGL2} from './device';
import * as T from 'three';
import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Canvas} from '@react-three/fiber';
import Scene from './Scene';
import {FRAME,FABRIC} from './parts';
import './style.css';

const ROOF={alu:'Aluminium louvres',teak:'Timber louvres',canvas:'Fabric canopy',glass:'Glass',trellis:'Timber trellis',none:'Open top'};
const WALL={none:'No wall',screen:'Zip screen',glass:'Glass',slats:'Timber slats',louvre:'Aluminium louvres',curtain:'Curtains',lattice:'Lattice'};
const SIDE={back:'Back',left:'Left',right:'Right',front:'Front'};
const BLADE={white:FRAME.white,graphite:FRAME.graphite,bronze:FRAME.bronze};
const sw=v=>v[2]===undefined&&v[1]?.[0]!=='#'?(v[1]==='oak'?'#9a7148':'#8c4a31'):v[1];
const none={back:'none',left:'none',right:'none',front:'none'};
const PRESETS={
  'Lounge':{roof:'alu',frame:'graphite',blade:'white',open:.35,vines:false,walls:{...none,back:'slats',left:'screen'}},
  'Garden':{roof:'trellis',frame:'cedar',wood:'cedar',vines:true,walls:{...none,back:'lattice'}},
  'Pavilion':{roof:'glass',frame:'graphite',open:0,vines:false,walls:{back:'glass',left:'glass',right:'glass',front:'none'}},
  'Resort':{roof:'canvas',frame:'white',fabric:'ivory',open:.15,vines:false,walls:{...none,left:'curtain',right:'curtain'}}};
const TIME={day:'Day',evening:'Evening',night:'Night'};
const VIEWS={iso:'Overview',front:'Front',inside:'Inside',top:'Top'};

function Choices({title,value,options,set,swatch}){
  return <fieldset><legend>{title}{swatch&&<span>{options[value]?.[0]}</span>}</legend><div className={swatch?'swatches':'chips'}>
    {Object.entries(options).map(([k,v])=><button key={k} aria-pressed={value===k} title={swatch?v[0]:undefined} aria-label={swatch?v[0]:undefined} style={swatch?{background:sw(v)}:undefined} onClick={()=>set(k)}>{!swatch&&v}</button>)}
  </div></fieldset>;
}
function Range({label,value,min,max,step,show,set}){
  return <label className="range"><span>{label}<output>{show}</output></span><input type="range" min={min} max={max} step={step} value={value} onChange={e=>set(+e.target.value)}/></label>;
}
const Switch=({label,on,set})=><button role="switch" aria-checked={on} className="switch" onClick={()=>set(!on)}>{label}<b/></button>;

function App(){
  const [c,setC]=useState({w:4,d:3.4,h:2.7,wood:'oak',fabric:'mushroom',drop:.75,light:true,time:'day',exposure:1,lamp:1,view:'iso',...PRESETS['Lounge']});
  const [tab,setTab]=useState('Size'),[side,setSide]=useState('back'),[msg,setMsg]=useState('');
  const set=k=>v=>{setC(s=>({...s,[k]:v}));setMsg('')};
  const wall=v=>set('walls')(side==='all'?{back:v,left:v,right:v,front:v}:{...c.walls,[side]:v});
  const area=(c.w*c.d).toFixed(1);
  const walls=Object.entries(c.walls).filter(([,v])=>v!=='none').map(([k,v])=>`${SIDE[k].toLowerCase()}: ${WALL[v].toLowerCase()}`).join(', ');
  const summary=`Pergola ${c.w} × ${c.d} m, height ${c.h} m. Roof: ${ROOF[c.roof]}. Frame: ${FRAME[c.frame][0]}. Walls: ${walls||'none'}.`;
  const copy=()=>{const fail=()=>setMsg(summary);navigator.clipboard?navigator.clipboard.writeText(summary).then(()=>setMsg('Copied'),fail):fail()};
  const m=v=>v.toFixed(1)+' m';
  const slats=c.roof==='alu'||c.roof==='teak';
  return <main>
    <section className="stage">
      <header><h1>Pergola</h1><p>{m(c.w)} × {m(c.d)}, area {area} m²</p></header>
      {!hasWebGL2?<p className="load">This browser does not support WebGL 2.</p>:<Canvas onCreated={({gl})=>{if(lowPower)gl.toneMapping=T.NeutralToneMapping;gl.domElement.addEventListener('webglcontextlost',e=>e.preventDefault())}} shadows="soft" dpr={[1,lowPower?1.5:1.75]} camera={{position:[7,4,8],fov:35,near:.1,far:90}}><Scene c={c}/></Canvas>}
      <nav>{Object.entries(VIEWS).map(([k,l])=><button key={k} aria-pressed={c.view===k} onClick={()=>set('view')(k)}>{l}</button>)}</nav>
      <div className="times" role="group" aria-label="Time of day">{Object.entries(TIME).map(([k,l])=><button key={k} aria-pressed={c.time===k} onClick={()=>set('time')(k)}>{l}</button>)}</div>
    </section>
    <aside>
      <div role="tablist">{['Size','Roof','Walls','Finishes','Light'].map(t=><button role="tab" key={t} aria-selected={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>
      <div className="body">
        {tab==='Size'&&<><Range label="Width" min={2.5} max={7} step={.1} value={c.w} show={m(c.w)} set={set('w')}/>
          <Range label="Depth" min={2.5} max={6} step={.1} value={c.d} show={m(c.d)} set={set('d')}/>
          <Range label="Height" min={2.2} max={3.5} step={.1} value={c.h} show={m(c.h)} set={set('h')}/>
          <fieldset><legend>Presets</legend><div className="chips">{Object.entries(PRESETS).map(([k,p])=><button key={k} onClick={()=>setC(s=>({...s,...p}))}>{k}</button>)}</div></fieldset></>}
        {tab==='Roof'&&<><Choices title="Roof material" value={c.roof} options={ROOF} set={set('roof')}/>
          {(slats||c.roof==='canvas'||c.roof==='glass')&&<Range label={slats?'Louvre angle':'Roof opening'} min={0} max={1} step={.05} value={c.open} show={slats?Math.round(c.open*86)+'°':Math.round(c.open*100)+' %'} set={set('open')}/>}
          <Switch label="Wisteria" on={c.vines} set={set('vines')}/></>}
        {tab==='Walls'&&<><Choices title="Side" value={side} options={{...SIDE,all:'All sides'}} set={setSide}/>
          <Choices title="Wall material" value={side==='all'?(new Set(Object.values(c.walls)).size===1?c.walls.back:''):c.walls[side]} options={WALL} set={wall}/>
          {Object.values(c.walls).includes('screen')&&<Range label="Screens lowered" min={.1} max={1} step={.05} value={c.drop} show={Math.round(c.drop*100)+' %'} set={set('drop')}/>}</>}
        {tab==='Finishes'&&<><Choices swatch title="Frame" value={c.frame} options={FRAME} set={set('frame')}/>
          {c.roof==='alu'&&<Choices swatch title="Louvres" value={c.blade} options={BLADE} set={set('blade')}/>}
          <Choices swatch title="Timber" value={c.wood} options={{oak:['Thermo oak','oak'],cedar:['Red cedar','cedar']}} set={set('wood')}/>
          <Choices swatch title="Fabric" value={c.fabric} options={FABRIC} set={set('fabric')}/></>}
        {tab==='Light'&&<><Choices title="Time of day" value={c.time} options={TIME} set={set('time')}/>
          <Range label="Ambient light" min={.4} max={1.8} step={.05} value={c.exposure} show={Math.round(c.exposure*100)+' %'} set={set('exposure')}/>
          <Switch label="Lamps" on={c.light} set={set('light')}/>
          {c.light&&<Range label="Lamp brightness" min={.2} max={2} step={.05} value={c.lamp} show={Math.round(c.lamp*100)+' %'} set={set('lamp')}/>}</>}
      </div>
      <footer><button onClick={copy}>Copy configuration</button><p role="status">{msg}</p></footer>
    </aside>
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);
