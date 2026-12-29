export const D=.6,CORNER=.62;
export const TYPES={ // name, default width, allowed widths, tall
  door:['Шкаф с дверцами',.6,[.3,.4,.45,.6,.8,.9]],drawers:['Шкаф с ящиками',.6,[.4,.45,.6,.8,.9]],
  sink:['Мойка',.8,[.6,.8,.9]],hob:['Варочная панель',.8,[.6,.8,.9]],oven:['Духовка под столешницей',.6,[.6]],
  dish:['Посудомойка',.6,[.45,.6]],shelf:['Открытые полки',.4,[.3,.4,.45,.6]],
  panel:['Доборная панель',.15,[.15,.2]],gap:['Пустое место',.6,[.3,.4,.45,.6,.8,.9]],
  tallOven:['Пенал с духовками',.6,[.6],true],pantry:['Пенал-кладовая',.6,[.4,.45,.6],true],fridge:['Холодильник',.6,[.6,.9],true]};
export const UPPER={door:'Закрытый',glass:'Витрина',shelf:'Полки',hood:'Вытяжка',none:'Пусто'};
export const RUNS={back:'Задняя стена',left:'Левая стена',right:'Правая стена',island:'Остров'};
export const SHAPES={line:['Прямая',[]],left:['Угловая слева',['left']],right:['Угловая справа',['right']],u:['П-образная',['left','right']]};

let uid=1;
export const mk=(type,extra={})=>({id:'m'+Date.now().toString(36)+uid++,type,w:TYPES[type][1],up:type==='hob'?'hood':'door',...extra});
export const defaults=()=>({room:{w:4.2,d:3.8,h:2.7},shape:'left',island:true,
  runs:{back:[mk('drawers'),mk('hob'),mk('drawers',{w:.4}),mk('tallOven'),mk('fridge')],
    left:[mk('door',{up:'glass'}),mk('sink',{up:'none'}),mk('dish',{up:'shelf'})],
    right:[mk('pantry'),mk('door')],island:[mk('drawers',{w:.8}),mk('shelf'),mk('drawers',{w:.8})]}});

export const soft=m=>m.filler||m.type==='gap';

export function activeRuns(c){return ['back',...SHAPES[c.shape][1],...(c.island&&c.room.d>=2.8?['island']:[])]}

// where each run sits in the room and what fits on it
export function layout(c){
  const {w:W,d:Dp}=c.room,sides=SHAPES[c.shape][1],has=s=>sides.includes(s);
  const islandLen=Math.max(.8,Math.min(2.4,W-sides.length*CORNER-1.3));
  const cx=((has('left')?CORNER:0)-(has('right')?CORNER:0))/2;
  const geo={
    back:{o:[-W/2,-Dp/2],dir:[1,0],rot:0,start:has('left')?CORNER:0,end:W-(has('right')?CORNER:0)},
    left:{o:[-W/2,-Dp/2],dir:[0,1],rot:Math.PI/2,start:CORNER,end:Dp},
    right:{o:[W/2,-Dp/2],dir:[0,1],rot:-Math.PI/2,start:CORNER,end:Dp},
    island:{o:[cx-islandLen/2,-Dp/2+1.65],dir:[1,0],rot:0,start:0,end:islandLen}};
  return Object.fromEntries(activeRuns(c).map(k=>{
    const g=geo[k];let t=g.start;const items=[],over=[];
    const list=c.runs[k].map(m=>({...m}));let excess=list.reduce((a,m)=>a+m.w,0)-(g.end-g.start);
    for(let i=list.length-1;i>=0&&excess>.001;i--)if(soft(list[i])){const cut=Math.min(list[i].w,excess);list[i].w-=cut;excess-=cut}
    for(const m of list){
      if(soft(m)&&m.w<.02)continue;
      if(m.filler&&m.w<.2)m.type='panel';
      if(t+m.w<=g.end+.001){items.push({...m,t:t+m.w/2});t+=m.w}else over.push(m);
    }
    const rem=g.end-t; // the rest of the wall is filled automatically
    if(rem>.02){const n=Math.max(1,Math.ceil(rem/.62-.01)),w=rem/n;
      for(let i=0;i<n;i++){items.push({id:k+'auto'+i,auto:true,type:w<.2?'panel':'door',w,up:k==='island'?'none':'door',t:t+w*(i+.5)});}}
    return [k,{...g,items,over}];
  }));
}
export const place=(g,t,off=0)=>[g.o[0]+g.dir[0]*t,off,g.o[1]+g.dir[1]*t];

// which run the pointer is over, and how far along it (ray = THREE.Ray)
export function aim(c,ray,isTall){
  const L=layout(c);let best=null,score=1e9;
  const {origin:o,direction:d}=ray;
  for(const [k,g] of Object.entries(L)){
    if(isTall&&k==='island')continue;
    const top=k==='island'?.95:2.3;
    const n=g.dir[0]?[0,1]:[k==='right'?-1:1,0]; // out of the wall
    const hit=(s)=>{if(!(s>0))return;
      const x=o.x+d.x*s,y=o.y+d.y*s,z=o.z+d.z*s;
      const t=(x-g.o[0])*g.dir[0]+(z-g.o[1])*g.dir[1],out=(x-g.o[0])*n[0]+(z-g.o[1])*n[1];
      const miss=Math.max(0,g.start-t,t-g.end)+Math.max(0,-out,out-D)+Math.max(0,-y,y-top);
      const q=miss*100+s;if(q<score){score=q;best={k,t}}};
    const dn=d.x*n[0]+d.z*n[1];
    if(Math.abs(dn)>.05)hit((D-((o.x-g.o[0])*n[0]+(o.z-g.o[1])*n[1]))/dn); // front face
    if(Math.abs(d.y)>.05)hit((.9-o.y)/d.y); // worktop
  }
  return best;
}

const fillers=(w,up)=>{if(w<.02)return[];const n=Math.ceil(w/.62-.01);return Array.from({length:n},()=>mk(w/n<.2?'panel':'door',{w:w/n,up,filler:true}))};

// put module id so that its centre lands at "center" metres along run "to"
export function moveAt(c,id,to,center){
  const L=layout(c),from=Object.keys(c.runs).find(k=>c.runs[k].some(m=>m.id===id));
  if(!from||!L[to])return c;
  const item=c.runs[from].find(m=>m.id===id),g=L[to],up=to==='island'?'none':'door';
  // the run as it looks now, automatic cabinets included
  const real=k=>{if(!L[k])return c.runs[k].slice();
    const shown=L[k].items.map(m=>{if(m.auto)return mk(m.type,{w:m.w,up:m.up,filler:true});const {t,...rest}=m;return rest});
    return [...shown,...L[k].over.filter(m=>!shown.some(s=>s.id===m.id))]};
  const runs={...c.runs},src=real(from),i=src.findIndex(m=>m.id===id);
  if(i>=0)src.splice(i,1,...(soft(item)?[]:fillers(item.w,from==='island'?'none':'door'))); // the old place gets a cabinet
  else if(src.some(m=>m.id===id))return c;
  runs[from]=src;
  const list=from===to?src:real(to);
  const start=Math.max(g.start,Math.min(g.end-item.w,center-item.w/2));
  let a=g.start,at=0;
  while(at<list.length&&a+list[at].w<=start+.001){a+=list[at].w;at++}
  const under=list[at];
  if(under&&soft(under)){ // split the filler, snapping to its edges so no thin offcuts appear
    let left=start-a;
    if(left<.3)left=0;
    else if(under.w-left<.3)left=under.w;
    else if(under.w-left-item.w<.3&&under.w>item.w)left=under.w-item.w;
    const keep=under.w-left;
    list.splice(at,1,...fillers(left,up),item,...(under.type==='gap'?[{...under,w:keep}]:fillers(keep,up)));
  }else list.splice(under&&start>a+under.w/2?at+1:at,0,item);
  // take the module's width out of the soft space, nearest after it first
  const me=list.indexOf(item);let need=list.reduce((s,m)=>s+m.w,0)-(g.end-g.start);
  const order=[...list.slice(me+1),...list.slice(0,me).reverse()];
  for(const m of order){if(need<=.001)break;if(!soft(m))continue;const cut=Math.min(m.w,need);need-=cut;list[list.indexOf(m)]={...m,w:m.w-cut}}
  runs[to]=list.filter(m=>m===item||m.w>=.02);
  while(runs[to].at(-1)?.filler)runs[to].pop(); // the tail is automatic again
  return {...c,runs};
}
