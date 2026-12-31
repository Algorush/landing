import {useCallback,useEffect,useRef,useState} from 'react';
import {defaults,validate,drag} from '../model/layout';
import {PRESETS} from './presets';

const KEY='kitchen-config-v3';
const last=a=>a[a.length-1];
const initial=()=>{
  const base={...defaults(),look:PRESETS['Warm minimal'],light:true,night:false,view:'iso'};
  try{const s=JSON.parse(localStorage.getItem(KEY));if(s?.runs&&s?.room&&s?.look&&!validate({...base,...s}))return {...base,...s,view:'iso'}}catch{}
  return base;
};

// Configuration + undo/redo. One user action (or one whole drag or slider gesture) is one step.
export function useKitchen(){
  const [state,setState]=useState(()=>({c:initial(),past:[],future:[]}));
  const [toast,setToast]=useState(null);
  const ref=useRef(state);
  const update=fn=>{ref.current=fn(ref.current);setState(ref.current)};
  const gesture=useRef(null);
  const c=state.c;
  useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(c))}catch{}},[c]);
  useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(null),5000);return()=>clearTimeout(t)},[toast]);
  const notify=useCallback((text,info)=>setToast({text,info,id:Date.now()}),[]);
  const same=(a,b)=>JSON.stringify([a.room,a.shape,a.island,a.runs,a.look,a.decor,a.pendants])===JSON.stringify([b.room,b.shape,b.island,b.runs,b.look,b.decor,b.pendants]);

  const commit=next=>update(s=>same(s.c,next)?{...s,c:next}:{c:next,past:[...s.past.slice(-29),s.c],future:[]});
  // apply a model result: an error is shown and nothing changes
  const apply=result=>{if(result.error){notify(result.error);return false}commit(result.state);result.note?notify(result.note,true):setToast(null);return true};
  const change=patch=>{const next={...ref.current.c,...patch},error=validate(next);return apply(error?{error}:{state:next})};

  const begin=()=>{gesture.current??=ref.current.c};
  const preview=next=>{const error=validate(next);if(error){notify(error);return}update(s=>({...s,c:next}))};
  const end=()=>{const base=gesture.current;gesture.current=null;
    if(base)update(s=>same(base,s.c)?s:{c:s.c,past:[...s.past.slice(-29),base],future:[]})};
  const dragging={start:begin,end,base:()=>gesture.current??ref.current.c,
    move:(id,run,centre)=>{const r=drag(gesture.current??ref.current.c,id,run,centre);if(r.error)notify(r.error);else{setToast(null);update(s=>({...s,c:r.state}))}}};

  const travel=(from,to)=>update(s=>s[from].length?{...s,c:{...last(s[from]),view:s.c.view,night:s.c.night},[from]:s[from].slice(0,-1),[to]:[...s[to],s.c]}:s);
  return {c,toast,notify,apply,change,begin,preview,end,dragging,
    set:patch=>update(s=>({...s,c:{...s.c,...patch}})),
    undo:()=>travel('past','future'),redo:()=>travel('future','past'),canUndo:!!state.past.length,canRedo:!!state.future.length};
}
