import assert from 'node:assert/strict';
import { test } from 'node:test';
import { distA, distB, episodes, frameAt, monitorFrame } from './monitor.ts';

test('the two 60 Hz traces and their running minima match addendum 1', () => {
  for (const [name, signal, maximum, final] of [
    ['a', distA, '0.0328', '0.0172'], ['b', distB, '0.0924', '-0.0424'],
  ] as const) {
    const { dist, rho } = episodes[name];
    assert.equal(dist.length, 241);
    assert.equal(rho.length, 241);
    assert.equal(Math.max(...dist).toFixed(4), maximum);
    assert.equal(rho.at(-1)!.toFixed(4), final);
    for (let i = 0; i <= 240; i++) {
      assert.equal(dist[i], signal(i / 60));
      assert.equal(rho[i], Math.min(...dist.slice(0, i + 1).map(d => 0.05 - d)));
      if (i) assert.ok(rho[i] <= rho[i - 1]);
    }
  }
  assert.equal(episodes.a.rho.findIndex(r => r < 0), -1);
  assert.equal(episodes.b.rho.findIndex(r => r < 0), 153);
});

test('loop boundaries preserve samples, holds and the first negative verdict', () => {
  for (const [time, episode, state, index] of [
    [0, 'a', 'running', 0], [4, 'a', 'hold', 240],
    [5.2, 'b', 'running', 0], [7.75, 'b', 'running', 153],
    [9.2, 'b', 'hold', 240], [10.999, 'b', 'hold', 240],
    [11, 'a', 'running', 0],
  ] as const) assert.deepEqual(frameAt(time), { episode, state, index });
  assert.equal(monitorFrame('a', 239).verdict, 'pending');
  assert.equal(monitorFrame('a', 240).verdict, 'satisfied');
  assert.equal(monitorFrame('b', 152).verdict, 'pending');
  assert.equal(monitorFrame('b', 153).verdict, 'violated');
  const final = monitorFrame('b', 240);
  assert.equal(final.readout, 'ρ = −0.042');
  assert.equal(final.rho, '-0.042');
  assert.equal(final.signal.split(' ').length, 241);
  assert.equal(final.positive.split(' ').length, 154);
  assert.equal(final.negative.split(' ').length, 89);
});
