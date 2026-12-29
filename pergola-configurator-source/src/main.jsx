import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Canvas} from '@react-three/fiber';
import Scene from './Scene';
import {FRAME,FABRIC} from './parts';
import './style.css';

const ROOF={alu:'Алюминиевые ламели',teak:'Деревянные ламели',canvas:'Тканевая крыша',glass:'Стекло',trellis:'Решётка из дерева',none:'Открытый верх'};
const WALL={none:'Без стены',screen:'Зип-экран',glass:'Стекло',slats:'Деревянные рейки',louvre:'Жалюзи',curtain:'Шторы',lattice:'Решётка'};
const SIDE={back:'Задняя',left:'Левая',right:'Правая',front:'Передняя'};
const BLADE={white:FRAME.white,graphite:FRAME.graphite,bronze:FRAME.bronze};
const sw=v=>v[2]===undefined&&v[1]?.[0]!=='#'?(v[1]==='oak'?'#9a7148':'#8c4a31'):v[1];
const none={back:'none',left:'none',right:'none',front:'none'};
const PRESETS={
  'Лаунж':{roof:'alu',frame:'graphite',blade:'white',open:.35,vines:false,walls:{...none,back:'slats',left:'screen'}},
  'Сад':{roof:'trellis',frame:'cedar',wood:'cedar',vines:true,walls:{...none,back:'lattice'}},
  'Павильон':{roof:'glass',frame:'graphite',open:0,vines:false,walls:{back:'glass',left:'glass',right:'glass',front:'none'}},
  'Курорт':{roof:'canvas',frame:'white',fabric:'ivory',open:.15,vines:false,walls:{...none,left:'curtain',right:'curtain'}}};
const TIME={day:'День',evening:'Вечер',night:'Ночь'};
const VIEWS={iso:'Общий',front:'Спереди',inside:'Внутри',top:'Сверху'};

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
  const [c,setC]=useState({w:4,d:3.4,h:2.7,wood:'oak',fabric:'mushroom',drop:.75,light:true,time:'day',exposure:1,lamp:1,view:'iso',...PRESETS['Лаунж']});
  const [tab,setTab]=useState('Размеры'),[side,setSide]=useState('back'),[msg,setMsg]=useState('');
  const set=k=>v=>{setC(s=>({...s,[k]:v}));setMsg('')};
  const wall=v=>set('walls')(side==='all'?{back:v,left:v,right:v,front:v}:{...c.walls,[side]:v});
  const area=(c.w*c.d).toFixed(1).replace('.',',');
  const walls=Object.entries(c.walls).filter(([,v])=>v!=='none').map(([k,v])=>`${SIDE[k].toLowerCase()}: ${WALL[v].toLowerCase()}`).join(', ');
  const summary=`Пергола ${c.w} × ${c.d} м, высота ${c.h} м. Крыша: ${ROOF[c.roof]}. Каркас: ${FRAME[c.frame][0]}. Стены: ${walls||'нет'}.`;
  const copy=()=>{const fail=()=>setMsg(summary);navigator.clipboard?navigator.clipboard.writeText(summary).then(()=>setMsg('Скопировано'),fail):fail()};
  const m=v=>v.toFixed(1).replace('.',',')+' м';
  const slats=c.roof==='alu'||c.roof==='teak';
  return <main>
    <section className="stage">
      <header><h1>Пергола</h1><p>{m(c.w)} × {m(c.d)}, площадь {area} м²</p></header>
      <Canvas shadows="soft" dpr={[1,1.75]} camera={{position:[7,4,8],fov:35,near:.1,far:90}}><Scene c={c}/></Canvas>
      <nav>{Object.entries(VIEWS).map(([k,l])=><button key={k} aria-pressed={c.view===k} onClick={()=>set('view')(k)}>{l}</button>)}</nav>
      <div className="times" role="group" aria-label="Время суток">{Object.entries(TIME).map(([k,l])=><button key={k} aria-pressed={c.time===k} onClick={()=>set('time')(k)}>{l}</button>)}</div>
    </section>
    <aside>
      <div role="tablist">{['Размеры','Крыша','Стены','Отделка','Свет'].map(t=><button role="tab" key={t} aria-selected={tab===t} onClick={()=>setTab(t)}>{t}</button>)}</div>
      <div className="body">
        {tab==='Размеры'&&<><Range label="Ширина" min={2.5} max={7} step={.1} value={c.w} show={m(c.w)} set={set('w')}/>
          <Range label="Глубина" min={2.5} max={6} step={.1} value={c.d} show={m(c.d)} set={set('d')}/>
          <Range label="Высота" min={2.2} max={3.5} step={.1} value={c.h} show={m(c.h)} set={set('h')}/>
          <fieldset><legend>Готовые варианты</legend><div className="chips">{Object.entries(PRESETS).map(([k,p])=><button key={k} onClick={()=>setC(s=>({...s,...p}))}>{k}</button>)}</div></fieldset></>}
        {tab==='Крыша'&&<><Choices title="Материал верха" value={c.roof} options={ROOF} set={set('roof')}/>
          {(slats||c.roof==='canvas'||c.roof==='glass')&&<Range label={slats?'Поворот ламелей':'Открытие крыши'} min={0} max={1} step={.05} value={c.open} show={slats?Math.round(c.open*86)+'°':Math.round(c.open*100)+' %'} set={set('open')}/>}
          <Switch label="Глициния" on={c.vines} set={set('vines')}/></>}
        {tab==='Стены'&&<><Choices title="Сторона" value={side} options={{...SIDE,all:'Все сразу'}} set={setSide}/>
          <Choices title="Материал стены" value={side==='all'?(new Set(Object.values(c.walls)).size===1?c.walls.back:''):c.walls[side]} options={WALL} set={wall}/>
          {Object.values(c.walls).includes('screen')&&<Range label="Экраны опущены" min={.1} max={1} step={.05} value={c.drop} show={Math.round(c.drop*100)+' %'} set={set('drop')}/>}</>}
        {tab==='Отделка'&&<><Choices swatch title="Каркас" value={c.frame} options={FRAME} set={set('frame')}/>
          {c.roof==='alu'&&<Choices swatch title="Ламели" value={c.blade} options={BLADE} set={set('blade')}/>}
          <Choices swatch title="Дерево" value={c.wood} options={{oak:['Термодуб','oak'],cedar:['Красный кедр','cedar']}} set={set('wood')}/>
          <Choices swatch title="Ткань" value={c.fabric} options={FABRIC} set={set('fabric')}/></>}
        {tab==='Свет'&&<><Choices title="Время суток" value={c.time} options={TIME} set={set('time')}/>
          <Range label="Освещённость" min={.4} max={1.8} step={.05} value={c.exposure} show={Math.round(c.exposure*100)+' %'} set={set('exposure')}/>
          <Switch label="Светильники" on={c.light} set={set('light')}/>
          {c.light&&<Range label="Яркость светильников" min={.2} max={2} step={.05} value={c.lamp} show={Math.round(c.lamp*100)+' %'} set={set('lamp')}/>}</>}
      </div>
      <footer><button onClick={copy}>Скопировать конфигурацию</button><p role="status">{msg}</p></footer>
    </aside>
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);
