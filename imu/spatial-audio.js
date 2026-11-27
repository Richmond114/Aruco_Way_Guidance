export class SpatialCue {
  constructor(context) {
    this.context = context;
    this.panner = context.createPanner();
    this.panner.panningModel = 'HRTF';
    this.panner.rolloffFactor = 0;
    this.gain = context.createGain();
    this.gain.gain.value = 0;
    this.panner.connect(this.gain);
    this.gain.connect(context.destination);
    const rate = context.sampleRate;
    this.pulse = context.createBuffer(1, rate, rate);
    this.confirmation = context.createBuffer(1, Math.round(rate * 0.36), rate);
    const paint = (buffer, begin, duration, frequency) => {
      const data = buffer.getChannelData(0);
      for (let i = Math.round(begin * rate); i < Math.min(data.length, (begin + duration) * rate); i++) {
        const t = i / rate - begin;
        data[i] = 0.22 * Math.sin(2 * Math.PI * frequency * t) *
          Math.max(0, Math.min(1, t / 0.025, (duration - t) / 0.055));
      }
    };
    paint(this.pulse, 0, 0.22, 660);
    paint(this.confirmation, 0, 0.14, 660);
    paint(this.confirmation, 0.16, 0.18, 880);
    this.state = 'idle';
  }

  position(source, smooth) {
    const time = this.context.currentTime;
    for (const [param, value] of [[this.panner.positionX, source.x], [this.panner.positionY, source.y], [this.panner.positionZ, source.z]]) {
      if (smooth) {
        if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(time);
        else param.cancelScheduledValues(time);
        param.setTargetAtTime(value, time, 0.035);
      } else {
        param.cancelScheduledValues(time);
        param.setValueAtTime(value, time);
      }
    }
  }

  start(snapshot) {
    this.stop();
    if (this.context.state !== 'running' || !snapshot.usable || !snapshot.source) return false;
    this.position(snapshot.source, false);
    const node = this.context.createBufferSource();
    node.buffer = this.pulse;
    node.loop = true;
    node.connect(this.panner);
    this.node = node;
    this.gain.gain.setValueAtTime(0.6, this.context.currentTime);
    node.start();
    this.state = 'playing';
    this.update(snapshot);
    return true;
  }

  update(snapshot) {
    if (this.state !== 'playing') return this.state;
    if (this.context.state !== 'running' || !snapshot.usable || !snapshot.source) {
      this.stop();
      return this.state;
    }
    const stamp = snapshot.receivedAt;
    if (stamp === this.lastStamp) return this.state;
    this.lastStamp = stamp;
    this.position(snapshot.source, true);
    if (Math.abs(snapshot.relativeTargetDeg) > 8) this.insideSince = null;
    else if (this.insideSince === null) this.insideSince = stamp;
    else if (stamp - this.insideSince >= 500) {
      this.stop();
      const node = this.context.createBufferSource();
      node.buffer = this.confirmation;
      node.connect(this.gain);
      this.node = node;
      node.onended = () => {
        node.disconnect();
        if (this.node === node) this.node = null;
      };
      this.gain.gain.setValueAtTime(0.6, this.context.currentTime);
      node.start();
      this.state = 'confirmed';
    }
    return this.state;
  }

  stop() {
    this.state = 'idle';
    this.insideSince = null;
    this.lastStamp = null;
    this.gain.gain.setValueAtTime(0, this.context.currentTime);
    if (!this.node) return;
    const node = this.node;
    this.node = null;
    node.onended = null;
    node.stop();
    node.disconnect();
  }

  dispose() {
    this.stop();
    this.panner.disconnect();
    this.gain.disconnect();
  }
}
