import {imuReceiver} from './receiver.js';
import {mountYawControls} from './yaw-controls.js';
import {formatYaw, yawEvents, yawTracker} from './yaw-session.js';
import {SpatialCue} from './spatial-audio.js';

const el = id => document.getElementById(id);
const renderYaw = mountYawControls(el('yaw-controls'));
let context, cue, attempt = 0, starting = false, message = '';
const labels = {disconnected:'未连接', selecting:'选择设备中', connecting:'正在连接',
  connected:'已连接', disconnecting:'正在断开', error:'连接失败'};
const supported = isSecureContext && !!navigator.bluetooth;
function stop(messageText = '') {
  attempt++;
  starting = false;
  cue?.stop();
  message = messageText;
}

function render() {
  const s = yawTracker.snapshot();
  if ((starting || (cue && cue.state !== 'idle')) &&
      (!s.usable || s.targetDeg === null || document.hidden ||
       (!starting && context?.state !== 'running'))) {
    stop('提示音已停止。请确认朝向和目标后重新开始。');
  }
  cue?.update(s);
  renderYaw();
  const connected = imuReceiver.state === 'connected';
  el('connection').textContent = supported ? labels[imuReceiver.state] : '请在 Android Chrome 中通过 HTTPS 打开。';
  el('connect').disabled = !supported || connected || imuReceiver.busy;
  el('disconnect').disabled = !connected && !imuReceiver.busy;
  el('left').disabled = el('right').disabled = el('set-target').disabled = !s.usable;
  el('start-cue').disabled = !s.source || starting || cue?.state === 'playing';
  el('target-error').textContent = `目标 ${formatYaw(s.targetDeg)} ｜ 相对目标 ${formatYaw(s.relativeTargetDeg)}`;
  const text = message || (starting ? '正在启动音频…' : cue?.state === 'confirmed'
    ? '已对准目标。' : cue?.state === 'playing' ? '正在播放方向提示。' : '方向提示已停止。');
  if (el('cue-status').textContent !== text) el('cue-status').textContent = text;
}

function setTarget(value) {
  stop();
  if (!yawTracker.setTarget(value)) message = '请归零并输入 −180° 到 180° 的目标。';
  render();
}

el('connect').addEventListener('click', () => { message = ''; void imuReceiver.connect(); });
el('disconnect').addEventListener('click', () => imuReceiver.disconnect());
imuReceiver.addEventListener('error', ({detail}) => { message = detail; render(); });
for (const [id, value] of [['left', -90], ['right', 90]]) {
  el(id).addEventListener('click', () => { el('target').value = value; setTarget(value); });
}
el('set-target').addEventListener('click', () => setTarget(el('target').valueAsNumber));
el('stop-cue').addEventListener('click', () => { stop(); render(); });
el('start-cue').addEventListener('click', async () => {
  stop();
  const ticket = attempt;
  starting = true;
  render();
  let timeout;
  try {
    if (!context || context.state === 'closed') {
      cue?.dispose();
      cue = undefined;
      context = new AudioContext();
      context.addEventListener('statechange', render);
    }
    await Promise.race([
      context.resume(),
      new Promise((resolve, reject) => { timeout = setTimeout(() => reject(new Error('Audio start timed out')), 1500); }),
    ]);
    if (ticket !== attempt) return;
    cue ??= new SpatialCue(context);
    if (!cue.start(yawTracker.snapshot())) throw new Error('Cue cannot start');
  } catch {
    if (ticket === attempt) stop('无法开始声音，请检查音频输出和实时 Yaw 后重试。');
  } finally {
    clearTimeout(timeout);
    if (ticket === attempt) starting = false;
    render();
  }
});
yawEvents.addEventListener('change', render);
document.addEventListener('visibilitychange', render);
window.addEventListener('pagehide', () => {
  stop();
  cue?.dispose();
  cue = undefined;
  void context?.close();
  context = undefined;
});
render();
