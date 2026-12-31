// Pure layout model (no React, no three.js): every module has a position x on its wall.
// Free space is filled with automatic cabinets; an impossible action returns { error }.
export const D = .6, CORNER = .62, EPS = .001;
export const TYPES = { // name, default width, allowed widths, tall
  door: ['Door cabinet', .6, [.3, .4, .45, .6, .8, .9]], drawers: ['Drawer cabinet', .6, [.4, .45, .6, .8, .9]],
  sink: ['Sink', .8, [.6, .8, .9]], hob: ['Cooktop', .8, [.6, .8, .9]], oven: ['Under-counter oven', .6, [.6]],
  dish: ['Dishwasher', .6, [.45, .6]], shelf: ['Open shelves', .4, [.3, .4, .45, .6]],
  tallOven: ['Tall oven unit', .6, [.6], true], pantry: ['Tall pantry', .6, [.4, .45, .6], true], fridge: ['Fridge', .6, [.6, .9], true]
};
export const EXTRA = { gap: 'Empty space', panel: 'Filler panel' };
export const nameOf = m => TYPES[m.type]?.[0] ?? EXTRA[m.type];
export const isTall = m => !!TYPES[m.type]?.[3];
export const UPPER = { door: 'Closed', glass: 'Glass cabinet', shelf: 'Shelves', hood: 'Hood', none: 'Nothing' };
export const RUNS = { back: 'Back wall', left: 'Left wall', right: 'Right wall', island: 'Island' };
export const SHAPES = { line: ['Straight', []], left: ['L-shape left', ['left']], right: ['L-shape right', ['right']], u: ['U-shape', ['left', 'right']] };

const cm = v => `${Math.round(v * 100)} cm`;
const last = a => a[a.length - 1];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hard = m => m.type !== 'gap';
const byX = (a, b) => a.x - b.x;
let uid = 0;
export const newId = () => 'm' + Date.now().toString(36) + (uid++).toString(36);

export function defaults() {
  const row = list => { let x = 0; return list.map(([type, w, up]) => { const m = { id: newId(), type, w, x, up: up ?? (type === 'hob' ? 'hood' : 'door') }; x += w; return m; }); };
  return { room: { w: 4.2, d: 3.8, h: 2.7 }, shape: 'left', island: true, runs: {
    back: row([['drawers', .6], ['hob', .8], ['drawers', .4], ['tallOven', .6], ['fridge', .6]]),
    left: row([['door', .6, 'glass'], ['sink', .8, 'none'], ['dish', .6, 'shelf']]),
    right: row([['pantry', .6], ['door', .6]]),
    island: row([['drawers', .8], ['shelf', .4], ['drawers', .8]]) } };
}

export const activeRuns = c => ['back', ...SHAPES[c.shape][1], ...(c.island && c.room.d >= 2.8 ? ['island'] : [])];

export function geometry(c) {
  const { w: W, d: Dp } = c.room, sides = SHAPES[c.shape][1], has = s => sides.includes(s);
  const islandLen = Math.max(.8, Math.min(2.4, W - sides.length * CORNER - 1.3));
  const cx = ((has('left') ? CORNER : 0) - (has('right') ? CORNER : 0)) / 2;
  const all = {
    back: { o: [-W / 2, -Dp / 2], dir: [1, 0], rot: 0, start: has('left') ? CORNER : 0, len: W - sides.length * CORNER },
    left: { o: [-W / 2, -Dp / 2], dir: [0, 1], rot: Math.PI / 2, start: CORNER, len: Dp - CORNER },
    right: { o: [W / 2, -Dp / 2], dir: [0, 1], rot: -Math.PI / 2, start: CORNER, len: Dp - CORNER },
    island: { o: [cx - islandLen / 2, -Dp / 2 + 1.65], dir: [1, 0], rot: 0, start: 0, len: islandLen }
  };
  return Object.fromEntries(activeRuns(c).map(k => [k, all[k]]));
}

const needed = items => items.filter(hard).reduce((s, m) => s + m.w, 0);

// keep order, remove overlaps, stay on the wall (positions in state are preferences)
export function fit(items, len) {
  const list = items.map(m => ({ ...m })).sort(byX);
  while (needed(list) > len + EPS) list.splice(list.map(hard).lastIndexOf(true), 1);
  let excess = list.reduce((s, m) => s + m.w, 0) - len;
  for (let i = list.length - 1; i >= 0 && excess > EPS; i--) if (!hard(list[i])) { const cut = Math.min(list[i].w, excess); list[i].w -= cut; excess -= cut; }
  const out = list.filter(m => m.w > .02);
  let at = 0; for (const m of out) { m.x = Math.max(m.x, at); at = m.x + m.w; }
  let end = len; for (let i = out.length - 1; i >= 0; i--) { out[i].x = Math.min(out[i].x, end - out[i].w); end = out[i].x; }
  return out;
}

export function layout(c) {
  return Object.fromEntries(Object.entries(geometry(c)).map(([k, g]) => {
    const items = fit(c.runs[k], g.len), all = [];
    let at = 0;
    const fill = to => {
      const free = to - at; if (free <= .02) return;
      const n = Math.max(1, Math.ceil(free / .62 - .01)), w = free / n;
      for (let i = 0; i < n; i++) all.push({ id: `${k}@${Math.round((at + w * i) * 100)}`, auto: true, type: w < .2 ? 'panel' : 'door', x: at + w * i, w, up: k === 'island' ? 'none' : 'door' });
    };
    for (const m of items) { fill(m.x); all.push(m); at = m.x + m.w; }
    fill(g.len);
    return [k, { ...g, items: all }];
  }));
}

export function validate(c) {
  for (const [k, g] of Object.entries(geometry(c))) {
    const need = needed(c.runs[k]);
    if (need > g.len + EPS) return `${RUNS[k]}: the modules need ${cm(need)}, but only ${cm(g.len)} would be available. Remove a module first.`;
  }
  return null;
}

// free intervals between real modules (empty spaces count as free)
function freeOf(items, len, skip) {
  const out = []; let at = 0;
  for (const m of items.filter(m => hard(m) && m.id !== skip).sort(byX)) { if (m.x - at > EPS) out.push([at, m.x]); at = m.x + m.w; }
  if (len - at > EPS) out.push([at, len]);
  return out;
}
// nearest position to "want" where width w fits, snapping to edges
function slot(items, len, w, want, skip) {
  let best = null;
  for (const [a, b] of freeOf(items, len, skip)) {
    if (b - a < w - EPS) continue;
    let x = clamp(want, a, b - w);
    if (x - a < .2) x = a; else if (b - x - w < .2) x = b - w;
    if (best === null || Math.abs(x - want) < Math.abs(best - want)) best = x;
  }
  return best;
}
// put module into the list, trimming empty spaces it covers
function insert(items, mod) {
  const out = [mod];
  for (const m of items) {
    if (m.id === mod.id) continue;
    if (hard(m) || m.x + m.w <= mod.x + EPS || m.x >= mod.x + mod.w - EPS) { out.push(m); continue; }
    if (mod.x - m.x > .02) out.push({ ...m, w: mod.x - m.x });
    if (m.x + m.w - mod.x - mod.w > .02) out.push({ ...m, id: newId(), x: mod.x + mod.w, w: m.x + m.w - mod.x - mod.w });
  }
  return out.sort(byX);
}
const withRun = (c, k, items) => ({ ...c, runs: { ...c.runs, [k]: items } });
export function find(c, id) {
  for (const [k, g] of Object.entries(layout(c))) { const m = g.items.find(m => m.id === id); if (m) return { run: k, g, m }; }
  return null;
}
const stored = m => { const { auto, ...rest } = m; return auto ? { ...rest, id: newId() } : rest; };
const current = (c, k) => layout(c)[k].items.filter(m => !m.auto);

export function add(c, run, type) {
  const g = geometry(c)[run], [name, def, widths] = TYPES[type];
  if (run === 'island' && TYPES[type][3]) return { error: `${name} is too tall for the island.` };
  const items = current(c, run);
  for (const w of [def, ...widths.filter(v => v < def).reverse()]) {
    const x = slot(items, g.len, w, 0);
    if (x !== null) { const id = newId(); return { state: withRun(c, run, insert(items, { id, type, w, x, up: type === 'hob' ? 'hood' : 'door' })), select: id, note: w < def ? `${name} added at ${cm(w)}: the standard ${cm(def)} does not fit.` : null }; }
  }
  const room = Math.max(0, ...freeOf(items, g.len).map(([a, b]) => b - a));
  return { error: `No room on the ${RUNS[run].toLowerCase()}: ${name} needs ${cm(widths[0])}, the largest free space is ${cm(room)}.` };
}

// change type and/or width of what stands at this place (works for fillers and empty spaces too)
export function replace(c, id, type, width) {
  const f = find(c, id); if (!f) return { error: 'Select a module first.' };
  const { run, g, m } = f, [name, , widths] = TYPES[type];
  if (run === 'island' && TYPES[type][3]) return { error: `${name} is too tall for the island.` };
  const items = current(c, run);
  const others = items.filter(o => hard(o) && o.id !== id);
  const a = Math.max(0, ...others.filter(o => o.x + o.w <= m.x + EPS).map(o => o.x + o.w));
  const b = Math.min(g.len, ...others.filter(o => o.x >= m.x + m.w - EPS).map(o => o.x));
  const options = (width ? [width] : [...widths].sort((p, q) => Math.abs(p - m.w) - Math.abs(q - m.w))).filter(w => w <= b - a + EPS);
  if (!options.length) return { error: `${name} needs ${cm(width ?? widths[0])}, only ${cm(b - a)} is available here.` };
  const w = options[0], next = { ...stored(m), type, w, x: clamp(m.x, a, b - w), up: type === 'hob' ? 'hood' : m.up === 'hood' || m.type === 'gap' ? (run === 'island' ? 'none' : 'door') : m.up };
  return { state: withRun(c, run, insert(items.filter(o => o.id !== id), next)), select: next.id };
}

export function remove(c, id) {
  const f = find(c, id); if (!f) return { error: 'Nothing is selected.' };
  const { run, m } = f, items = current(c, run);
  if (m.type === 'gap') return { state: withRun(c, run, items.filter(o => o.id !== id)), select: null };
  const gap = { ...stored(m), type: 'gap', up: 'none' };
  return { state: withRun(c, run, insert(items.filter(o => o.id !== id), gap)), select: gap.id };
}

export function setUpper(c, id, up) {
  const f = find(c, id); if (!f) return { error: 'Nothing is selected.' };
  const next = { ...stored(f.m), up };
  return { state: withRun(c, f.run, insert(current(c, f.run).filter(o => o.id !== id), next)), select: next.id };
}

export function toRun(c, id, run) {
  const f = find(c, id);
  if (run === 'island' && isTall(f.m)) return { error: `${nameOf(f.m)} is too tall for the island.` };
  const items = current(c, run), x = slot(items, geometry(c)[run].len, f.m.w, 0);
  if (x === null) return { error: `No room on the ${RUNS[run].toLowerCase()} for ${cm(f.m.w)}.` };
  const from = withRun(c, f.run, current(c, f.run).filter(o => o.id !== id));
  return { state: withRun(from, run, insert(items, { ...f.m, x })), select: id };
}

// one step earlier/later: slide into free space, otherwise swap with the neighbour
export function step(c, id, dir) {
  const f = find(c, id), items = current(c, f.run), real = items.filter(hard).sort(byX);
  const i = real.findIndex(m => m.id === id), m = real[i], n = real[i + dir];
  if (!m) return { error: 'Only real modules can be moved.' };
  const edge = dir < 0 ? (n ? n.x + n.w : 0) : (n ? n.x : f.g.len) - m.w;
  if (Math.abs(edge - m.x) > .02) return { state: withRun(c, f.run, insert(items.filter(o => o.id !== id), { ...m, x: edge })), select: id };
  if (!n) return { error: 'This module is already at the end of the wall.' };
  const [l, r] = dir < 0 ? [n, m] : [m, n];
  const moved = items.map(o => o.id === r.id ? { ...o, x: l.x } : o.id === l.id ? { ...o, x: l.x + r.w } : o);
  return { state: withRun(c, f.run, moved.sort(byX)), select: id };
}

// drop module "id" so that its centre is at "center" metres on wall "to"
export function drag(c, id, to, center) {
  const f = find(c, id), G = geometry(c)[to];
  if (!f || !G || f.m.auto || (to === 'island' && isTall(f.m))) return { state: c };
  const source = current(c, f.run), target = current(c, to), m = f.m;
  const under = target.find(o => o.id !== id && hard(o) && center > o.x && center < o.x + o.w);
  if (under) { // swap places
    let next;
    if (to === f.run) {
      const right = m.x < under.x, lo = Math.min(m.x, under.x), hi = Math.max(m.x + m.w, under.x + under.w);
      next = withRun(c, to, fit(source.map(o => o.id === id ? { ...o, x: right ? hi - m.w : lo } : o.id === under.id ? { ...o, x: right ? lo : hi - under.w } : o), G.len));
    } else {
      if (f.run === 'island' && isTall(under)) return { state: c };
      next = withRun(withRun(c, f.run, insert(source.filter(o => o.id !== id), { ...under, x: m.x })), to, insert(target.filter(o => o.id !== under.id), { ...m, x: under.x }));
    }
    return validate(next) ? { state: c } : { state: next };
  }
  const rest = target.filter(o => o.id !== id), x = slot(rest, G.len, m.w, center - m.w / 2);
  if (x === null) return { state: c, error: `No room there for ${cm(m.w)}.` };
  const base = to === f.run ? c : withRun(c, f.run, source.filter(o => o.id !== id));
  return { state: withRun(base, to, insert(rest, { ...m, x })) };
}

export const centre = (g, m) => g.start + m.x + m.w / 2;
export const place = (g, along) => [g.o[0] + g.dir[0] * along, 0, g.o[1] + g.dir[1] * along];

// which wall the pointer ray is over, and how far along its usable part
export function aim(c, ray, tall) {
  let best = null, score = 1e9;
  const { origin: o, direction: d } = ray;
  for (const [k, g] of Object.entries(geometry(c))) {
    if (tall && k === 'island') continue;
    const n = g.dir[0] ? [0, 1] : [k === 'right' ? -1 : 1, 0], top = k === 'island' ? .95 : 2.3;
    const hit = s => {
      if (!(s > 0)) return;
      const x = o.x + d.x * s, y = o.y + d.y * s, z = o.z + d.z * s;
      const t = (x - g.o[0]) * g.dir[0] + (z - g.o[1]) * g.dir[1] - g.start, out = (x - g.o[0]) * n[0] + (z - g.o[1]) * n[1];
      const q = (Math.max(0, -t, t - g.len) + Math.max(0, -out, out - D) + Math.max(0, -y, y - top)) * 100 + s;
      if (q < score) { score = q; best = { k, t }; }
    };
    const dn = d.x * n[0] + d.z * n[1];
    if (Math.abs(dn) > .05) hit((D - ((o.x - g.o[0]) * n[0] + (o.z - g.o[1]) * n[1])) / dn);
    if (Math.abs(d.y) > .05) hit((.9 - o.y) / d.y);
  }
  return best;
}
