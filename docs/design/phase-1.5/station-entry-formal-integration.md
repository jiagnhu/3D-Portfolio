# 黑白线稿站台正式入口接入记录

## 结论

经确认的黑白线稿站台已经晋升为正式首页入口。正式实现没有创建第二个 Canvas，也没有复制原项目的无限摄像机、房间状态、预加载或性能系统；它沿用现有 `platform → boarding → handoff → complete` 生命周期，并在完成真实侧门登车路径后把控制权交还给原 `useInfiniteCamera`。

独立地址 `/station-entry-lineart-prototype.html` 继续作为设计基准页，但场景、材质和运动配置均来自正式模块，不再维护两份实现。

## 复用边界

- 继续使用 `App.jsx` 中唯一的 React Three Fiber `Canvas`、`PerformanceProvider`、`PerformanceMonitor`、动态 DPR、阴影与抗锯齿分级。
- 继续使用 `Experience.jsx` 的入口阶段、`SceneContext.markEntered()`、无限区段预挂载和旧入口环境变量回滚。
- 入口期间只让 `LineArtCameraFlow` 写入摄像机；handoff 后它立即停止，原 `useInfiniteCamera` 再接管滚轮、键盘、触摸和视差。
- `RoomWarmup`、Shader 预编译、资源预加载、路由、项目房间及音频 Provider 均保持原结构。

## 正式文件

| 模块 | 主要修改 | 原功能影响 | 回滚方式 | 验证方式 |
| --- | --- | --- | --- | --- |
| `src/components/canvas/entrance/LineArtStationScene.jsx` | 承载已确认站台、列车、侧门、车厢、吊灯、长椅和连续镜头 | 只在进入前挂载；完成后卸载 | 关闭站台入口开关或恢复 `StationEntry.jsx` 旧引用 | 五阶段镜头、门洞和浏览器实拍 |
| `src/components/canvas/entrance/lineArtMaterials.js` | 正式黑白纸张、墨线、灰阶、玻璃与程序纹理 | 材质资源随入口卸载并 dispose | 恢复旧材质引用 | 自动测试与 WebGL 运行检查 |
| `src/config/stationEntrySceneConfig.js` | 集中布局、镜头、门、输入阈值、阶段标签和路线步骤 | 替代原型中的分散常量 | 恢复原配置文件 | 相机连续性和边界单元测试 |
| `src/components/canvas/entrance/StationEntry.jsx` | 用正式线稿场景替换 cinematic 场景包装 | 不创建 Canvas；沿用原阶段回调 | 环境变量关闭或恢复旧包装 | 单 Canvas 与 handoff 测试 |
| `src/components/canvas/Experience.jsx` | 转发五阶段视觉回调 | 无限车厢、房间和旧入口分支不变 | 删除新增回调即可 | 完成后原车厢键盘滚动正常 |
| `src/App.jsx` | 保存低频场景阶段并传给 DOM Overlay | 每个阶段最多触发一次 React 状态更新 | 删除 `stationScenePhase` 即可 | Overlay 与 3D 阶段一致 |
| `src/components/dom/StationEntryOverlay.jsx` | 正式使用确认过的编辑式线稿 UI；按钮、键盘、滚轮和触控进入同一入口状态 | 原导航仍只在 complete 后出现 | 恢复旧 Overlay | 桌面和 390×844 移动端检查 |
| `src/styles/StationEntryOverlay.scss` | 复用原型的米白、黑线、版式、进度轨道和响应式布局 | handoff 改为纸张遮罩，不出现纯黑画面 | 恢复旧样式 | 响应式截图与构建 |

## 正式进入流程

1. Preloader 和 RoomWarmup 完成，显示线稿站台首屏。
2. 用户点击提示、按 Enter/方向键、向下滚轮或移动端上滑，统一将正式阶段切换为 `boarding`。
3. 摄像机沿已确认的 Catmull-Rom 路径靠近侧门；车门在摄像机到达前完成打开。
4. 镜头看到门后真实前室，沿门法线横向穿过门框和门槛。
5. 完全进入后才平滑转向纵向通道，并继续前进至 `interior`。
6. 只有在真实登车完成后才进入 `handoff`；米白纸张遮罩覆盖既有坐标系交接，没有用黑场替代进门过程。
7. 原无限车厢恢复显示，摄像机在既有起点 `[0, 0.2, 8]` 由 `useInfiniteCamera` 接管。

## 整理与清理

- `LineArtStationScene.jsx`、`lineArtMaterials.js` 和 `lineArtFlow.js` 已从原型目录迁移到正式目录/配置目录。
- 原型组件现在导入正式场景与配置，因此后续修复只维护一份代码。
- 正式入口不再引用 `CinematicStationScene` 或 `getCinematicQuality`；旧 cinematic 文件仅保留为独立历史原型，不参与生产入口。
- 旧的 cinematic 正式集成断言已替换为线稿正式集成断言；线稿结构测试继续覆盖吊灯、长椅、钟针、真实门洞和舒适性限制，不属于废弃测试。

## 验收

- 桌面端：首屏构图、黑白材质、吊灯、贴墙长椅和站台纵深正常。
- 登车：页面全程一个 Canvas；门内可见，镜头经过门洞并在车内转向。
- 交接：阶段到达 `complete` 后原车厢恢复；方向键能够继续沿车厢前进。
- 输入：按钮、键盘和真实滚轮均能启动；390×844 布局中的触控按钮可用。
- 已知外部日志仍包括原项目的 PostHog 空 token 与 Sanity 请求失败；没有发现本次接入新增的 React、R3F 或 WebGL 运行错误。

## 回滚

无需删除任何场景文件。本地或部署环境设置：

```bash
VITE_ENABLE_STATION_ENTRY=false npm run dev
```

关闭后正式应用使用保留的 `EmptyCorridor`、`EntranceDoors` 和 `SignSystem` 旧入口，后续无限车厢和房间生命周期不受影响。

## 后续完善

1. 用最终个人资料和项目数据替换目前的占位文案、列车编号与档案内容。
2. 处理原仓库遗留的 PostHog 环境变量和 Sanity CORS/离线数据问题。
3. 在正式内容确定后补充无 WebGL fallback 的线稿静态图，而不是重新设计 3D 场景。
4. 后续若调整视觉，只允许在现有配置和组件内迭代，不改变已确认构图与登车方向。
