import {imuReceiver} from './receiver.js';
import {OrientationTracker} from './yaw.js';

const preference = 'xunjing-yaw-direction';
export const yawTracker = new OrientationTracker();
export const yawEvents = new EventTarget();
const emit = () => yawEvents.dispatchEvent(new Event('change'));
export function clearYawReference() {
  yawTracker.clearReference();
  emit();
}
try {
  const stored = Number(localStorage.getItem(preference));
  if (stored === 1 || stored === -1) yawTracker.setYawDirection(stored);
} catch { /* Storage may be disabled. */ }

export function setYawDirection(sign) {
  yawTracker.setYawDirection(sign);
  try {
    if (sign === null) localStorage.removeItem(preference);
    else localStorage.setItem(preference, String(sign));
  } catch { /* Keep the setting for the current page. */ }
  emit();
}

imuReceiver.addEventListener('packet', ({detail}) => {
  if (imuReceiver.state !== 'connected') return;
  yawTracker.update(detail.packet, detail.time);
  emit();
});
imuReceiver.addEventListener('state', ({detail}) => {
  if (detail.state !== 'connected') yawTracker.reset('disconnected');
  emit();
});
imuReceiver.addEventListener('invalid', () => { yawTracker.reset('invalid'); emit(); });
window.addEventListener('pagehide', () => { yawTracker.reset(); imuReceiver.disconnect(); emit(); });
setInterval(() => { imuReceiver.checkFreshness(); emit(); }, 100);

export function yawStatus(s) {
  if (imuReceiver.state !== 'connected') return '请先连接 IMU。';
  if (s.state === 'missing') return '当前是 20 字节包，等待包含 Yaw 的完整包。';
  if (s.state === 'invalid') return '姿态数据无效，收到有效 Yaw 后请重新归零。';
  if (s.state === 'stale') return 'Yaw 数据已超时，请重新归零。';
  if (s.state !== 'fresh') return '等待有效 Yaw。';
  if (s.sign === null) return '请先选择身体右转时 Yaw 的变化方向。';
  return s.usable ? '已设置朝向基准。' : '请面向起始方向并归零。';
}

export function formatYaw(value) {
  return value === null ? '—' : value.toFixed(1) + '°';
}
