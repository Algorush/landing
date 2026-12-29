import {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Canvas} from '@react-three/fiber';
import Scene from './Scene';
import {TYPES,UPPER,RUNS,SHAPES,mk,defaults,layout,activeRuns,aim,moveAt} from './layout';
import {LIB,METAL} from './materials';
import './style.css';

const KEY='kitchen-config-v2';
const SURF={front:['Нижние фасады',['cashmere','white','sage','graphite','navy','clay','oak','walnut']],
  upper:['Верхние фасады',['cashmere','white','sage','graphite','navy','clay','oak','walnut']],
  body:['Корпус',['cashmere','white','graphite','oak','walnut']],top:['Столешница',['calacatta','nero','cement','oak','walnut']],
  splash:['Фартук',['calacatta','nero','cement','tileW','tileG','oak']],floor:['Пол',['oak','walnut','cement','calacatta','nero']],
  wall:['Стены',['wallLight','wallSand','wallGreen','wallBlue','wallDark']]};
const STYLE={slab:'Гладкие',frame:'Рамочные',fluted:'Рифлёные'},HANDLE={bar:'Скобы',knob:'Кнопки',none:'Без ручек'};
const PRESETS={
  'Тёплый минимализм':{front:'cashmere',upper:'cashmere',body:'oak',top:'calacatta',splash:'calacatta',floor:'oak',wall:'wallLight',metal:'brass',style:'slab',handle:'none'},
  'Прованс':{front:'sage',upper:'white',body:'white',top:'oak',splash:'tileW',floor:'oak',wall:'wallSand',metal:'bronze',style:'frame',handle:'knob'},
  'Графит и орех':{front:'graphite',upper:'walnut',body:'walnut',top:'nero',splash:'nero',floor:'cement',wall:'wallLight',metal:'black',style:'fluted',handle:'bar'},
  'Синяя классика':{front:'navy',upper:'white',body:'white',top:'calacatta',splash:'tileW',floor:'walnut',wall:'wallBlue',metal:'brass',style:'frame',handle:'bar'}};
const VIEWS={iso:'Общий',front:'Спереди',plan:'План',inside:'Внутри'};

function initial(){
  const base={...defaults(),look:PRESETS['Тёплый минимализм'],light:true,night:false,view:'iso'};
  try{const s=JSON.parse(localStorage.getItem(KEY));if(s?.runs&&s?.room&&s?.look)return {...base,...s,view:'iso'}}catch{}
  return base;
}
function Chips({value,options,set}){return <div className="chips">{Object.entries(options).map(([k,v])=><button key={k} aria-pressed={value===k} onClick={()=>set(k)}>{v}</button>)}</div>}
const Switch=({label,on,set})=><button role="switch" aria-checked={on} className="switch" onClick={()=>set(!on)}>{label}<b/></button>;
const cm=v=>Math.round(v*100)+' см';

function App(){
  const [c,setC]=useState(initial),[tab,setTab]=useState('Комната'),[sel,setSel]=useState(null),[run,setRun]=useState('back'),[msg,setMsg]=useState(''),[hist,setHist]=useState({past:[],future:[]}),[held,setHeld]=useState(false),[part,pick]=useState('base');
  useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(c))}catch{}},[c]);
  const runs=layout(c),names=activeRuns(c),cur=names.includes(run)?run:'back';
  const set=(k,v)=>setC(s=>({...s,[k]:v}));
  const change=fn=>{setC(fn);setMsg('')};
  // one history step per visible change, recorded when the pointer is released
  const saved=({room,shape,island,runs,look,decor,pendants})=>({room,shape,island,runs,look,decor:decor!==false,pendants:pendants!==false});
  const visible=JSON.stringify([c.room,c.shape,c.island,c.look,c.decor!==false,c.pendants!==false,
    Object.entries(runs).map(([k,g])=>[k,g.items.map(m=>[m.type,m.w.toFixed(2),m.up]),g.over.map(m=>m.type)])]);
  const last=useRef(null);
  useEffect(()=>{
    if(held)return;
    const record=()=>{
      const before=last.current;
      if(before&&before.visible!==visible)setHist(h=>({past:[...h.past.slice(-29),before.state],future:[]}));
      last.current={visible,state:saved(c)};
    };
    if(!last.current)return record();
    // the last drag move can render after the release, so wait until the layout settles
    const timer=setTimeout(record,300);return()=>clearTimeout(timer);
  },[c,held]);
  useEffect(()=>{
    const down=()=>setHeld(true),up=e=>{if(e.type!=='blur'||e.target===window)setHeld(false)};
    const events=[['pointerdown',down],['pointerup',up],['pointercancel',up],['blur',up]];
    events.forEach(([n,fn])=>window.addEventListener(n,fn,true));
    return()=>events.forEach(([n,fn])=>window.removeEventListener(n,fn,true));
  },[]);
  const step=(from,to)=>{
    if(!hist[from].length)return;
    const state=hist[from].at(-1);
    setHist({...hist,[from]:hist[from].slice(0,-1),[to]:[...hist[to],last.current.state]});
    last.current=null;setC(s=>({...s,...state}));setSel(null);setMsg('');
  };
  const undo=()=>step('past','future'),redo=()=>step('future','past');
  useEffect(()=>{
    const key=e=>{
      if(!(e.ctrlKey||e.metaKey))return;
      if(e.code==='KeyZ'){e.preventDefault();e.shiftKey?redo():undo()}
      if(e.code==='KeyY'){e.preventDefault();redo()}
    };
    window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
  });
  const where=names.find(k=>c.runs[k].some(m=>m.id===sel)||runs[k].items.some(m=>m.id===sel));
  const module=where&&(c.runs[where].find(m=>m.id===sel)||runs[where].items.find(m=>m.id===sel));
  // an automatic filler becomes a real module (with its neighbours) the moment it is edited
  const editable=()=>{
    if(!module.auto)return {list:c.runs[where],id:sel};
    let id;const made=runs[where].items.filter(m=>m.auto).map(m=>{const n=mk(m.type,{w:m.w,up:m.up});if(m.id===sel)id=n.id;return n});
    const fit=c.runs[where].filter(m=>!runs[where].over.some(o=>o.id===m.id)),over=c.runs[where].filter(m=>!fit.includes(m));
    return {list:[...fit,...made,...over],id};
  };
  const apply=fn=>{const {list,id}=editable();change(s=>({...s,runs:{...s.runs,[where]:fn(list,id)}}));return id};
  const edit=patch=>setSel(apply((l,id)=>l.map(m=>m.id===id?{...m,...patch,filler:false}:m)))
  const erase=()=>{
    if(!module)return;
    if(part==='upper'&&module.up!=='none'&&where!=='island'&&!TYPES[module.type][3])return edit({up:'none'});
    if(module.type==='gap'){apply((l,id)=>l.filter(m=>m.id!==id));return setSel(null)} // second delete closes the space
    edit({type:'gap',up:'none'});pick('base');
  };
  const restore=()=>edit({type:'door',up:where==='island'?'none':'door'});
  useEffect(()=>{
    const key=e=>{if((e.key==='Delete'||e.key==='Backspace')&&!/INPUT|SELECT/.test(e.target.tagName)){e.preventDefault();erase()}};
    window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
  });
  const moveTo=(s,id,to,index)=>{
    const from=Object.keys(s.runs).find(k=>s.runs[k].some(m=>m.id===id)),item=s.runs[from].find(m=>m.id===id);
    const next={...s.runs,[from]:s.runs[from].filter(m=>m.id!==id)};
    next[to]=[...next[to]];next[to].splice(index,0,item);
    return next[to].indexOf(item)===s.runs[from].indexOf(item)&&from===to?s:{...s,runs:next};
  };
  const shift=step=>{const {list,id}=editable(),from=list.findIndex(m=>m.id===id),i=from+step;if(i<0||i>=list.length)return;const next=[...list];next.splice(i,0,...next.splice(from,1));change(s=>({...s,runs:{...s.runs,[where]:next}}));setSel(id)};
  // dragging in 3D: every move is computed from the state the drag started with
  const drag=useRef(null);
  const drop=(id,ray)=>{
    if(!id){drag.current=null;return}
    const first=!drag.current;
    if(first){
      const tallOne=!!TYPES[c.runs[Object.keys(c.runs).find(k=>c.runs[k].some(i=>i.id===id))]?.find(i=>i.id===id)?.type]?.[3];
      const at=aim(c,ray,tallOne),m=names.flatMap(k=>runs[k].items.map(i=>({...i,run:k}))).find(i=>i.id===id);
      drag.current={base:c,tallOne,grab:at&&m&&at.k===m.run?at.t-m.t:0};
    }
    const {base,grab,tallOne}=drag.current,at=aim(base,ray,tallOne);
    if(at)setC(moveAt(base,id,at.k,at.t-grab));
  };
  const add=type=>{const m=mk(type,{up:type==='hob'?'hood':'door'});change(s=>({...s,runs:{...s.runs,[cur]:[...s.runs[cur],m]}}));setSel(m.id)};
  const select=id=>{if(id&&sel!==id){setTab('Модули');setRun(names.find(k=>runs[k].items.some(m=>m.id===id)||c.runs[k].some(m=>m.id===id)))}setSel(id)};

  const used=names.flatMap(k=>runs[k].items.filter(m=>!m.auto));
  const missing=[['sink','мойка'],['hob','варочная панель'],['fridge','холодильник']].filter(([t])=>!used.some(m=>m.type===t)).map(x=>x[1]);
  const over=names.flatMap(k=>runs[k].over);
  const summary=[`Кухня ${c.room.w} × ${c.room.d} м, высота ${c.room.h} м. ${SHAPES[c.shape][0]}.`,
    ...names.map(k=>`${RUNS[k]}: ${runs[k].items.map(m=>`${TYPES[m.type]?.[0]||'Доборная панель'} ${cm(m.w)}`).join('; ')}`),
    ...Object.entries(SURF).map(([k,[l]])=>`${l}: ${LIB[c.look[k]][0]}`),`Фасады: ${STYLE[c.look.style]}, ${HANDLE[c.look.handle].toLowerCase()}, ${METAL[c.look.metal][0].toLowerCase()}`].join('\n');
  const copy=()=>{const fail=()=>setMsg(summary);navigator.clipboard?navigator.clipboard.writeText(summary).then(()=>setMsg('Спецификация скопирована'),fail):fail()};
  const look=(k,v)=>change(s=>({...s,look:{...s.look,[k]:v}}));

  return <main>
    <section className="stage">
      <header><h1>Кухня</h1><p>{c.room.w.toFixed(1)} × {c.room.d.toFixed(1)} м. Модули можно перетаскивать мышью</p></header>
      <Canvas shadows="soft" dpr={[1,1.75]} camera={{position:[5,5,7],fov:36,near:.1,far:60}} onPointerMissed={()=>setSel(null)}>
        <Scene c={c} runs={runs} look={c.look} sel={sel} select={select} drop={drop} pick={pick}/></Canvas>
      <div className="times"><button aria-pressed={!c.night} onClick={()=>set('night',false)}>День</button><button aria-pressed={c.night} onClick={()=>set('night',true)}>Вечер</button></div>
      {module&&<div className="actions" role="toolbar" aria-label="Выбранный элемент">
        <span>{part==='upper'&&module.up!=='none'&&!TYPES[module.type][3]?`Верх: ${UPPER[module.up]}`:TYPES[module.type][0]}</span>
        {module.type==='gap'&&<button onClick={restore}>Вернуть шкаф</button>}
        <button className="danger" onClick={erase}>{module.type==='gap'?'Сдвинуть ряд':'Удалить'}</button>
        {where!=='island'&&!TYPES[module.type][3]&&module.up==='none'&&<button onClick={()=>edit({up:'door'})}>Добавить верх</button>}
        <button aria-label="Снять выделение" onClick={()=>setSel(null)}>✕</button></div>}
      <nav>{Object.entries(VIEWS).map(([k,l])=><button key={k} aria-pressed={c.view===k} onClick={()=>set('view',k)}>{l}</button>)}<i className="sep"/>
        {[['Отменить',undo,hist.past,'Ctrl+Z','M9 7H4V2M4 7c2-3 5-4 8-4a9 9 0 1 1-8.5 12'],['Вернуть',redo,hist.future,'Ctrl+Shift+Z','M15 7h5V2m0 5c-2-3-5-4-8-4a9 9 0 1 0 8.5 12']].map(([label,run,list,keys,path])=>
          <button key={label} className="hist" onClick={run} disabled={!list.length} title={`${label} (${keys})`}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path}/></svg><small>{label}</small></button>)}</nav>
    </section>
    <aside>
      <div role="tablist">{['Комната','Модули','Фасады','Материалы'].map(t=><button role="tab" key={t} aria-selected={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>
      <div className="body">
        {(over.length>0||missing.length>0)&&<p className="warn" role="status">{over.length>0&&`Не помещается: ${over.map(m=>TYPES[m.type][0].toLowerCase()).join(', ')}. Увеличьте комнату или уберите модуль. `}{missing.length>0&&`На кухне нет: ${missing.join(', ')}.`}</p>}
        {tab==='Комната'&&<>
          {[['w','Ширина',2.6,6],['d','Глубина',2.6,6],['h','Высота потолка',2.4,3.2]].map(([k,l,min,max])=><label className="range" key={k}><span>{l}<output>{c.room[k].toFixed(1)} м</output></span>
            <input type="range" min={min} max={max} step=".1" value={c.room[k]} onChange={e=>set('room',{...c.room,[k]:+e.target.value})}/></label>)}
          <fieldset><legend>Форма гарнитура</legend><Chips value={c.shape} options={Object.fromEntries(Object.entries(SHAPES).map(([k,v])=>[k,v[0]]))} set={v=>change(s=>({...s,shape:v}))}/></fieldset>
          <Switch label="Остров" on={c.island} set={v=>change(s=>({...s,island:v}))}/>
          {c.island&&c.room.d<2.8&&<p className="hint">Остров появится при глубине комнаты от 2,8 м.</p>}
          <button className="link" onClick={()=>{change(s=>({...s,...defaults()}));setSel(null)}}>Вернуть начальную планировку</button></>}
        {tab==='Модули'&&<>
          <Chips value={cur} options={Object.fromEntries(names.map(k=>[k,RUNS[k]]))} set={k=>{setRun(k);setSel(null)}}/>
          <ol className="modules">{c.runs[cur].map(m=><li key={m.id}><button aria-pressed={sel===m.id} className={runs[cur].over.some(o=>o.id===m.id)?'over':''} onClick={()=>select(m.id)}>{TYPES[m.type][0]}<span>{cm(m.w)}</span></button></li>)}</ol>
          {module&&where===cur&&<fieldset className="editor"><legend>{TYPES[module.type][0]}</legend>
            <div className="row"><button onClick={()=>shift(-1)}>← Раньше</button><button onClick={()=>shift(1)}>Дальше →</button><button onClick={erase}>Удалить</button></div>
            <label>Тип<select value={module.type} onChange={e=>{const t=e.target.value;edit({type:t,w:TYPES[t][2].includes(module.w)?module.w:TYPES[t][1],up:t==='hob'?'hood':module.up})}}>{Object.entries(TYPES).map(([k,v])=><option key={k} value={k}>{v[0]}</option>)}</select></label>
            <label>Ширина<select value={module.w} onChange={e=>edit({w:+e.target.value})}>{[...new Set([...TYPES[module.type][2],module.w])].map(w=><option key={w} value={w}>{cm(w)}</option>)}</select></label>
            {where!=='island'&&!TYPES[module.type][3]&&<label>Над модулем<select value={module.up} onChange={e=>edit({up:e.target.value})}>{Object.entries(UPPER).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>}
            <label>Расположение<select value={where} onChange={e=>{const to=e.target.value,{list,id}=editable();change(s=>moveTo({...s,runs:{...s.runs,[where]:list}},id,to,s.runs[to].length));setSel(id);setRun(to)}}>{names.filter(k=>k!=='island'||!TYPES[module.type][3]).map(k=><option key={k} value={k}>{RUNS[k]}</option>)}</select></label>
          </fieldset>}
          <fieldset><legend>Добавить: {RUNS[cur].toLowerCase()}</legend><div className="chips">{Object.entries(TYPES).map(([k,v])=><button key={k} onClick={()=>add(k)}>{v[0]}</button>)}</div></fieldset></>}
        {tab==='Фасады'&&<><fieldset><legend>Готовые стили</legend><Chips value={Object.keys(PRESETS).find(k=>Object.entries(PRESETS[k]).every(([a,b])=>c.look[a]===b))} options={Object.fromEntries(Object.keys(PRESETS).map(k=>[k,k]))} set={k=>change(s=>({...s,look:PRESETS[k]}))}/></fieldset>
          <fieldset><legend>Тип фасада</legend><Chips value={c.look.style} options={STYLE} set={v=>look('style',v)}/></fieldset>
          <fieldset><legend>Ручки</legend><Chips value={c.look.handle} options={HANDLE} set={v=>look('handle',v)}/></fieldset>
          <fieldset><legend>Металл</legend><Chips value={c.look.metal} options={Object.fromEntries(Object.entries(METAL).map(([k,v])=>[k,v[0]]))} set={v=>look('metal',v)}/></fieldset>
          <Switch label="Декор" on={c.decor!==false} set={v=>set('decor',v)}/>
          <Switch label="Светильники над островом" on={c.pendants!==false} set={v=>set('pendants',v)}/>
          <Switch label="Подсветка и лампы" on={c.light} set={v=>set('light',v)}/></>}
        {tab==='Материалы'&&Object.entries(SURF).map(([k,[label,list]])=><fieldset key={k}><legend>{label}<span>{LIB[c.look[k]][0]}</span></legend><div className="swatches">
          {list.map(v=><button key={v} title={LIB[v][0]} aria-label={`${label}: ${LIB[v][0]}`} aria-pressed={c.look[k]===v} style={{background:LIB[v][1]}} onClick={()=>look(k,v)}/>)}</div></fieldset>)}
      </div>
      <footer><button onClick={copy}>Скопировать спецификацию</button><p role="status">{msg}</p></footer>
    </aside>
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);
