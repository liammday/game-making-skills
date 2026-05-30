import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stepsFor } from '../src/step.mjs';

test('counts whole fixed steps in the elapsed time', () => {
  assert.equal(stepsFor(100, 1000 / 60, 250), 6); // 100 / 16.67 -> 6
});

test('clamps elapsed to maxMs (spiral-of-death guard)', () => {
  assert.equal(stepsFor(5000, 1000 / 60, 250), 15); // clamp 5000 -> 250; 250/16.67 -> 15
});

test('sub-step elapsed yields zero steps', () => {
  assert.equal(stepsFor(5, 16.67, 250), 0);
});
