import test from 'node:test';
import assert from 'node:assert/strict';
import {OrientationTracker} from '../yaw.js';

function setup(sign = 1, smoothingMs = 0) {
  let time = 0;
  const tracker = new OrientationTracker({now: () => time, smoothingMs});
  tracker.setYawDirection(sign);
  return {tracker, send(degrees) {
    time += 50;
    return tracker.update({euler: degrees === null ? null : [NaN, Infinity, degrees * Math.PI / 180]}, time);
  }, advance(ms) {time += ms;}};
}
test('Yaw alone controls sound for both mounting directions and arbitrary zero', () => {
  for (const sign of [1, -1]) {
    const {tracker, send} = setup(sign);
    send(60);
    assert.equal(tracker.zero(), true);
    assert.equal(tracker.snapshot().headingDeg, 0);
    assert.equal(tracker.setTarget(90), true);
    assert.equal(tracker.snapshot().source.x, 1);
    send(60 + sign * 45);
    assert.equal(tracker.snapshot().relativeTargetDeg, 45);
    send(60 + sign * 90);
    assert.equal(tracker.snapshot().source.z, -1);
    tracker.setYawDirection(-sign);
    assert.equal(tracker.snapshot().usable, false);
  }
});
test('circular filtering takes the short arc across the boundary', () => {
  const {tracker, send} = setup(1,120);
  send(0); tracker.zero();
  for (let i = 0; i < 30; i++) send(179);
  send(-179);
  assert.ok(Math.abs(tracker.snapshot().headingDeg) > 178);
});
test('small packets suspend output and expiry clears the zero even if small packets continue', () => {
  const {tracker, send, advance} = setup();
  send(179); tracker.zero(); tracker.setTarget(90);
  send(null);
  assert.equal(tracker.snapshot().state, 'missing');
  assert.equal(tracker.snapshot().source, null);
  send(-179);
  assert.equal(tracker.snapshot().headingDeg, 2);
  send(null); advance(500); send(null);
  assert.equal(tracker.snapshot().zeroYawDeg, null);
  send(-175);
  assert.equal(tracker.snapshot().usable, false);
  tracker.zero(); send(NaN);
  assert.equal(tracker.snapshot().state, 'invalid');
  assert.equal(tracker.snapshot().zeroYawDeg, null);
});
test('sign selection, timeout and disconnect require a fresh calibration', () => {
  const {tracker, send, advance} = setup(null);
  send(10);
  assert.equal(tracker.zero(), false);
  tracker.setYawDirection(1);
  assert.equal(tracker.zero(), true);
  advance(501);
  assert.equal(tracker.snapshot().state, 'stale');
  send(20); tracker.zero(); tracker.reset('disconnected'); send(25);
  assert.equal(tracker.snapshot().usable, false);
});
