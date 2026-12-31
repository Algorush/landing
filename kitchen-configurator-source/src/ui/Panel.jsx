import {useState} from 'react';
import {TYPES,UPPER,RUNS,SHAPES,nameOf,isTall,activeRuns,add,replace,remove,setUpper,toRun,step,find,defaults} from '../model/layout';
import {LIB,METAL} from '../scene/materials';
import {SURF,STYLE,HANDLE} from './options';
import {PRESETS} from '../state/presets';

export const cm=v=>Math.round(v*100)+' cm';
function Chips({value,options,set}){return <div className="chips">{Object.entries(options).map(([k,v])=><button key={k} aria-pressed={value===k} onClick={()=>set(k)}>{v}</button>)}</div>}
const Switch=({label,on,set})=><button role="switch" aria-checked={on} className="switch" onClick={()=>set(!on)}>{label}<b/></button>;

function Modules({k,runs,selection,onSelect,run,setRun}){
  const {c}=k,names=activeRuns(c),sel=selection&&find(c,selection.id),cur=sel?sel.run:names.includes(run)?run:'back';
  const act=result=>{if(k.apply(result)&&'select' in result)onSelect(result.select?{id:result.select,part:'base'}:null)};
  const m=sel?.m;
  return <>
    <Chips value={cur} options={Object.fromEntries(names.map(n=>[n,RUNS[n]]))} set={n=>{setRun(n);onSelect(null)}}/>
    <p className="hint">The wall from start to end. Grey rows are filled automatically.</p>
    <ol className="modules">{runs[cur].items.map(i=><li key={i.id}><button aria-pressed={selection?.id===i.id} className={i.auto||i.type==='gap'?'soft':''} onClick={()=>onSelect({id:i.id,part:'base'})}>{i.auto?'Filler cabinet':nameOf(i)}<span>{cm(i.w)}</span></button></li>)}</ol>
    {m&&<fieldset className="editor"><legend>Selected: {m.auto?'Filler cabinet':nameOf(m)}</legend>
      {!m.auto&&m.type!=='gap'&&<div className="row"><button onClick={()=>act(step(c,m.id,-1))}>← Earlier</button><button onClick={()=>act(step(c,m.id,1))}>Later →</button></div>}
      {TYPES[m.type]&&!m.auto&&<label>Width<select value={m.w} onChange={e=>act(replace(c,m.id,m.type,+e.target.value))}>{[...new Set([...TYPES[m.type][2],m.w])].map(w=><option key={w} value={w}>{cm(w)}</option>)}</select></label>}
      {cur!=='island'&&!isTall(m)&&<label>Above<select value={m.up} onChange={e=>act(setUpper(c,m.id,e.target.value))}>{Object.entries(UPPER).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>}
      {!m.auto&&<label>Wall<select value={cur} onChange={e=>{const r=toRun(c,m.id,e.target.value);if(k.apply(r))setRun(e.target.value)}}>{names.map(n=><option key={n} value={n}>{RUNS[n]}</option>)}</select></label>}
    </fieldset>}
    <fieldset><legend>{m?'Replace selected with':`Add to the ${RUNS[cur].toLowerCase()}`}</legend>
      <div className="chips">{Object.entries(TYPES).map(([type,[name]])=>{
        const attempt=()=>m?replace(c,m.id,type):add(c,cur,type),error=attempt().error;
        return <button key={type} className={error?'na':''} aria-disabled={!!error} title={error} onClick={()=>act(attempt())}>{name}</button>})}</div>
      <p className="hint">{m?'Deselect (✕) to add a new module instead. ':''}Greyed items do not fit; tap one to see why.</p>
    </fieldset></>;
}

export default function Panel({k,runs,selection,onSelect,tab,setTab}){
  const [run,setRun]=useState('back'),[msg,setMsg]=useState('');
  const {c}=k;
  const look=(key,v)=>k.change({look:{...c.look,[key]:v}});
  const summary=()=>[`Kitchen ${c.room.w} × ${c.room.d} m, height ${c.room.h} m. ${SHAPES[c.shape][0]}.`,
    ...Object.entries(runs).map(([n,g])=>`${RUNS[n]}: ${g.items.map(i=>`${i.auto?'Filler cabinet':nameOf(i)} ${cm(i.w)}`).join('; ')}`),
    ...Object.entries(SURF).map(([key,[l]])=>`${l}: ${LIB[c.look[key]][0]}`),`Fronts: ${STYLE[c.look.style]}, ${HANDLE[c.look.handle].toLowerCase()}, ${METAL[c.look.metal][0].toLowerCase()}`].join('\n');
  const copy=()=>{const text=summary(),fail=()=>setMsg(text);navigator.clipboard?navigator.clipboard.writeText(text).then(()=>setMsg('Specification copied'),fail):fail()};
  return <aside>
    <div role="tablist">{['Room','Modules','Fronts','Materials'].map(t=><button role="tab" key={t} aria-selected={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>
    <div className="body">
      {tab==='Room'&&<>
        {[['w','Width',2.6,6],['d','Depth',2.6,6],['h','Ceiling height',2.4,3.2]].map(([key,l,min,max])=><label className="range" key={key}><span>{l}<output>{c.room[key].toFixed(1)} m</output></span>
          <input type="range" min={min} max={max} step=".1" value={c.room[key]} onPointerDown={k.begin} onPointerUp={k.end} onPointerCancel={k.end} onBlur={k.end}
            onChange={e=>{const room={...c.room,[key]:+e.target.value};k.preview({...c,room})}} onKeyDown={k.begin} onKeyUp={k.end}/></label>)}
        <fieldset><legend>Layout shape</legend><Chips value={c.shape} options={Object.fromEntries(Object.entries(SHAPES).map(([v,s])=>[v,s[0]]))} set={v=>k.change({shape:v})}/></fieldset>
        <Switch label="Island" on={c.island} set={v=>{k.change({island:v});onSelect(null)}}/>
        {c.island&&c.room.d<2.8&&<p className="hint">The island appears when the room is at least 2.8 m deep.</p>}
        <button className="link" onClick={()=>{k.change(defaults());onSelect(null)}}>Restore starting layout</button></>}
      {tab==='Modules'&&<Modules k={k} runs={runs} selection={selection} onSelect={onSelect} run={run} setRun={setRun}/>}
      {tab==='Fronts'&&<><fieldset><legend>Style presets</legend><Chips value={Object.keys(PRESETS).find(n=>Object.entries(PRESETS[n]).every(([a,b])=>c.look[a]===b))} options={Object.fromEntries(Object.keys(PRESETS).map(n=>[n,n]))} set={n=>k.change({look:PRESETS[n]})}/></fieldset>
        <fieldset><legend>Front style</legend><Chips value={c.look.style} options={STYLE} set={v=>look('style',v)}/></fieldset>
        <fieldset><legend>Handles</legend><Chips value={c.look.handle} options={HANDLE} set={v=>look('handle',v)}/></fieldset>
        <fieldset><legend>Metal</legend><Chips value={c.look.metal} options={Object.fromEntries(Object.entries(METAL).map(([v,x])=>[v,x[0]]))} set={v=>look('metal',v)}/></fieldset>
        <Switch label="Decor" on={c.decor!==false} set={v=>k.change({decor:v})}/>
        <Switch label="Pendants over island" on={c.pendants!==false} set={v=>k.change({pendants:v})}/>
        <Switch label="Lighting and lamps" on={c.light} set={v=>k.set({light:v})}/></>}
      {tab==='Materials'&&Object.entries(SURF).map(([key,[label,list]])=><fieldset key={key}><legend>{label}<span>{LIB[c.look[key]][0]}</span></legend><div className="swatches">
        {list.map(v=><button key={v} title={LIB[v][0]} aria-label={`${label}: ${LIB[v][0]}`} aria-pressed={c.look[key]===v} style={{background:LIB[v][1]}} onClick={()=>look(key,v)}/>)}</div></fieldset>)}
    </div>
    <footer><button onClick={copy}>Copy specification</button><p role="status">{msg}</p></footer>
  </aside>;
}
