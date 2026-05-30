import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, save, CURRENT_VERSION } from '../src/save.mjs';
const mem = () => { const m = new Map(); return { getItem:k=>m.get(k)??null, setItem:(k,v)=>m.set(k,v) }; };
test('defaults when empty', () => assert.equal(load(mem()).highScore, 0));
test('round-trips', () => { const s = mem(); save(s,{highScore:10}); assert.equal(load(s).highScore,10); });
test('migrates v1 hi -> v2 highScore', () => {
  const s = mem(); s.setItem('slingshot:save', JSON.stringify({version:1, hi:7}));
  const d = load(s); assert.equal(d.highScore,7); assert.equal(d.version, CURRENT_VERSION);
});
test('bad json -> defaults', () => { const s = mem(); s.setItem('slingshot:save','{nope'); assert.equal(load(s).highScore,0); });
