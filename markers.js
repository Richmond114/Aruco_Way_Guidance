(() => {
  'use strict';
  const list = document.getElementById('marker-list');
  const plan = window.GUIDE_PLAN;
  if (!plan || !Array.isArray(plan.markers)) {
    list.textContent = '路线数据未加载，请检查 spatial/guide-data.js 后刷新。';
    document.getElementById('print-markers').disabled = true;
    return;
  }
  const markers = Object.entries(window.GUIDE_LOCATIONS).map(([id, item]) => ({id: Number(id), ...item}));
  document.getElementById('plan-version').textContent = `坐标版本：${plan.planId} · ${markers.length} 个标记（${plan.markers.length} 个路线码，${markers.filter(m => m.reserved).length} 个预留码）`;
  document.getElementById('print-markers').textContent = `打印全部 ${markers.length} 个标记`;
  for (const marker of markers) {
    const card = document.createElement('article');
    const title = document.createElement('h2');
    title.textContent = `ID ${marker.id} · ${marker.name}`;
    const image = document.createElement('img');
    image.src = `markers/marker_${marker.id}.png`;
    image.alt = `ArUco 标记 ${marker.id}，${marker.name}`;
    image.width = 1000;
    image.height = 1000;
    const caption = document.createElement('p');
    caption.className = 'sheet-caption';
    caption.textContent = (marker.reserved ? '预留码：尚未配置地点，不用于导航。' : '') + '黑色码体 80 × 80 mm；含白边图片 100 × 100 mm。打印后实量，并在工具与设置填写实际黑框边长。';
    if (marker.reserved) {
      const note = document.createElement('p');
      note.textContent = '预留码 · 尚未配置地点，不推进路线';
      card.append(note);
    }
    const picture = document.createElement('a');
    picture.href = image.src;
    picture.textContent = `单独查看 ID ${marker.id}`;
    const download = document.createElement('a');
    download.href = `print_sheets/marker_${marker.id}_A4.png`;
    download.download = `marker_${marker.id}_A4.png`;
    download.textContent = '下载 A4 打印页（五种尺寸）';
    card.append(title, image, caption, picture, download);
    list.append(card);
  }
  document.getElementById('print-markers').addEventListener('click', () => window.print());
})();
