const DEG = 180 / Math.PI;
export const wrapDegrees = value => ((value + 180) % 360 + 360) % 360 - 180;

export class OrientationTracker {
  constructor({now = () => performance.now(), smoothingMs = 120} = {}) {
    this.now = now;
    this.smoothingMs = smoothingMs;
    this.sign = null;
    this.reset();
  }
  reset(reason = 'waiting') {
    this.reason = reason;
    this.time = null;
    this.yaw = null;
    this.clearReference();
  }
  clearReference() {
    this.zeroYaw = null;
    this.heading = null;
    this.target = null;
  }
  setYawDirection(sign) {
    if (![null, 1, -1].includes(sign)) throw new TypeError('Yaw direction must be +1, -1 or null');
    if (sign !== this.sign) this.clearReference();
    this.sign = sign;
  }
  expire(now) {
    if (this.time !== null && now - this.time > 500) {
      const reason = this.reason === 'missing' ? 'missing' : 'stale';
      this.reset(reason);
    }
  }
  update(packet, time = this.now()) {
    if (!Number.isFinite(time) || (this.time !== null && time <= this.time)) return false;
    this.expire(time);
    if (packet?.euler == null) {
      this.reason = 'missing';
      this.yaw = null;
      return false;
    }
    const yaw = packet.euler[2] * DEG;
    if (!Number.isFinite(packet.euler[2]) || !Number.isFinite(yaw)) {
      this.reset('invalid');
      return false;
    }
    const previous = this.time;
    this.time = time;
    this.yaw = yaw;
    this.reason = 'fresh';
    if (this.zeroYaw !== null) {
      const raw = wrapDegrees(this.sign * (yaw - this.zeroYaw));
      const alpha = this.smoothingMs > 0 ? 1 - Math.exp(-(time - previous) / this.smoothingMs) : 1;
      this.heading = wrapDegrees(this.heading + alpha * wrapDegrees(raw - this.heading));
    }
    return true;
  }
  zero() {
    if (!this.snapshot().canZero) return false;
    this.zeroYaw = this.yaw;
    this.heading = 0;
    this.target = null;
    return true;
  }
  setTarget(degrees) {
    if (!this.snapshot().usable || !Number.isFinite(degrees) || Math.abs(degrees) > 180) return false;
    this.target = wrapDegrees(degrees);
    return true;
  }
  snapshot() {
    this.expire(this.now());
    const canZero = this.reason === 'fresh' && this.sign !== null;
    const usable = canZero && this.zeroYaw !== null;
    const relativeTargetDeg = usable && this.target !== null ? wrapDegrees(this.target - this.heading) : null;
    const theta = relativeTargetDeg / DEG;
    return {
      state: this.reason, sign: this.sign, canZero, usable, yawDeg: this.yaw,
      zeroYawDeg: this.zeroYaw, headingDeg: usable ? this.heading : null,
      targetDeg: this.target, relativeTargetDeg, receivedAt: this.time,
      source: relativeTargetDeg === null ? null : {x: Math.sin(theta), y: 0, z: -Math.cos(theta)},
    };
  }
}
