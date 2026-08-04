# Station Entry Line Art Prototype V1

## 结论

这一版本把参考图中的设计语言转译为可实时运行的前端场景，而不是使用概念图作为背景：米白纸张底色、黑灰结构线、单点透视、编辑式信息区，以及从站台进入车厢的连续镜头均由 React Three Fiber、Three.js 基础几何体、CanvasTexture 和 CSS 完成。经确认后，这套实现已经晋升为正式首页入口。

独立预览入口：`/station-entry-lineart-prototype.html`

正式入口通过 `src/components/canvas/entrance/StationEntry.jsx` 使用晋升后的正式场景；独立预览页反向复用同一场景和配置。cinematic、retro 和 feasible 页面继续保留为历史原型，但不再参与正式入口。

## 浏览器实拍

### 站台首屏

![站台首屏](./station-entry-lineart-v1-desktop.png)

### 车门阶段

![车门阶段](./station-entry-lineart-v1-door.png)

### 车厢内部

![车厢内部](./station-entry-lineart-v1-interior.png)

### 移动端

![移动端](./station-entry-lineart-v1-mobile.png)

## 场景组成

- `LineArtPlatform`：站台、轨道、枕木、砖墙线、长椅、行李箱、海报与信号设备。
- `StationBench`：座板、靠背、双侧扶手和支撑腿共用同一父级；父级整体旋转并沿左墙纵向复用，避免子部件朝向分离。
- `LineArtVault`：拱形钢梁、玻璃顶棚、纵向结构线与重复吊灯。
- `StationPendantLamp`：统一的竖直吊杆、XZ 水平灯罩、向下开口、灯泡和局部点光源。
- `LineArtTrain`：基础几何车体、弧形车顶、窗列、底盘、车轮和编号面板。
- `LineArtTrainEnd`：保持封闭的普通车尾端面、中央检修门、侧窗、尾灯与保险杠。
- `LineArtSideDoorShell`：将车身侧板拆成门洞前段、后段、上门楣和下门槛，并同步切断穿过门洞的车身装饰线。
- `LineArtTrainDoor`：沿列车纵向滑入侧板的双扇侧门，门扇和门窗作为整体同步移动。
- `LineArtSideEntryVestibule`：与侧门门槛连通的地板、顶板、内门框、顶灯、对侧墙面板和通往中央走道的结构框。
- `LineArtCarriageInterior`：两侧座椅、车窗、行李架、扶手、吊环、灯具、地面透视线与端门。
- `LineArtCameraFlow`：站台、前行、车门、登车、车厢五段连续镜头。

所有主要结构均使用 `BoxGeometry`、`PlaneGeometry`、`CylinderGeometry`、`TubeGeometry`、`InstancedMesh` 和线段系统生成；未引入 Blender、GLB/GLTF、Bloom 或其他电影后期。

## 交互

- 鼠标滚轮：前进或后退。
- 键盘方向键、PageUp/PageDown：细步移动。
- Enter、Space：按阶段前进。
- Home、End：返回站台或直接查看车厢内部。
- 移动端上滑或下滑：连续控制镜头进度。

## 舒适性修复

- 登车入口位于车身侧面 `x = 0.68 / z = 3.5`。侧板和车身腰线均在门洞处真实断开，门后不再存在黑色遮挡面、白色背板或完整车身墙面。
- 门后新增侧向前室；站台上即可看到车厢地板、顶灯、内门框、对侧墙和通往纵向走道的结构线，门槛与内部地板保持连续。
- 相机位置由一条 `CatmullRomCurve3` 管理，观察方向由独立的连续观察偏移曲线管理；没有按阶段直接替换位置或旋转。
- 0%—50% 沿站台接近并逐渐正对侧门；约 50%—75% 保持朝向车内并沿门法线横向穿过 `x = 0.68`；完全越过门槛后才在 75%—100% 内平滑旋转约 90°、靠向 `x = 4` 并沿负 Z 方向前进。
- 侧门在 26%—46% 之间完成开启，此时镜头距离门洞仍超过 3 个场景单位，避免等待门扇或穿过移动中的门。
- 登车区间继续使用较低的追随速度；自动测试限制每 2% 进度的水平转角不超过 8°、位移不超过 1.7 个场景单位，并额外验证侧门法线穿越、先入厢后转向和最终通道对齐。
- 站台吊灯移除了错误的 X 轴 90° 旋转；所有实例复用同一水平灯罩组件，避免重复灯具出现朝向不一致。
- 时针、分针和秒针均改为以表盘圆心为父级旋转轴，指针 Mesh 只向圆心外侧延伸；原纹理中的静态指针已移除。
- 站台长椅整体绕 Y 轴旋转 `-90°`，长轴与左墙和站台 Z 轴平行；靠背朝墙、座位朝列车，后缘与墙面保留约 `0.02` 个场景单位间距。三组长椅位于 `z = -6 / -28 / -50`，与相邻设备错开，座板前缘距离镜头通行线超过 `1.8` 个场景单位。

## 修改范围与影响

| 模块 | 修改原因 | 对原功能影响 | 回滚方式 | 验证方式 |
| --- | --- | --- | --- | --- |
| `station-entry-lineart-prototype.html` | 提供隔离预览入口 | 无，不替换正式入口 | 删除该 HTML | 直接访问独立 URL |
| `src/design/station-entry-lineart-prototype/` | 承载线稿场景、材质、交互与样式 | 无，不导入正式 `App.jsx` | 删除整个目录 | 桌面/移动端及五阶段浏览器检查 |
| `seo-plugin.js` | 阻止原作者 SEO 被注入独立设计原型 | 正式 `index.html` 的 SEO 不变 | 删除 `shouldTransformSeoHtml` 条件 | 原型标题保持独立且无 `#seo-content` |
| `tests/stationLineart.test.js` | 固定原型边界、材质、结构和阶段映射 | 只增加测试覆盖 | 删除测试文件 | `npm test` |
| `src/components/canvas/entrance/` | 承载正式线稿场景与材质 | 替换旧 cinematic 正式包装，不改变 Canvas 和后续车厢 | 设置 `VITE_ENABLE_STATION_ENTRY=false` | 正式首页完整登车检查 |
| `src/config/stationEntrySceneConfig.js` | 集中布局、输入和运动参数 | 原型和正式入口共享一份配置 | 恢复旧配置引用 | 边界与舒适性测试 |

正式写入只替换进入前的站台包装；原项目 Canvas、PerformanceProvider、Preloader、无限摄像机、动态区段、项目房间和路由生命周期均未重写。环境变量 `VITE_ENABLE_STATION_ENTRY=false` 可随时回到保留的旧入口。

## 视觉边界

- 当前为“可运行设计稿”，细节来自实时几何和程序纹理，不追求照片级材质。
- 色彩严格限制为米白、黑和灰；没有彩色信号灯、Bloom、潮湿反射或霓虹。
- 线条粗细和纸张颗粒有意保留轻微层次，但不会模拟复杂手绘 Shader。
- 页面中的身份与项目文案仍为占位内容，接入正式入口前需替换为最终数据。

## 下一步迁移建议

1. 将 `LineArtCarriageInterior` 的结构语言继续映射到后续 `TrainCarriage`，不复制新的摄像机或区段生命周期。
2. 用项目数据驱动车厢内的窗框、档案屏和门牌，移除当前占位文案。
3. 补充静态线稿 fallback 与最终 SEO/无障碍内容，替换原作者资料。
4. 默认保持当前低成本表现；若评估线条抖动 Shader，必须提供性能开关且不能改变已确认构图。
