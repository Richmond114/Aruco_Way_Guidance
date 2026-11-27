import {imuReceiver} from './receiver.js';
import {formatYaw, setYawDirection, yawEvents, yawStatus, yawTracker} from './yaw-session.js';

export function mountYawControls(root) {
  root.innerHTML = `<label>身体右转时，原始 Yaw
    <select data-yaw-sign>
      <option value="">请选择变化方向</option>
      <option value="1">增大</option>
      <option value="-1">减小</option>
    </select>
  </label>
  <p class="yaw-hint">首次佩戴时，可小幅向右转观察 Yaw 的增减，然后回到起始方向。</p>
  <p data-yaw-values></p>
  <p data-yaw-status role="status"></p>
  <button type="button" data-yaw-zero disabled>以当前朝向归零</button>`;
  const select = root.querySelector('[data-yaw-sign]');
  const zero = root.querySelector('[data-yaw-zero]');
  const values = root.querySelector('[data-yaw-values]');
  const status = root.querySelector('[data-yaw-status]');
  const render = () => {
    const s = yawTracker.snapshot();
    select.value = s.sign === null ? '' : String(s.sign);
    zero.disabled = !s.canZero;
    const reading = `原始 Yaw ${formatYaw(s.yawDeg)} ｜ 相对朝向 ${formatYaw(s.headingDeg)}`;
    if (values.textContent !== reading) values.textContent = reading;
    const message = yawStatus(s);
    if (status.textContent !== message) status.textContent = message;
  };
  select.addEventListener('change', () => setYawDirection(select.value ? Number(select.value) : null));
  zero.addEventListener('click', () => {
    if (imuReceiver.state === 'connected') yawTracker.zero();
    yawEvents.dispatchEvent(new Event('change'));
  });
  render();
  return render;
}
