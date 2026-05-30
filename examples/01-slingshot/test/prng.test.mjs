import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/prng.mjs';
test('mulberry32 is deterministic for a seed', () => {
  const a = mulberry32(42), b = mulberry32(42);
  const seqA = [a(), a(), a()], seqB = [b(), b(), b()];
  assert.deepEqual(seqA, seqB);
  assert.ok(seqA.every(n => n >= 0 && n < 1));
});
test('different seeds differ', () => {
  assert.notEqual(mulberry32(1)(), mulberry32(2)());
});
