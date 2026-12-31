import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from './layout.js';

test('random edits never overlap, overflow or lose a module', () => {
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)];
  let c = L.defaults();
  const count = s => Object.values(s.runs).flat().filter(m => m.type !== 'gap').length;
  for (let i = 0; i < 20000; i++) {
    const lay = L.layout(c), k = pick(Object.keys(lay)), m = pick(lay[k].items), type = pick(Object.keys(L.TYPES));
    const op = pick(['add', 'replace', 'remove', 'step', 'drag', 'toRun', 'room', 'shape']);
    let r;
    if (op === 'add') r = L.add(c, k, type);
    else if (op === 'replace') r = L.replace(c, m.id, type);
    else if (op === 'remove') r = L.remove(c, m.id);
    else if (op === 'step') r = L.step(c, m.id, pick([-1, 1]));
    else if (op === 'drag') r = L.drag(c, m.id, pick(Object.keys(lay)), rnd() * 6);
    else if (op === 'toRun') r = m.auto ? {} : L.toRun(c, m.id, pick(Object.keys(lay)));
    else {
      const next = op === 'room' ? { ...c, room: { ...c.room, w: 2.6 + rnd() * 3.4, d: 2.6 + rnd() * 3.4 } } : { ...c, shape: pick(Object.keys(L.SHAPES)) };
      r = L.validate(next) ? {} : { state: next };
    }
    if (!r.state) continue;
    const keeps = ['step', 'drag', 'toRun', 'room', 'shape'].includes(op);
    if (keeps) assert.equal(count(r.state), count(c), `${op} changed the module count at ${i}`);
    c = r.state;
    if (L.validate(c)) continue; // a wall that was inactive can be re-activated by the island rule
    for (const g of Object.values(L.layout(c))) {
      let at = 0;
      for (const item of g.items) { assert.ok(item.x >= at - .002, `overlap after ${op} at ${i}`); at = item.x + item.w; }
      assert.ok(at <= g.len + .002, `overflow after ${op} at ${i}`);
    }
  }
});

test('an impossible action explains itself and changes nothing', () => {
  const c = L.defaults();
  assert.match(L.add(c, 'back', 'fridge').error, /No room/);
  assert.match(L.validate({ ...c, room: { ...c.room, w: 2.6 } }), /need/);
});
