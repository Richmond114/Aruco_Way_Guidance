import test from 'node:test';
import assert from 'node:assert/strict';
import {SpatialCue} from '../spatial-audio.js';

function fakeContext() {
  const param = () => ({
    cancelScheduledValues() {},
    setValueAtTime(value) { this.value = value; },
    setTargetAtTime(value) { this.value = value; },
  });
  const panner = {positionX:param(), positionY:param(), positionZ:param(), connect(){}, disconnect(){this.disposed=true;}};
  const sources = [];
  return {panner, sources, state:'running', currentTime:0, sampleRate:1000,
    createPanner: () => panner,
    createGain: () => ({gain:param(), connect(){}, disconnect(){}}),
    createBuffer: (channels, n) => { const data = new Float32Array(n); return {getChannelData: () => data}; },
    createBufferSource() {
      const node = {connect(){}, disconnect(){this.disposed=true;}, start(){}, stop(){this.stopped=true;}};
      sources.push(node); return node;
    }};
}
const sample = (degrees, receivedAt) => {
  const angle = degrees * Math.PI / 180;
  return {usable:true, receivedAt, relativeTargetDeg:degrees, source:{x:Math.sin(angle), y:0, z:-Math.cos(angle)}};
};
test('reuses cue nodes as source turns, then confirms once after fresh in-range samples', () => {
  const context = fakeContext(), cue = new SpatialCue(context);
  cue.start(sample(90, 0));
  assert.equal(context.panner.panningModel, 'HRTF');
  assert.equal(context.panner.positionX.value, 1);
  cue.update(sample(45, 50));
  assert.ok(context.panner.positionX.value > 0.7 && context.panner.positionZ.value < -0.7);
  cue.update(sample(0, 100));
  assert.equal(context.panner.positionZ.value, -1);
  cue.update(sample(10, 300));
  cue.update(sample(0, 350));
  cue.update(sample(0, 849));
  assert.equal(context.sources.length, 1);
  cue.update(sample(0, 850));
  assert.equal(cue.state, 'confirmed');
  cue.update(sample(0, 900));
  assert.equal(context.sources.length, 2);
  assert.equal(context.sources[0].stopped, true);
  cue.dispose();
  assert.ok(context.sources[1].disposed && context.panner.disposed);
});
test('unavailable orientation or suspended context stops playback without auto-resuming', () => {
  const context = fakeContext(), cue = new SpatialCue(context);
  cue.start(sample(90, 0));
  cue.update({usable:false});
  cue.update(sample(90, 5));
  assert.equal(context.sources.length, 1);
  assert.equal(cue.state, 'idle');
  cue.start(sample(90, 20));
  context.state = 'suspended';
  cue.update(sample(90, 40));
  assert.equal(context.sources[1].stopped, true);
});
