# 本地短距离测试版

本次路线：设计学院左侧增密路线 `2 → 12 → 13 → 14 → 15 → 3 → 16 → 17 → 18 → 4`（共 10 站，全长约 31.9 米，相邻间距 2.0–4.6 米，所有转折点均已布码），到 4 号完成。其余原有模块保留。
在 2 号点面向北侧通往 12 号点的通道起步，每经过一个码点都会播报周边左右空间提示与下一站走法。
已修复校准说明覆盖勾选框的问题；电脑可勾选确认后使用“直接开始扫码与语音”，无需连接 IMU。
参观进度使用独立存储键；讲解内容存储键保持原样，同一浏览器同一网址下可继续读取。
双击“启动测试版.cmd”运行本地预览（需 Python）；手机摄像头和蓝牙仍需受信任 HTTPS。

---

# 寻径 · 设计学院一楼导览

这是用于 GitHub Pages 发布的静态网站，入口为根目录 `index.html`。

当前版本：2026-11-15。固定 12 段环线，路线语音仅说明当前位置和前往下一站的走法。

## 发布

在仓库 Settings → Pages 中，将 Source 设为 Deploy from a branch，选择 main 与 /(root)，保存。发布完成后使用 Pages 中的 Visit site 链接。

打开首页可先体验路线；现场扫码需允许相机权限。手机请使用 HTTPS 链接。无需安装 Python 或运行服务器脚本。

## 目录

“工具与设置”提供 IMU 蓝牙、Yaw 归零与独立空间音频测试。现场参观也可在开始扫码前归零。手机验收步骤见 [IMU 与空间音频说明](imu/README.md)。

- assets：首页插画。
- spatial：一楼地图、路线数据与来源及重建脚本。
- vendor：浏览器识别与 OpenCV 依赖、许可文件。
- imu：外置传感器蓝牙面板。
- markers / print_sheets：20 个 ArUco 标记（ID 0–19）和 A4 打印页；0–11 为原一楼路线码，12–18 已启用为设计学院左侧增密路线码，19 为预留码（识别后只提示尚未配置地点，不推进路线）。
- lab.html：标定与测距实验。

讲解文案与参观记录保存在各设备的浏览器中，不会随这些静态文件同步。

打开 `markers.html` 可查看、下载或打印全部 20 个码。预留码没有地图坐标、地点或转向指令；正式启用时需配置地点与路线，不能仅修改名称。Windows 下运行 `powershell -File tools/generate-markers.ps1` 可按现有识别字典补齐缺失码图和打印页，不覆盖已有文件。标记回归测试：`node --test tests/markers.test.cjs`。

## 来源

初代原型：https://richmond114.github.io/Aruco_Way_Guidance/

空间导览：https://cinq929.github.io/college-1f-lab/

空间数据与路径来源详见 spatial/SOURCES.md；识别库许可保留于 vendor/LICENSE.txt，OpenCV.js 保留其原文件声明。
