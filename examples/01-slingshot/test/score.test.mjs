import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreForToppled, ALL_TOPPLED_BONUS } from '../src/score.mjs';

test('sums points only for toppled blocks', () => {
  const blocks = [
    { points: 10, toppled: true },
    { points: 20, toppled: false },
    { points: 30, toppled: true },
  ];
  assert.equal(scoreForToppled(blocks), 40);
});

test('no blocks toppled scores zero', () => {
  const blocks = [
    { points: 10, toppled: false },
    { points: 20, toppled: false },
  ];
  assert.equal(scoreForToppled(blocks), 0);
});

test('all toppled adds the clear bonus', () => {
  const blocks = [
    { points: 10, toppled: true },
    { points: 20, toppled: true },
  ];
  assert.equal(scoreForToppled(blocks), 30 + ALL_TOPPLED_BONUS);
  assert.equal(ALL_TOPPLED_BONUS, 50);
});

test('empty list scores zero (no bonus)', () => {
  assert.equal(scoreForToppled([]), 0);
});
